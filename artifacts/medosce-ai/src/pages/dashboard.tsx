import { SimProgressCard } from '@/components/simulation/sim-ui';
import { Link } from 'wouter';
import { ArrowRight, Award, Clock3, Flame, FolderHeart, Layers, ListChecks, Stethoscope, Target, TrendingUp } from 'lucide-react';
import { completedAttempts, formatDuration, lastNDays, streak, totalSeconds, useLearner } from '@/lib/store';
import { achievements, avgScore, dueCards } from '@/lib/derived';
import { Bar, Chip, Empty, LinkBtn, Stat } from '@/components/kit';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function Dashboard() {
  const { state } = useLearner();
  const done = completedAttempts(state);
  const recent = Object.values(state.attempts).sort((a, b) => (b.completedAt ?? b.startedAt).localeCompare(a.completedAt ?? a.startedAt)).slice(0, 4);
  const avg = avgScore(state);
  const days = lastNDays(state, 7);
  const maxDay = Math.max(60, ...days.map((d) => d.day.seconds));
  const ach = achievements(state);
  const earned = ach.filter((a) => a.progress >= a.target);
  const next = ach.filter((a) => a.progress < a.target).sort((a, b) => b.progress / b.target - a.progress / a.target)[0];
  const due = dueCards(state).length;
  const resume = recent.find((a) => a.status === 'in-progress');
  const streakDays = streak(state);

  const modules = [
    { href: '/osce', title: 'OSCE Simulator', body: 'Structured stations scored across four clinical domains.', icon: Stethoscope, meta: `${done.length} completed` },
    { href: '/clinical-cases', title: 'Clinical Cases', body: 'Worked cases from presentation to management.', icon: FolderHeart, meta: `${Object.values(state.cases).filter((c) => c.completedAt).length} read` },
    { href: '/flashcards', title: 'Flashcards', body: 'Subject decks with spaced revision.', icon: Layers, meta: due ? `${due} due now` : `${Object.values(state.flash).filter(card => card.reviews > 0).length} reviewed` },
    { href: '/question-bank', title: 'Question Bank', body: 'Single-best-answer MCQs with explanations.', icon: ListChecks, meta: `${Object.keys(state.mcq).length} answered` },
  ];

  return (
    <div className="page-enter mx-auto max-w-[1320px] space-y-6 px-4 py-6 md:px-8 md:py-8">
      <section className="surface relative overflow-hidden p-6 md:p-8">
        <div className="absolute right-0 top-0 h-full w-1/3 bg-[radial-gradient(circle_at_80%_20%,hsl(var(--gold)/.14),transparent_60%)]" aria-hidden="true" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow">Learn. Practice. Perform.</p>
            <h1 className="mt-2 text-2xl font-bold tracking-[-0.02em] md:text-3xl" data-testid="text-greeting">{greeting()}, {state.profile.name || 'Doctor-in-training'}</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">Ready to sharpen your clinical skills today?</p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Chip tone={streakDays ? 'gold' : 'muted'}><Flame size={12} /> {streakDays}-day streak</Chip>
              {!state.profile.name && <Link href="/settings" className="text-xs font-semibold text-primary underline-offset-2 hover:underline">Add your name</Link>}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {resume ? <LinkBtn href={`/practice/${resume.id}`} testId="link-continue-learning">Continue {resume.stationTitle} <ArrowRight size={15} /></LinkBtn>
              : <LinkBtn href="/osce" testId="link-continue-learning">{done.length ? 'Practise another station' : 'Start your first station'} <ArrowRight size={15} /></LinkBtn>}
            {due > 0 && <LinkBtn href="/flashcards" variant="secondary">Review {due} due cards</LinkBtn>}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Performance overview">
        <Stat icon={Stethoscope} label="Stations completed" value={done.length} hint={done.length ? `${new Set(done.map((d) => d.stationId)).size} distinct stations` : 'None yet'} testId="stat-stations-completed" />
        <Stat icon={Target} label="Average score" value={avg === null ? '--' : `${avg}%`} hint={avg === null ? 'Appears after a completed station' : `Across ${done.length} run${done.length > 1 ? 's' : ''}`} testId="stat-average-score" />
        <Stat icon={Clock3} label="Practice time" value={formatDuration(totalSeconds(state))} hint="Measured active time only" testId="stat-practice-time" />
        <Stat icon={Flame} label="Learning streak" value={`${streakDays} day${streakDays === 1 ? '' : 's'}`} hint="Days with measured activity" testId="stat-streak" />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="surface p-5 md:p-6">
          <div className="flex items-center justify-between"><h2 className="font-semibold">Continue learning</h2><Link href="/my-learning" className="text-xs font-semibold text-primary">View history</Link></div>
          <div className="mt-4">
            {recent.length === 0 ? <Empty icon={Stethoscope} title="No attempts yet" body="Your recent stations, scores and unfinished runs will appear here." action={<LinkBtn href="/osce">Browse stations</LinkBtn>} /> : (
              <ul className="divide-y divide-border">
                {recent.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center gap-3 py-3" data-testid={`row-recent-${a.id}`}>
                    <span className="grid size-10 place-items-center rounded-xl bg-secondary text-primary"><Stethoscope size={18} /></span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{a.stationTitle}</p>
                      <p className="text-xs text-muted-foreground">{a.subject} · {(a.completedAt ?? a.startedAt) ? new Date(a.completedAt ?? a.startedAt).toLocaleDateString() : 'Date not recorded'}</p>
                    </div>
                    {a.status === 'completed' ? <Chip tone="primary">{a.result?.score ?? 0}%</Chip> : a.status === 'lost' ? <Chip tone="warning">Session ended</Chip> : <Chip tone="gold">In progress</Chip>}
                    <LinkBtn href={a.status === 'completed' ? `/results/${a.id}` : `/practice/${a.id}`} variant="secondary">{a.status === 'completed' ? 'Review' : 'Continue'}</LinkBtn>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="surface p-5 md:p-6">
          <div className="flex items-center justify-between"><h2 className="font-semibold">Learning activity</h2><span className="text-xs text-muted-foreground">Last 7 days</span></div>
          <div className="mt-6 flex h-40 items-end gap-2" role="img" aria-label="Minutes of active study for each of the last seven days">
            {days.map((d) => (
              <div key={d.key} className="flex h-full min-w-0 flex-1 flex-col items-center gap-2" title={`${d.key}: ${d.day.seconds} active seconds`}>
                <span className="text-[10px] tabular-nums text-muted-foreground">{Math.floor(d.day.seconds / 60)}m</span>
                <div className="flex w-full flex-1 items-end"><div className="w-full rounded-t-md bg-primary/85" style={{ height: `${(d.day.seconds / maxDay) * 100}%` }} /></div>
                <span className="text-[11px] text-muted-foreground">{d.label}</span>
              </div>
            ))}
          </div>
          {days.every((d) => !d.day.seconds) && <p className="mt-3 text-xs text-muted-foreground">No measured activity this week yet.</p>}
        </section>
      </div>

      <section aria-label="Learning modules">
        <h2 className="mb-3 font-semibold">Learning modules</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {modules.map((m) => (
            <Link key={m.href} href={m.href} className="surface lift group flex flex-col p-5" data-testid={`card-module-${m.href.slice(1)}`}>
              <span className="grid size-10 place-items-center rounded-xl bg-secondary text-primary"><m.icon size={19} /></span>
              <h3 className="mt-4 font-semibold">{m.title}</h3>
              <p className="mt-1 flex-1 text-sm leading-5 text-muted-foreground">{m.body}</p>
              <div className="mt-4 flex items-center justify-between text-xs"><span className="font-medium text-muted-foreground">{m.meta}</span><ArrowRight size={15} className="text-primary transition-transform group-hover:translate-x-0.5" /></div>
            </Link>
          ))}
        </div>
      </section>

      <section className="surface p-5 md:p-6">
        <div className="flex items-center justify-between"><h2 className="font-semibold">Recent achievements</h2><Link href="/achievements" className="text-xs font-semibold text-primary">All achievements</Link></div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            {earned.length === 0 ? <p className="text-sm text-muted-foreground">No achievements earned yet. They unlock from your saved activity.</p> : (
              <ul className="flex flex-wrap gap-2">{earned.map((a) => <li key={a.id}><Chip tone="gold"><Award size={12} /> {a.title}</Chip></li>)}</ul>
            )}
          </div>
          {next && (
            <div className="rounded-xl bg-muted/60 p-4">
              <p className="flex items-center gap-2 text-xs font-semibold text-muted-foreground"><TrendingUp size={14} /> Next milestone</p>
              <p className="mt-1 text-sm font-semibold">{next.title}</p>
              <p className="text-xs text-muted-foreground">{next.description}</p>
              <div className="mt-3 flex items-center gap-3"><div className="flex-1"><Bar value={next.progress} max={next.target} tone="gold" /></div><span className="text-xs tabular-nums">{next.progress}/{next.target}</span></div>
            </div>
          )}
        </div>
      </section>
      <SimProgressCard />
    </div>
  );
}
