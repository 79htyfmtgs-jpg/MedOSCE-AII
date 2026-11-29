import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'wouter';
import { AlertTriangle, ArrowLeft, Check, ChevronDown, ClipboardList, Clock3, Flag, Pause, Play, RefreshCw, RotateCcw, Send, Stethoscope, TimerReset } from 'lucide-react';
import { getGetStationQueryKey, useCompletePracticeSession, useGetStation, useSendPracticeMessage } from '@workspace/api-client-react';
import type { PracticeMessage } from '@workspace/api-client-react';
import { Btn, Chip, Disclaimer, LinkBtn, StationIcon } from '@/components/kit';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { completeAttempt, getState, markAttemptLost, readSessionSnapshot, registerAttempt, saveSessionSnapshot, useLearner } from '@/lib/store';
import { clock, useActiveTimer } from '@/lib/use-active-timer';
import { useStationTimer } from '@/lib/use-station-timer';
import { useStartStation } from '@/lib/use-start-station';
import { STAGES, criteriaFor, type AssessmentAction, type AssessmentCriterion, type SessionX, type StageId, type StationX } from '@/lib/types';

const STAGE_HELP: Record<StageId, string> = {
  introduction: 'Introduce yourself, confirm identity and gain consent before you begin.',
  history: 'Choose structured questions or type your own. Open questions first, then focus.',
  examination: 'Select the examination steps you would perform and explain them to the patient.',
  investigations: 'Choose the investigations you would request for this presentation.',
  interpretation: 'State how you would interpret the results available to you.',
  differential: 'Commit to a reasoned differential diagnosis.',
  diagnosis: 'State your working diagnosis.',
  management: 'Outline management, safety-netting and a shared plan.',
};

/** Display grouping only. Questions are this station's authored actions; nothing is generated. */
const HISTORY_GROUPS: { id: string; label: string; test: RegExp }[] = [
  { id: 'red-flags', label: 'Red flags', test: /red flag|danger|severe|emergenc|collapse|faint|blood|weight loss|night sweat|suicid|unable to speak|confus/i },
  { id: 'allergy', label: 'Allergy history', test: /allerg|reaction to/i },
  { id: 'drug', label: 'Drug history', test: /medic|drug|inhaler|tablet|dose|prescri|treatment|taking/i },
  { id: 'family', label: 'Family history', test: /family|father|mother|sibling|parent|inherit/i },
  { id: 'social', label: 'Social history', test: /smok|alcohol|drink|occupation|workplace|job|home|live|pet|travel|school|exercise|social/i },
  { id: 'pmh', label: 'Past medical history', test: /past|previous|before|history of|admission|hospital|diagnos|condition|operation|surgery/i },
  { id: 'associated', label: 'Associated symptoms', test: /associated|cough|wheez|breath|fever|nausea|vomit|sweat|rash|itch|swell|dizz|palpit|urin|bowel|headache|vision/i },
  { id: 'hpi', label: 'History of presenting illness', test: /when|start|onset|how long|duration|trigger|worse|better|night|timing|pattern|progress|character|radiat|frequen|episode/i },
  { id: 'pc', label: 'Presenting complaint', test: /complaint|brought you|what.*happen|main|concern|tell me|problem/i },
];
const GROUP_ORDER = ['pc', 'hpi', 'associated', 'pmh', 'drug', 'allergy', 'family', 'social', 'red-flags'];

function groupHistory(actions: AssessmentAction[]) {
  const out: Record<string, AssessmentAction[]> = { other: [] };
  GROUP_ORDER.forEach((g) => { out[g] = []; });
  actions.forEach((a) => {
    const g = HISTORY_GROUPS.find((h) => h.test.test(a.label));
    out[g ? g.id : 'other']!.push(a);
  });
  return out;
}

function tierOf(c: AssessmentCriterion, v2: boolean): { label: string; tone: 'danger' | 'primary' | 'gold' | 'muted' } {
  if (!v2) return { label: 'Legacy item', tone: 'muted' };
  if (c.critical) return { label: 'Critical safety', tone: 'danger' };
  if (c.weight >= 3) return { label: 'Essential', tone: 'primary' };
  if (c.weight >= 2) return { label: 'Important', tone: 'gold' };
  return { label: 'Optional', tone: 'muted' };
}

/** Which stage a criterion belongs to, from its genuine linked action or rubric category. */
function stageOfCriterion(c: AssessmentCriterion, actions: AssessmentAction[]): StageId | null {
  const a = actions.find((x) => x.id === c.id);
  if (a && STAGES.some((s) => s.id === a.stage)) return a.stage as StageId;
  if (c.id.startsWith('history-') || c.category === 'history') return 'history';
  if (c.category === 'examination') return 'examination';
  return null;
}

function statusOf(err: unknown): number | undefined {
  const s = (err as { status?: unknown })?.status;
  return typeof s === 'number' ? s : undefined;
}

export default function Practice() {
  const { id = '' } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { state } = useLearner();
  const [session, setSession] = useState<SessionX | null>(() => readSessionSnapshot(id));
  const [stage, setStage] = useState<StageId>('introduction');
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [lost, setLost] = useState(false);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [mode, setMode] = useState<'structured' | 'free'>('structured');
  const inFlight = useRef(false);
  const logRef = useRef<HTMLOListElement>(null);
  const send = useSendPracticeMessage();
  const complete = useCompletePracticeSession();
  const { start, startingId } = useStartStation();

  useEffect(() => { setSession(readSessionSnapshot(id)); setLost(false); setError(''); inFlight.current = false; }, [id]);
  useEffect(() => { if (session && !getState().attempts[session.id]) registerAttempt(session); }, [session]);

  const attempt = state.attempts[id];
  const completed = attempt?.status === 'completed';
  useEffect(() => { if (attempt?.status === 'lost') setLost(true); }, [attempt?.status]);

  const rubric = session?.rubricVersion ?? attempt?.rubricVersion ?? 'legacy-v1';
  const fetched = useGetStation(session?.station.id ?? '', { query: { enabled: Boolean(session?.station.id), queryKey: getGetStationQueryKey(session?.station.id ?? '') } });
  const station: StationX | undefined = useMemo(() => {
    if (!session) return undefined;
    const base = session.station;
    const live = fetched.data as StationX | undefined;
    if (!base.assessment && rubric === 'clinical-v2' && live?.assessment) return { ...base, assessment: live.assessment };
    return base;
  }, [session, fetched.data, rubric]);

  const timer = useStationTimer(id, session?.startedAt ?? '', completed || lost);
  const running = timer.status === 'running';
  const initialSeconds = useMemo(() => getState().attempts[id]?.activeSeconds ?? 0, [id]);
  const { seconds } = useActiveTimer('osce', Boolean(session) && !lost && !completed && running, id, initialSeconds);

  const messages: PracticeMessage[] = useMemo(() => {
    if (!session) return [];
    return session.messages?.length ? session.messages : [{ id: 'opening', role: 'patient', content: session.station.patientOpening, createdAt: session.startedAt }];
  }, [session]);
  const covered = useMemo(() => new Set(session?.coveredChecklistIds ?? []), [session]);
  const usedActions = useMemo(() => new Set(session?.usedActionIds ?? []), [session]);

  useEffect(() => { logRef.current?.lastElementChild?.scrollIntoView({ block: 'nearest' }); }, [messages.length, send.isPending]);

  const allActions = station?.assessment?.actions ?? [];
  const actionsByStage = useMemo(() => {
    const m: Record<string, AssessmentAction[]> = {};
    allActions.forEach((a) => { (m[a.stage] ??= []).push(a); });
    return m;
  }, [allActions]);

  const persist = (next: SessionX) => { saveSessionSnapshot(next); setSession(next); };

  const finish = () => {
    if (!session || complete.isPending) return;
    setConfirmFinish(false);
    complete.mutate({ id: session.id }, {
      onSuccess: (res) => { timer.pause(); completeAttempt(res); setLocation(`/results/${res.sessionId}`); },
      onError: (err) => {
        if (statusOf(err) === 404) { setLost(true); markAttemptLost(session.id); }
        else setError('The station could not be closed yet. Your transcript is saved on this device; try again.');
      },
    });
  };

  const submit = (content: string, actionId?: string) => {
    const text = content.trim();
    if (!session || !text || inFlight.current || send.isPending || complete.isPending || lost || completed || !running) return;
    inFlight.current = true;
    setError('');
    const optimistic: PracticeMessage = { id: `local-${Date.now()}`, role: 'learner', content: text, createdAt: new Date().toISOString() };
    const before = session;
    const prevUsed = [...usedActions];
    const used = actionId ? [...prevUsed, actionId] : prevUsed;
    persist({ ...before, messages: [...messages, optimistic], usedActionIds: used });
    if (!actionId) setDraft('');
    send.mutate({ id: session.id, data: actionId ? { content: text, actionId } : { content: text } }, {
      onSuccess: (r) => {
        inFlight.current = false;
        const cur = readSessionSnapshot(session.id) ?? before;
        persist({ ...cur, messages: [...(cur.messages?.length ? cur.messages : [...messages, optimistic]), r.message], coveredChecklistIds: r.coveredChecklistIds, aiMode: r.aiMode, usedActionIds: used });
      },
      onError: (err) => {
        inFlight.current = false;
        const cur = readSessionSnapshot(session.id) ?? before;
        // Roll back unconfirmed UI state so the action can be retried.
        persist({ ...cur, usedActionIds: prevUsed, messages: (cur.messages ?? []).filter((m) => m.id !== optimistic.id) });
        const st = statusOf(err);
        if (st === 404) { setLost(true); markAttemptLost(session.id); }
        else if (st === 409) { setError('The server reports this station is already closed. Use Finish station to open the frozen results.'); }
        else { setError('No response was confirmed. Try sending again; repeated questions do not earn duplicate checklist credit.'); if (!actionId) setDraft(text); }
      },
    });
  };

  if (!session || !station) {
    return (
      <div className="mx-auto flex min-h-[70dvh] max-w-lg items-center px-4">
        <div className="surface w-full p-8 text-center" data-testid="empty-practice-session">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-secondary text-primary"><TimerReset size={22} /></span>
          <h1 className="mt-4 text-xl font-bold">This station is not open</h1>
          <p className="mt-1 text-sm text-muted-foreground">No saved session with this ID exists on this device. Start a station from the library.</p>
          <div className="mt-5 flex justify-center"><LinkBtn href="/osce" testId="link-return-library"><ArrowLeft size={15} /> Station library</LinkBtn></div>
        </div>
      </div>
    );
  }

  const v2 = rubric === 'clinical-v2' && Boolean(station.assessment);
  const criteria = criteriaFor(station, rubric);
  const durationSec = station.durationMinutes * 60;
  const remaining = durationSec - timer.elapsed;
  const stageIdx = STAGES.findIndex((s) => s.id === stage);
  const stageActions = actionsByStage[stage] ?? [];
  const closed = lost || completed || complete.isPending;
  const blocked = closed || !running || send.isPending;
  const coveredCount = criteria.filter((c) => covered.has(c.id)).length;
  const pct = criteria.length ? Math.round((coveredCount / criteria.length) * 100) : 0;

  // Stage status from real criterion coverage (v2 only); never locked.
  const stageStatus = (s: StageId): 'done' | 'partial' | 'none' | 'unknown' => {
    if (!v2) return 'unknown';
    const list = criteria.filter((c) => stageOfCriterion(c, allActions) === s);
    if (!list.length) return 'unknown';
    const n = list.filter((c) => covered.has(c.id)).length;
    return n === list.length ? 'done' : n ? 'partial' : 'none';
  };

  const timerLabel = timer.status === 'ready' ? 'Ready' : timer.status === 'paused' ? 'Paused' : remaining > 0 ? 'Running' : 'Overtime';
  const blockReason = closed ? 'This attempt is closed.' : timer.status === 'ready' ? 'Start the station timer to begin.' : timer.status === 'paused' ? 'Paused. Resume the timer to continue.' : '';

  const actionButton = (a: AssessmentAction) => {
    const used = usedActions.has(a.id);
    return (
      <button key={a.id} type="button" disabled={used || blocked} onClick={() => submit(a.label, a.id)} data-testid={`button-action-${a.id}`}
        className={`flex w-full items-start gap-2.5 rounded-lg border px-3 py-2.5 text-left text-[13px] leading-5 transition-colors ${used ? 'border-primary/30 bg-secondary text-foreground' : 'border-border bg-card hover:border-primary/40 hover:bg-secondary/40'} disabled:cursor-not-allowed ${!used ? 'disabled:opacity-50' : ''}`}>
        <span className={`mt-0.5 grid size-4 shrink-0 place-items-center rounded border ${used ? 'border-primary bg-primary text-primary-foreground' : 'border-input'}`}>{used && <Check size={10} strokeWidth={3} />}</span>
        <span>{a.label}{used && <span className="sr-only"> (already submitted)</span>}</span>
      </button>
    );
  };

  const history = stage === 'history' ? groupHistory(stageActions) : null;

  const checklist = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">{v2 ? 'Server-confirmed coverage, weighted' : 'Original station checklist'}</span>
        <span className="font-mono text-sm font-semibold text-primary" data-testid="text-checklist-progress">{coveredCount}/{criteria.length}</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Checklist coverage">
        <div className="h-full origin-left rounded-full bg-primary transition-transform duration-500" style={{ transform: `scaleX(${pct / 100})` }} />
      </div>
      <ul className="mt-3 space-y-1.5">
        {criteria.map((c) => {
          const on = covered.has(c.id);
          const tier = tierOf(c, v2);
          return (
            <li key={c.id} className={`rounded-lg border px-2.5 py-2 ${on ? 'border-primary/25 bg-secondary/70' : 'border-border'} ${tier.tone === 'danger' && !on ? 'border-l-2 border-l-destructive/60' : ''}`} data-testid={`checklist-item-${c.id}`}>
              <div className="flex items-start gap-2">
                <span className={`mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border ${on ? 'border-primary bg-primary text-primary-foreground' : 'border-input'}`} aria-label={on ? 'Covered' : 'Not yet covered'} role="img">{on && <Check size={10} strokeWidth={3} />}</span>
                <div className="min-w-0">
                  <p className="text-[13px] font-medium leading-5">{c.label}</p>
                  {c.hint && c.hint !== c.label && <p className="text-[11px] leading-4 text-muted-foreground">{c.hint}</p>}
                  <div className="mt-1 flex flex-wrap gap-1"><Chip tone={tier.tone}>{tier.label}</Chip>{v2 && <Chip>weight {c.weight}</Chip>}<Chip>{c.category}</Chip></div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );

  return (
    <div className="mx-auto max-w-[1440px] px-3 py-4 md:px-6">
      {/* Sticky command bar: identity, persistent timer, controls */}
      <header className="sticky top-14 z-20 -mx-3 border-b border-border bg-background/95 px-3 py-2.5 backdrop-blur md:top-16 md:-mx-6 md:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground"><StationIcon name={station.icon} size={17} /></span>
            <div className="min-w-0">
              <p className="truncate text-[10px] font-semibold uppercase tracking-[0.12em] text-[hsl(var(--gold))]">{station.subject} · {station.level} · {v2 ? 'Clinical rubric v2' : 'Legacy rubric'}</p>
              <h1 className="truncate text-base font-bold tracking-tight md:text-lg" data-testid="text-practice-station-title">{station.title}</h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <div className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 ${timer.status === 'running' && remaining < 60 ? 'border-destructive/40 bg-destructive/5 text-destructive' : timer.status === 'paused' ? 'border-[hsl(var(--warning)/.5)] bg-warning-soft' : 'border-border bg-card'}`} data-testid="status-practice-timer" aria-live="off">
              <Clock3 size={14} />
              <span className="font-mono text-sm font-semibold tabular-nums">{remaining >= 0 ? clock(remaining) : `+${clock(-remaining)}`}</span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground" data-testid="text-timer-status">{timerLabel}</span>
            </div>
            <button type="button" onClick={() => document.getElementById('patient-encounter')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className="rounded-lg border border-border px-3 py-2 text-xs font-semibold text-primary xl:hidden" data-testid="button-jump-patient">Patient</button>
            {!closed && timer.status === 'ready' && <Btn onClick={timer.start} data-testid="button-timer-start"><Play size={14} /> Start</Btn>}
            {!closed && timer.status === 'running' && <Btn variant="secondary" onClick={timer.pause} disabled={send.isPending} data-testid="button-timer-pause"><Pause size={14} /> Pause</Btn>}
            {!closed && timer.status === 'paused' && <Btn onClick={timer.resume} data-testid="button-timer-resume"><Play size={14} /> Resume</Btn>}
            {!completed && <Btn variant="ghost" onClick={() => setConfirmReset(true)} disabled={startingId !== null || send.isPending || complete.isPending} data-testid="button-timer-reset"><RotateCcw size={14} /> <span className="hidden sm:inline">Fresh attempt</span></Btn>}
            {!closed && <Btn variant="secondary" onClick={() => setConfirmFinish(true)} disabled={send.isPending} data-testid="button-finish-practice"><Flag size={14} /> Finish</Btn>}
            {complete.isPending && <Chip tone="primary">Scoring</Chip>}
          </div>
        </div>
      </header>

      {completed && (
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-primary/25 bg-secondary px-4 py-2.5 text-sm" data-testid="status-practice-completed">
          <Check size={16} className="text-primary" /> This attempt is completed and its score is frozen.
          <LinkBtn href={`/results/${id}`} variant="secondary">View feedback</LinkBtn>
        </div>
      )}
      {lost && !completed && (
        <div role="alert" className="mt-3 rounded-xl border border-[hsl(var(--warning)/.5)] bg-warning-soft px-4 py-3 text-sm" data-testid="status-session-lost">
          <p className="flex items-center gap-2 font-semibold"><AlertTriangle size={16} className="text-warning" /> The server no longer has this session.</p>
          <p className="mt-1 text-muted-foreground">Practice sessions live in server memory and were likely cleared by a restart. Your transcript below is preserved on this device, but this attempt cannot be resumed or scored.</p>
          <Btn className="mt-2" onClick={() => start(station.id)} disabled={startingId !== null} data-testid="button-restart-lost"><RefreshCw size={14} className={startingId ? 'animate-spin' : ''} /> Start a fresh attempt</Btn>
        </div>
      )}
      {timer.error && <div role="alert" className="mt-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-2.5 text-sm text-destructive" data-testid="error-station-timer">{timer.error}</div>}
      {error && <div role="alert" className="mt-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-2.5 text-sm text-destructive" data-testid="error-practice">{error}</div>}
      {!closed && timer.status !== 'running' && (
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card px-4 py-2.5 text-sm" data-testid="status-timer-gate">
          <TimerReset size={16} className="text-primary" /><span className="flex-1">{blockReason} Actions are disabled until the clock runs.</span>
          <Btn onClick={timer.status === 'ready' ? timer.start : timer.resume}><Play size={14} /> {timer.status === 'ready' ? 'Start station' : 'Resume'}</Btn>
        </div>
      )}

      {/* Stepper: wraps, never clips; all stages revisitable */}
      <nav aria-label="Station stages" className="mt-3">
        <ol className="grid grid-cols-2 gap-1 sm:grid-cols-4 xl:grid-cols-8">
          {STAGES.map((s, i) => {
            const st = stageStatus(s.id);
            const cur = stage === s.id;
            const label = st === 'done' ? 'completed' : st === 'partial' ? 'in progress' : st === 'none' ? 'not started' : 'coverage not tracked';
            return (
              <li key={s.id} className="min-w-0">
                <button type="button" onClick={() => setStage(s.id)} aria-current={cur ? 'step' : undefined} aria-label={`Step ${i + 1}, ${s.label}, ${label}`} data-testid={`tab-stage-${s.id}`}
                  className={`flex w-full min-w-0 items-center gap-1.5 rounded-lg px-2 py-2 text-[11px] font-semibold transition-colors md:text-xs ${cur ? 'bg-primary text-primary-foreground' : st === 'done' ? 'bg-secondary text-secondary-foreground ring-1 ring-primary/25' : 'bg-card text-muted-foreground ring-1 ring-border hover:text-foreground'}`}>
                  <span className={`grid size-5 shrink-0 place-items-center rounded-full text-[10px] ${cur ? 'bg-primary-foreground/20' : st === 'done' ? 'bg-primary text-primary-foreground' : st === 'partial' ? 'bg-gold-soft text-foreground' : 'bg-muted'}`}>{st === 'done' ? <Check size={11} /> : i + 1}</span>
                  <span className="min-w-0 break-words">{s.label}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="mt-3 grid gap-3 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_300px]">
        {/* Workspace */}
        <section className="surface flex min-h-0 min-w-0 flex-col p-4 xl:max-h-[calc(100dvh-230px)]" aria-labelledby="stage-title">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="eyebrow">Step {stageIdx + 1} of {STAGES.length}</p>
              <h2 id="stage-title" className="mt-0.5 text-base font-bold">{STAGES[stageIdx]!.label}</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">{STAGE_HELP[stage]}</p>
            </div>
            {stage === 'history' && v2 && (
              <div role="group" aria-label="Interaction mode" className="flex shrink-0 rounded-lg bg-muted p-0.5 text-[11px] font-semibold">
                {(['structured', 'free'] as const).map((m) => (
                  <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} data-testid={`toggle-mode-${m}`} className={`rounded-md px-2 py-1 ${mode === m ? 'bg-card text-primary shadow-sm' : 'text-muted-foreground'}`}>{m === 'structured' ? 'Structured' : 'Free text'}</button>
                ))}
              </div>
            )}
          </div>
          <div className="mt-3 min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
            {stage === 'introduction' && (
              <div className="rounded-lg bg-muted/60 p-3 text-sm leading-6">
                <p className="text-xs font-semibold">Candidate instructions</p>
                <p className="mt-0.5 text-muted-foreground">{station.brief}</p>
              </div>
            )}
            {!v2 ? (
              <p className="rounded-lg bg-muted/60 p-3 text-sm text-muted-foreground">This attempt uses the original legacy rubric, scored from your typed conversation. Structured actions are available on new attempts.</p>
            ) : history ? (
              mode === 'free' ? <p className="rounded-lg bg-muted/60 p-3 text-sm text-muted-foreground">Free-text mode: use the entry box in the patient panel. Typed questions are matched against this station's authored history.</p> : (
                [...GROUP_ORDER, 'other'].map((g) => {
                  const list = history[g] ?? [];
                  if (g === 'other' && !list.length) return null;
                  const label = g === 'other' ? 'Other authored questions' : HISTORY_GROUPS.find((h) => h.id === g)!.label;
                  const used = list.filter((a) => usedActions.has(a.id)).length;
                  return (
                    <details key={g} open={g === [...GROUP_ORDER, 'other'].find((key) => (history[key]?.length ?? 0) > 0) && used < list.length} className="group rounded-lg border border-border" data-testid={`group-history-${g}`}>
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-xs font-semibold">
                        <span>{label}</span>
                        <span className="flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">{list.length ? `${used}/${list.length}` : 'none authored'}<ChevronDown size={13} className="transition-transform group-open:rotate-180" /></span>
                      </summary>
                      <div className="space-y-1.5 px-2 pb-2">
                        {list.length ? list.map(actionButton) : <p className="px-1 text-[11px] text-muted-foreground">This station has no authored structured question here. Ask in free text if clinically relevant; the patient only answers from the authored scenario.</p>}
                      </div>
                    </details>
                  );
                })
              )
            ) : stageActions.length ? stageActions.map(actionButton)
              : <p className="text-sm text-muted-foreground">No structured choices for this step. Use the entry box in the patient panel.</p>}
          </div>
          <div className="mt-3 flex justify-between border-t border-border pt-3">
            <Btn variant="ghost" disabled={stageIdx === 0} onClick={() => setStage(STAGES[stageIdx - 1]!.id)}>Previous</Btn>
            <Btn variant="secondary" disabled={stageIdx === STAGES.length - 1} onClick={() => setStage(STAGES[stageIdx + 1]!.id)} data-testid="button-next-stage">Next step</Btn>
          </div>
        </section>

        {/* Patient interaction */}
        <section id="patient-encounter" className="surface flex min-h-[360px] min-w-0 scroll-mt-64 flex-col max-xl:max-h-[560px] xl:max-h-[calc(100dvh-230px)]" aria-label="Encounter transcript">
          <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
            <h2 className="flex items-center gap-2 text-sm font-semibold"><ClipboardList size={15} className="text-primary" /> Patient encounter</h2>
            <span className="text-[11px] text-muted-foreground">{messages.length} entries</span>
          </div>
          <ol ref={logRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-1" data-testid="conversation-message-list" aria-live="polite">
            {messages.map((m) => (
              <li key={m.id} className="grid grid-cols-[64px_1fr] gap-2 border-b border-border/70 py-2.5 last:border-0" data-testid={`message-${m.id}`}>
                <span className={`pt-0.5 text-[10px] font-bold uppercase tracking-[0.12em] ${m.role === 'patient' ? 'text-primary' : 'text-[hsl(var(--gold))]'}`}>{m.role === 'patient' ? 'Patient' : 'Candidate'}</span>
                <p className={`text-[13px] leading-5 ${m.role === 'learner' ? 'text-muted-foreground' : ''}`}>{m.content}</p>
              </li>
            ))}
            {send.isPending && <li className="py-2.5 text-xs text-muted-foreground" data-testid="status-patient-thinking">Patient is responding</li>}
          </ol>
          <form className="border-t border-border p-3" onSubmit={(e) => { e.preventDefault(); submit(draft); }}>
            <label htmlFor="free-entry" className="text-[11px] font-semibold text-muted-foreground">Ask or state in your own words</label>
            <div className="mt-1.5 flex gap-2">
              <textarea id="free-entry" value={draft} onChange={(e) => setDraft(e.target.value)} disabled={closed}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(draft); } }}
                rows={2} maxLength={1000} placeholder={blockReason || 'For example: Can you tell me more about that?'} data-testid="input-patient-question"
                className="flex-1 resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary/50 disabled:opacity-60" />
              <Btn type="submit" disabled={!draft.trim() || blocked} aria-label="Send" data-testid="button-send-patient-question"><Send size={15} /></Btn>
            </div>
            {v2 && <p className="mt-1.5 text-[11px] leading-4 text-muted-foreground">Typed history uses local phrase matching. For examination, reasoning and management credit, select a structured decision.</p>}
          </form>
        </section>

        {/* Checklist: details on tablet/mobile, sticky panel on desktop */}
        <aside aria-label="Examiner checklist" className="lg:max-h-[calc(100dvh-230px)]">
          <details className="surface group p-3 xl:hidden" data-testid="details-checklist-mobile">
            <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold">Clinical checklist <span className="flex items-center gap-1.5 font-mono text-xs text-primary">{coveredCount}/{criteria.length}<ChevronDown size={14} className="transition-transform group-open:rotate-180" /></span></summary>
            <div className="mt-3">{checklist}</div>
          </details>
          <section className="surface hidden h-full flex-col overflow-hidden p-3 xl:flex">
            <h2 className="text-sm font-semibold">Clinical checklist</h2>
            <div className="mt-1 min-h-0 flex-1 overflow-y-auto pr-1">{checklist}</div>
            <div className="mt-2 border-t border-border pt-2 text-[11px] text-muted-foreground">
              <p className="flex items-center gap-1.5 font-semibold text-foreground"><Stethoscope size={13} className="text-primary" /> Active study time {clock(seconds)}</p>
              <p className="mt-0.5">Station length {station.durationMinutes} min. Countdown stops while paused.</p>
            </div>
          </section>
        </aside>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <Link href="/osce" className="inline-flex items-center gap-1 text-xs font-semibold text-primary"><ArrowLeft size={13} /> Back to library</Link>
        <div className="max-w-xl"><Disclaimer /></div>
      </div>

      <AlertDialog open={confirmFinish} onOpenChange={setConfirmFinish}>
        <AlertDialogContent data-testid="dialog-confirm-finish">
          <AlertDialogHeader>
            <AlertDialogTitle>Finish and submit for scoring?</AlertDialogTitle>
            <AlertDialogDescription>{coveredCount} of {criteria.length} checklist items are confirmed so far. Once submitted the score is frozen and this attempt cannot be continued.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-finish">Keep working</AlertDialogCancel>
            <AlertDialogAction onClick={finish} disabled={complete.isPending || send.isPending} data-testid="button-confirm-finish">Submit for scoring</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmReset} onOpenChange={setConfirmReset}>
        <AlertDialogContent data-testid="dialog-confirm-reset">
          <AlertDialogHeader>
            <AlertDialogTitle>Start a fresh attempt?</AlertDialogTitle>
            <AlertDialogDescription>Reset opens a new attempt of this station with a new timer. This attempt and its transcript stay untouched on this device; it is not scored unless you return and finish it.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => { setConfirmReset(false); start(station.id); }} disabled={startingId !== null} data-testid="button-confirm-reset">Start fresh attempt</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
