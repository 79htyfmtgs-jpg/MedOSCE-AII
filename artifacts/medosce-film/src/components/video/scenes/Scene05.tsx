import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { useSceneTimer } from '@/lib/video';

const ease = [0.22, 1, 0.36, 1] as const;

export function Scene05() {
  const [taglineIndex, setTaglineIndex] = useState(0);
  const [scoreCollapsed, setScoreCollapsed] = useState(false);
  useSceneTimer([
    { time: 950, callback: () => setTaglineIndex(1) },
    { time: 4000, callback: () => setScoreCollapsed(true) },
  ]);
  return (
    <motion.section
      className="film-stage film-grain"
      style={{ background: 'radial-gradient(ellipse at 50% 45%, #31525b 0%, var(--teal) 48%, var(--teal-deep) 100%)', color: 'var(--ivory)' }}
      initial={{ opacity: 0, scale: 0.92, rotateY: -5 }}
      animate={{ opacity: 1, scale: 1, rotateY: 0 }}
      exit={{ opacity: 0, scale: 1.08, transition: { duration: 0.38, ease } }}
      transition={{ duration: 0.56, ease }}
    >
      <div aria-hidden="true" style={{ position: 'absolute', inset: '6%', border: '1px solid rgba(225,201,130,.17)' }} />
      <motion.div
        aria-hidden="true"
        initial={{ scale: 0.2, rotate: -22, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ delay: 1.15, duration: 0.66, ease }}
        style={{ position: 'absolute', left: 'calc(50% - 7.2vmin)', top: '14%', width: '14.4vmin', height: '14.4vmin', border: '1px solid rgba(225,201,130,.44)', borderRadius: '50%', display: 'grid', placeItems: 'center' }}
      >
        <motion.svg
          viewBox="0 0 100 100"
          aria-hidden="true"
          initial={{ scale: 0.36, rotate: -28, opacity: 0 }}
          animate={{ scale: scoreCollapsed ? 0.08 : 1, rotate: scoreCollapsed ? 0 : 0, opacity: scoreCollapsed ? 0 : 1 }}
          transition={{ delay: scoreCollapsed ? 0 : 1.15, duration: scoreCollapsed ? 0.62 : 0.62, ease }}
          style={{ position: 'absolute', inset: '-.55vmin', width: 'calc(100% + 1.1vmin)', height: 'calc(100% + 1.1vmin)' }}
        >
          <path d="M50 7 A43 43 0 0 1 93 50" fill="none" stroke="var(--gold-pale)" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M93 50 A43 43 0 0 1 50 93" fill="none" stroke="var(--green-pale)" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M50 93 A43 43 0 0 1 7 50" fill="none" stroke="#8ba9a4" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M7 50 A43 43 0 0 1 50 7" fill="none" stroke="var(--coral)" strokeWidth="2.5" strokeLinecap="round" />
        </motion.svg>
        <span style={{ position: 'absolute', left: '50%', top: '-1px', height: '3.3vmin', width: '1px', background: 'var(--gold-pale)', transformOrigin: '50% 7.2vmin' }} />
        <span aria-hidden="true" style={{ position: 'relative', display: 'block', width: '4.8vmin', height: '4.8vmin', color: 'var(--gold-pale)' }}>
          <span style={{ position: 'absolute', width: '1px', height: '100%', left: 'calc(50% - .5px)', background: 'currentColor' }} />
          <span style={{ position: 'absolute', width: '100%', height: '1px', top: 'calc(50% - .5px)', background: 'currentColor' }} />
        </span>
      </motion.div>

      <AnimatePresence mode="sync">
        <motion.p
          key={taglineIndex}
          initial={{ opacity: 0, y: 12, clipPath: 'inset(0 0 100% 0)' }}
          animate={{ opacity: 1, y: 0, clipPath: 'inset(0 0 0 0)' }}
          exit={{ opacity: 0, y: -9, transition: { duration: 0.16 } }}
          transition={{ delay: taglineIndex ? 0 : 0.5, duration: 0.34, ease }}
          className="film-display"
          style={{ position: 'absolute', top: '37%', left: '8%', width: '84%', textAlign: 'center', fontSize: '5.5vmin', color: 'var(--gold-pale)' }}
        >{taglineIndex ? 'THAT ADDS UP.' : 'PRACTICE'}</motion.p>
      </AnimatePresence>
      <motion.h1
        initial={{ opacity: 0, y: 32, scale: 0.92, filter: 'blur(5px)' }}
        animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
        transition={{ delay: 1.5, duration: 0.62, ease }}
        className="film-display"
        style={{ position: 'absolute', left: '8%', top: '45%', width: '84%', textAlign: 'center', fontSize: '14vmin', color: 'var(--ivory)' }}
      >MedOSCE</motion.h1>
      <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 1.25, duration: 0.48, ease }} style={{ position: 'absolute', top: '63.5%', left: '39%', width: '22%', height: '1px', background: 'var(--gold)', transformOrigin: 'center' }} />
      <motion.p initial={{ opacity: 0, letterSpacing: '.34em' }} animate={{ opacity: 0.83, letterSpacing: '.15em' }} transition={{ delay: 1.52, duration: 0.55, ease }} className="film-label" style={{ position: 'absolute', top: '66%', left: 0, width: '100%', textAlign: 'center', color: 'var(--gold-pale)' }}>BY STALLIONS MEDNEXUS</motion.p>
      <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 0.72, y: 0 }} transition={{ delay: 2.55, duration: 0.56, ease }} className="film-body" style={{ position: 'absolute', top: '76%', left: '15%', width: '70%', margin: 0, textAlign: 'center', fontSize: '2.7vmin', color: 'var(--ivory)' }}>Six stations. Scripted conversations. Feedback from what you complete.</motion.p>
      <motion.div
        aria-hidden="true"
        initial={{ scale: 1, opacity: 0 }}
        animate={{ scale: 3.35, x: '30vw', y: '25vh', opacity: 1 }}
        transition={{ delay: 4.85, duration: 0.9, ease }}
        style={{ position: 'absolute', width: '14.4vmin', height: '14.4vmin', border: '1px solid var(--gold-pale)', borderRadius: '50%', left: 'calc(50% - 7.2vmin)', top: '14%', transformOrigin: 'center' }}
      />
      <motion.div
        aria-hidden="true"
        initial={{ scale: 1, opacity: 0 }}
        animate={{ scale: 1.4, opacity: [0, 0.8, 0] }}
        transition={{ delay: 4.85, duration: 0.82, ease }}
        style={{ position: 'absolute', left: 'calc(50% - .5vmin)', top: 'calc(21.2% - .5vmin)', width: '1vmin', height: '1vmin', borderRadius: '50%', background: 'var(--gold-pale)' }}
      />
      <motion.span className="film-label" initial={{ opacity: 0 }} animate={{ opacity: 0.46 }} transition={{ delay: 3.8 }} style={{ position: 'absolute', right: '8%', bottom: '7%', color: 'var(--gold-pale)' }}>A STALLIONS NEXUS SOLUTIONS COMPANY</motion.span>
    </motion.section>
  );
}
