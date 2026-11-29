import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'wouter';
import { AlertTriangle, ArrowLeft, Check, ClipboardList, Clock3, Flag, RefreshCw, Send, Stethoscope, TimerReset } from 'lucide-react';
import { getGetStationQueryKey, useCompletePracticeSession, useGetStation, useSendPracticeMessage } from '@workspace/api-client-react';
import type { PracticeMessage } from '@workspace/api-client-react';
import { Btn, Chip, Disclaimer, LinkBtn, StationIcon } from '@/components/kit';
import { completeAttempt, getState, markAttemptLost, readSessionSnapshot, registerAttempt, saveSessionSnapshot, useLearner } from '@/lib/store';
import { clock, useActiveTimer } from '@/lib/use-active-timer';
import { useStartStation } from '@/lib/use-start-station';
import { STAGES, criteriaFor, type AssessmentAction, type ResultsX, type SessionX, type StageId, type StationX } from '@/lib/types';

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
  const [wallElapsed, setWallElapsed] = useState(0);
  const logRef = useRef<HTMLOListElement>(null);
  const send = useSendPracticeMessage();
  const complete = useCompletePracticeSession();
  const { start, startingId } = useStartStation();

  useEffect(() => { setSession(readSessionSnapshot(id)); setLost(false); setError(''); }, [id]);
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

  const initialSeconds = useMemo(() => getState().attempts[id]?.activeSeconds ?? 0, [id]);
  const { seconds } = useActiveTimer('osce', Boolean(session) && !completed && !lost, id, initialSeconds);
  useEffect(() => {
    if (!session) return;
    const started = new Date(session.startedAt).getTime();
    const tick = () => setWallElapsed(Math.max(0, Math.floor(((attempt?.completedAt ? new Date(attempt.completedAt).getTime() : Date.now()) - started) / 1000)));
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [session?.id, session?.startedAt, attempt?.completedAt]);

  const messages: PracticeMessage[] = useMemo(() => {
    if (!session) return [];
    return session.messages?.length ? session.messages : [{ id: 'opening', role: 'patient', content: session.station.patientOpening, createdAt: session.startedAt }];
  }, [session]);
  const covered = session?.coveredChecklistIds ?? [];
  const usedActions = useMemo(() => new Set((session as (SessionX & { usedActionIds?: string[] }) | null)?.usedActionIds ?? []), [session]);

  useEffect(() => { logRef.current?.lastElementChild?.scrollIntoView({ block: 'nearest' }); }, [messages.length]);

  const actionsByStage = useMemo(() => {
    const m: Record<string, AssessmentAction[]> = {};
    (station?.assessment?.actions ?? []).forEach((a) => { (m[a.stage] ??= []).push(a); });
    Object.values(m).forEach((list) => list.sort((a, b) => a.label.localeCompare(b.label)));
    return m;
  }, [station]);

  const persist = (next: SessionX) => { saveSessionSnapshot(next); setSession(next); };

  const finish = () => {
    if (!session || complete.isPending) return;
    setConfirmFinish(false);
    complete.mutate({ id: session.id }, {
      onSuccess: (res) => { completeAttempt(res as ResultsX); setLocation(`/results/${res.sessionId}`); },
      onError: (err) => {
        if (statusOf(err) === 404) { setLost(true); markAttemptLost(session.id); }
        else setError('The station could not be closed yet. Your transcript is saved on this device; try again.');
      },
    });
  };

  const submit = (content: string, actionId?: string) => {
    const text = content.trim();
    if (!session || !text || send.isPending || complete.isPending || lost || completed) return;
    setError('');
    const optimistic: PracticeMessage = { id: `local-${Date.now()}`, role: 'learner', content: text, createdAt: new Date().toISOString() };
    const before = session;
    const used = actionId ? [...usedActions, actionId] : [...usedActions];
    persist({ ...before, messages: [...messages, optimistic], usedActionIds: used } as SessionX);
    if (!actionId) setDraft('');
    send.mutate({ id: session.id, data: actionId ? { content: text, actionId } : { content: text } }, {
      onSuccess: (r) => {
        const cur = readSessionSnapshot(session.id) ?? before;
        persist({ ...cur, messages: [...(cur.messages?.length ? cur.messages : [...messages, optimistic]), r.message], coveredChecklistIds: r.coveredChecklistIds, aiMode: r.aiMode, usedActionIds: used } as SessionX);
      },
      onError: (err) => {
        const st = statusOf(err);
        if (st === 404) { setLost(true); markAttemptLost(session.id); }
        else if (st === 409) { setError('This station has already been completed on the server. Opening your frozen results.'); finish(); }
        else { setError('The patient response did not arrive. Your entry is kept in the transcript; send it again if needed.'); if (!actionId) setDraft(text); }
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

  const criteria = criteriaFor(station, rubric);
  const durationSec = station.durationMinutes * 60;
  const remaining = Math.max(0, durationSec - wallElapsed);
  const stageIdx = STAGES.findIndex((s) => s.id === stage);
  const stageActions = actionsByStage[stage] ?? [];
  const v2 = rubric === 'clinical-v2' && Boolean(station.assessment);
  const locked = lost || completed || complete.isPending;

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-5 md:px-8 md:py-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-primary text-primary-foreground"><StationIcon name={station.icon} /></span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[hsl(var(--gold))]">{station.subject} · {station.level}</p>
            <h1 className="text-xl font-bold tracking-tight md:text-2xl" data-testid="text-practice-station-title">{station.title}</h1>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Chip tone={v2 ? 'primary' : 'muted'}>{v2 ? 'Clinical rubric v2' : 'Legacy rubric'}</Chip>
          <div className={`flex items-center gap-2 rounded-xl border px-3 py-2 ${remaining < 60 ? 'border-destructive/40 bg-destructive/5 text-destructive' : 'border-border bg-card'}`} data-testid="status-practice-timer" aria-live="off">
            <Clock3 size={15} />
            <span className="font-mono text-sm font-semibold tabular-nums">{remaining >= 0 ? clock(remaining) : `+${clock(-remaining)}`}</span>
            <span className="hidden text-[11px] text-muted-foreground sm:inline">{remaining > 0 ? 'remaining' : 'time elapsed'}</span>
          </div>
          {!locked && (confirmFinish ? (
            <span className="flex items-center gap-2"><Btn onClick={finish} disabled={complete.isPending || send.isPending} data-testid="button-confirm-finish">{complete.isPending ? 'Scoring' : 'Submit for scoring'}</Btn><Btn variant="ghost" onClick={() => setConfirmFinish(false)}>Cancel</Btn></span>
          ) : <Btn variant="secondary" onClick={() => setConfirmFinish(true)} data-testid="button-finish-practice"><Flag size={15} /> Finish station</Btn>)}
        </div>
      </header>

      {completed && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-primary/25 bg-secondary px-4 py-3 text-sm" data-testid="status-practice-completed">
          <Check size={16} className="text-primary" /> This attempt is completed and its score is frozen.
          <LinkBtn href={`/results/${id}`} variant="secondary">View feedback</LinkBtn>
        </div>
      )}
      {lost && !completed && (
        <div role="alert" className="mt-4 rounded-xl border border-[hsl(var(--warning)/.5)] bg-warning-soft px-4 py-3 text-sm" data-testid="status-session-lost">
          <p className="flex items-center gap-2 font-semibold"><AlertTriangle size={16} className="text-warning" /> The server no longer has this session.</p>
          <p className="mt-1 text-muted-foreground">Practice sessions live in server memory and were likely cleared by a restart. Your transcript below is preserved on this device, but this attempt cannot be resumed or scored. You can start a fresh attempt of the same station.</p>
          <Btn className="mt-3" onClick={() => start(station.id)} disabled={startingId !== null} data-testid="button-restart-lost">{startingId ? <RefreshCw size={14} className="animate-spin" /> : <RefreshCw size={14} />} Start a fresh attempt</Btn>
        </div>
      )}
      {error && <div role="alert" className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive" data-testid="error-practice">{error}</div>}

      <nav aria-label="Station stages" className="mt-5 overflow-x-auto">
        <ol className="flex min-w-max gap-1.5">
          {STAGES.map((s, i) => {
            const count = (actionsByStage[s.id] ?? []).filter((a) => usedActions.has(a.id)).length;
            return (
              <li key={s.id}>
                <button type="button" onClick={() => setStage(s.id)} aria-current={stage === s.id ? 'step' : undefined} data-testid={`tab-stage-${s.id}`}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${stage === s.id ? 'bg-primary text-primary-foreground' : 'bg-card text-muted-foreground ring-1 ring-border hover:text-foreground'}`}>
                  <span className={`grid size-5 place-items-center rounded-full text-[10px] ${stage === s.id ? 'bg-primary-foreground/20' : 'bg-muted'}`}>{count ? <Check size={11} /> : i + 1}</span>{s.label}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          <section className="surface p-5" aria-labelledby="stage-title">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow">Step {stageIdx + 1} of {STAGES.length}</p>
                <h2 id="stage-title" className="mt-1 text-lg font-bold">{STAGES[stageIdx]!.label}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{STAGE_HELP[stage]}</p>
              </div>
            </div>
            {stage === 'introduction' && (
              <div className="mt-4 rounded-xl bg-muted/60 p-4 text-sm leading-6">
                <p className="font-semibold">Candidate instructions</p>
                <p className="mt-1 text-muted-foreground">{station.brief}</p>
              </div>
            )}
            {v2 ? (
              stageActions.length ? (
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {stageActions.map((a) => {
                    const used = usedActions.has(a.id);
                    return (
                      <button key={a.id} type="button" disabled={used || locked || send.isPending} onClick={() => submit(a.label, a.id)} data-testid={`button-action-${a.id}`}
                        className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-left text-sm transition-colors ${used ? 'border-primary/30 bg-secondary text-foreground' : 'border-border bg-card hover:border-primary/40'} disabled:cursor-not-allowed ${!used ? 'disabled:opacity-50' : ''}`}>
                        <span className={`mt-0.5 grid size-4 shrink-0 place-items-center rounded border ${used ? 'border-primary bg-primary text-primary-foreground' : 'border-input'}`}>{used && <Check size={10} strokeWidth={3} />}</span>
                        <span>{a.label}{used && <span className="sr-only"> (already submitted)</span>}</span>
                      </button>
                    );
                  })}
                </div>
              ) : <p className="mt-4 text-sm text-muted-foreground">No structured choices for this step. Use the entry box below.</p>
            ) : <p className="mt-4 rounded-xl bg-muted/60 p-3 text-sm text-muted-foreground">This attempt uses the original legacy rubric, which is scored from your typed conversation. Structured actions are available on new attempts.</p>}
            <div className="mt-4 flex justify-between">
              <Btn variant="ghost" disabled={stageIdx === 0} onClick={() => setStage(STAGES[stageIdx - 1]!.id)}>Previous</Btn>
              <Btn variant="secondary" disabled={stageIdx === STAGES.length - 1} onClick={() => setStage(STAGES[stageIdx + 1]!.id)} data-testid="button-next-stage">Next step</Btn>
            </div>
          </section>

          <section className="surface flex flex-col" aria-label="Encounter transcript">
            <div className="flex items-center justify-between border-b border-border px-5 py-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold"><ClipboardList size={16} className="text-primary" /> Encounter record</h2>
              <span className="text-xs text-muted-foreground">{messages.length} entries</span>
            </div>
            <ol ref={logRef} className="max-h-[420px] space-y-0 overflow-y-auto px-5 py-2" data-testid="conversation-message-list" aria-live="polite">
              {messages.map((m) => (
                <li key={m.id} className="grid grid-cols-[72px_1fr] gap-3 border-b border-border/70 py-3 last:border-0" data-testid={`message-${m.id}`}>
                  <span className={`pt-0.5 text-[10px] font-bold uppercase tracking-[0.12em] ${m.role === 'patient' ? 'text-primary' : 'text-[hsl(var(--gold))]'}`}>{m.role === 'patient' ? 'Patient' : 'Candidate'}</span>
                  <p className={`text-sm leading-6 ${m.role === 'learner' ? 'text-muted-foreground' : ''}`}>{m.content}</p>
                </li>
              ))}
              {send.isPending && <li className="py-3 text-xs text-muted-foreground" data-testid="status-patient-thinking">Patient is responding</li>}
            </ol>
            <form className="border-t border-border p-4" onSubmit={(e) => { e.preventDefault(); submit(draft); }}>
              <label htmlFor="free-entry" className="text-xs font-semibold text-muted-foreground">Ask or state in your own words</label>
              {v2 && <p className="mt-1 text-xs text-muted-foreground">Typed history questions use local phrase matching. For examination, interpretation, diagnosis and management credit, select a structured decision or use its exact wording.</p>}
              <div className="mt-2 flex gap-2">
                <textarea id="free-entry" value={draft} onChange={(e) => setDraft(e.target.value)} disabled={locked}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(draft); } }}
                  rows={2} maxLength={1000} placeholder={locked ? 'This attempt is closed.' : 'For example: Can you tell me more about the pain?'} data-testid="input-patient-question"
                  className="flex-1 resize-none rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary/50 disabled:opacity-60" />
                <Btn type="submit" disabled={!draft.trim() || send.isPending || locked} aria-label="Send" data-testid="button-send-patient-question"><Send size={15} /></Btn>
              </div>
            </form>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:h-fit" aria-label="Examiner checklist">
          <section className="surface p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Clinical checklist</h2>
              <span className="font-mono text-sm font-semibold text-primary" data-testid="text-checklist-progress">{criteria.filter((c) => covered.includes(c.id)).length}/{criteria.length}</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{v2 ? 'Weighted criteria; critical items carry penalties if missed.' : 'Original station checklist.'}</p>
            <ul className="mt-4 space-y-2">
              {criteria.map((c) => {
                const on = covered.includes(c.id);
                return (
                  <li key={c.id} className={`rounded-xl border p-3 ${on ? 'border-primary/25 bg-secondary/70' : 'border-border'}`} data-testid={`checklist-item-${c.id}`}>
                    <div className="flex items-start gap-2.5">
                      <span className={`mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border ${on ? 'border-primary bg-primary text-primary-foreground' : 'border-input'}`}>{on && <Check size={10} strokeWidth={3} />}</span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium">{c.label}</p>
                        <p className="mt-0.5 text-xs leading-5 text-muted-foreground">{c.hint}</p>
                        {v2 && <div className="mt-1.5 flex flex-wrap gap-1"><Chip>{c.category}</Chip><Chip>weight {c.weight}</Chip>{c.critical && <Chip tone="gold">critical</Chip>}</div>}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
          <section className="surface p-4 text-xs text-muted-foreground">
            <p className="flex items-center gap-2 font-semibold text-foreground"><Stethoscope size={14} className="text-primary" /> Active time {clock(seconds)}</p>
            <p className="mt-1">Exam time elapses from the start, including hidden tabs. Measured active study time only counts while this tab is visible. Station length: {station.durationMinutes} minutes.</p>
            <div className="mt-3"><Disclaimer /></div>
            <Link href="/osce" className="mt-3 inline-flex items-center gap-1 font-semibold text-primary"><ArrowLeft size={13} /> Back to library</Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
