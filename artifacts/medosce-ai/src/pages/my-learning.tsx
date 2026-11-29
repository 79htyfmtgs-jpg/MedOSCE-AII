import { useState } from 'react';
import { Link } from 'wouter';
import { BookOpen, Check, GraduationCap, Plus, Trash2 } from 'lucide-react';
import { CASES } from '@/content/cases';
import { MCQS } from '@/content/mcqs';
import { Btn, Chip, Empty, PageHeader } from '@/components/kit';
import { formatDuration, update, useLearner } from '@/lib/store';
import { dueCards } from '@/lib/derived';

export default function MyLearning() {
  const { state } = useLearner();
  const [title, setTitle] = useState('');
  const attempts = Object.values(state.attempts).sort((a, b) => (b.completedAt ?? b.startedAt).localeCompare(a.completedAt ?? a.startedAt));
  const add = () => {
    const t = title.trim();
    if (!t) return;
    update((s) => { s.plan.push({ id: `plan-${Date.now()}`, title: t, done: false, createdAt: new Date().toISOString() }); });
    setTitle('');
  };
  const bookmarked = MCQS.filter((q) => state.bookmarks.includes(q.id));
  const casesOpened = CASES.filter((c) => state.cases[c.id]);
  const due = dueCards(state).length;

  return (
    <div className="mx-auto max-w-[1320px] space-y-6 px-4 py-6 md:px-8 md:py-8">
      <PageHeader eyebrow="My learning" title="Your plan and history" description="Everything here comes from activity saved on this device." />
      <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
        <section className="surface p-5">
          <h2 className="font-semibold">Learning plan</h2>
          <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); add(); }}>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a goal, e.g. Revise chest pain differentials" aria-label="New plan item" maxLength={140} data-testid="input-plan-item" className="h-10 flex-1 rounded-xl border border-border bg-card px-3 text-sm outline-none focus:border-primary/50" />
            <Btn type="submit" disabled={!title.trim()} aria-label="Add plan item" data-testid="button-add-plan"><Plus size={15} /></Btn>
          </form>
          {state.plan.length === 0 ? <div className="mt-4"><Empty icon={GraduationCap} title="Your plan is empty" body="Add goals here, or send revision topics from any station feedback page." /></div> : (
            <ul className="mt-4 space-y-2">
              {state.plan.map((p) => (
                <li key={p.id} className="flex items-center gap-3 rounded-xl border border-border p-3" data-testid={`plan-item-${p.id}`}>
                  <button type="button" onClick={() => update((s) => { const i = s.plan.find((x) => x.id === p.id); if (i) i.done = !i.done; })} aria-pressed={p.done} aria-label={p.done ? 'Mark not done' : 'Mark done'} className={`grid size-5 shrink-0 place-items-center rounded-md border ${p.done ? 'border-primary bg-primary text-primary-foreground' : 'border-input'}`}>{p.done && <Check size={12} strokeWidth={3} />}</button>
                  <span className={`flex-1 text-sm ${p.done ? 'text-muted-foreground line-through' : ''}`}>{p.title}</span>
                  <button type="button" onClick={() => update((s) => { s.plan = s.plan.filter((x) => x.id !== p.id); })} aria-label="Delete plan item" className="rounded-lg p-1.5 text-muted-foreground hover:text-destructive"><Trash2 size={15} /></button>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-5 grid grid-cols-3 gap-2 text-center text-xs">
            <Link href="/flashcards" className="rounded-xl bg-muted/60 p-3 hover:bg-muted"><p className="text-lg font-bold">{due}</p>cards due</Link>
            <Link href="/question-bank" className="rounded-xl bg-muted/60 p-3 hover:bg-muted"><p className="text-lg font-bold">{bookmarked.length}</p>bookmarks</Link>
            <Link href="/clinical-cases" className="rounded-xl bg-muted/60 p-3 hover:bg-muted"><p className="text-lg font-bold">{casesOpened.length}</p>cases opened</Link>
          </div>
        </section>

        <section className="surface p-5">
          <h2 className="font-semibold">OSCE attempt history</h2>
          {attempts.length === 0 ? <div className="mt-4"><Empty icon={BookOpen} title="No attempts yet" body="Every station you start is recorded here with its status and measured time." /></div> : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-2 font-medium">Station</th><th className="font-medium">Date</th><th className="font-medium">Active</th><th className="font-medium">Result</th><th /></tr></thead>
                <tbody>
                  {attempts.map((a) => (
                    <tr key={a.id} className="border-t border-border" data-testid={`row-attempt-${a.id}`}>
                      <td className="py-2.5 pr-3"><p className="font-medium">{a.stationTitle}</p><p className="text-xs text-muted-foreground">{a.subject}{a.rubricVersion === 'legacy-v1' ? ' · legacy rubric' : ''}</p></td>
                      <td className="whitespace-nowrap pr-3 text-xs">{(a.completedAt ?? a.startedAt) ? new Date(a.completedAt ?? a.startedAt).toLocaleDateString() : 'Not recorded'}</td>
                      <td className="pr-3 text-xs tabular-nums">{formatDuration(a.activeSeconds)}</td>
                      <td className="pr-3">{a.status === 'completed' ? <Chip tone="primary">{a.result?.score ?? 0}%</Chip> : a.status === 'lost' ? <Chip tone="warning">Ended</Chip> : <Chip tone="gold">Open</Chip>}</td>
                      <td><Link href={a.status === 'completed' ? `/results/${a.id}` : `/practice/${a.id}`} className="text-xs font-semibold text-primary">{a.status === 'completed' ? 'Feedback' : 'Open'}</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
