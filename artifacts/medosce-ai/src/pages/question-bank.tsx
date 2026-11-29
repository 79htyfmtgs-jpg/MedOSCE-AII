import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Bookmark, BookmarkCheck, CheckCircle2, Clock3, ListChecks, Play, RotateCcw, XCircle } from 'lucide-react';
import { MCQS, type Mcq } from '@/content/mcqs';
import { Bar, Btn, Chip, Disclaimer, Empty, PageHeader, Stat } from '@/components/kit';
import { update, useLearner } from '@/lib/store';
import { clock, useActiveTimer } from '@/lib/use-active-timer';

type Mode = 'practice' | 'timed' | 'bookmarks' | 'incorrect';
const SUBJECTS = ['All subjects', ...Array.from(new Set(MCQS.map((q) => q.subject)))];

function toggleBookmark(id: string) {
  update((s) => { s.bookmarks = s.bookmarks.includes(id) ? s.bookmarks.filter((b) => b !== id) : [...s.bookmarks, id]; });
}

function Quiz({ questions, mode, onExit }: { questions: Mcq[]; mode: Mode; onExit: () => void }) {
  const { state } = useLearner();
  const timed = mode === 'timed';
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [finished, setFinished] = useState(false);
  const { seconds } = useActiveTimer('mcq', !finished);
  const limit = questions.length * 60;
  const logged = useRef(false);
  const q = questions[idx];
  const chosen = q ? answers[q.id] : undefined;
  const reveal = !timed && chosen !== undefined;

  const record = (question: Mcq, choice: number) => {
    update((s) => {
      const prev = s.mcq[question.id];
      s.mcq[question.id] = { selected: choice, correct: choice === question.answer, answeredAt: new Date().toISOString(), attempts: (prev?.attempts ?? 0) + 1 };
    });
  };
  const choose = (i: number) => {
    if (!q || (chosen !== undefined && !timed) || finished) return;
    setAnswers((a) => ({ ...a, [q.id]: i }));
    if (!timed) record(q, i);
  };
  const finish = () => {
    if (logged.current) return;
    logged.current = true;
    if (timed) questions.forEach((qq) => { if (answers[qq.id] !== undefined) record(qq, answers[qq.id]!); });
    const correct = questions.filter((qq) => answers[qq.id] === qq.answer).length;
    update((s) => { s.mcqSessions.push({ id: `mcq-${Date.now()}`, mode: timed ? 'timed' : 'practice', total: questions.length, correct, completedAt: new Date().toISOString(), seconds }); });
    setFinished(true);
  };
  const finishRef = useRef(finish);
  finishRef.current = finish;
  useEffect(() => { if (timed && !finished && seconds >= limit) finishRef.current(); }, [timed, finished, seconds, limit]);

  if (finished) {
    const correct = questions.filter((qq) => answers[qq.id] === qq.answer).length;
    return (
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-6 md:py-8">
        <div className="surface p-6 text-center" data-testid="card-quiz-summary">
          <p className="eyebrow">{timed ? 'Timed test' : 'Practice'} complete</p>
          <p className="mt-2 text-4xl font-extrabold">{correct}/{questions.length}</p>
          <p className="mt-1 text-sm text-muted-foreground">{Object.keys(answers).length} answered · {clock(seconds)} active</p>
          <Btn className="mt-4" onClick={onExit} data-testid="button-quiz-done">Back to question bank</Btn>
        </div>
        {questions.map((qq) => {
          const a = answers[qq.id];
          return (
            <div key={qq.id} className="surface p-5">
              <p className="text-sm font-semibold">{qq.stem}</p>
              <p className={`mt-2 text-sm ${a === qq.answer ? 'text-success' : 'text-destructive'}`}>{a === undefined ? 'Not answered' : a === qq.answer ? 'Correct' : `Your answer: ${qq.options[a]}`}</p>
              <p className="mt-1 text-sm"><strong>Answer:</strong> {qq.options[qq.answer]}</p>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">{qq.explanation}</p>
            </div>
          );
        })}
      </div>
    );
  }
  if (!q) return null;
  const marked = state.bookmarks.includes(q.id);
  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-6 md:py-8">
      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={onExit} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary"><ArrowLeft size={15} /> Exit</button>
        <div className="flex items-center gap-2">
          {timed && <Chip tone={limit - seconds < 60 ? 'danger' : 'primary'}><Clock3 size={12} /> {clock(limit - seconds)}</Chip>}
          <span className="text-sm tabular-nums text-muted-foreground">{idx + 1}/{questions.length}</span>
        </div>
      </div>
      <Bar value={idx + 1} max={questions.length} />
      <section className="surface p-6" data-testid={`card-question-${q.id}`}>
        <div className="flex items-start justify-between gap-3"><Chip>{q.subject}</Chip>
          <button type="button" onClick={() => toggleBookmark(q.id)} aria-pressed={marked} aria-label={marked ? 'Remove bookmark' : 'Bookmark question'} className="rounded-lg p-1.5 text-muted-foreground hover:text-primary" data-testid="button-bookmark">{marked ? <BookmarkCheck size={18} className="text-[hsl(var(--gold))]" /> : <Bookmark size={18} />}</button>
        </div>
        <p className="mt-4 text-[17px] font-semibold leading-7">{q.stem}</p>
        <div className="mt-5 space-y-2" role="radiogroup" aria-label="Answer options">
          {q.options.map((o, i) => {
            const isChosen = chosen === i;
            const tone = reveal ? (i === q.answer ? 'border-[hsl(var(--success))] bg-success-soft' : isChosen ? 'border-destructive bg-destructive/5' : 'border-border') : isChosen ? 'border-primary bg-secondary' : 'border-border hover:border-primary/40';
            return (
              <button key={i} type="button" role="radio" aria-checked={isChosen} onClick={() => choose(i)} disabled={reveal} data-testid={`option-${i}`}
                className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors ${tone}`}>
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-xs font-bold">{String.fromCharCode(65 + i)}</span>
                <span className="flex-1">{o}</span>
                {reveal && i === q.answer && <CheckCircle2 size={16} className="text-success" />}
                {reveal && isChosen && i !== q.answer && <XCircle size={16} className="text-destructive" />}
              </button>
            );
          })}
        </div>
        {reveal && <div className="mt-4 rounded-xl bg-muted/60 p-4 text-sm leading-6" data-testid="text-explanation"><strong>{chosen === q.answer ? 'Correct.' : 'Not quite.'}</strong> {q.explanation}</div>}
      </section>
      <div className="flex justify-between">
        <Btn variant="ghost" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>Previous</Btn>
        {idx < questions.length - 1 ? <Btn onClick={() => setIdx(idx + 1)} disabled={!timed && chosen === undefined} data-testid="button-next-question">Next</Btn>
          : <Btn onClick={finish} disabled={!timed && chosen === undefined} data-testid="button-finish-quiz">Finish</Btn>}
      </div>
    </div>
  );
}

export default function QuestionBank() {
  const { state } = useLearner();
  const [subject, setSubject] = useState('All subjects');
  const [run, setRun] = useState<{ mode: Mode; qs: Mcq[] } | null>(null);
  const pool = useMemo(() => MCQS.filter((q) => subject === 'All subjects' || q.subject === subject), [subject]);
  const incorrect = pool.filter((q) => state.mcq[q.id] && !state.mcq[q.id]!.correct);
  const marked = pool.filter((q) => state.bookmarks.includes(q.id));
  const answered = Object.values(state.mcq);
  const pct = answered.length ? Math.round((answered.filter((a) => a.correct).length / answered.length) * 100) : null;

  if (run) return <Quiz key={run.mode + run.qs.length} questions={run.qs} mode={run.mode} onExit={() => setRun(null)} />;

  const bySubject = SUBJECTS.slice(1).map((s) => {
    const qs = MCQS.filter((q) => q.subject === s);
    const ans = qs.filter((q) => state.mcq[q.id]);
    return { s, total: qs.length, answered: ans.length, correct: ans.filter((q) => state.mcq[q.id]!.correct).length };
  });

  return (
    <div className="mx-auto max-w-[1320px] space-y-6 px-4 py-6 md:px-8 md:py-8">
      <PageHeader eyebrow="Question bank" title="Single best answer practice" description="Practise with instant explanations, or sit a timed test and review at the end." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={ListChecks} label="Answered" value={`${answered.length}/${MCQS.length}`} testId="stat-mcq-answered" />
        <Stat icon={CheckCircle2} label="Accuracy (latest answers)" value={pct === null ? '--' : `${pct}%`} testId="stat-mcq-accuracy" />
        <Stat icon={Bookmark} label="Bookmarked" value={state.bookmarks.length} />
        <Stat icon={RotateCcw} label="To revise" value={Object.values(state.mcq).filter((m) => !m.correct).length} />
      </div>
      {state.mcqSessions.length > 0 && (
        <section className="surface p-5" data-testid="saved-quiz-results">
          <h2 className="font-semibold">Saved test results</h2>
          <p className="mt-1 text-xs text-muted-foreground">Submitted session summaries stay available after reload. Answer accuracy above reflects your latest answer to each question.</p>
          <ul className="mt-3 divide-y divide-border">
            {[...state.mcqSessions].reverse().slice(0, 20).map(test => (
              <li key={test.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <span><strong>{test.mode === 'timed' ? 'Timed test' : 'Practice session'}</strong><span className="ml-2 text-xs text-muted-foreground">{new Date(test.completedAt).toLocaleString()}</span></span>
                <span className="tabular-nums">{test.correct}/{test.total} correct · {clock(test.seconds)} active</span>
              </li>
            ))}
          </ul>
          {state.mcqSessions.length > 20 && <p className="mt-2 text-xs text-muted-foreground">Showing the 20 most recent submitted sessions. All records remain in your backup.</p>}
        </section>
      )}
      <section className="surface space-y-4 p-5">
        <label className="flex flex-col gap-1 text-sm sm:max-w-xs"><span className="text-xs font-semibold text-muted-foreground">Subject</span>
          <select value={subject} onChange={(e) => setSubject(e.target.value)} className="h-10 rounded-xl border border-border bg-card px-3" data-testid="select-mcq-subject">{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</select>
        </label>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { mode: 'practice' as Mode, title: 'Practice mode', body: `${pool.length} questions, explanation after each.`, qs: pool, icon: Play },
            { mode: 'timed' as Mode, title: 'Timed test', body: `${pool.length} questions, 60 seconds each.`, qs: pool, icon: Clock3 },
            { mode: 'incorrect' as Mode, title: 'Incorrect revision', body: `${incorrect.length} questions you got wrong.`, qs: incorrect, icon: RotateCcw },
            { mode: 'bookmarks' as Mode, title: 'Bookmarks', body: `${marked.length} saved questions.`, qs: marked, icon: Bookmark },
          ].map((m) => (
            <button key={m.mode} type="button" disabled={!m.qs.length} onClick={() => setRun({ mode: m.mode, qs: m.qs })} data-testid={`button-mode-${m.mode}`}
              className="lift flex flex-col items-start rounded-xl border border-border bg-card p-4 text-left disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0">
              <m.icon size={18} className="text-primary" /><span className="mt-3 text-sm font-semibold">{m.title}</span><span className="mt-1 text-xs text-muted-foreground">{m.body}</span>
            </button>
          ))}
        </div>
      </section>
      <section className="surface p-5">
        <h2 className="font-semibold">Performance by subject</h2>
        {answered.length === 0 ? <div className="mt-4"><Empty icon={ListChecks} title="No answers yet" body="Subject accuracy appears once you answer questions." /></div> : (
          <div className="mt-4 overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-xs text-muted-foreground"><th className="py-2 font-medium">Subject</th><th className="font-medium">Answered</th><th className="font-medium">Correct</th><th className="w-1/3 font-medium">Accuracy</th></tr></thead>
            <tbody>{bySubject.map((r) => <tr key={r.s} className="border-t border-border"><td className="py-2.5">{r.s}</td><td>{r.answered}/{r.total}</td><td>{r.correct}</td><td>{r.answered ? <div className="flex items-center gap-2"><div className="flex-1"><Bar value={r.correct} max={r.answered} /></div><span className="w-10 text-xs tabular-nums">{Math.round((r.correct / r.answered) * 100)}%</span></div> : <span className="text-xs text-muted-foreground">--</span>}</td></tr>)}</tbody></table></div>
        )}
      </section>
      <Disclaimer />
    </div>
  );
}
