import { SimProgressCard } from '@/components/simulation/sim-ui';
import { BarChart3, Clock3, Stethoscope, Target } from 'lucide-react';
import { Bar, Empty, LinkBtn, PageHeader, Stat } from '@/components/kit';
import { completedAttempts, formatDuration, lastNDays, totalSeconds, useLearner } from '@/lib/store';
import { avgScore } from '@/lib/derived';

export default function Analytics() {
  const { state } = useLearner();
  const done = completedAttempts(state);
  const chrono = [...done].reverse().slice(-12);
  const avg = avgScore(state);
  const days = lastNDays(state, 14);
  const maxDay = Math.max(60, ...days.map((d) => d.day.seconds));

  const domains: Record<string, { label: string; sum: number; max: number }> = {};
  done.forEach((a) => a.result?.scoreBreakdown.forEach((d) => {
    const key = `${a.rubricVersion}:${d.category}`;
    const e = (domains[key] ??= { label: `${d.label} · ${a.rubricVersion === 'legacy-v1' ? 'Legacy v1' : 'Clinical v2'}`, sum: 0, max: 0 });
    e.sum += d.score; e.max += d.maxScore;
  }));
  const domainList = Object.entries(domains).map(([k, v]) => ({ k, ...v, pct: v.max ? Math.round((v.sum / v.max) * 100) : 0 })).sort((a, b) => b.pct - a.pct);

  const subjects: Record<string, { n: number; sum: number; best: number }> = {};
  done.forEach((a) => { const e = (subjects[a.subject] ??= { n: 0, sum: 0, best: 0 }); e.n += 1; e.sum += a.result?.score ?? 0; e.best = Math.max(e.best, a.result?.score ?? 0); });

  const modTotals = Object.values(state.activity).reduce((t, d) => ({ osce: t.osce + d.osce, flashcards: t.flashcards + d.flashcards, mcq: t.mcq + d.mcq, cases: t.cases + d.cases }), { osce: 0, flashcards: 0, mcq: 0, cases: 0 });
  const allSec = totalSeconds(state);

  return (
    <div className="mx-auto max-w-[1320px] space-y-6 px-4 py-6 md:px-8 md:py-8">
      <PageHeader eyebrow="Performance analytics" title="How your practice is trending" description="Calculated only from completed attempts and measured active time saved on this device." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={Stethoscope} label="Completed stations" value={done.length} testId="stat-analytics-completed" />
        <Stat icon={Target} label="Average score" value={avg === null ? '--' : `${avg}%`} />
        <Stat icon={BarChart3} label="Best score" value={done.length ? `${Math.max(...done.map((d) => d.result?.score ?? 0))}%` : '--'} />
        <Stat icon={Clock3} label="Learning time" value={formatDuration(allSec)} hint="Visible-tab active time" />
      </div>

      {done.length === 0 ? <Empty icon={BarChart3} title="No completed stations yet" body="Trends, domain strengths and subject breakdowns appear once you complete a station." action={<LinkBtn href="/osce">Start a station</LinkBtn>} /> : (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="surface p-5">
            <h2 className="font-semibold">OSCE score trend</h2>
            <p className="text-xs text-muted-foreground">Last {chrono.length} completed attempts, oldest to newest. Rubrics differ; scores are not directly equivalent.</p>
            <div className="mt-5 flex h-44 items-end gap-2" role="img" aria-label={`Scores: ${chrono.map((c) => c.result?.score ?? 0).join(', ')}`}>
              {chrono.map((a) => (
                <div key={a.id} className="flex h-full min-w-0 flex-1 flex-col items-center gap-1" title={`${a.stationTitle}: ${a.result?.score}%`}>
                  <span className="text-[10px] tabular-nums text-muted-foreground">{a.result?.score}</span>
                  <div className="flex w-full flex-1 items-end"><div className={`w-full rounded-t-md ${a.rubricVersion === 'legacy-v1' ? 'bg-[hsl(var(--gold))]' : 'bg-primary'}`} style={{ height: `${Math.max(2, a.result?.score ?? 0)}%` }} /></div>
                </div>
              ))}
            </div>
            <p className="mt-3 flex gap-4 text-[11px] text-muted-foreground"><span className="flex items-center gap-1"><i className="size-2 rounded-sm bg-primary" /> Clinical v2</span><span className="flex items-center gap-1"><i className="size-2 rounded-sm bg-[hsl(var(--gold))]" /> Legacy v1</span></p>
          </section>

          <section className="surface p-5">
            <h2 className="font-semibold">Strengths and weaknesses by domain</h2>
            <ul className="mt-4 space-y-4">
              {domainList.map((d, i) => (
                <li key={d.k}>
                  <div className="flex justify-between text-sm"><span className="font-medium">{d.label}</span><span className="tabular-nums text-muted-foreground">{d.pct}%{i === 0 && domainList.length > 1 ? ' · strongest' : i === domainList.length - 1 && domainList.length > 1 ? ' · focus area' : ''}</span></div>
                  <div className="mt-1.5"><Bar value={d.pct} tone={i === domainList.length - 1 && domainList.length > 1 ? 'gold' : 'primary'} /></div>
                </li>
              ))}
            </ul>
          </section>

          <section className="surface p-5">
            <h2 className="font-semibold">Subject performance</h2>
            <table className="mt-3 w-full text-sm"><thead><tr className="text-left text-xs text-muted-foreground"><th className="py-2 font-medium">Subject</th><th className="font-medium">Runs</th><th className="font-medium">Average</th><th className="font-medium">Best</th></tr></thead>
              <tbody>{Object.entries(subjects).map(([s, v]) => <tr key={s} className="border-t border-border"><td className="py-2.5">{s}</td><td>{v.n}</td><td>{Math.round(v.sum / v.n)}%</td><td>{v.best}%</td></tr>)}</tbody></table>
          </section>

          <section className="surface p-5">
            <h2 className="font-semibold">Historical scores</h2>
            <ul className="mt-3 max-h-64 divide-y divide-border overflow-y-auto">
              {done.map((a) => <li key={a.id} className="flex justify-between py-2 text-sm"><span className="truncate pr-3">{a.stationTitle}</span><span className="shrink-0 tabular-nums text-muted-foreground">{a.completedAt ? new Date(a.completedAt).toLocaleDateString() : 'Date not recorded'} · {a.result?.score}%</span></li>)}
            </ul>
          </section>
        </div>
      )}

      <section className="surface p-5">
        <h2 className="font-semibold">Learning time</h2>
        <div className="mt-4 grid gap-6 md:grid-cols-[1.5fr_1fr]">
          <div className="flex h-36 items-end gap-1.5" role="img" aria-label="Active minutes over the last 14 days">
            {days.map((d) => <div key={d.key} className="flex h-full min-w-0 flex-1 flex-col items-center gap-1" title={`${d.key}: ${d.day.seconds} active seconds`}><div className="flex w-full flex-1 items-end"><div className="w-full rounded-t bg-primary/80" style={{ height: `${(d.day.seconds / maxDay) * 100}%` }} /></div><span className="text-[9px] text-muted-foreground">{d.key.slice(8)}</span></div>)}
          </div>
          <ul className="space-y-3 text-sm">
            {([['OSCE', modTotals.osce], ['Flashcards', modTotals.flashcards], ['Question bank', modTotals.mcq], ['Clinical cases', modTotals.cases]] as const).map(([l, v]) => (
              <li key={l}><div className="flex justify-between"><span>{l}</span><span className="tabular-nums text-muted-foreground">{formatDuration(v)}</span></div><div className="mt-1"><Bar value={v} max={allSec || 1} /></div></li>
            ))}
          </ul>
        </div>
      </section>
      <SimProgressCard detailed />
    </div>
  );
}
