import { useEffect, useState } from 'react';
import { useSearch } from 'wouter';
import { ArrowLeft, Check, Layers, RotateCcw, Star, X } from 'lucide-react';
import { FLASHCARDS, FLASH_DECKS, type Flashcard } from '@/content/flashcards';
import { Bar, Btn, Chip, Disclaimer, Empty, PageHeader } from '@/components/kit';
import { update, useLearner, type LearnerState } from '@/lib/store';
import { useActiveTimer } from '@/lib/use-active-timer';

const INTERVAL_DAYS = [1, 3, 7, 14, 30];
type Mode = 'all' | 'due' | 'difficult';

function rate(card: Flashcard, know: boolean) {
  update((s) => {
    const prev = s.flash[card.id];
    const box = know ? Math.min((prev?.box ?? -1) + 1, INTERVAL_DAYS.length - 1) : 0;
    const due = new Date(Date.now() + (know ? INTERVAL_DAYS[box]! * 86400000 : 10 * 60000));
    s.flash[card.id] = { box, due: due.toISOString(), lastRating: know ? 'know' : 'dont', difficult: know ? prev?.difficult ?? false : true, reviews: (prev?.reviews ?? 0) + 1, lastReviewed: new Date().toISOString() };
  });
}

function toggleDifficult(id: string) {
  update((s) => { const f = s.flash[id]; if (f) f.difficult = !f.difficult; else s.flash[id] = { box: 0, due: new Date().toISOString(), lastRating: 'dont', difficult: true, reviews: 0, lastReviewed: new Date().toISOString() }; });
}

function deckStats(s: LearnerState, deck: string) {
  const cards = FLASHCARDS.filter((c) => c.deck === deck);
  const now = new Date();
  return {
    total: cards.length,
    seen: cards.filter((c) => s.flash[c.id]?.reviews).length,
    due: cards.filter((c) => s.flash[c.id] && new Date(s.flash[c.id]!.due) <= now).length,
    difficult: cards.filter((c) => s.flash[c.id]?.difficult).length,
    mastered: cards.filter((c) => (s.flash[c.id]?.box ?? 0) >= 2).length,
  };
}

function Study({ deck, mode, onExit }: { deck: string; mode: Mode; onExit: () => void }) {
  const { state } = useLearner();
  const [queue] = useState(() => {
    const now = new Date();
    return FLASHCARDS.filter((c) => (deck === 'all' || c.deck === deck) && (mode === 'all' || (mode === 'due' ? state.flash[c.id] && new Date(state.flash[c.id]!.due) <= now : state.flash[c.id]?.difficult))).map((c) => c.id);
  });
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [tally, setTally] = useState({ know: 0, dont: 0 });
  const { seconds } = useActiveTimer('flashcards', idx < queue.length);
  const card = FLASHCARDS.find((c) => c.id === queue[idx]);
  const deckTitle = deck === 'all' ? 'All decks' : FLASH_DECKS.find((d) => d.id === deck)?.title;

  const answer = (know: boolean) => {
    if (!card) return;
    rate(card, know);
    setTally((t) => ({ know: t.know + (know ? 1 : 0), dont: t.dont + (know ? 0 : 1) }));
    setFlipped(false);
    setIdx((i) => i + 1);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-6 md:py-8">
      <button type="button" onClick={onExit} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary" data-testid="button-exit-study"><ArrowLeft size={15} /> All decks</button>
      <div className="flex items-center justify-between"><div><p className="eyebrow">{mode === 'due' ? 'Due revision' : mode === 'difficult' ? 'Difficult cards' : 'Study'}</p><h1 className="mt-1 text-xl font-bold">{deckTitle}</h1></div><span className="text-sm tabular-nums text-muted-foreground">{Math.min(idx + 1, queue.length)}/{queue.length}</span></div>
      <Bar value={idx} max={queue.length || 1} />
      {queue.length === 0 ? <Empty icon={Layers} title="Nothing in this queue" body={mode === 'due' ? 'No cards are due. Cards become due based on your own ratings.' : 'You have not marked any cards as difficult in this deck.'} action={<Btn variant="secondary" onClick={onExit}>Back to decks</Btn>} />
        : card ? (
          <>
            <div className="flip">
              <button type="button" onClick={() => setFlipped((f) => !f)} aria-label={flipped ? 'Show question' : 'Reveal answer'} className={`flip-inner block w-full text-left ${flipped ? 'is-flipped' : ''}`} data-testid="button-flip-card">
                <div className="flip-face surface flex flex-col p-7">
                  <Chip tone="primary">Question</Chip>
                  <p className="mt-5 flex-1 text-lg font-semibold leading-8">{card.front}</p>
                  <p className="text-xs text-muted-foreground">Tap or press Enter to reveal</p>
                </div>
                <div className="flip-face flip-back surface flex flex-col border-primary/30 p-7">
                  <Chip tone="gold">Answer</Chip>
                  <p className="mt-5 flex-1 text-[15px] leading-7">{card.back}</p>
                </div>
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Btn variant="ghost" onClick={() => toggleDifficult(card.id)} aria-pressed={Boolean(state.flash[card.id]?.difficult)} data-testid="button-toggle-difficult"><Star size={15} className={state.flash[card.id]?.difficult ? 'fill-[hsl(var(--gold))] text-[hsl(var(--gold))]' : ''} /> {state.flash[card.id]?.difficult ? 'Saved as difficult' : 'Save as difficult'}</Btn>
              <div className="flex gap-2">
                <Btn variant="danger" onClick={() => answer(false)} disabled={!flipped} data-testid="button-dont-know"><X size={15} /> Don&apos;t know</Btn>
                <Btn onClick={() => answer(true)} disabled={!flipped} data-testid="button-know"><Check size={15} /> Know</Btn>
              </div>
            </div>
            {!flipped && <p className="text-center text-xs text-muted-foreground">Reveal the answer before rating yourself.</p>}
          </>
        ) : (
          <div className="surface p-7 text-center" data-testid="card-study-complete">
            <h2 className="text-lg font-bold">Session complete</h2>
            <p className="mt-1 text-sm text-muted-foreground">{tally.know} known, {tally.dont} to revisit · {Math.round(seconds / 60)} min active</p>
            <p className="mt-1 text-xs text-muted-foreground">Known cards return after 1, 3, 7, 14 then 30 days. Unknown cards return in 10 minutes.</p>
            <Btn className="mt-4" onClick={onExit}>Back to decks</Btn>
          </div>
        )}
    </div>
  );
}

export default function Flashcards() {
  const { state } = useLearner();
  const searchParams = useSearch();
  const [study, setStudy] = useState<{ deck: string; mode: Mode } | null>(() => {
    const d = new URLSearchParams(window.location.search).get('deck');
    return d && FLASH_DECKS.some((x) => x.id === d) ? { deck: d, mode: 'all' } : null;
  });
  useEffect(() => {
    const deck = new URLSearchParams(searchParams).get('deck');
    setStudy(deck && FLASH_DECKS.some(item => item.id === deck) ? { deck, mode: 'all' } : null);
  }, [searchParams]);
  if (study) return <Study key={`${study.deck}-${study.mode}`} deck={study.deck} mode={study.mode} onExit={() => setStudy(null)} />;
  const allDue = FLASHCARDS.filter((c) => state.flash[c.id] && new Date(state.flash[c.id]!.due) <= new Date()).length;
  const allDifficult = FLASHCARDS.filter((c) => state.flash[c.id]?.difficult).length;

  return (
    <div className="mx-auto max-w-[1320px] space-y-6 px-4 py-6 md:px-8 md:py-8">
      <PageHeader eyebrow="Flashcards" title="Subject decks" description="Flip, rate yourself honestly, and let spaced revision bring cards back when they matter."
        actions={<>
          <Btn variant="secondary" disabled={!allDifficult} onClick={() => setStudy({ deck: 'all', mode: 'difficult' })} data-testid="button-study-difficult"><Star size={15} /> Difficult ({allDifficult})</Btn>
          <Btn disabled={!allDue} onClick={() => setStudy({ deck: 'all', mode: 'due' })} data-testid="button-study-due"><RotateCcw size={15} /> Revise due ({allDue})</Btn>
        </>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {FLASH_DECKS.map((d) => {
          const st = deckStats(state, d.id);
          return (
            <article key={d.id} className="surface flex flex-col p-5" data-testid={`card-deck-${d.id}`}>
              <div className="flex items-start justify-between"><span className="grid size-10 place-items-center rounded-xl bg-secondary text-primary"><Layers size={18} /></span><Chip>{st.total} cards</Chip></div>
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-[hsl(var(--gold))]">{d.subject}</p>
              <h3 className="mt-1 font-bold">{d.title}</h3>
              <div className="mt-3 flex items-center gap-3"><div className="flex-1"><Bar value={st.mastered} max={st.total} tone="success" /></div><span className="text-xs tabular-nums text-muted-foreground">{st.mastered} mastered</span></div>
              <p className="mt-2 text-xs text-muted-foreground">{st.seen} reviewed · {st.due} due · {st.difficult} difficult</p>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
                <Btn onClick={() => setStudy({ deck: d.id, mode: 'all' })} data-testid={`button-study-${d.id}`}>Study</Btn>
                <Btn variant="secondary" disabled={!st.due} onClick={() => setStudy({ deck: d.id, mode: 'due' })}>Due</Btn>
                <Btn variant="ghost" disabled={!st.difficult} onClick={() => setStudy({ deck: d.id, mode: 'difficult' })}>Difficult</Btn>
              </div>
            </article>
          );
        })}
      </div>
      <Disclaimer />
    </div>
  );
}
