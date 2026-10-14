import { motion } from 'framer-motion';
import { useState } from 'react';
import { useSceneTimer } from '@/lib/video';

const stations = ['STATION 01', 'STATION 02', 'STATION 03', 'STATION 04', 'STATION 05', 'STATION 06'];
const ease = [0.22, 1, 0.36, 1] as const;

function ClinicalGlyph({ index }: { index: number }) {
  return (
    <svg width="38" height="38" viewBox="0 0 38 38" fill="none" aria-hidden="true">
      <circle cx="19" cy="19" r="14.5" stroke="currentColor" strokeOpacity=".4" />
      {index % 3 === 0 ? (
        <path d="M19 10v18M10 19h18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      ) : index % 3 === 1 ? (
        <path d="M9 20c3.5 0 3.5-7 7-7s3.5 12 7 12 3.5-7 6-7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      ) : (
        <><circle cx="15" cy="16" r="2.1" fill="currentColor" /><circle cx="23" cy="16" r="2.1" fill="currentColor" /><path d="M12 24c2-3 12-3 14 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></>
      )}
    </svg>
  );
}

export function Scene02() {
  const [handoff, setHandoff] = useState(false);
  useSceneTimer([{ time: 3550, callback: () => setHandoff(true) }]);
  return (
    <motion.section
      className="film-stage film-grain clinical-grid"
      style={{ backgroundColor: 'var(--ivory)', color: 'var(--ink)' }}
      initial={{ opacity: 0, scale: 0.96, rotateX: 3 }}
      animate={{ opacity: 1, scale: 1, rotateX: 0 }}
      exit={{ opacity: 0, scale: 1.13, rotateY: -6, filter: 'blur(8px)', transition: { duration: 0.42, ease } }}
      transition={{ duration: 0.58, ease }}
    >
      <motion.div aria-hidden="true" initial={{ scale: 0.7, rotate: -22, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 0.7 }} transition={{ duration: 0.72, ease }} style={{ position: 'absolute', width: '66vmin', height: '66vmin', border: '1px solid rgba(196,160,92,.58)', borderRadius: '50%', left: 'calc(50% - 33vmin)', top: '7vmin' }}>
        <div style={{ position: 'absolute', inset: '3vmin', border: '1px dashed rgba(32,62,72,.18)', borderRadius: '50%' }} />
      </motion.div>
      <div className="film-label" style={{ position: 'absolute', left: '7%', top: '7%', color: 'var(--green)' }}>THE LIBRARY / 06 REPEATABLE STATIONS</div>
      <motion.h2 className="film-display" initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12, duration: 0.5, ease }} style={{ position: 'absolute', top: '13%', left: 0, width: '100%', textAlign: 'center', fontSize: '7.4vmin', color: 'var(--teal)' }}>SIX STATIONS.</motion.h2>

      <div style={{ position: 'absolute', left: '16%', top: '34%', width: '68%', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.4vmin 1.2vmin', perspective: '1200px' }}>
        {stations.map((station, index) => (
          <motion.div
            key={station}
            className="paper-shadow"
            initial={{ opacity: 0, x: `${(index % 3 - 1) * 15}vmin`, y: `${(Math.floor(index / 3) ? 14 : -14)}vmin`, rotateZ: (index - 2.5) * 11, rotateX: 18, scale: 0.84 }}
            animate={handoff
              ? index === 0
                ? { opacity: 1, x: '-2vw', y: '16vh', rotateZ: -4, rotateX: 0, rotateY: -8, scale: 2.35 }
                : { opacity: 0.16, x: 0, y: 0, rotateZ: 0, rotateX: 0, scale: 0.9 }
              : { opacity: 1, x: 0, y: 0, rotateZ: 0, rotateX: 0, rotateY: 0, scale: 1 }}
            transition={handoff
              ? { duration: index === 0 ? 0.76 : 0.48, ease }
              : { delay: 0.18 + index * 0.35, duration: 0.55, ease }}
            style={{ minHeight: '14.3vmin', display: 'flex', alignItems: 'center', gap: '1.5vmin', padding: '2vmin 2.2vmin', border: '1px solid rgba(32,62,72,.15)', background: index === 0 ? 'var(--teal)' : 'rgba(251,248,240,.94)', color: index === 0 ? 'var(--gold-pale)' : 'var(--teal)', transformOrigin: 'center center', zIndex: index === 0 ? 2 : 1 }}
          >
            <ClinicalGlyph index={index} />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '2.25vmin', letterSpacing: '.075em', lineHeight: 1.2 }}>{station}</span>
          </motion.div>
        ))}
      </div>
      <motion.p
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 2.6, duration: 0.5, ease }}
        className="film-body"
        style={{ position: 'absolute', right: '8%', bottom: '8%', margin: 0, color: 'var(--teal)', fontFamily: 'var(--font-display)', fontSize: '4.2vmin', fontStyle: 'italic' }}
      >Choose a case. Begin again.</motion.p>
      <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 2.7, duration: 0.55, ease }} style={{ position: 'absolute', bottom: '9.5%', left: '8%', width: '17vmin', height: '2px', background: 'var(--gold)', transformOrigin: 'left' }} />
      <motion.span className="film-label" initial={{ opacity: 0 }} animate={{ opacity: 0.56 }} transition={{ delay: 2.8 }} style={{ position: 'absolute', left: '8%', bottom: '7%', color: 'var(--muted)' }}>LEARN. PRACTICE. PERFORM.</motion.span>
    </motion.section>
  );
}
