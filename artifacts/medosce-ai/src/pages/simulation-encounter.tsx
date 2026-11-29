import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'wouter';
import { AlertTriangle, CheckCircle2, Clock3, Download, FlagTriangleRight, Hourglass, Pause, Play, RotateCcw, Square, XCircle } from 'lucide-react';
import { Bar, Btn, Chip, Disclaimer, Empty } from '@/components/kit';
import { Confirm, PatientMonitor, VitalTrends, clock, errText } from '@/components/simulation/sim-ui';
import { EducationalFeedback } from '@/components/simulation/educational-feedback';
import { PatientConversation, TranscriptReadOnly } from '@/components/simulation/patient-conversation';
import { getSimCase } from '@/simulation/cases';
import { currentVitals, patientStatus } from '@/simulation/engine';
import {
  actSimulation, diagnoseSimulation, downloadText, encounterReport, finishSavedSimulation, medicateSimulation,
  newSimulation, setSimulationRunning, tickSimulation, useSimulations, waitSimulation,
} from '@/simulation/store';
import { DOMAINS, type Domain, type SimAction, type SimAttempt, type SimCase, type Tab } from '@/simulation/types';

const TABS: Tab[] = ['ASK', 'EXAMINATION', 'INVESTIGATIONS', 'DIAGNOSIS', 'DRUGS', 'PROCEDURES'];
const selectCls = 'h-10 w-full rounded-xl border border-input bg-card px-3 text-sm outline-none focus:border-primary/60 disabled:opacity-50';

function groupBy(actions: SimAction[]) {
  const m = new Map<string, SimAction[]>();
  actions.forEach(a => m.set(a.group, [...(m.get(a.group) ?? []), a]));
  return [...m.entries()];
}

export default function SimulationEncounter() {
  const { id = '' } = useParams<{ id: string }>();
  const [, nav] = useLocation();
  const { state, warning } = useSimulations();
  const attempt = state.attempts[id];
  const c = attempt ? getSimCase(attempt.caseId) : undefined;
  const mismatch = !!attempt && (!c || c.version !== attempt.caseVersion);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab>('ASK');
  const [confirm, setConfirm] = useState<'finish' | 'restart' | null>(null);
  const running = !!attempt?.running && !attempt?.result && !mismatch;

  useEffect(() => {
    if (!running) return;
    const tick = () => { try { tickSimulation(id); } catch (e) { setError(errText(e)); } };
    tick();
    const t = window.setInterval(tick, 1000);
    return () => window.clearInterval(t);
  }, [running, id]);

  const run = (fn: () => unknown) => { setError(''); try { fn(); } catch (e) { setError(errText(e)); } };

  if (!attempt) return (
    <div className="mx-auto max-w-3xl px-4 py-10"><Empty icon={AlertTriangle} title="Simulation not found on this device" body="Attempts are stored locally in this browser. It may have been created elsewhere or storage was cleared." action={<Link href="/simulator" className="font-semibold text-primary underline">Back to the simulator</Link>} /></div>
  );

  const restart = () => run(() => { const a = newSimulation(attempt.caseId); nav(`/simulator/${a.id}`); });

  if (attempt.result) return <Debrief attempt={attempt} c={mismatch ? undefined : c} onRestart={c ? restart : undefined} error={error || warning} />;
  if (!c || mismatch) return (
    <div className="mx-auto max-w-3xl px-4 py-10"><Empty icon={AlertTriangle} title="Older scenario version" body="This unfinished attempt used a scenario version that is no longer available. It is preserved unchanged. Start a new attempt to use the current case." action={c ? <Btn onClick={restart} data-testid="button-restart-version">New attempt</Btn> : undefined} /></div>
  );

  const vitals = currentVitals(c, attempt);
  const status = patientStatus(c, attempt);
  const ready = !attempt.running && attempt.elapsed === 0 && attempt.events.length === 0;
  const domainProgress = (Object.keys(DOMAINS) as Domain[]).map(d => {
    const crit = c.criteria.filter(x => x.domain === d);
    return { d, label: DOMAINS[d].label, done: crit.filter(x => attempt.covered.includes(x.id)).length, total: crit.length };
  }).filter(x => x.total);

  return (
    <div className="page-enter mx-auto max-w-[1440px] space-y-4 px-4 py-5 md:px-8">
      <header className="surface flex flex-col gap-4 p-4 md:flex-row md:items-center md:justify-between md:p-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5"><Chip tone="primary">{c.specialty}</Chip><Chip tone="gold">{c.difficulty}</Chip><Chip>Fictional patient</Chip></div>
          <h1 className="mt-2 text-xl font-bold tracking-tight md:text-2xl">{c.title}</h1>
          <p className="text-sm text-muted-foreground">{c.patient.name} · {c.patient.age} · {c.patient.sex} · {c.patient.weight} kg · {c.patient.complaint}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl bg-[hsl(var(--teal-dark))] px-3 py-2 font-mono text-white" aria-live="off" data-testid="text-elapsed">
            <Clock3 size={15} className="text-[hsl(var(--gold))]" /><span className="text-lg tabular-nums">{clock(attempt.elapsed)}</span><span className="text-[10px] text-white/60">/ {clock(c.duration)}</span>
          </div>
          {ready ? <Btn onClick={() => run(() => setSimulationRunning(id, true))} data-testid="button-start"><Play size={15} /> Start encounter</Btn>
            : attempt.running ? <Btn variant="secondary" onClick={() => run(() => setSimulationRunning(id, false))} data-testid="button-pause"><Pause size={15} /> Pause</Btn>
            : <Btn onClick={() => run(() => setSimulationRunning(id, true))} data-testid="button-resume"><Play size={15} /> Resume</Btn>}
          <Btn variant="secondary" disabled={!running} onClick={() => run(() => waitSimulation(id, 30))} title="Advance teaching time by 30 seconds" data-testid="button-wait"><Hourglass size={15} /> Wait 30s</Btn>
          <Btn variant="secondary" disabled={ready} onClick={() => setConfirm('finish')} data-testid="button-finish"><Square size={14} /> Finish</Btn>
          <Btn variant="ghost" onClick={() => setConfirm('restart')} data-testid="button-restart"><RotateCcw size={15} /> Restart</Btn>
        </div>
      </header>

      {(error || warning) && <div role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive" data-testid="error-encounter"><AlertTriangle size={16} className="mt-0.5 shrink-0" />{error || warning}</div>}
      {!running && (
        <div className="rounded-xl border border-[hsl(var(--gold)/.4)] bg-gold-soft px-4 py-3 text-sm" data-testid="text-paused">
          {ready ? 'Review the patient profile and monitor, then start the encounter. The clock and patient trajectory begin only when you start.' : 'Encounter paused. No simulated time passes and actions are locked until you resume.'}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 lg:col-start-2 lg:row-start-1">
          <PatientMonitor vitals={vitals} status={status} ecg={attempt.performed.includes('monitor')}
            ecgNote={c.actions.some(x => x.id === 'monitor') ? 'Continuous ECG monitoring not yet applied. A rhythm illustration appears once monitoring is applied in PROCEDURES.' : 'No continuous ECG rhythm display in this scenario. Use the numeric observations.'} />
        </div>
        <div className="min-w-0 space-y-4 lg:col-start-1 lg:row-start-1 lg:row-span-2">
          <section className="surface overflow-hidden">
            <div role="tablist" aria-label="Clinical interactions" className="grid grid-cols-2 gap-1 border-b border-border bg-muted/40 p-1.5 sm:grid-cols-3">
              {TABS.map(t => (
                <button key={t} role="tab" type="button" aria-selected={tab === t} onClick={() => setTab(t)} data-testid={`tab-${t.toLowerCase()}`}
                  className={`shrink-0 rounded-lg px-3.5 py-2 text-[11px] font-bold tracking-[.12em] transition-colors ${tab === t ? 'bg-card text-primary shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>{t}</button>
              ))}
            </div>
            <div className="p-4 md:p-5" role="tabpanel">
              {tab === 'DIAGNOSIS' ? <DiagnosisPanel c={c} a={attempt} live={running} run={run} id={id} />
                : tab === 'DRUGS' ? <DrugsPanel c={c} a={attempt} live={running} run={run} id={id} />
                : tab === 'ASK' ? <>
                  <PatientConversation key={attempt.id} c={c} attempt={attempt} live={running} />
                  <ActionPanel c={c} a={attempt} tab={tab} live={running} run={run} id={id} />
                </> : <ActionPanel c={c} a={attempt} tab={tab} live={running} run={run} id={id} />}
            </div>
          </section>
          <Timeline a={attempt} />
        </div>

        <aside className="min-w-0 space-y-4 lg:col-start-2 lg:row-start-2">
          <section className="surface p-4">
            <p className="eyebrow">Patient</p>
            <p className="mt-2 text-sm">{c.patient.condition}</p>
            <ul className="mt-3 space-y-1 text-xs text-muted-foreground">{c.objectives.map(o => <li key={o}>{o}</li>)}</ul>
          </section>
          <section className="surface p-4">
            <p className="eyebrow">Trends</p>
            <div className="mt-3"><VitalTrends readings={attempt.readings} /></div>
          </section>
          <section className="surface p-4">
            <p className="eyebrow">Domain coverage</p>
            <p className="mt-1 text-[11px] text-muted-foreground">Counts credited items only. Detailed feedback is in the debrief.</p>
            <div className="mt-3 space-y-2">{domainProgress.map(x => (
              <div key={x.d}><div className="mb-1 flex justify-between text-xs"><span>{x.label}</span><span className="font-mono tabular-nums">{x.done}/{x.total}</span></div><Bar value={x.done} max={x.total} /></div>
            ))}</div>
          </section>
        </aside>
      </div>
      <Disclaimer>Fictional educational simulation with simplified teaching parameters. Not guideline-validated and not for real-patient care. Qualified clinical review is required before clinical use.</Disclaimer>

      <Confirm open={confirm === 'finish'} onOpenChange={o => !o && setConfirm(null)} title="Finish this encounter?" body="Your score and debrief will be frozen. No further actions can be taken in this attempt." action="Finish and debrief"
        onConfirm={() => run(() => finishSavedSimulation(id))} />
      <Confirm open={confirm === 'restart'} onOpenChange={o => !o && setConfirm(null)} title="Start a new attempt?" body="A new saved attempt is created. This attempt is kept unchanged on this device and can be resumed from the simulator page." action="Start new attempt"
        onConfirm={restart} />
    </div>
  );
}

type PanelProps = { c: SimCase; a: SimAttempt; live: boolean; run: (fn: () => unknown) => void; id: string };

function labelFor(c: SimCase, ref: string) {
  return c.actions.find(x => x.id === ref)?.label ?? c.medications.find(m => m.id === ref)?.label ?? ref;
}

function ActionPanel({ c, a, tab, live, run, id }: PanelProps & { tab: Tab }) {
  const actions = c.actions.filter(x => x.tab === tab);
  const groups = groupBy(actions);
  const blurb: Partial<Record<Tab, string>> = {
    ASK: 'Select a question to ask. Only answers you elicit are shown.',
    EXAMINATION: 'Select an examination to perform with consent.',
    INVESTIGATIONS: 'Order tests, then record your interpretation. A request does not create a result.',
    PROCEDURES: 'Scenario-supported procedures. Preparation requirements are checked when you act.',
  };
  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">{blurb[tab]}</p>
      {groups.map(([group, list]) => (
        <div key={group}>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[.14em] text-muted-foreground">{group === 'Interpretation' ? 'Record interpretation' : group}</p>
          <div className="space-y-2">
            {list.map(x => {
              const done = a.performed.includes(x.id);
              const failed = !done && a.events.some(e => e.actionId === x.id && !e.correct);
              return (
                <div key={x.id} className={`rounded-xl border p-3 transition-colors ${done ? 'border-primary/30 bg-secondary/50' : 'border-border'}`} data-testid={`row-action-${x.id}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-medium">{x.label}</span>
                    {done ? <Chip tone="primary"><CheckCircle2 size={12} /> Done</Chip>
                      : <Btn variant="secondary" className="min-h-8 px-3 text-xs" disabled={!live} onClick={() => run(() => actSimulation(id, x.id))} data-testid={`button-action-${x.id}`}>{tab === 'ASK' ? 'Ask' : tab === 'INVESTIGATIONS' ? (group === 'Interpretation' ? 'Record' : 'Order') : 'Perform'}</Btn>}
                  </div>
                  {tab === 'PROCEDURES' && x.requires && !done && <p className="mt-1.5 text-[11px] text-muted-foreground">Preparation required: {x.requires.map(r => labelFor(c, r)).join('; ')}</p>}
                  {failed && <p className="mt-2 text-xs text-[hsl(37_70%_35%)]">Not performed: complete the relevant preparation or obtain the required evidence first.</p>}
                  {done && (
                    <div className="mt-2 border-l-2 border-[hsl(var(--gold))] pl-3 text-sm" data-testid={`text-response-${x.id}`}>
                      <p>{tab === 'ASK' ? <span className="italic">"{x.response}"</span> : x.response}</p>
                      {x.result && <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                        <Chip tone={x.result.finding === 'abnormal' ? 'warning' : x.result.finding === 'normal' ? 'success' : 'muted'}>{x.result.finding}</Chip>
                        <Chip>{x.result.status}</Chip>{x.result.significance}</p>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function DiagnosisPanel({ c, a, live, run, id }: PanelProps) {
  const [value, setValue] = useState('');
  const [kind, setKind] = useState<'provisional' | 'differential' | 'final' | ''>('');
  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">Record hypotheses as your evidence develops. Your diagnosis does not change the patient's observations.</p>
      <div className="grid gap-3 md:grid-cols-[1fr_200px_auto] md:items-end">
        <label className="text-xs font-semibold">Diagnosis
          <select className={`${selectCls} mt-1`} value={value} onChange={e => setValue(e.target.value)} disabled={!live} data-testid="select-diagnosis">
            <option value="">Select a diagnosis</option>{c.diagnoses.map(d => <option key={d} value={d}>{d}</option>)}
          </select></label>
        <label className="text-xs font-semibold">Record as
          <select className={`${selectCls} mt-1`} value={kind} onChange={e => setKind(e.target.value as typeof kind)} disabled={!live} data-testid="select-diagnosis-kind">
            <option value="">Select type</option><option value="provisional">Provisional</option><option value="differential">Differential</option><option value="final">Final</option>
          </select></label>
        <Btn disabled={!live || !value || !kind} onClick={() => run(() => { diagnoseSimulation(id, value, kind as 'provisional'); setValue(''); setKind(''); })} data-testid="button-record-diagnosis"><FlagTriangleRight size={15} /> Record</Btn>
      </div>
      <dl className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-muted/60 p-3"><dt className="text-[11px] text-muted-foreground">Provisional</dt><dd className="text-sm font-semibold" data-testid="text-provisional">{a.provisional ?? 'None recorded'}</dd></div>
        <div className="rounded-xl bg-muted/60 p-3"><dt className="text-[11px] text-muted-foreground">Differentials</dt><dd className="text-sm font-semibold" data-testid="text-differentials">{a.differentials.join(', ') || 'None recorded'}</dd></div>
        <div className="rounded-xl bg-muted/60 p-3"><dt className="text-[11px] text-muted-foreground">Final</dt><dd className="text-sm font-semibold" data-testid="text-final">{a.finalDiagnosis ?? 'Not yet accepted'}</dd></div>
      </dl>
      <p className="text-xs text-muted-foreground">A final diagnosis is accepted only once supported by elicited history, examination and investigation interpretation. Supporting and contradictory findings are reviewed in the debrief.</p>
    </div>
  );
}

function DrugsPanel({ c, a, live, run, id }: PanelProps) {
  const [medId, setMedId] = useState('');
  const [dose, setDose] = useState(''); const [route, setRoute] = useState(''); const [freq, setFreq] = useState('');
  const med = c.medications.find(m => m.id === medId);
  const given = med && a.performed.includes(med.id);
  const pick = (v: string) => { setMedId(v); setDose(''); setRoute(''); setFreq(''); };
  const attempts = a.events.filter(e => e.kind === 'medication');
  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">Choose every element deliberately. Nothing is preselected and the regimen is evaluated exactly as prescribed.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-semibold">Medication<select className={`${selectCls} mt-1`} value={medId} onChange={e => pick(e.target.value)} disabled={!live} data-testid="select-medication"><option value="">Select medication</option>{c.medications.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}</select></label>
        <label className="text-xs font-semibold">Dose<select className={`${selectCls} mt-1`} value={dose} onChange={e => setDose(e.target.value)} disabled={!live || !med} data-testid="select-dose"><option value="">Select dose</option>{med?.doses.map(x => <option key={x}>{x}</option>)}</select></label>
        <label className="text-xs font-semibold">Route<select className={`${selectCls} mt-1`} value={route} onChange={e => setRoute(e.target.value)} disabled={!live || !med} data-testid="select-route"><option value="">Select route</option>{med?.routes.map(x => <option key={x}>{x}</option>)}</select></label>
        <label className="text-xs font-semibold">Frequency<select className={`${selectCls} mt-1`} value={freq} onChange={e => setFreq(e.target.value)} disabled={!live || !med} data-testid="select-frequency"><option value="">Select frequency</option>{med?.frequencies.map(x => <option key={x}>{x}</option>)}</select></label>
      </div>
      {med && (
        <div className="grid gap-2 rounded-xl border border-border bg-muted/40 p-3 text-xs leading-5 sm:grid-cols-3">
          <p><span className="font-semibold">Cautions and contraindications. </span>{med.cautions}</p>
          <p><span className="font-semibold">Adverse effects. </span>{med.adverseEffects}</p>
          <p><span className="font-semibold">Interactions. </span>{med.interactions}</p>
        </div>
      )}
      <div className="flex items-center gap-3">
        <Btn disabled={!live || !med || !dose || !route || !freq || !!given} onClick={() => run(() => { medicateSimulation(id, medId, dose, route, freq); pick(''); })} data-testid="button-administer">Prescribe and administer</Btn>
        {given && <Chip tone="primary">Already administered</Chip>}
      </div>
      {attempts.length > 0 && (
        <div><p className="mb-2 text-[11px] font-semibold uppercase tracking-[.14em] text-muted-foreground">Administration record</p>
          <ul className="space-y-1.5">{attempts.map(e => <li key={e.id} className="rounded-lg bg-muted/50 px-3 py-2 text-sm"><span className="mr-2 font-mono text-xs text-muted-foreground">{clock(e.at)}</span>{e.label}</li>)}</ul>
          <p className="mt-2 text-xs text-muted-foreground">Regimen appraisal is provided in the debrief. Watch the monitor for the patient's response.</p>
        </div>
      )}
    </div>
  );
}

function Timeline({ a }: { a: SimAttempt }) {
  const events = [...a.events].reverse();
  return (
    <section className="surface p-4 md:p-5">
      <p className="eyebrow">Encounter log</p>
      {events.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">Actions you take are logged here with their simulated time.</p> : (
        <ol className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1" aria-live="polite">
          {events.map(e => (
            <li key={e.id} className="flex gap-3 text-sm" data-testid={`event-${e.id}`}>
              <span className="w-12 shrink-0 font-mono text-xs text-muted-foreground">{clock(e.at)}</span>
              <span className="min-w-0"><span className="font-medium">{e.kind === 'system' ? 'Priority alert' : e.label}</span>
                {e.kind === 'system' && <span className="block text-xs text-[hsl(37_70%_35%)]">{e.response}</span>}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function VitalsRow({ label, v }: { label: string; v: SimAttempt['readings'][number]['vitals'] }) {
  return <tr className="border-t border-border"><td className="py-1.5 pr-3 font-sans font-medium">{label}</td><td>{v.hr}</td><td>{v.sbp}/{v.dbp}</td><td>{v.rr}</td><td>{v.spo2}</td><td>{v.temperature.toFixed(1)}</td></tr>;
}

function Debrief({ attempt, c, onRestart, error }: { attempt: SimAttempt; c?: SimCase; onRestart?: () => void; error: string }) {
  const r = attempt.result!;
  const incorrect = useMemo(() => attempt.events.filter(e => !e.correct), [attempt.events]);
  const [dlErr, setDlErr] = useState('');
  const download = () => { try { downloadText(`medosce-encounter-${attempt.id.slice(0, 8)}.txt`, encounterReport(attempt)); } catch (e) { setDlErr(errText(e)); } };
  const list = (title: string, items: string[], tone: 'ok' | 'bad' | 'plain', testId: string) => (
    <section className="surface p-5" data-testid={testId}>
      <p className="eyebrow">{title}</p>
      {items.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">None.</p> : (
        <ul className="mt-2 space-y-1.5 text-sm">{items.map((x, i) => <li key={i} className="flex gap-2">
          {tone === 'ok' ? <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-success" /> : tone === 'bad' ? <XCircle size={15} className="mt-0.5 shrink-0 text-destructive" /> : <span className="mt-2 size-1.5 shrink-0 rounded-full bg-[hsl(var(--gold))]" />}{x}</li>)}</ul>
      )}
    </section>
  );
  const med = c?.medications[0];
  return (
    <div className="page-enter mx-auto max-w-[1320px] space-y-5 px-4 py-6 md:px-8">
      <section className="relative overflow-hidden rounded-2xl bg-[hsl(var(--teal-dark))] p-6 text-white md:p-8">
        <div className="absolute inset-y-0 right-0 w-1/2 bg-[radial-gradient(circle_at_80%_30%,hsl(var(--gold)/.22),transparent_60%)]" aria-hidden="true" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[.18em] text-[hsl(var(--gold))]">Debrief · rubric {r.rubricVersion} · case v{r.caseVersion}</p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight md:text-3xl">{c?.title ?? attempt.caseId}</h1>
            <p className="mt-1 text-sm text-white/70">{r.outcome}</p>
            <p className="mt-1 text-xs text-white/50">Completed {new Date(r.completedAt).toLocaleString()} · {clock(attempt.elapsed)} simulated</p>
          </div>
          <div className="flex items-end gap-4">
            <p className="font-mono text-5xl font-semibold tabular-nums" data-testid="text-sim-score">{r.score}<span className="text-lg text-white/50">/100</span></p>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${r.passed ? 'bg-[hsl(158_60%_40%/.3)] text-[hsl(158_70%_85%)]' : 'bg-[hsl(var(--gold)/.25)] text-[hsl(var(--gold))]'}`} data-testid="status-sim-pass">{r.passed ? 'PASS' : 'NOT PASSED'}</span>
          </div>
        </div>
        <div className="relative mt-5 flex flex-wrap gap-2">
          <Btn variant="secondary" onClick={download} data-testid="button-download-report"><Download size={15} /> Download report</Btn>
          {onRestart && <Btn variant="secondary" onClick={onRestart} data-testid="button-new-attempt"><RotateCcw size={15} /> New attempt</Btn>}
          <Link href="/simulator" className="inline-flex min-h-10 items-center rounded-xl px-4 text-sm font-semibold text-white/80 hover:text-white" data-testid="link-back-simulator">Back to library</Link>
        </div>
      </section>
      {(error || dlErr) && <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error || dlErr}</div>}
      {!c && <p className="rounded-xl bg-gold-soft px-4 py-3 text-sm">This attempt used an earlier scenario version. Its saved result is shown exactly as frozen; case answers are not recomputed.</p>}

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="surface p-5">
          <p className="eyebrow">Domain scores</p>
          <div className="mt-3 space-y-2.5">{r.domains.map(d => (
            <div key={d.domain}><div className="mb-1 flex justify-between text-sm"><span>{d.label}</span><span className="font-mono tabular-nums">{d.score}/{d.max}</span></div><Bar value={d.score} max={d.max} tone={d.score / d.max >= 0.7 ? 'success' : 'gold'} /></div>
          ))}</div>
        </section>
        <section className="surface p-5">
          <p className="eyebrow">Observations</p>
          <table className="mt-3 w-full text-left font-mono text-xs">
            <thead className="text-muted-foreground"><tr><th /><th>HR bpm</th><th>BP mmHg</th><th>RR /min</th><th>SpO2 %</th><th>Temp C</th></tr></thead>
            <tbody><VitalsRow label="Initial" v={r.initialVitals} /><VitalsRow label="Final" v={r.finalVitals} /></tbody>
          </table>
          <div className="mt-4"><VitalTrends readings={attempt.readings} /></div>
        </section>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {list('Completed actions', r.completed, 'ok', 'list-completed')}
        {list('Missed actions', r.missed, 'bad', 'list-missed')}
        {list('Critical safety errors', r.criticalErrors, 'bad', 'list-critical')}
        {list('Recommended learning', r.recommendations, 'plain', 'list-recommendations')}
      </div>

      {c && <EducationalFeedback c={c} attempt={attempt} />}
      {attempt.conversation?.length ? <TranscriptReadOnly attempt={attempt} patientName={c?.patient.name} /> : null}

      <section className="surface p-5">
        <p className="eyebrow">Clinical reasoning</p>
        <p className="mt-2 text-sm">{r.reasoning}</p>
        <p className="mt-2 text-xs text-muted-foreground">Provisional: {attempt.provisional ?? 'none'} · Differentials: {attempt.differentials.join(', ') || 'none'} · Final: {attempt.finalDiagnosis ?? 'none accepted'}</p>
        {c && (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div><p className="text-xs font-semibold">Expected working diagnosis</p><p className="text-sm">{c.correctDiagnosis}; relevant differentials: {c.differentialDiagnoses.join(', ')}</p>
              <p className="mt-3 text-xs font-semibold">Supporting findings</p><ul className="list-disc pl-5 text-sm">{c.supporting.map(x => <li key={x}>{x}</li>)}</ul>
              <p className="mt-3 text-xs font-semibold">Contradictory or limiting findings</p><ul className="list-disc pl-5 text-sm">{c.contradictory.map(x => <li key={x}>{x}</li>)}</ul></div>
            {med && <div><p className="text-xs font-semibold">Authored teaching regimen</p><p className="text-sm">{med.label}: {med.correct.dose}, {med.correct.route}, {med.correct.frequency}</p><p className="mt-2 text-sm text-muted-foreground">{med.rationale}</p>
              <p className="mt-3 text-xs font-semibold">Completion standard</p><p className="text-sm text-muted-foreground">{c.completion}</p></div>}
          </div>
        )}
      </section>

      <section className="surface p-5" data-testid="list-incorrect">
        <p className="eyebrow">Actions to review ({incorrect.length})</p>
        {incorrect.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">No incorrect or premature actions were recorded.</p> : (
          <ul className="mt-3 space-y-2">{incorrect.map(e => <li key={e.id} className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-sm"><span className="mr-2 font-mono text-xs text-muted-foreground">{clock(e.at)}</span><span className="font-semibold">{e.label}</span><p className="mt-1 text-muted-foreground">{e.response}</p></li>)}</ul>
        )}
      </section>

      <section className="surface p-5">
        <p className="eyebrow">Full timeline</p>
        <ol className="mt-3 space-y-2.5">{attempt.events.map(e => (
          <li key={e.id} className="flex gap-3 text-sm"><span className="w-12 shrink-0 font-mono text-xs text-muted-foreground">{clock(e.at)}</span>
            <span>{e.correct ? <CheckCircle2 size={14} className="mr-1.5 inline text-success" /> : <XCircle size={14} className="mr-1.5 inline text-destructive" />}<span className="font-medium">{e.label}</span><span className="block text-muted-foreground">{e.response}</span></span></li>
        ))}</ol>
      </section>

      {c && <section className="surface p-5"><p className="eyebrow">References</p><ul className="mt-2 space-y-1 text-sm">{c.references.map(x => <li key={x.url}><a href={x.url} target="_blank" rel="noreferrer" className="text-primary underline-offset-2 hover:underline">{x.title}</a> <span className="text-xs text-muted-foreground">(link checked {x.checked})</span></li>)}</ul></section>}
      <Disclaimer>Fictional educational simulation. Simplified deterministic trajectories and teaching thresholds are not guideline-validated or predictions of real patient responses. Qualified clinical and local-guideline review is required before clinical use.</Disclaimer>
    </div>
  );
}
