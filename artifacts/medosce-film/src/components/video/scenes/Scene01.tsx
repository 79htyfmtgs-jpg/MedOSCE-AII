import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { useSceneTimer } from '@/lib/video';

const ease = [0.22, 1, 0.36, 1] as const;

export function Scene01() {
  const [headline, setHeadline] = useState(0);
  useSceneTimer([{ time: 1100, callback: () => setHeadline(1) }]);

  return (
    <motion.section
      className="film-stage film-grain"
      style={{ background: 'radial-gradient(circle at 76% 43%, #31535a 0%, var(--teal) 32%, var(--teal-deep) 75%)', color: 'var(--ivory)' }}
      initial={{ opacity: 0, scale: 1.035, rotate: -0.4 }}
      animate={{ opacity: 1, scale: 1, rotate: 0 }}
      exit={{ opacity: 0, scale: 1.16, filter: 'blur(9px)', transition: { duration: 0.48, ease } }}
      transition={{ duration: 0.72, ease }}
    >
      <div aria-hidden="true" style={{ position: 'absolute', inset: '0 0 0 53%', background: 'linear-gradient(115deg, transparent, rgba(8,25,31,.12))' }} />
      <motion.div
        aria-hidden="true"
        initial={{ scale: 0.72, opacity: 0.4 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 1.1, ease }}
        style={{ position: 'absolute', width: '48vmin', height: '48vmin', borderRadius: '50%', border: '1px solid rgba(225,201,130,.45)', right: '6.5vmin', top: '24vmin' }}
      >
        <div style={{ position: 'absolute', inset: '3vmin', border: '1px solid rgba(225,201,130,.18)', borderRadius: '50%' }} />
        <div style={{ position: 'absolute', left: '50%', top: '-1.2vmin', height: '3.7vmin', width: '1px', background: 'var(--gold-pale)', transformOrigin: '50% 24vmin', animation: 'clock-orbit 8s linear infinite' }} />
        {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((angle) => (
          <span key={angle} style={{ position: 'absolute', left: '50%', top: 0, height: '50%', width: '1px', transform: `rotate(${angle}deg)`, transformOrigin: 'bottom center' }}>
            <span style={{ display: 'block', width: '1px', height: angle % 90 === 0 ? '1.9vmin' : '1vmin', marginTop: '1.15vmin', background: angle % 90 === 0 ? 'var(--gold-pale)' : 'rgba(225,201,130,.4)' }} />
          </span>
        ))}
      </motion.div>

      <div className="film-label" style={{ position: 'absolute', left: '7%', top: '9%', color: 'var(--gold-pale)' }}>OSCE / PRACTICE <span style={{ color: 'rgba(245,240,229,.42)', marginLeft: '1.4em' }}>FIELD NOTES 01</span></div>
      <div style={{ position: 'absolute', left: '7%', top: '27%', width: '53%', zIndex: 2 }}>
        <AnimatePresence mode="sync">
          <motion.h1
            key={headline}
            className="film-display"
            initial={{ opacity: 0, y: 28, clipPath: 'inset(0 0 100% 0)' }}
            animate={{ opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)' }}
            exit={{ opacity: 0, y: -15, clipPath: 'inset(100% 0 0 0)', transition: { duration: 0.18 } }}
            transition={{ duration: 0.5, ease }}
            style={{ position: 'absolute', left: 0, top: 0, width: '100%', fontSize: '13.2vmin', color: headline ? 'var(--gold-pale)' : 'var(--ivory)' }}
          >
            {headline ? <>BEFORE<br />THE ROOM.</> : <>THE<br />ROOM.</>}
          </motion.h1>
        </AnimatePresence>
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: 0.42, duration: 0.55, ease }}
          style={{ position: 'absolute', top: '28vmin', left: 0, width: '13vmin', height: '2px', background: 'var(--gold)' }}
        />
        <motion.p
          className="film-body"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 0.83, y: 0 }}
          transition={{ delay: 1.5, duration: 0.65, ease }}
          style={{ position: 'absolute', left: 0, top: '31vmin', maxWidth: '42vmin', color: 'var(--ivory)' }}
        >
          A familiar conversation changes the feeling of an exam.
        </motion.p>
      </div>

      <motion.div
        className="paper-shadow"
        initial={{ x: 25, rotateY: -32, rotateZ: 2, opacity: 0, scale: 0.86 }}
        animate={{ x: 0, rotateY: 0, rotateZ: -1, opacity: 1, scale: 1 }}
        transition={{ delay: 0.3, duration: 0.5, ease }}
        style={{ position: 'absolute', left: '51%', top: '43%', width: '27%', height: '22%', padding: '3vmin', background: 'var(--paper)', color: 'var(--ink)', transformOrigin: 'left center', zIndex: 1 }}
      >
        <span className="film-label" style={{ color: 'var(--green)' }}>STATION 01 / 06</span>
        <div style={{ marginTop: '2vmin', height: '1px', width: '78%', background: 'rgba(32,62,72,.28)' }} />
        <div style={{ marginTop: '1.5vmin', height: '1px', width: '61%', background: 'rgba(32,62,72,.16)' }} />
      </motion.div>
      <motion.div
        className="film-label"
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.62 }}
        transition={{ delay: 1.6, duration: 0.45 }}
        style={{ position: 'absolute', left: '7%', bottom: '9%', color: 'var(--green-pale)' }}
      >REHEARSAL, NOT A VERDICT</motion.div>
    </motion.section>
  );
}
