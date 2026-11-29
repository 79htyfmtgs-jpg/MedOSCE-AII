import { useEffect, useState } from 'react';
import { useSearch } from 'wouter';
import { ArrowLeft, CheckCircle2, FolderHeart, UserRound } from 'lucide-react';
import { CASES, type ClinicalCase } from '@/content/cases';
import { Btn, Chip, Disclaimer, Empty, PageHeader } from '@/components/kit';
import { update, useLearner } from '@/lib/store';
import { useActiveTimer } from '@/lib/use-active-timer';

const SUBJECTS = ['All', ...Array.from(new Set(CASES.map((c) => c.subject)))];
const LEVELS = ['All', 'Foundation', 'Intermediate', 'Advanced'];

function Section({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="surface p-5">
      <h3 className="text-sm font-semibold text-primary">{title}</h3>
      <ul className="mt-2 space-y-1.5 text-sm leading-6">{items.map((i, n) => <li key={n} className="flex gap-2"><span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-[hsl(var(--gold))]" />{i}</li>)}</ul>
    </section>
  );
}

function CaseView({ c, onBack }: { c: ClinicalCase; onBack: () => void }) {
  const { state } = useLearner();
  const [revealed, setRevealed] = useState(false);
  useActiveTimer('cases', true);
  useEffect(() => { update((s) => { if (!s.cases[c.id]) s.cases[c.id] = { openedAt: new Date().toISOString() }; }); }, [c.id]);
  const done = Boolean(state.cases[c.id]?.completedAt);
  return (
    <div className="page-enter mx-auto max-w-4xl space-y-4 px-4 py-6 md:py-8">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary" data-testid="button-back-cases"><ArrowLeft size={15} /> All cases</button>
      <div className="surface p-6">
        <div className="flex flex-wrap gap-1.5"><Chip tone="primary">{c.subject}</Chip><Chip>{c.difficulty}</Chip>{done && <Chip tone="success"><CheckCircle2 size={11} /> Completed</Chip>}</div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight">{c.title}</h1>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-muted/60 p-3"><p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"><UserRound size={13} /> Patient</p><p className="mt-1 text-sm">{c.demographics}</p></div>
          <div className="rounded-xl bg-muted/60 p-3"><p className="text-xs font-semibold text-muted-foreground">Chief complaint</p><p className="mt-1 text-sm">{c.chiefComplaint}</p></div>
        </div>
      </div>
      <Section title="Clinical history" items={c.history} />
      <Section title="Examination findings" items={c.examination} />
      <Section title="Investigation results" items={c.investigations} />
      {!revealed ? (
        <div className="surface flex flex-col items-center p-6 text-center">
          <p className="text-sm font-semibold">Form your own differential before revealing.</p>
          <Btn className="mt-3" onClick={() => setRevealed(true)} data-testid="button-reveal-case">Reveal reasoning and management</Btn>
        </div>
      ) : (
        <>
          <Section title="Differential diagnoses" items={c.differentials} />
          <section className="surface border-primary/30 p-5"><h3 className="text-sm font-semibold text-primary">Final diagnosis</h3><p className="mt-1 text-lg font-bold" data-testid="text-case-diagnosis">{c.diagnosis}</p></section>
          <Section title="Management" items={c.management} />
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
