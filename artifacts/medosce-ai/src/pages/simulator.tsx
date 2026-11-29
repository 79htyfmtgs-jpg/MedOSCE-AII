import { useMemo, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { AlertTriangle, Clock3, Download, HeartPulse, Play, Search, Target, Trophy, UserRound } from 'lucide-react';
import { Btn, Chip, Disclaimer, Empty, PageHeader, Stat } from '@/components/kit';
import { clock, errText } from '@/components/simulation/sim-ui';
import { SIM_CASES, getSimCase } from '@/simulation/cases';
import { downloadSimulationBackup, downloadText, newSimulation, progressReport, simulationSummary, useSimulations } from '@/simulation/store';

export default function Simulator() {
  const { state, warning } = useSimulations();
  const [, nav] = useLocation();
  const [q, setQ] = useState('');
  const [specialty, setSpecialty] = useState('All');
  const [error, setError] = useState('');
  const summary = simulationSummary(state);
  const open = Object.values(state.attempts).filter(a => !a.result).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const cases = useMemo(() => {
    const t = q.trim().toLowerCase();
    return SIM_CASES.filter(c => (specialty === 'All' || c.specialty === specialty) && (!t || `${c.id} ${c.title} ${c.specialty} ${c.difficulty} ${c.patient.complaint} ${c.objectives.join(' ')}`.toLowerCase().includes(t)));
  }, [q, specialty]);

  const start = (id: string) => {
    setError('');
    try { const a = newSimulation(id); nav(`/simulator/${a.id}`); }
    catch (e) { setError(errText(e)); }
  };
  const safe = (fn: () => void) => { try { fn(); } catch (e) { setError(errText(e)); } };

  return (
    <div className="page-enter mx-auto max-w-[1320px] space-y-6 px-4 py-6 md:px-8 md:py-8">
      <PageHeader eyebrow="Clinical Simulator" title="Treat a fictional patient, then read the debrief"
        description="Six structured interaction tabs, eight assessment domains, and a live deterministic teaching monitor. Separate from OSCE Practice and the Clinical Case Library."
        actions={<>
          <Btn variant="secondary" onClick={() => safe(() => downloadText('medosce-simulator-progress.txt', progressReport()))} data-testid="button-download-progress"><Download size={15} /> Progress report</Btn>
          <Btn variant="ghost" onClick={() => safe(downloadSimulationBackup)} data-testid="button-download-backup"><Download size={15} /> Backup</Btn>
        </>} />

      {(warning || error) && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive" data-testid="error-simulator"><AlertTriangle size={16} className="mt-0.5 shrink-0" />{error || warning}</div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={HeartPulse} label="Completed encounters" value={summary.completed} testId="stat-sim-completed" />
        <Stat icon={Target} label="Average score" value={summary.completed ? `${summary.average}%` : '--'} hint="clinsim-v1 rubric" />
        <Stat icon={Trophy} label="Pass rate" value={summary.completed ? `${summary.passRate}%` : '--'} />
        <Stat icon={Clock3} label="Simulated time" value={clock(summary.seconds)} hint={`${summary.streak} day completion streak`} />
      </div>

      {open.length > 0 && (
        <section className="surface p-5">
          <p className="eyebrow">Resume</p>
          <ul className="mt-3 divide-y divide-border">
            {open.map(a => {
              const c = getSimCase(a.caseId);
              return (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0"><p className="truncate text-sm font-semibold">{c?.title ?? a.caseId}</p><p className="text-xs text-muted-foreground">Started {new Date(a.startedAt).toLocaleString()} · {clock(a.elapsed)} elapsed · {a.running ? 'Running' : a.elapsed ? 'Paused' : 'Ready'}</p></div>
                  <Link href={`/simulator/${a.id}`} className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border px-3 text-sm font-semibold hover:border-primary/40 hover:text-primary" data-testid={`link-resume-${a.id}`}><Play size={14} /> Open</Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold tracking-tight">Scenario library</h2>
          <select aria-label="Simulation specialty" data-testid="select-simulation-specialty" value={specialty} onChange={e=>setSpecialty(e.target.value)} className="h-10 rounded-xl border border-border bg-card px-3 text-sm">
            <option value="All">All specialties</option>
            {[...new Set(SIM_CASES.map(c=>c.specialty))].map(s=><option key={s} value={s}>{s}</option>)}
          </select>
          <div className="relative w-full max-w-xs">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search scenarios" aria-label="Search scenarios" data-testid="input-search-scenarios" className="h-10 w-full rounded-xl border border-border bg-card pl-9 pr-3 text-sm outline-none focus:border-primary/50" />
          </div>
        </div>
        {cases.length === 0 ? <Empty icon={Search} title="No matching scenario" body={`Nothing matches "${q}". Try a specialty such as cardiology.`} /> : (
          <div className="grid gap-4 lg:grid-cols-2">
            {cases.map(c => (
              <article key={c.id} className="surface lift flex flex-col overflow-hidden" data-testid={`card-scenario-${c.id}`}>
                <div className="flex items-start justify-between gap-3 border-b border-border bg-[linear-gradient(120deg,hsl(var(--secondary)),hsl(var(--card)))] p-5">
                  <div>
                    <div className="flex flex-wrap gap-1.5"><Chip tone="primary">{c.specialty}</Chip><Chip tone="gold">{c.difficulty}</Chip><Chip>v{c.version}</Chip></div>
                    <h3 className="mt-3 text-lg font-bold tracking-tight">{c.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{c.patient.complaint}</p>
                  </div>
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground"><UserRound size={20} /></span>
                </div>
                <div className="flex flex-1 flex-col gap-4 p-5">
                  <div className="grid grid-cols-3 gap-2 font-mono text-xs">
                    <div className="rounded-lg bg-muted/60 p-2"><p className="text-[10px] text-muted-foreground">HR</p>{c.initialVitals.hr}</div>
                    <div className="rounded-lg bg-muted/60 p-2"><p className="text-[10px] text-muted-foreground">BP</p>{c.initialVitals.sbp}/{c.initialVitals.dbp}</div>
                    <div className="rounded-lg bg-muted/60 p-2"><p className="text-[10px] text-muted-foreground">SpO2</p>{c.initialVitals.spo2}%</div>
                  </div>
                  <ul className="space-y-1 text-sm">{c.objectives.map(o => <li key={o} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-[hsl(var(--gold))]" />{o}</li>)}</ul>
                  <p className="text-xs text-muted-foreground">{c.patient.name}, {c.patient.age}, {c.patient.sex} · Up to {Math.round(c.duration / 60)} simulated minutes</p>
                  <div className="mt-auto flex items-center justify-between gap-3">
                    <span className="text-xs text-muted-foreground">{Object.values(state.attempts).filter(a => a.caseId === c.id && a.result).length} completed</span>
                    <Btn onClick={() => start(c.id)} disabled={!!warning} data-testid={`button-start-${c.id}`}><Play size={15} /> New attempt</Btn>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="surface p-5">
        <p className="eyebrow">History</p>
        {summary.history.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">Completed encounters will be listed here with their frozen debriefs.</p> : (
          <ul className="mt-3 divide-y divide-border">
            {summary.history.map(a => (
              <li key={a.id}><Link href={`/simulator/${a.id}`} className="flex flex-wrap items-center justify-between gap-2 py-2.5 hover:text-primary" data-testid={`link-history-${a.id}`}>
                <span className="text-sm font-medium">{getSimCase(a.caseId)?.title ?? a.caseId} <span className="text-xs text-muted-foreground">v{a.caseVersion} · {new Date(a.result!.completedAt).toLocaleString()}</span></span>
                <span className="flex items-center gap-2"><span className="font-mono text-sm tabular-nums">{a.result!.score}/100</span><Chip tone={a.result!.passed ? 'success' : 'warning'}>{a.result!.passed ? 'Pass' : 'Not passed'}</Chip></span>
              </Link></li>
            ))}
          </ul>
        )}
      </section>
      <Disclaimer>Fictional patients and teaching parameters. Numbers, time windows and responses are simplified educational choices, not guideline-validated values. Qualified clinical review is required before any clinical use.</Disclaimer>
    </div>
  );
}
