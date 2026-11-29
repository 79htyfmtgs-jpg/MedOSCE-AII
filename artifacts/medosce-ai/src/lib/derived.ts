import { FLASHCARDS } from '@/content/flashcards';
import { MCQS } from '@/content/mcqs';
import { completedAttempts, streak, totalSeconds, type LearnerState } from './store';

export function dueCards(s: LearnerState, now = new Date()) {
  return FLASHCARDS.filter((c) => {
    const f = s.flash[c.id];
    return f && new Date(f.due) <= now;
  });
}

export function avgScore(s: LearnerState) {
  const done = completedAttempts(s);
  if (!done.length) return null;
  return Math.round(done.reduce((t, a) => t + (a.result?.score ?? 0), 0) / done.length);
}

export interface Achievement { id: string; title: string; description: string; progress: number; target: number }

export function achievements(s: LearnerState): Achievement[] {
  const done = completedAttempts(s);
  const stations = new Set(done.map((a) => a.stationId)).size;
  const best = done.reduce((m, a) => Math.max(m, a.result?.score ?? 0), 0);
  const reviewed = Object.values(s.flash).filter(card => card.reviews > 0).length;
  const answered = Object.keys(s.mcq).length;
  const correct = Object.values(s.mcq).filter((m) => m.correct).length;
  const casesDone = Object.values(s.cases).filter((c) => c.completedAt).length;
  const minutes = Math.floor(totalSeconds(s) / 60);
  return [
    { id: 'first-station', title: 'First station', description: 'Complete one OSCE station.', progress: Math.min(done.length, 1), target: 1 },
    { id: 'five-stations', title: 'Five distinct stations', description: 'Complete five different stations.', progress: Math.min(stations, 5), target: 5 },
    { id: 'score-80', title: 'Examiner ready', description: 'Score 80 or more on any station.', progress: best >= 80 ? 1 : 0, target: 1 },
    { id: 'flash-20', title: 'Card collector', description: 'Review 20 different flashcards.', progress: Math.min(reviewed, 20), target: 20 },
    { id: 'mcq-10', title: 'Ten correct answers', description: 'Answer 10 MCQs correctly.', progress: Math.min(correct, 10), target: 10 },
    { id: 'mcq-all', title: 'Bank sweep', description: 'Answer every question in the bank once.', progress: Math.min(answered, MCQS.length), target: MCQS.length },
    { id: 'cases-3', title: 'Case reader', description: 'Finish reading three clinical cases.', progress: Math.min(casesDone, 3), target: 3 },
    { id: 'streak-3', title: 'Three-day rhythm', description: 'Study on three consecutive days.', progress: Math.min(streak(s), 3), target: 3 },
    { id: 'hour-1', title: 'First focused hour', description: 'Accumulate 60 minutes of measured active study.', progress: Math.min(minutes, 60), target: 60 },
  ];
}

export interface Notice { id: string; title: string; body: string; href: string }

export function notifications(s: LearnerState): Notice[] {
  const out: Notice[] = [];
  const due = dueCards(s).length;
  if (due) out.push({ id: `due-${due}-${new Date().toDateString()}`, title: `${due} flashcard${due > 1 ? 's' : ''} due`, body: 'Scheduled from your own Know / Don\u2019t know ratings.', href: '/flashcards' });
  Object.values(s.attempts).filter((a) => a.status === 'in-progress').slice(0, 3).forEach((a) => out.push({ id: `open-${a.id}`, title: `Unfinished: ${a.stationTitle}`, body: 'Reopen the station to finish or restart it.', href: `/practice/${a.id}` }));
  const wrong = Object.values(s.mcq).filter((m) => !m.correct).length;
  if (wrong) out.push({ id: `wrong-${wrong}`, title: `${wrong} question${wrong > 1 ? 's' : ''} to revise`, body: 'Incorrect answers are waiting in revision mode.', href: '/question-bank' });
  return out;
}
