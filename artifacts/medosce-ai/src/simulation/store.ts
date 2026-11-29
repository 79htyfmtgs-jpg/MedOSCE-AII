import { useSyncExternalStore } from 'react';
import { z } from 'zod';
import { getSimCase } from './cases';
import { administerMedication, advanceSimulation, createSimulation, finishSimulation, performAction, recordDiagnosis } from './engine';
import type { SimAttempt } from './types';
import { patientReply, validPlan } from './patient';
import type { AssistantPlan } from '@workspace/api-client-react';

export const SIM_STORAGE_KEY = 'medosce-clinical-simulator-v1';
const vitalsSchema = z.object({ hr: z.number().finite(), sbp: z.number().finite(), dbp: z.number().finite(), rr: z.number().finite(), spo2: z.number().min(0).max(100), temperature: z.number().finite() });
const domainSchema = z.enum(['history','examination','investigation','interpretation','diagnosis','treatment','procedure','safety']);
const attemptSchema = z.object({
  id: z.string(), caseId: z.string(), caseVersion: z.string(), rubricVersion: z.literal('clinsim-v1'), startedAt: z.string().datetime(),
  elapsed: z.number().int().min(0).max(1200), running: z.boolean(), lastTick: z.number().finite(),
  covered: z.array(z.string()), performed: z.array(z.string()), differentials: z.array(z.string()),
  penalties: z.array(z.object({ key: z.string(), label: z.string(), domain: domainSchema, points: z.number().nonnegative(), critical: z.boolean() })),
  treatmentAt: z.number().nonnegative().optional(), provisional: z.string().optional(), finalDiagnosis: z.string().optional(),
  events: z.array(z.object({ id: z.number(), at: z.number(), label: z.string(), response: z.string(), kind: z.enum(['action','medication','diagnosis','system']), correct: z.boolean(), actionId: z.string().optional() })),
  readings: z.array(z.object({ at: z.number(), vitals: vitalsSchema })),
  conversation: z.array(z.object({
    id: z.string(), at: z.number().nonnegative(), input: z.string().min(1).max(1200), response: z.string().max(5000),
    factIds: z.array(z.string()).max(4), actionIds: z.array(z.string()).max(4),
    style: z.enum(['brief','warm','concerned']), source: z.enum(['model','deterministic']), mode: z.enum(['text','voice']),
  })).max(200).optional(),
  result: z.object({
    score: z.number().min(0).max(100), passed: z.boolean(), outcome: z.string(), completedAt: z.string().datetime(),
    caseVersion: z.string(), rubricVersion: z.literal('clinsim-v1'),
    domains: z.array(z.object({ domain: domainSchema, label: z.string(), score: z.number().nonnegative(), max: z.number().positive() })),
    completed: z.array(z.string()), missed: z.array(z.string()), criticalErrors: z.array(z.string()), recommendations: z.array(z.string()),
    reasoning: z.string(), initialVitals: vitalsSchema, finalVitals: vitalsSchema,
  }).optional(),
});
const storageSchema = z.object({ version: z.literal(1), attempts: z.record(z.string(), attemptSchema) });
export type SimulationStore = { version: 1; attempts: Record<string, SimAttempt> };
const empty = (): SimulationStore => ({ version: 1, attempts: {} });
let state = empty();
let rawText: string | null = null;
let blocked = false;
let warning = '';
const listeners = new Set<() => void>();
function notify() { listeners.forEach(l => l()); }
function load() {
  try {
    rawText = window.localStorage.getItem(SIM_STORAGE_KEY);
    if (!rawText) { state = empty(); blocked = false; warning = ''; return; }
    const parsed = storageSchema.safeParse(JSON.parse(rawText));
    if (!parsed.success) throw new Error('Unrecognised simulator record');
    state = parsed.data;
    blocked = false; warning = '';
  } catch {
    blocked = true; warning = 'Simulator progress could not be read safely. Existing data has not been overwritten. Export a backup before clearing or repairing device storage.';
  }
}
if (typeof window !== 'undefined') {
  load();
  window.addEventListener('storage', e => { if (e.key === SIM_STORAGE_KEY || e.key === null) { load(); notify(); } });
}
export function getSimState() { return state; }
export function useSimulations() {
  const value = useSyncExternalStore(cb => { listeners.add(cb); return () => { listeners.delete(cb); }; }, () => state, () => state);
  return { state: value, warning };
}
function commit(next: SimulationStore) {
  if (blocked) throw new Error(warning);
  const current = window.localStorage.getItem(SIM_STORAGE_KEY);
  if (current !== rawText) { load(); notify(); throw new Error('Simulator progress changed in another tab. Review the refreshed attempt before continuing.'); }
  const validated = storageSchema.parse(next);
  const json = JSON.stringify(validated);
  // Publish only after persistence succeeds. A storage failure never falsely
  // reports an action as saved or a case as completed.
  try { window.localStorage.setItem(SIM_STORAGE_KEY, json); }
  catch { throw new Error('Simulator progress could not be saved. Free device storage or export a backup; this action was not committed.'); }
  state = validated; rawText = json; warning = ''; notify();
}
function scenarioFor(a: SimAttempt) {
  const c = getSimCase(a.caseId);
  if (!c || c.version !== a.caseVersion) throw new Error('This attempt uses an older scenario version. Its saved debrief is preserved; start a new attempt to use the current case.');
  return c;
}
function synchronise(a: SimAttempt, now: number) {
  if (!a.running || a.result) return a;
  const seconds = Math.max(0, Math.floor((now - a.lastTick) / 1000));
  if (!seconds) return a;
  return { ...advanceSimulation(scenarioFor(a), a, seconds, new Date(now).toISOString()), lastTick: a.lastTick + seconds * 1000 };
}
export function newSimulation(caseId: string, now = Date.now()) {
  const c = getSimCase(caseId);
  if (!c) throw new Error('Simulation case not found.');
  const a = createSimulation(c, crypto.randomUUID(), now);
  commit({ ...state, attempts: { ...state.attempts, [a.id]: a } });
  return a;
}
function mutate(id: string, fn: (a: SimAttempt) => SimAttempt, now = Date.now()) {
  const current = state.attempts[id];
  if (!current) throw new Error('Saved simulation not found on this device.');
  if (current.result) return current;
  const a = fn(synchronise(current, now));
  if (a === current) return a;
  commit({ ...state, attempts: { ...state.attempts, [id]: a } });
  return state.attempts[id]!;
}
export function setSimulationRunning(id: string, running: boolean, now = Date.now()) {
  return mutate(id, a => a.result ? a : ({ ...a, running, lastTick: now }), now);
}
export const tickSimulation = (id: string, now = Date.now()) => mutate(id, a => a, now);
export const actSimulation = (id: string, actionId: string) => mutate(id, a => performAction(scenarioFor(a), a, actionId));
export const medicateSimulation = (id: string, med: string, dose: string, route: string, frequency: string) => mutate(id, a => administerMedication(scenarioFor(a), a, med, dose, route, frequency));
export const diagnoseSimulation = (id: string, value: string, kind: 'provisional' | 'differential' | 'final') => mutate(id, a => recordDiagnosis(scenarioFor(a), a, value, kind));
export const waitSimulation = (id: string, seconds = 30) => mutate(id, a => a.running ? advanceSimulation(scenarioFor(a), a, seconds, new Date().toISOString()) : a);
export const finishSavedSimulation = (id: string, now = Date.now()) => mutate(id, a => finishSimulation(scenarioFor(a), a, new Date(now).toISOString()), now);

/** Questions use the SAME engine transition as ASK buttons. Plans contain no
 * facts or action IDs. Recompute the answer in the atomic storage mutation. */
export function recordPatientTurn(id: string, turnId: string, input: string, plan: AssistantPlan, mode: 'text' | 'voice') {
  return mutate(id, a => {
    if (!a.running || a.result) throw new Error('Resume an active encounter before submitting a patient question.');
    const c = scenarioFor(a);
    if (!input.trim() || input.length > 1200 || !validPlan(plan)) throw new Error('Invalid patient question or response plan.');
    const conversation = a.conversation ?? [];
    if (conversation.some(t=>t.id === turnId)) return a;
    if (conversation.length >= 200) throw new Error('This encounter has reached its 200-turn limit. Finish and review it, or start a new encounter.');
    const reply = patientReply(c, input, conversation, plan.style);
    let next = a;
    for (const action of reply.actionIds) next = performAction(c, next, action);
    return { ...next, conversation: [...conversation, { id: turnId, at: a.elapsed, input: input.trim(),
      response: reply.response, factIds: reply.facts.map(f=>f.id), actionIds: reply.actionIds,
      style: plan.style, source: plan.source, mode }] };
  });
}

export function simulationSummary(s = state) {
  const attempts = Object.values(s.attempts);
  const done = attempts.filter(a => a.result);
  const domains: Record<string, { score: number; max: number }> = {};
  const specialties: Record<string, { attempts: number; score: number; passed: number }> = {};
  done.forEach(a => {
    a.result!.domains.forEach(d => { const row = domains[d.label] ??= { score: 0, max: 0 }; row.score += d.score; row.max += d.max; });
    const specialty = getSimCase(a.caseId)?.specialty ?? 'Archived case';
    const row = specialties[specialty] ??= { attempts: 0, score: 0, passed: 0 };
    row.attempts++; row.score += a.result!.score; row.passed += Number(a.result!.passed);
  });
  const days = [...new Set(done.map(a => a.result!.completedAt.slice(0,10)))].sort().reverse();
  let streak = 0;
  const today = new Date(); today.setUTCHours(0,0,0,0);
  for (let d = days.includes(today.toISOString().slice(0,10)) ? 0 : 1; ; d++) {
    const date = new Date(today.getTime() - d * 86400000).toISOString().slice(0,10);
    if (!days.includes(date)) break;
    streak++;
  }
  return { completed: done.length, average: done.length ? Math.round(done.reduce((s,a) => s+a.result!.score,0)/done.length) : 0, passRate: done.length ? Math.round(done.filter(a=>a.result!.passed).length/done.length*100) : 0, seconds: attempts.reduce((s,a)=>s+a.elapsed,0), streak, specialties, weakAreas: Object.entries(domains).filter(([,v])=>v.max && v.score/v.max<0.7).map(([label])=>label), history: done.sort((a,b)=>b.result!.completedAt.localeCompare(a.result!.completedAt)) };
}

export function downloadSimulationBackup() {
  downloadText('medosce-simulator-backup.json', rawText ?? JSON.stringify(state), 'application/json');
}
export function downloadText(name: string, text: string, mime = 'text/plain;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = name;
  document.body.appendChild(anchor); anchor.click(); anchor.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function encounterReport(a: SimAttempt) {
  const r = a.result;
  const formatVitals = (v: SimAttempt['readings'][number]['vitals']) =>
    `HR ${v.hr} bpm; BP ${v.sbp}/${v.dbp} mmHg; RR ${v.rr}/min; SpO2 ${v.spo2}%; temperature ${v.temperature.toFixed(1)} C`;
  return [
    'MedOSCE by Stallions MedNexus — FICTIONAL EDUCATIONAL SIMULATION',
    `Case: ${a.caseId} | Case version: ${a.caseVersion} | Rubric: ${a.rubricVersion}`, `Attempt: ${a.id}`, `Elapsed: ${a.elapsed}s`,
    r ? `Overall: ${r.score}/100 | ${r.passed ? 'PASS' : 'NOT PASSED'}\nOutcome: ${r.outcome}` : 'Attempt not completed.',
    ...(r ? [`Initial observations: ${formatVitals(r.initialVitals)}`, `Final observations: ${formatVitals(r.finalVitals)}`, 'Domain scores', ...r.domains.map(d=>`${d.label}: ${d.score}/${d.max}`), 'Completed actions', ...r.completed, 'Missed actions', ...r.missed, 'Critical safety errors', ...r.criticalErrors, 'Clinical reasoning', r.reasoning, 'Recommended learning', ...r.recommendations] : []),
    'Encounter timeline', ...a.events.map(e=>`[${e.at}s] ${e.correct?'RECORDED':'REVIEW'} ${e.label}\n${e.response}`),
    ...(a.conversation?.length ? ['Patient conversation (fictional, device-local)', ...a.conversation.map(t=>`[${t.at}s; ${t.mode}; ${t.source}] Student: ${t.input}\nPatient: ${t.response}`)] : []),
    'Educational only. Simplified deterministic trajectories are not predictions of real patient responses. Not for real-patient treatment. Requires qualified clinical and local-guideline review.',
  ].join('\n');
}
export function progressReport() {
  const s = simulationSummary();
  return [
    'MedOSCE — clinical simulator progress (separate from OSCE rubric scores)', `Exported: ${new Date().toISOString()}`,
    `Completed: ${s.completed}; Average: ${s.average}%; Pass rate: ${s.passRate}%; simulated elapsed seconds: ${s.seconds}; UTC completion streak: ${s.streak}`,
    'Specialty performance', ...Object.entries(s.specialties).map(([k,v])=>`${k}: ${v.attempts} completed, mean ${Math.round(v.score/v.attempts)}%, ${v.passed} passed`),
    'Focus areas', ...s.weakAreas, 'History', ...s.history.map(a=>`${a.result!.completedAt} | ${a.caseId} ${a.caseVersion} | ${a.result!.score}% | ${a.result!.passed?'PASS':'NOT PASSED'}`),
    'Device-local guest records. Not an official clinical assessment.',
  ].join('\n');
}
