import { motion } from 'framer-motion';

const ease = [0.22, 1, 0.36, 1] as const;
const domains = ['DATA GATHERING', 'CLINICAL REASONING', 'COMMUNICATION', 'MANAGEMENT'];

function ScoreRing({ index }: { index: number }) {
  const colors = ['#c4a05c', '#6b9c84', '#7c9c9a', '#c98270'];
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.5, rotate: -42 }}
      animate={{ opacity: 1, scale: 1, rotate: 0 }}
      transition={{ delay: 2.45 + index * 0.16, duration: 0.56, ease }}
      style={{ width: '11.5vmin', height: '11.5vmin', borderRadius: '50%', border: `1px solid ${colors[index]}`, position: 'relative', display: 'grid', placeItems: 'center' }}
    >
      <svg viewBox="0 0 100 100" style={{ width: '100%', height: '100%', position: 'absolute', inset: 0, transform: `rotate(${index * 37}deg)` }} aria-hidden="true">
        <circle cx="50" cy="50" r="41" fill="none" stroke={colors[index]} strokeWidth="4" strokeDasharray={`${[178, 216, 162, 196][index]} 260`} strokeLinecap="round" />
        <circle cx="50" cy="50" r="31" fill="none" stroke={colors[index]} strokeOpacity=".2" strokeWidth="1" />
      </svg>
      <span style={{ width: '1.3vmin', height: '1.3vmin', borderRadius: '50%', background: colors[index] }} />
    </motion.div>
  );
}

export function Scene04() {
  return (
    <motion.section
      className="film-stage film-grain"
      style={{ background: 'var(--paper)', color: 'var(--ink)' }}
      initial={{ opacity: 0, scale: 0.97, rotateX: 4 }}
      animate={{ opacity: 1, scale: 1, rotateX: 0 }}
      exit={{ opacity: 0, scale: 1.12, rotateY: 7, filter: 'blur(7px)', transition: { duration: 0.43, ease } }}
      transition={{ duration: 0.5, ease }}
    >
      <div className="film-label" style={{ position: 'absolute', left: '7%', top: '7%', color: 'var(--green)' }}>THE LEDGER / CHECKLIST-INTENT MATCH</div>
      <motion.h2 className="film-display" initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.45, ease }} style={{ position: 'absolute', left: '7%', top: '14%', fontSize: '7vmin', color: 'var(--teal)' }}>CREDIT ONCE.</motion.h2>
      <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.3, duration: 0.56, ease }} style={{ position: 'absolute', left: '7%', top: '25%', width: '56%', height: '2px', background: 'var(--gold)', transformOrigin: 'left' }} />

      <div style={{ position: 'absolute', left: '7%', top: '30%', width: '55%' }}>
        <motion.div initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3, duration: 0.45, ease }} style={{ minHeight: '13.5vmin', padding: '2.1vmin 2.7vmin', display: 'flex', alignItems: 'center', gap: '2.1vmin', background: 'rgba(32,62,72,.055)', borderBottom: '1px solid rgba(32,62,72,.13)' }}>
          <motion.span initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.7, duration: 0.38, ease }} style={{ width: '3.2vmin', height: '3.2vmin', border: '1px solid var(--green)', borderRadius: '50%', display: 'grid', placeItems: 'center', color: 'var(--green)', fontSize: '2.1vmin' }}>✓</motion.span>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '4vmin', lineHeight: 1.02 }}>Explore symptom onset</div>
            <div className="film-label" style={{ marginTop: '.8vmin', color: 'var(--green)' }}>1 UNIQUE ITEM</div>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, x: 12 }} animate={{ opacity: 0.68, x: 0 }} transition={{ delay: 1.25, duration: 0.42, ease }} style={{ minHeight: '10.5vmin', marginTop: '1.1vmin', padding: '1.8vmin 2.7vmin', display: 'flex', alignItems: 'center', gap: '2.1vmin', border: '1px dashed rgba(32,62,72,.25)', background: 'rgba(232,223,206,.34)' }}>
          <span style={{ width: '3.2vmin', height: '3.2vmin', border: '1px solid rgba(32,62,72,.32)', borderRadius: '50%' }} />
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '3.5vmin', lineHeight: 1.02 }}>“When did this begin?”</div>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, x: -5 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 1.72, duration: 0.42, ease }}
          className="film-label"
          style={{ margin: '1.3vmin 0 0 7.8vmin', color: 'var(--coral)', letterSpacing: '.09em' }}
        >SAME ITEM — NO SECOND CREDIT</motion.div>
        <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 2.05, duration: 0.38, ease }} style={{ height: '1px', margin: '1.6vmin 0 0 7.8vmin', width: '37%', background: 'var(--coral)', transformOrigin: 'left' }} />
      </div>

      <div style={{ position: 'absolute', right: '8%', top: '33%', display: 'grid', gridTemplateColumns: 'repeat(2, 11.5vmin)', gap: '2vmin', transform: 'rotate(-5deg)' }}>
        {domains.map((domain, index) => <ScoreRing key={domain} index={index} />)}
      </div>
      <div style={{ position: 'absolute', right: '7%', bottom: '12%', display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', width: '41%', gap: '1.1vmin 2vmin' }}>
        {domains.map((domain, index) => (
          <motion.div key={domain} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 3.1 + index * 0.16, duration: 0.36, ease }} className="film-label" style={{ fontSize: '1.8vmin', color: index % 2 ? 'var(--teal)' : 'var(--green)', letterSpacing: '.07em' }}>{domain}</motion.div>
        ))}
      </div>
      <motion.p className="film-body" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 4.08, duration: 0.4 }} style={{ position: 'absolute', left: '7%', bottom: '8%', margin: 0, color: 'var(--teal)', fontFamily: 'var(--font-display)', fontSize: '3.9vmin', fontStyle: 'italic' }}>Four domains. Unique completed items.</motion.p>
      <motion.div aria-hidden="true" initial={{ scale: 0.2, opacity: 0 }} animate={{ scale: 1.1, opacity: [0, 0.48, 0] }} transition={{ delay: 1.52, duration: 0.9, ease }} style={{ position: 'absolute', left: '26%', top: '43%', width: '42vmin', height: '16vmin', border: '1px solid rgba(196,160,92,.65)', borderRadius: '50%', transform: 'rotate(-9deg)' }} />
    </motion.section>
  );
}
