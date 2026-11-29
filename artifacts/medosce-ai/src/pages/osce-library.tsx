import { useEffect, useMemo, useState } from 'react';
import { useSearch } from 'wouter';
import { ArrowRight, CheckCircle2, Clock3, Info, RefreshCw, Search, Stethoscope } from 'lucide-react';
import { getListStationLibraryQueryKey, useListStationLibrary } from '@workspace/api-client-react';
import type { StationLibraryItem } from '@workspace/api-client-react';
import { Btn, Chip, Disclaimer, Empty, PageHeader, StationIcon } from '@/components/kit';
import { useLearner } from '@/lib/store';
import { useStartStation } from '@/lib/use-start-station';

const SPECIALTIES: { id: string; label: string; match: RegExp }[] = [
  { id: 'medicine', label: 'Medicine', match: /medicine|cardio|respir|neuro|gastro|endocr|renal|internal/i },
  { id: 'surgery', label: 'Surgery', match: /surg/i },
  { id: 'paeds', label: 'Pediatrics', match: /paed|pedia|child|neonat/i },
  { id: 'obgyn', label: 'Obstetrics and Gynecology', match: /obstet|gynae|gyne|o&g|pregnan/i },
  { id: 'ortho', label: 'Orthopedics', match: /ortho|musculo|trauma/i },
  { id: 'psych', label: 'Psychiatry', match: /psych|mental/i },
  { id: 'em', label: 'Emergency Medicine', match: /emergenc|acute/i },
  { id: 'community', label: 'Community Medicine', match: /community|public|general practice|primary/i },
];

function specialtyOf(s: StationLibraryItem) {
  const text = `${s.subjectGroup} ${s.subject}`;
  // Specific groups must precede the broad "medicine" stem.
  return [...SPECIALTIES.filter(sp => sp.id !== 'medicine'), SPECIALTIES[0]!].find((sp) => sp.match.test(text))?.id ?? 'other';
}

export default function OsceLibrary() {
  const q = useListStationLibrary({ query: { queryKey: getListStationLibraryQueryKey() } });
  const { state } = useLearner();
  const { start, startingId } = useStartStation();
  const [search, setSearch] = useState(() => new URLSearchParams(window.location.search).get('q') ?? '');
  const searchParams = useSearch();
  useEffect(() => { setSearch(new URLSearchParams(searchParams).get('q') ?? ''); }, [searchParams]);
  const [spec, setSpec] = useState('all');
  const [level, setLevel] = useState('All levels');
  const [status, setStatus] = useState('all');
  const stations = q.data ?? [];
  const levels = useMemo(() => ['All levels', ...Array.from(new Set(stations.map((s) => s.level)))], [stations]);

  const completion = useMemo(() => {
    const m: Record<string, { best: number; runs: number }> = {};
    Object.values(state.attempts).forEach((a) => {
      if (a.status !== 'completed') return;
      const e = (m[a.stationId] ??= { best: 0, runs: 0 });
      e.runs += 1; e.best = Math.max(e.best, a.result?.score ?? 0);
    });
    return m;
  }, [state.attempts]);

  const filtered = stations.filter((s) => {
    const t = search.trim().toLowerCase();
    const text = `${s.title} ${s.subject} ${s.subjectGroup} ${s.shortTitle} ${s.brief}`.toLowerCase();
    const done = Boolean(completion[s.id]);
    return (!t || text.includes(t)) && (spec === 'all' || specialtyOf(s) === spec) && (level === 'All levels' || s.level === level)
      && (status === 'all' || (status === 'done' ? done : status === 'todo' ? !done && s.status !== 'planned' : s.status === 'planned'));
  });
  const reset = () => { setSearch(''); setSpec('all'); setLevel('All levels'); setStatus('all'); };

  return (
    <div className="mx-auto max-w-[1320px] space-y-6 px-4 py-6 md:px-8 md:py-8">
      <PageHeader eyebrow="OSCE simulator" title="Station library" description="Every original station is preserved. Pick one, then work through introduction, history, examination, investigations, reasoning and management." />
      <div className="surface space-y-4 p-4">
        <div className="flex flex-col gap-2 md:flex-row">
          <label className="relative flex-1">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by title, subject or presentation" aria-label="Search stations" data-testid="input-search-stations" className="h-10 w-full rounded-xl border border-border bg-card pl-9 pr-3 text-sm outline-none focus:border-primary/50" />
          </label>
          <select value={level} onChange={(e) => setLevel(e.target.value)} aria-label="Filter by level" data-testid="select-station-level" className="h-10 rounded-xl border border-border bg-card px-3 text-sm">{levels.map((l) => <option key={l}>{l}</option>)}</select>
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by completion" data-testid="select-station-status" className="h-10 rounded-xl border border-border bg-card px-3 text-sm">
            <option value="all">All statuses</option><option value="todo">Not completed</option><option value="done">Completed</option><option value="planned">Planned</option>
          </select>
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Specialty">
          {[{ id: 'all', label: 'All specialties' }, ...SPECIALTIES, { id: 'other', label: 'Other specialties' }].map((s) => (
            <button key={s.id} type="button" onClick={() => setSpec(s.id)} aria-pressed={spec === s.id} data-testid={`filter-specialty-${s.id}`}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${spec === s.id ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}`}>{s.label}</button>
          ))}
        </div>
      </div>

      {q.isLoading && <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" data-testid="loading-stations">{[1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="h-60 animate-pulse rounded-2xl bg-muted" />)}</div>}
      {q.isError && (
        <div className="flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-6" data-testid="error-stations">
          <Info className="text-destructive" size={18} />
          <div><p className="font-semibold">The station library did not load</p><p className="text-sm text-muted-foreground">The practice server may be unavailable. Your saved progress is unaffected.</p>
            <Btn variant="secondary" className="mt-3" onClick={() => q.refetch()} data-testid="button-retry-stations"><RefreshCw size={14} /> Try again</Btn></div>
        </div>
      )}
      {!q.isLoading && !q.isError && stations.length === 0 && <Empty icon={Stethoscope} title="No stations available" body="The server returned an empty library." />}
      {!q.isLoading && stations.length > 0 && filtered.length === 0 && <Empty icon={Search} title="No stations match" body="Try a different specialty or clear your filters." action={<Btn variant="secondary" onClick={reset} data-testid="button-clear-station-filter">Clear filters</Btn>} />}

      <p className="text-xs text-muted-foreground" data-testid="text-station-count">{filtered.length} of {stations.length} stations</p>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((s) => {
          const planned = s.status === 'planned';
          const c = completion[s.id];
          return (
            <article key={s.id} className="surface lift flex flex-col p-5" data-testid={`card-station-${s.id}`}>
              <div className="flex items-start justify-between gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-secondary text-primary"><StationIcon name={s.icon} /></span>
                <div className="flex flex-wrap justify-end gap-1.5">
                  <Chip>{s.level}</Chip>
                  {planned ? <Chip>Planned</Chip> : c ? <Chip tone="success"><CheckCircle2 size={11} /> Best {c.best}%</Chip> : <Chip tone="primary">Not attempted</Chip>}
                </div>
              </div>
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-[hsl(var(--gold))]">{s.subjectGroup} · {s.subject}</p>
              <h3 className="mt-1 text-[17px] font-bold leading-snug">{s.title}</h3>
              <p className="mt-1.5 line-clamp-2 text-sm leading-5 text-muted-foreground">{s.brief}</p>
              <p className="mt-2 text-xs text-muted-foreground">Category: {[...new Set(s.checklist.map(item => item.category))].join(' · ')}</p>
              <details className="mt-3 text-xs text-muted-foreground">
                <summary className="cursor-pointer font-semibold text-primary">Station blueprint</summary>
                <div className="mt-2 space-y-2 leading-5">
                  <p><strong className="text-foreground">Setting:</strong> {s.clinicalSetting}</p>
                  <p><strong className="text-foreground">Scenario:</strong> {s.patientScenario}</p>
                  <BL t="Learning objectives" items={s.learningObjectives} />
                  <BL t="Expected history responses" items={s.expectedHistoryResponses} />
                  <BL t="Examination tasks" items={s.examinationTasks} />
                  <BL t="Investigations" items={s.relevantInvestigations} />
                  <BL t="Critical safety actions" items={s.criticalSafetyActions} />
                  <BL t="Original checklist" items={s.checklist.map(item => `${item.label} (${item.category})`)} />
                  <p><strong className="text-foreground">Legacy blueprint rubric:</strong> {s.scoringRubric} New runs use the weighted clinical v2 rubric shown in the workspace.</p>
                  <BL t="Targeted feedback" items={s.targetedFeedback} />
                  <Disclaimer />
                </div>
              </details>
              <div className="mt-auto flex items-center justify-between border-t border-border pt-4 mt-4">
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><Clock3 size={13} /> {s.durationMinutes} min{c ? ` · ${c.runs} run${c.runs > 1 ? 's' : ''}` : ''}</span>
                <Btn onClick={() => start(s.id)} disabled={planned || startingId !== null} data-testid={`button-start-station-${s.id}`}>
                  {startingId === s.id ? <><RefreshCw size={14} className="animate-spin" /> Opening</> : planned ? 'Not yet available' : <>{c ? 'Practise again' : 'Start practice'} <ArrowRight size={14} /></>}
                </Btn>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function BL({ t, items }: { t: string; items: string[] }) {
  if (!items?.length) return null;
  return <div><p className="font-semibold text-foreground">{t}</p><ul className="ml-4 list-disc">{items.map((i, n) => <li key={n}>{i}</li>)}</ul></div>;
}
