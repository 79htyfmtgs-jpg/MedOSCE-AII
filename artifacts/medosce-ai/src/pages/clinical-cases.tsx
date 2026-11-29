import { useEffect, useState } from 'react';
import { useSearch } from 'wouter';
import { ArrowLeft, CheckCircle2, FolderHeart, UserRound } from 'lucide-react';
import { CASES, type ClinicalCase } from '@/content/cases';
import { Btn, Chip, Disclaimer, Empty, PageHeader } from '@/components/kit';
import { update, useLearner } from '@/lib/store';
import { useActiveTimer } from '@/lib/use-active-timer';

const SUBJECTS = ['All', ...Array.from(new Set(CASES.map((c) => c.subject)))];
const LEVELS = ['All', 'Foundation', 'Intermediate', 'Advanced'];

type InvStatus = 'available' | 'pending' | 'not-supplied';
/** Conservative: only authored wording decides. A requested test is not a pending result. */
function classifyInvestigation(text: string): InvStatus {
  if (/\b(no|not)\b[^.]*\b(result|tracing|finding|value|radiograph)s?\b[^.]*\b(supplied|available|provided)\b|\bnot supplied\b/i.test(text)) return 'not-supplied';
  if (/\b(pending|awaited|awaiting result|result to follow)\b/i.test(text)) return 'pending';
  if (/\b(show|shows|showed|reveal|revealed|result|level|measured|demonstrat|value of)\b/i.test(text) && !/\b(request|required|order|guided by|selected)\b/i.test(text)) return 'available';
  return 'not-supplied';
}
const INV_META: Record<InvStatus, { label: string; tone: 'success' | 'warning' | 'muted' }> = {
  available: { label: 'Result available', tone: 'success' },
  pending: { label: 'Pending result', tone: 'warning' },
  'not-supplied': { label: 'Result not supplied', tone: 'muted' },
};

function Section({ title, items, testId }: { title: string; items: string[]; testId?: string }) {
  return (
    <section className="surface p-4" data-testid={testId}>
      <h3 className="eyebrow">{title}</h3>
      <ul className="mt-2 space-y-1.5 text-sm leading-6">{items.map((i, n) => <li key={n} className="flex gap-2"><span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-[hsl(var(--gold))]" />{i}</li>)}</ul>
    </section>
  );
}

type Draft = { differential: string; reasoning: string; submitted?: boolean };
const draftKey = (id: string) => `medosce.case-reasoning.${id}`;
function readDraft(id: string): Draft {
  try { const v = JSON.parse(localStorage.getItem(draftKey(id)) ?? 'null'); if (v && typeof v === 'object') return { differential: String(v.differential ?? ''), reasoning: String(v.reasoning ?? ''), submitted: Boolean(v.submitted) }; } catch { /* ignore corrupt draft */ }
  return { differential: '', reasoning: '' };
}

function CaseView({ c, onBack }: { c: ClinicalCase; onBack: () => void }) {
  const { state } = useLearner();
  const [d, setD] = useState<Draft>(() => readDraft(c.id));
  const [storageError, setStorageError] = useState(false);
  useActiveTimer('cases', true);
  useEffect(() => { update((s) => { if (!s.cases[c.id]) s.cases[c.id] = { openedAt: new Date().toISOString() }; }); }, [c.id]);
  useEffect(() => {
    try { localStorage.setItem(draftKey(c.id), JSON.stringify(d)); setStorageError(false); }
    catch { setStorageError(true); }
  }, [c.id, d]);
  const done = Boolean(state.cases[c.id]?.completedAt);
  const revealed = Boolean(d.submitted) || done;
  const ready = d.differential.trim().length >= 3 && d.reasoning.trim().length >= 10;
  const inv = c.investigations.map((t) => ({ t, s: classifyInvestigation(t) }));
  const counts = { available: 0, pending: 0, 'not-supplied': 0 } as Record<InvStatus, number>;
  inv.forEach((i) => { counts[i.s]++; });
  return (
    <div className="page-enter mx-auto max-w-[1200px] space-y-3 px-4 py-5 md:px-6">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary" data-testid="button-back-cases"><ArrowLeft size={15} /> All cases</button>
      {storageError && <p role="alert" className="rounded-lg border border-destructive/30 p-3 text-sm text-destructive">Your reasoning could not be saved on this device. Keep this page open or copy your response before leaving.</p>}
      <div className="surface p-5">
        <div className="flex flex-wrap gap-1.5"><Chip tone="primary">{c.subject}</Chip><Chip>{c.difficulty}</Chip>{done && <Chip tone="success"><CheckCircle2 size={11} /> Completed</Chip>}</div>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">{c.title}</h1>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <div className="rounded-lg bg-muted/60 p-3"><p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"><UserRound size={13} /> Patient profile</p><p className="mt-1 text-sm">{c.demographics}</p></div>
          <div className="rounded-lg bg-muted/60 p-3"><p className="text-xs font-semibold text-muted-foreground">Chief complaint</p><p className="mt-1 text-sm">{c.chiefComplaint}</p></div>
        </div>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Section title="Clinical history" items={c.history} />
        <div className="space-y-3">
          <Section title="Examination findings" items={c.examination} />
          <section className="surface p-4" data-testid="section-investigations">
            <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="eyebrow">Investigations</h3>
              <span className="flex flex-wrap gap-1">{(Object.keys(counts) as InvStatus[]).map((k) => <Chip key={k} tone={INV_META[k].tone}>{INV_META[k].label}: {counts[k]}</Chip>)}</span></div>
            <ul className="mt-2 space-y-2">{inv.map((i, n) => (
              <li key={n} className="rounded-lg border border-border p-2.5 text-sm leading-6" data-testid={`investigation-${n}`}>
                <Chip tone={INV_META[i.s].tone}>{INV_META[i.s].label}</Chip><p className="mt-1">{i.t}</p>
              </li>))}</ul>
            <p className="mt-2 text-[11px] text-muted-foreground">Ordering or requesting a test does not make a result pending or available. No ECG, troponin or imaging value is shown unless the source case states it.</p>
          </section>
        </div>
      </div>
      {!revealed ? (
        <section className="surface p-5" aria-labelledby="reasoning-title" data-testid="section-reasoning-gate">
          <h2 id="reasoning-title" className="text-base font-bold">Commit to your reasoning</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">Diagnosis, management and learning points stay hidden until you record a differential and a short justification. Drafts save on this device.</p>
          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            <label className="text-xs font-semibold">Your differential diagnosis
              <textarea value={d.differential} onChange={(e) => setD({ ...d, differential: e.target.value })} rows={4} maxLength={1000} placeholder="Rank your most likely and must-not-miss diagnoses" data-testid="input-case-differential" className="mt-1 w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm font-normal outline-none focus:border-primary/50" />
            </label>
            <label className="text-xs font-semibold">Clinical reasoning
              <textarea value={d.reasoning} onChange={(e) => setD({ ...d, reasoning: e.target.value })} rows={4} maxLength={1500} placeholder="Which findings support or argue against your leading diagnosis?" data-testid="input-case-reasoning" className="mt-1 w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm font-normal outline-none focus:border-primary/50" />
            </label>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">{ready ? 'Ready to reveal.' : 'Add a differential and at least a sentence of reasoning.'}</span>
            <Btn disabled={!ready} onClick={() => setD({ ...d, submitted: true })} data-testid="button-reveal-case">Submit and reveal</Btn>
          </div>
        </section>
      ) : (
        <>
          {(d.differential || d.reasoning) && (
            <section className="surface border-[hsl(var(--gold)/.4)] p-4" data-testid="section-learner-reasoning">
              <h3 className="eyebrow">Your reasoning</h3>
              <div className="mt-2 grid gap-3 text-sm leading-6 lg:grid-cols-2"><p className="whitespace-pre-wrap"><span className="font-semibold">Differential: </span>{d.differential}</p><p className="whitespace-pre-wrap"><span className="font-semibold">Reasoning: </span>{d.reasoning}</p></div>
            </section>
          )}
          <div className="grid gap-3 lg:grid-cols-2">
            <Section title="Differential diagnoses" items={c.differentials} />
            <div className="space-y-3">
              <section className="surface border-primary/30 p-4"><h3 className="eyebrow">Final diagnosis</h3><p className="mt-1 text-base font-bold" data-testid="text-case-diagnosis">{c.diagnosis}</p></section>
              <Section title="Management" items={c.management} />
            </div>
          </div>
          <Section title="Learning points" items={c.learningPoints} />
          <div className="flex justify-end">
            <Btn onClick={() => update((s) => { s.cases[c.id] = { openedAt: s.cases[c.id]?.openedAt ?? new Date().toISOString(), completedAt: done ? undefined : new Date().toISOString() }; })} variant={done ? 'secondary' : 'primary'} data-testid="button-complete-case">
              {done ? 'Mark as not completed' : 'Mark case as completed'}
            </Btn>
          </div>
        </>
      )}
      <Disclaimer>Authored educational vignette. Investigation results are not supplied unless explicitly present in the source scenario; diagnoses remain provisional. Management requires local-guideline and qualified clinician review.</Disclaimer>
    </div>
  );
}

export default function ClinicalCases() {
  const { state } = useLearner();
  const searchParams = useSearch();
  const [subject, setSubject] = useState('All');
  const [level, setLevel] = useState('All');
  const [openId, setOpenId] = useState<string | null>(() => new URLSearchParams(window.location.search).get('case'));
  useEffect(() => { setOpenId(new URLSearchParams(searchParams).get('case')); }, [searchParams]);
  const open = CASES.find((c) => c.id === openId);
  if (open) return <CaseView key={open.id} c={open} onBack={() => setOpenId(null)} />;
  const list = CASES.filter((c) => (subject === 'All' || c.subject === subject) && (level === 'All' || c.difficulty === level));
  return (
    <div className="mx-auto max-w-[1320px] space-y-6 px-4 py-6 md:px-8 md:py-8">
      <PageHeader eyebrow="Clinical cases" title="Case library" description="Read like a clinician: history, examination and results first, then commit to a diagnosis before revealing." />
      <div className="flex flex-wrap gap-2">
        <select value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="Specialty" className="h-10 rounded-xl border border-border bg-card px-3 text-sm" data-testid="select-case-subject">{SUBJECTS.map((s) => <option key={s} value={s}>{s === 'All' ? 'All specialties' : s}</option>)}</select>
        <select value={level} onChange={(e) => setLevel(e.target.value)} aria-label="Difficulty" className="h-10 rounded-xl border border-border bg-card px-3 text-sm" data-testid="select-case-level">{LEVELS.map((s) => <option key={s} value={s}>{s === 'All' ? 'All difficulties' : s}</option>)}</select>
      </div>
      {list.length === 0 ? <Empty icon={FolderHeart} title="No cases match" body="Try a different specialty or difficulty." /> : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((c) => {
            const st = state.cases[c.id];
            return (
              <button key={c.id} type="button" onClick={() => setOpenId(c.id)} className="surface lift flex flex-col p-5 text-left" data-testid={`card-case-${c.id}`}>
                <div className="flex w-full justify-between"><Chip tone="primary">{c.subject}</Chip>{st?.completedAt ? <Chip tone="success">Completed</Chip> : st ? <Chip tone="gold">Opened</Chip> : <Chip>{c.difficulty}</Chip>}</div>
                <h3 className="mt-4 font-bold">{c.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{c.demographics}</p>
                <p className="mt-3 text-xs text-muted-foreground">{c.difficulty} · {c.chiefComplaint}</p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
