import type { CSSProperties } from 'react';
import { useParams } from 'wouter';
import { AlertOctagon, ArrowLeft, BookmarkPlus, CheckCircle2, CircleDashed, FileText, Lightbulb, RefreshCw, Sparkles, ThumbsUp } from 'lucide-react';
import { Bar, Btn, Chip, Disclaimer, Empty, LinkBtn } from '@/components/kit';
import { readLegacyResult, formatDuration, update, useLearner } from '@/lib/store';
import { useStartStation } from '@/lib/use-start-station';
import type { ResultsX } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';

function legacyResult(id: string): ResultsX | null {
  return readLegacyResult(id);
}

function List({ title, items, icon: Icon, tone, empty, testId }: { title: string; items: string[]; icon: typeof CheckCircle2; tone: string; empty: string; testId: string }) {
  return (
    <section className="surface p-5" data-testid={testId}>
      <h3 className="flex items-center gap-2 text-sm font-semibold"><Icon size={16} className={tone} /> {title}</h3>
      {items.length ? <ul className="mt-3 space-y-2 text-sm leading-6">{items.map((i, n) => <li key={n} className="flex gap-2"><span className={`mt-2.5 size-1.5 shrink-0 rounded-full bg-current ${tone}`} />{i}</li>)}</ul>
        : <p className="mt-2 text-sm text-muted-foreground">{empty}</p>}
    </section>
  );
}

export default function Results() {
  const { id = '' } = useParams<{ id: string }>();
  const { state } = useLearner();
  const attempt = state.attempts[id];
  const result = attempt?.result ?? legacyResult(id);
  const { start, startingId } = useStartStation();
  const { toast } = useToast();

  if (!result) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <Empty icon={FileText} title="No feedback saved for this attempt" body="Feedback appears after a station is completed on this device. If you cleared local data, earlier results cannot be recovered." action={<LinkBtn href="/osce" testId="link-results-library"><ArrowLeft size={15} /> Station library</LinkBtn>} />
      </div>
    );
  }

  const rubric = result.rubricVersion ?? attempt?.rubricVersion ?? 'legacy-v1';
  const score = Math.max(0, Math.min(100, result.score));
  const done = result.feedback.filter((f) => f.status === 'covered');
  const missed = result.feedback.filter((f) => f.status === 'missed');
  const critical = result.criticalErrors ?? [];
  const strengths = result.strengths ?? [];
  const improve = result.improvementAreas ?? missed.map((m) => m.coaching);
  const topics = result.revisionTopics ?? [];
  const activeSeconds = attempt?.activeSeconds ?? 0;
  const domainSum = result.scoreBreakdown.reduce((t, d) => t + d.score, 0);

  const addToPlan = () => {
    const items = topics.length ? topics : missed.map((m) => m.label);
    if (!items.length) return;
    let added = 0;
    update((s) => {
      const existing = new Set(s.plan.map((p) => p.title));
      items.forEach((t) => { const title = `Revise: ${t}`; if (!existing.has(title)) { s.plan.push({ id: `plan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, title, done: false, createdAt: new Date().toISOString(), link: '/osce' }); existing.add(title); added++; } });
    });
    toast({ title: added ? 'Added to My Learning' : 'Already in My Learning', description: added ? `${added} revision item${added > 1 ? 's' : ''} added to your plan.` : 'These revision topics are already saved. No duplicate goals were added.' });
  };

  return (
    <div className="page-enter mx-auto max-w-[1200px] space-y-5 px-4 py-6 md:px-8 md:py-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow">Examiner feedback</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">{result.station.title}</h1>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Chip>{result.station.subject}</Chip>
            <Chip tone={rubric === 'clinical-v2' ? 'primary' : 'muted'}>{rubric === 'clinical-v2' ? 'Clinical rubric v2' : 'Legacy rubric v1 (original score kept)'}</Chip>
            <Chip>Active time {formatDuration(activeSeconds)}</Chip>
            {(result.completedAt ?? attempt?.completedAt) && <Chip>{new Date((result.completedAt ?? attempt?.completedAt)!).toLocaleString()}</Chip>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Btn variant="secondary" onClick={() => start(result.station.id)} disabled={startingId !== null} data-testid="button-restart-station"><RefreshCw size={15} className={startingId ? 'animate-spin' : ''} /> Practise again</Btn>
          <LinkBtn href="/osce" testId="link-results-home">Station library</LinkBtn>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
        <section className="surface p-6 text-center" data-testid="card-results-score">
          <p className="text-xs font-semibold text-muted-foreground">Overall score</p>
          <div className="score-ring relative mx-auto mt-4 grid size-40 place-items-center rounded-full" style={{ '--score': `${score}%` } as CSSProperties}>
            <span className="relative z-10"><strong className="block text-4xl font-extrabold tracking-tight" data-testid="text-score">{score}</strong><small className="text-xs text-muted-foreground">of 100</small></span>
          </div>
          <p className="mt-4 text-lg font-bold" data-testid="text-grade">{result.grade}</p>
          <p className="mt-1 text-xs text-muted-foreground">{done.length} of {result.feedback.length} checklist items covered</p>
          {domainSum !== result.score && <p className="mt-2 text-[11px] text-destructive">This saved snapshot has an overall score of {result.score} and domain total of {domainSum}. It is preserved unchanged rather than silently recalculated.</p>}
        </section>

        <section className="surface p-6" data-testid="card-results-breakdown">
          <h2 className="font-semibold">Domain scores</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {result.scoreBreakdown.map((d) => (
              <div key={d.category} data-testid={`score-${d.category}`}>
                <div className="flex justify-between text-sm"><span className="font-medium">{d.label}</span><span className="font-mono font-semibold text-primary">{d.score}/{d.maxScore}</span></div>
                <div className="mt-2"><Bar value={d.score} max={d.maxScore} /></div>
                <p className="mt-2 text-xs leading-5 text-muted-foreground">{d.comment}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 rounded-xl bg-muted/60 p-4">
            <p className="flex items-center gap-2 text-xs font-semibold text-primary"><Sparkles size={14} /> Summary</p>
            <p className="mt-1 text-sm leading-6">{result.summary}</p>
            <p className="mt-3 text-xs font-semibold text-primary">Examiner note</p>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">{result.examinerNote}</p>
          </div>
        </section>
      </div>

      {critical.length > 0 && (
        <section className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5" data-testid="card-critical-errors">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-destructive"><AlertOctagon size={16} /> Critical errors</h3>
          <ul className="mt-2 space-y-1.5 text-sm leading-6">{critical.map((c, i) => <li key={i}>{c}</li>)}</ul>
        </section>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        <List title="Strengths" items={strengths.length ? strengths : done.map((d) => d.label)} icon={ThumbsUp} tone="text-success" empty="No strengths were recorded for this attempt." testId="card-strengths" />
        <List title="Areas for improvement" items={improve} icon={Lightbulb} tone="text-warning" empty="No improvement areas recorded." testId="card-improvement" />
      </div>

      <section className="surface p-5" data-testid="card-revision-topics">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold">Recommended revision topics</h3>
          <Btn variant="secondary" onClick={addToPlan} disabled={!topics.length && !missed.length} data-testid="button-add-to-plan"><BookmarkPlus size={15} /> Add to learning plan</Btn>
        </div>
        {topics.length ? <div className="mt-3 flex flex-wrap gap-2">{topics.map((t) => <Chip key={t} tone="gold">{t}</Chip>)}</div> : <p className="mt-2 text-sm text-muted-foreground">{rubric === 'legacy-v1' ? 'Legacy results did not include revision topics; missed checklist items can be added instead.' : 'No specific topics were flagged.'}</p>}
      </section>

      <section className="surface p-5" data-testid="card-results-feedback">
        <h3 className="text-sm font-semibold">Checklist review ({done.length} completed, {missed.length} missed)</h3>
        <ul className="mt-3 divide-y divide-border">
          {result.feedback.map((f) => (
            <li key={f.checklistId} className="flex gap-3 py-3" data-testid={`feedback-item-${f.checklistId}`}>
              {f.status === 'covered' ? <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-success" /> : <CircleDashed size={17} className="mt-0.5 shrink-0 text-muted-foreground" />}
              <div><p className="text-sm font-medium">{f.label} <span className={`ml-1 text-[10px] font-bold uppercase tracking-wider ${f.status === 'covered' ? 'text-success' : 'text-muted-foreground'}`}>{f.status === 'covered' ? 'Completed' : 'Missed'}</span></p><p className="mt-0.5 text-sm leading-6 text-muted-foreground">{f.coaching}</p></div>
            </li>
          ))}
        </ul>
      </section>
      <Disclaimer>Automated formative feedback from a scripted simulator. It is not an official examination grade. Scenario content and scoring require review by a qualified clinician and local guidelines.</Disclaimer>
    </div>
  );
}
