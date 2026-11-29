import { useState, type ReactNode } from 'react';
import { Link } from 'wouter';
import { Activity, ArrowRight, MonitorDot } from 'lucide-react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Bar, Chip } from '@/components/kit';
import { simulationSummary, useSimulations } from '@/simulation/store';
import type { SimAttempt, Vitals } from '@/simulation/types';

export const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
export const errText = (e: unknown) => (e instanceof Error ? e.message : 'The action could not be saved.');

type Level = 'ok' | 'watch' | 'alert';
export function vitalLevel(key: keyof Vitals, v: Vitals): Level {
  const n = v[key];
  if (key === 'hr') return n >= 130 || n < 45 ? 'alert' : n > 100 || n < 55 ? 'watch' : 'ok';
  if (key === 'sbp') return n < 90 ? 'alert' : n < 100 || n > 160 ? 'watch' : 'ok';
  if (key === 'rr') return n >= 28 || n < 9 ? 'alert' : n > 20 ? 'watch' : 'ok';
  if (key === 'spo2') return n < 90 ? 'alert' : n < 94 ? 'watch' : 'ok';
  if (key === 'temperature') return n >= 39 || n < 35 ? 'alert' : n > 37.9 ? 'watch' : 'ok';
  return 'ok';
}
const levelCls: Record<Level, string> = {
  ok: 'border-white/10',
  watch: 'border-[hsl(var(--gold)/.55)]',
  alert: 'border-[hsl(2_70%_68%/.7)] bg-[hsl(2_60%_50%/.10)]',
};

function Tile({ label, value, unit, level, testId }: { label: string; value: ReactNode; unit: string; level: Level; testId: string }) {
  return (
    <div className={`rounded-xl border bg-white/[.04] px-3 py-2.5 ${levelCls[level]}`} data-testid={testId}>
      <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[.14em] text-[hsl(186_30%_72%)]">
        <span>{label}</span>
        {level !== 'ok' && <span className={level === 'alert' ? 'text-[hsl(2_80%_78%)]' : 'text-[hsl(var(--gold))]'}>{level === 'alert' ? 'Alert' : 'Watch'}</span>}
      </div>
      <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">{value}<span className="ml-1 text-[11px] font-medium text-[hsl(186_25%_65%)]">{unit}</span></p>
    </div>
  );
}

export function EcgStrip({ hr }: { hr: number }) {
  const beat = 'l 14 0 l 4 -4 l 4 4 l 6 0 l 3 6 l 4 -34 l 4 40 l 3 -12 l 8 0 l 6 -6 l 6 6 l 18 0';
  const d = `M 0 40 ${Array.from({ length: 8 }, () => beat).join(' ')}`;
  const secs = Math.max(0.35, 60 / Math.max(hr, 20));
  return (
    <div className="relative h-16 overflow-hidden rounded-lg bg-[hsl(186_60%_6%)]" aria-label={`Illustrative rate-linked sinus rhythm at ${hr} beats per minute. Not a diagnostic tracing.`} role="img">
      <svg viewBox="0 0 640 60" preserveAspectRatio="none" className="ecg-scroll absolute inset-y-0 left-0 h-full w-[200%]" style={{ animationDuration: `${secs * 4}s` }}>
        <path d={d} transform="translate(0 0)" fill="none" stroke="hsl(158 70% 55%)" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="absolute bottom-1 right-2 text-[9px] font-semibold uppercase tracking-[.12em] text-[hsl(186_25%_60%)]">Illustrative only, not diagnostic</span>
    </div>
  );
}

export function PatientMonitor({ vitals, status, ecg, ecgNote }: { vitals: Vitals; status: string; ecg: boolean; ecgNote: string }) {
  const critical = /critical/i.test(status);
  const stable = /stabilised/i.test(status);
  return (
    <section className="rounded-2xl bg-[hsl(var(--teal-dark))] p-4 text-white shadow-[0_18px_40px_-24px_hsl(186_86%_19%/.8)]" aria-label="Patient monitor" data-testid="panel-monitor">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[.16em] text-[hsl(186_30%_75%)]"><MonitorDot size={14} /> Bedside monitor</span>
        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${critical ? 'bg-[hsl(2_60%_50%/.25)] text-[hsl(2_90%_85%)]' : stable ? 'bg-[hsl(158_60%_40%/.25)] text-[hsl(158_70%_80%)]' : 'bg-[hsl(var(--gold)/.2)] text-[hsl(var(--gold))]'}`} data-testid="status-patient" aria-live="polite">{status}</span>
      </div>
      {ecg ? <EcgStrip hr={vitals.hr} /> : <p className="rounded-lg border border-dashed border-white/15 px-3 py-3 text-xs text-[hsl(186_25%_70%)]">{ecgNote}</p>}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Tile label="Heart rate" value={vitals.hr} unit="bpm" level={vitalLevel('hr', vitals)} testId="vital-hr" />
        <Tile label="Blood pressure" value={`${vitals.sbp}/${vitals.dbp}`} unit="mmHg" level={vitalLevel('sbp', vitals)} testId="vital-bp" />
        <Tile label="SpO2" value={vitals.spo2} unit="%" level={vitalLevel('spo2', vitals)} testId="vital-spo2" />
        <Tile label="Resp rate" value={vitals.rr} unit="/min" level={vitalLevel('rr', vitals)} testId="vital-rr" />
        <Tile label="Temperature" value={vitals.temperature.toFixed(1)} unit="C" level={vitalLevel('temperature', vitals)} testId="vital-temp" />
      </div>
      <p className="mt-3 text-[10px] leading-4 text-[hsl(186_20%_65%)]">Fictional teaching values from a deterministic educational model. Not a physiological prediction.</p>
    </section>
  );
}

type Reading = { at: number; vitals: Vitals };
function Spark({ title, unit, series, readings }: { title: string; unit: string; series: { key: keyof Vitals; label: string; color: string }[]; readings: Reading[] }) {
  const W = 260, H = 72, P = 4;
  const vals = readings.flatMap(r => series.map(s => r.vitals[s.key]));
  const min = Math.floor(Math.min(...vals) - 2), max = Math.ceil(Math.max(...vals) + 2);
  const maxT = Math.max(readings[readings.length - 1]?.at ?? 1, 1);
  const x = (t: number) => P + (t / maxT) * (W - P * 2);
  const y = (v: number) => H - P - ((v - min) / (max - min || 1)) * (H - P * 2);
  return (
    <figure className="rounded-xl border border-border bg-card p-3">
      <figcaption className="flex items-baseline justify-between text-xs"><span className="font-semibold">{title}</span><span className="font-mono text-[10px] text-muted-foreground">{unit}</span></figcaption>
      <div className="mt-2 flex gap-2">
        <div className="flex flex-col justify-between font-mono text-[9px] text-muted-foreground"><span>{max}</span><span>{min}</span></div>
        <svg viewBox={`0 0 ${W} ${H}`} className="h-[72px] w-full" aria-hidden="true" preserveAspectRatio="none">
          {series.map(s => (
            <polyline key={s.key} fill="none" stroke={s.color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round"
              points={readings.map(r => `${x(r.at)},${y(r.vitals[s.key])}`).join(' ')} />
          ))}
        </svg>
      </div>
      <div className="mt-1 flex justify-between font-mono text-[9px] text-muted-foreground"><span>0:00</span><span>{series.map(s => s.label).join(' / ')}</span><span>{clock(maxT)}</span></div>
    </figure>
  );
}

export function VitalTrends({ readings }: { readings: Reading[] }) {
  const [table, setTable] = useState(false);
  if (readings.length < 2) return <p className="rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground">Trends appear after the first recorded observations beyond the baseline.</p>;
  const teal = 'hsl(var(--primary))', gold = 'hsl(var(--gold))';
  return (
    <div className="space-y-2">
      <div className="grid gap-2 sm:grid-cols-2">
        <Spark title="Heart rate" unit="bpm" readings={readings} series={[{ key: 'hr', label: 'HR', color: teal }]} />
        <Spark title="Blood pressure" unit="mmHg" readings={readings} series={[{ key: 'sbp', label: 'Systolic', color: teal }, { key: 'dbp', label: 'Diastolic', color: gold }]} />
        <Spark title="Oxygen saturation" unit="%" readings={readings} series={[{ key: 'spo2', label: 'SpO2', color: teal }]} />
        <Spark title="Respiratory rate" unit="breaths/min" readings={readings} series={[{ key: 'rr', label: 'RR', color: teal }]} />
      </div>
      <button type="button" className="text-xs font-semibold text-primary underline-offset-2 hover:underline" onClick={() => setTable(t => !t)} aria-expanded={table} data-testid="button-toggle-readings">{table ? 'Hide' : 'Show'} readings table ({readings.length})</button>
      {table && (
        <div className="max-h-56 overflow-auto rounded-xl border border-border">
          <table className="w-full text-left font-mono text-[11px]">
            <thead className="sticky top-0 bg-muted text-muted-foreground"><tr><th className="px-2 py-1.5">Time</th><th>HR bpm</th><th>BP mmHg</th><th>RR /min</th><th>SpO2 %</th><th>Temp C</th></tr></thead>
            <tbody>{readings.map((r, i) => <tr key={i} className="border-t border-border"><td className="px-2 py-1">{clock(r.at)}</td><td>{r.vitals.hr}</td><td>{r.vitals.sbp}/{r.vitals.dbp}</td><td>{r.vitals.rr}</td><td>{r.vitals.spo2}</td><td>{r.vitals.temperature.toFixed(1)}</td></tr>)}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function Confirm({ open, onOpenChange, title, body, action, onConfirm, danger }: { open: boolean; onOpenChange: (o: boolean) => void; title: string; body: string; action: string; onConfirm: () => void; danger?: boolean }) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="rounded-2xl">
        <AlertDialogHeader><AlertDialogTitle>{title}</AlertDialogTitle><AlertDialogDescription>{body}</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel data-testid="button-confirm-cancel">Keep working</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} data-testid="button-confirm-ok" className={danger ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90' : ''}>{action}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function domainTotals(history: SimAttempt[]) {
  const rows: Record<string, { score: number; max: number }> = {};
  history.forEach(a => a.result?.domains.forEach(d => { const r = (rows[d.label] ??= { score: 0, max: 0 }); r.score += d.score; r.max += d.max; }));
  return Object.entries(rows);
}

/** Compact, real simulator progress. Rubric clinsim-v1 only; never merged with OSCE scores. */
export function SimProgressCard({ detailed }: { detailed?: boolean }) {
  const { state } = useSimulations();
  const s = simulationSummary(state);
  const inProgress = Object.values(state.attempts).filter(a => !a.result).length;
  const domains = domainTotals(s.history);
  return (
    <section className="surface p-5 md:p-6" data-testid="card-simulator-progress">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow">Clinical Simulator</p>
          <h2 className="mt-1 text-lg font-bold tracking-tight">Simulated encounters</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">Scored on the separate eight-domain clinsim-v1 rubric. Not combined with OSCE station scores.</p>
        </div>
        <Link href="/simulator" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline" data-testid="link-simulator-progress">Open simulator <ArrowRight size={14} /></Link>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[['Completed', s.completed], ['Average', s.completed ? `${s.average}%` : '--'], ['Pass rate', s.completed ? `${s.passRate}%` : '--'], ['In progress', inProgress]].map(([l, v]) => (
          <div key={l} className="rounded-xl bg-muted/60 px-3 py-2.5"><p className="text-[11px] text-muted-foreground">{l}</p><p className="font-mono text-lg font-semibold tabular-nums" data-testid={`text-sim-${String(l).toLowerCase().replace(/\s/g, '-')}`}>{v}</p></div>
        ))}
      </div>
      {s.completed === 0 ? (
        <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><Activity size={15} className="text-primary" /> No completed encounters yet. Results appear here only after you finish a simulation.</p>
      ) : detailed ? (
        <div className="mt-5 grid gap-6 md:grid-cols-2">
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-[.12em] text-muted-foreground">Domain totals (clinsim-v1)</p>
            {domains.map(([label, v]) => (
              <div key={label}><div className="mb-1 flex justify-between text-xs"><span>{label}</span><span className="font-mono tabular-nums">{v.score}/{v.max}</span></div><Bar value={v.score} max={v.max} tone={v.score / v.max >= 0.7 ? 'success' : 'gold'} /></div>
            ))}
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.12em] text-muted-foreground">Recent encounters</p>
            <ul className="mt-2 divide-y divide-border">
              {s.history.slice(0, 5).map(a => (
                <li key={a.id}><Link href={`/simulator/${a.id}`} className="flex items-center justify-between gap-2 py-2 text-sm hover:text-primary" data-testid={`link-sim-history-${a.id}`}>
                  <span className="truncate">{a.caseId} <span className="text-[11px] text-muted-foreground">{new Date(a.result!.completedAt).toLocaleDateString()}</span></span>
                  <span className="flex items-center gap-2"><span className="font-mono tabular-nums">{a.result!.score}%</span><Chip tone={a.result!.passed ? 'success' : 'warning'}>{a.result!.passed ? 'Pass' : 'Not passed'}</Chip></span>
                </Link></li>
              ))}
            </ul>
            {s.weakAreas.length > 0 && <p className="mt-3 text-xs text-muted-foreground">Focus areas: {s.weakAreas.join(', ')}</p>}
          </div>
        </div>
      ) : (
        s.weakAreas.length > 0 && <p className="mt-4 text-xs text-muted-foreground">Focus areas: {s.weakAreas.slice(0, 3).join(', ')}</p>
      )}
    </section>
  );
}
