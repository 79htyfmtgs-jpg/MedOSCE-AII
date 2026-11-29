import { useSyncExternalStore } from 'react';
import { z } from 'zod';
import type { ResultsX, RubricVersion, SessionX } from './types';

/**
 * Device-local learner store. Everything shown as a metric in MedOSCE is derived
 * from this record (plus the original medosce-last-result / medosce-session-* keys,
 * which are read but never deleted or rewritten by migration).
 */
export const STORE_KEY = 'medosce-learner-v2';
export const LEGACY_RESULT_KEY = 'medosce-last-result';
export const SESSION_PREFIX = 'medosce-session-';

export type Module = 'osce' | 'flashcards' | 'mcq' | 'cases';

export interface Attempt {
  id: string; // session id (stable attempt id)
  stationId: string;
  stationTitle: string;
  subject: string;
  startedAt: string;
  completedAt?: string;
  status: 'in-progress' | 'completed' | 'lost';
  activeSeconds: number;
  rubricVersion: RubricVersion;
  result?: ResultsX; // frozen snapshot, never regraded
}

export interface FlashState { box: number; due: string; lastRating: 'know' | 'dont'; difficult: boolean; reviews: number; lastReviewed: string }
export interface McqState { selected: number; correct: boolean; answeredAt: string; attempts: number }
export interface CaseState { openedAt: string; completedAt?: string }
export interface PlanItem { id: string; title: string; done: boolean; createdAt: string; link?: string }
export interface DayActivity { seconds: number; osce: number; flashcards: number; mcq: number; cases: number }
export interface McqSessionLog { id: string; mode: 'practice' | 'timed'; total: number; correct: number; completedAt: string; seconds: number }

export interface LearnerState {
  version: 2;
  createdAt: string;
  profile: { name: string; programme: string; dailyGoalMinutes: number };
  attempts: Record<string, Attempt>;
  activity: Record<string, DayActivity>;
  flash: Record<string, FlashState>;
  mcq: Record<string, McqState>;
  mcqSessions: McqSessionLog[];
  bookmarks: string[];
  cases: Record<string, CaseState>;
  plan: PlanItem[];
  seenNotifications: string[];
}

const empty = (): LearnerState => ({
  version: 2,
  createdAt: new Date().toISOString(),
  profile: { name: '', programme: 'Clinical years', dailyGoalMinutes: 20 },
  attempts: {},
  activity: {},
  flash: {},
  mcq: {},
  mcqSessions: [],
  bookmarks: [],
  cases: {},
  plan: [],
  seenNotifications: [],
});

let state: LearnerState = empty();
let storageError: string | null = null;
let readWarning: string | null = null;
let snapshotWarning: string | null = null;
let writeBlocked = false;
let loaded = false;
let storageListenerAttached = false;
const listeners = new Set<() => void>();
let snapshot: { state: LearnerState; storageError: string | null } = { state, storageError };

function emit() {
  snapshot = { state, storageError: storageError ?? readWarning ?? snapshotWarning };
  listeners.forEach((l) => l());
}

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw, (key, value) => {
      if (['__proto__', 'prototype', 'constructor'].includes(key)) throw new Error('Unsupported object key');
      return value;
    }) as T;
  } catch { return null; }
}

const date = z.string().datetime();
const seconds = z.number().finite().nonnegative();
const rubric = z.enum(['legacy-v1', 'clinical-v2']);
const stationSchema = z.object({
  id: z.string().min(1), title: z.string(), subject: z.string(),
  shortTitle: z.string(), icon: z.string(), level: z.string(),
  durationMinutes: z.number().positive(), brief: z.string(), patientOpening: z.string(),
  checklist: z.array(z.object({ id: z.string(), label: z.string(), hint: z.string(), category: z.enum(['communication', 'history', 'reasoning', 'examination']) })),
  assessment: z.object({
    rubricVersion: z.literal('clinical-v2'),
    criteria: z.array(z.object({ id: z.string(), label: z.string(), hint: z.string(), category: z.enum(['communication', 'history', 'reasoning', 'examination']), weight: z.number().positive(), critical: z.boolean() })),
    actions: z.array(z.object({ id: z.string(), label: z.string(), stage: z.string(), kind: z.string() })),
  }).optional(),
}).passthrough();
const resultSchema = z.object({
  sessionId: z.string().min(1), station: stationSchema, score: z.number().min(0).max(100),
  grade: z.string(), summary: z.string(), examinerNote: z.string(), aiMode: z.enum(['live', 'practice']),
  rubricVersion: rubric.optional(), completedAt: date.optional(), elapsedSeconds: seconds.optional(),
  criticalErrors: z.array(z.string()).optional(), strengths: z.array(z.string()).optional(),
  improvementAreas: z.array(z.string()).optional(), revisionTopics: z.array(z.string()).optional(),
  feedback: z.array(z.object({ checklistId: z.string(), label: z.string(), status: z.enum(['covered', 'missed']), coaching: z.string() })),
  scoreBreakdown: z.array(z.object({ category: z.string(), label: z.string(), score: seconds, maxScore: z.number().positive(), comment: z.string() })),
}).passthrough();
const sessionSchema = z.object({
  id: z.string().min(1), station: stationSchema, startedAt: date,
  aiMode: z.enum(['live', 'practice']), rubricVersion: rubric.optional(),
  messages: z.array(z.object({ id: z.string(), role: z.enum(['patient', 'learner']), content: z.string(), createdAt: date })).optional(),
  coveredChecklistIds: z.array(z.string()).optional(),
  usedActionIds: z.array(z.string()).optional(),
}).passthrough();
const learnerSchema = z.object({
  version: z.literal(2), createdAt: date,
  profile: z.object({ name: z.string(), programme: z.string(), dailyGoalMinutes: z.number().finite().min(1).max(1440) }),
  attempts: z.record(z.object({
    id: z.string(), stationId: z.string(), stationTitle: z.string(), subject: z.string(),
    startedAt: z.string(), completedAt: date.optional(), status: z.enum(['in-progress', 'completed', 'lost']),
    activeSeconds: seconds, rubricVersion: rubric, result: resultSchema.optional(),
  })),
  activity: z.record(z.object({ seconds, osce: seconds, flashcards: seconds, mcq: seconds, cases: seconds })),
  flash: z.record(z.object({ box: z.number().int().min(0).max(4), due: date, lastRating: z.enum(['know', 'dont']), difficult: z.boolean(), reviews: z.number().int().nonnegative(), lastReviewed: date })),
  mcq: z.record(z.object({ selected: z.number().int().nonnegative(), correct: z.boolean(), answeredAt: date, attempts: z.number().int().positive() })),
  mcqSessions: z.array(z.object({ id: z.string(), mode: z.enum(['practice', 'timed']), total: z.number().int().nonnegative(), correct: z.number().int().nonnegative(), completedAt: date, seconds })),
  bookmarks: z.array(z.string()),
  cases: z.record(z.object({ openedAt: date, completedAt: date.optional() })),
  plan: z.array(z.object({ id: z.string(), title: z.string(), done: z.boolean(), createdAt: date, link: z.string().refine(v => v.startsWith('/') && !v.startsWith('//')).optional() })),
  seenNotifications: z.array(z.string()),
}).refine(s => Object.entries(s.attempts).every(([id, attempt]) =>
  id === attempt.id && (!attempt.result || attempt.result.sessionId === id)
), 'Attempt identifiers must match their saved result');

function load() {
  if (loaded) return;
  if (!storageListenerAttached) {
    storageListenerAttached = true;
    window.addEventListener('storage', (event: StorageEvent) => {
      if (event.key !== STORE_KEY) return;
      loaded = false;
      writeBlocked = false;
      readWarning = null;
      load();
      emit();
    });
  }
  loaded = true;
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    const stored = learnerSchema.safeParse(safeParse(raw));
    if (raw && !stored.success) {
      writeBlocked = true;
      readWarning = 'The saved learner record is unreadable or from an unsupported version. It has been preserved unchanged. Export a backup before recovery; changes in this tab cannot be saved.';
      snapshot = { state, storageError: readWarning };
      return;
    }
    state = stored.success ? stored.data as LearnerState : empty();
    let migrated = false;
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (!key?.startsWith(SESSION_PREFIX)) continue;
      const parsed = sessionSchema.safeParse(safeParse(window.localStorage.getItem(key)));
      if (!parsed.success) { readWarning = 'Some older session snapshots are unreadable. Their original data has been preserved and can be exported from Settings.'; continue; }
      const session = parsed.data;
      if (state.attempts[session.id]) continue;
      state.attempts[session.id] = {
        id: session.id, stationId: session.station.id, stationTitle: session.station.title,
        subject: session.station.subject, startedAt: session.startedAt,
        status: 'in-progress', activeSeconds: 0, rubricVersion: session.rubricVersion ?? 'legacy-v1',
      };
      migrated = true;
    }
    // Non-destructive migration: read the original last result and register it as a frozen legacy attempt.
    const legacyRaw = window.localStorage.getItem(LEGACY_RESULT_KEY);
    const legacyCheck = resultSchema.safeParse(safeParse(legacyRaw));
    const legacy = legacyCheck.success ? legacyCheck.data as ResultsX : null;
    if (legacyRaw && !legacy) readWarning = 'The older feedback record could not be read. Its original data remains unchanged and is included in your backup.';
    if (legacy?.sessionId && !state.attempts[legacy.sessionId]?.result) {
      const sessionSnap = safeParse<SessionX>(window.localStorage.getItem(SESSION_PREFIX + legacy.sessionId));
      state.attempts[legacy.sessionId] = {
        id: legacy.sessionId,
        stationId: legacy.station.id,
        stationTitle: legacy.station.title,
        subject: legacy.station.subject,
        startedAt: sessionSnap?.startedAt ?? legacy.completedAt ?? '',
        completedAt: legacy.completedAt,
        status: 'completed',
        activeSeconds: state.attempts[legacy.sessionId]?.activeSeconds ?? 0,
        rubricVersion: legacy.rubricVersion ?? 'legacy-v1',
        result: { ...legacy, rubricVersion: legacy.rubricVersion ?? 'legacy-v1' },
      };
      migrated = true;
    }
    if (migrated) persist();
  } catch (err) {
    storageError = `Local storage is unavailable (${(err as Error).message}). Progress will not be saved on this device.`;
  }
  snapshot = { state, storageError: storageError ?? readWarning ?? snapshotWarning };
}

function persist() {
  if (writeBlocked) return;
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(state));
    storageError = null;
  } catch (err) {
    storageError = `Your progress could not be saved (${(err as Error).name}). Storage may be full or blocked. Export a backup from Settings.`;
  }
}

export function update(fn: (draft: LearnerState) => void) {
  load();
  const next: LearnerState = JSON.parse(JSON.stringify(state));
  fn(next);
  state = next;
  persist();
  emit();
  return !storageError && !writeBlocked;
}

export function getState() { load(); return state; }

export function useLearner() {
  load();
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb); },
    () => snapshot,
  );
}

export function retryPersist() { persist(); emit(); }

/* ---------- dates ---------- */
export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function addActiveSeconds(module: Module, seconds: number, attemptId?: string) {
  if (seconds <= 0) return;
  update((s) => {
    const k = dayKey();
    const day = s.activity[k] ?? { seconds: 0, osce: 0, flashcards: 0, mcq: 0, cases: 0 };
    day.seconds += seconds;
    day[module] += seconds;
    s.activity[k] = day;
    if (attemptId && s.attempts[attemptId] && s.attempts[attemptId].status !== 'completed') s.attempts[attemptId].activeSeconds += seconds;
  });
}

/* ---------- OSCE attempts ---------- */
export function saveSessionSnapshot(session: SessionX) {
  try { window.localStorage.setItem(SESSION_PREFIX + session.id, JSON.stringify(session)); snapshotWarning = null; }
  catch { snapshotWarning = 'This practice transcript could not be saved locally.'; }
  emit();
}

export function readSessionSnapshot(id: string): SessionX | null {
  try {
    const parsed = sessionSchema.safeParse(safeParse(window.localStorage.getItem(SESSION_PREFIX + id)));
    return parsed.success ? parsed.data as SessionX : null;
  } catch { return null; }
}

export function readLegacyResult(id?: string): ResultsX | null {
  try {
    const parsed = resultSchema.safeParse(safeParse(window.localStorage.getItem(LEGACY_RESULT_KEY)));
    return parsed.success && (!id || parsed.data.sessionId === id) ? parsed.data as ResultsX : null;
  } catch { return null; }
}

export function registerAttempt(session: SessionX) {
  saveSessionSnapshot(session);
  update((s) => {
    if (s.attempts[session.id]) return;
    s.attempts[session.id] = {
      id: session.id,
      stationId: session.station.id,
      stationTitle: session.station.title,
      subject: session.station.subject,
      startedAt: session.startedAt,
      status: 'in-progress',
      activeSeconds: 0,
      rubricVersion: session.rubricVersion ?? 'legacy-v1',
    };
  });
}

export function markAttemptLost(id: string) {
  update((s) => { if (s.attempts[id] && s.attempts[id].status === 'in-progress') s.attempts[id].status = 'lost'; });
}

/** Idempotent: a completed attempt keeps its first frozen result. */
export function completeAttempt(result: ResultsX) {
  load();
  if (state.attempts[result.sessionId]?.result) return;
  window.dispatchEvent(new Event('medosce-flush-time'));
  try {
    const old = window.localStorage.getItem(LEGACY_RESULT_KEY);
    if (!old || resultSchema.safeParse(safeParse(old)).success) {
      window.localStorage.setItem(LEGACY_RESULT_KEY, JSON.stringify(result));
    }
  } catch { snapshotWarning = 'The latest feedback copy could not be saved. Export a backup from Settings.'; }
  update((s) => {
    const existing = s.attempts[result.sessionId];
    if (existing?.status === 'completed' && existing.result) return;
    s.attempts[result.sessionId] = {
      id: result.sessionId,
      stationId: result.station.id,
      stationTitle: result.station.title,
      subject: result.station.subject,
      startedAt: existing?.startedAt ?? new Date().toISOString(),
      completedAt: result.completedAt ?? new Date().toISOString(),
      status: 'completed',
      activeSeconds: existing?.activeSeconds ?? 0,
      rubricVersion: result.rubricVersion ?? existing?.rubricVersion ?? 'legacy-v1',
      result,
    };
  });
}

/* ---------- derived metrics ---------- */
export function completedAttempts(s: LearnerState) {
  return Object.values(s.attempts)
    .filter((a) => a.status === 'completed' && a.result)
    .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''));
}

export function totalSeconds(s: LearnerState) {
  return Object.values(s.activity).reduce((t, d) => t + d.seconds, 0);
}

export function streak(s: LearnerState) {
  let count = 0;
  const d = new Date();
  if (!s.activity[dayKey(d)]?.seconds) d.setDate(d.getDate() - 1);
  while (s.activity[dayKey(d)]?.seconds) { count += 1; d.setDate(d.getDate() - 1); }
  return count;
}

export function lastNDays(s: LearnerState, n: number) {
  const out: { key: string; label: string; day: DayActivity }[] = [];
  for (let i = n - 1; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = dayKey(d);
    out.push({ key, label: d.toLocaleDateString(undefined, { weekday: 'short' }), day: s.activity[key] ?? { seconds: 0, osce: 0, flashcards: 0, mcq: 0, cases: 0 } });
  }
  return out;
}

export function formatDuration(sec: number) {
  if (sec < 60) return `${sec}s`;
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h ? `${h}h ${m}m` : `${m}m`;
}

export function exportBackup() {
  const legacy: Record<string, unknown> = {};
  for (let i = 0; i < window.localStorage.length; i += 1) {
    const k = window.localStorage.key(i);
    if (k && (k === LEGACY_RESULT_KEY || k.startsWith(SESSION_PREFIX))) {
      const raw = window.localStorage.getItem(k);
      legacy[k] = safeParse(raw) ?? { preservedUnreadableText: raw };
    }
  }
  return JSON.stringify({ app: 'MedOSCE by Stallions MedNexus', exportedAt: new Date().toISOString(), learner: getState(), preservedLearnerText: writeBlocked ? window.localStorage.getItem(STORE_KEY) : undefined, legacy }, null, 2);
}

export function importBackup(text: string): string | null {
  const parsed = safeParse<{ learner?: LearnerState; legacy?: Record<string, unknown> }>(text);
  const validated = learnerSchema.safeParse(parsed?.learner);
  if (!validated.success) return 'This file does not contain a valid MedOSCE learner record. Nothing was changed.';
  load();
  if (writeBlocked) return 'The current record needs recovery before importing. Export its preserved data first; nothing was overwritten.';
  const legacy = parsed?.legacy;
  if (legacy && (typeof legacy !== 'object' || Array.isArray(legacy))) return 'Invalid transcript backup. Nothing was changed.';
  for (const [key, value] of Object.entries(legacy ?? {})) {
    if (key !== LEGACY_RESULT_KEY && !key.startsWith(SESSION_PREFIX)) return 'The backup contains an unsupported storage key. Nothing was changed.';
    if (!(key === LEGACY_RESULT_KEY ? resultSchema : sessionSchema).safeParse(value).success) return 'The backup contains an invalid transcript. Nothing was changed.';
  }
  const saved = update((s) => {
    const l = validated.data as LearnerState;
    // Existing device records win conflicts; imports only fill missing records.
    for (const key of ['attempts', 'activity', 'flash', 'mcq', 'cases'] as const) {
      Object.assign(s[key], { ...l[key], ...s[key] });
    }
    s.bookmarks = [...new Set([...s.bookmarks, ...l.bookmarks])];
    s.seenNotifications = [...new Set([...s.seenNotifications, ...l.seenNotifications])];
    const sessionIds = new Set(s.mcqSessions.map(item => item.id));
    s.mcqSessions.push(...l.mcqSessions.filter(item => !sessionIds.has(item.id)));
    const planIds = new Set(s.plan.map(item => item.id));
    s.plan.push(...l.plan.filter(item => !planIds.has(item.id)));
  });
  if (!saved) return 'The backup is available in this tab, but storage could not save it. Export a backup and retry saving.';
  try {
    for (const [k, v] of Object.entries(legacy ?? {})) if (!window.localStorage.getItem(k)) window.localStorage.setItem(k, JSON.stringify(v));
  } catch { return 'Backup imported, but some transcripts could not be written.'; }
  return null;
}

export function resetModule(kind: 'flash' | 'mcq' | 'cases' | 'plan' | 'all') {
  update((s) => {
    if (kind === 'flash' || kind === 'all') s.flash = {};
    if (kind === 'mcq' || kind === 'all') { s.mcq = {}; s.mcqSessions = []; s.bookmarks = []; }
    if (kind === 'cases' || kind === 'all') s.cases = {};
    if (kind === 'plan' || kind === 'all') s.plan = [];
    if (kind === 'all') { s.attempts = {}; s.activity = {}; }
  });
}
