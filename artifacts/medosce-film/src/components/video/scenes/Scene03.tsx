import { motion } from 'framer-motion';

const ease = [0.22, 1, 0.36, 1] as const;

export function Scene03() {
  return (
    <motion.section
      className="film-stage film-grain"
      style={{ background: 'var(--teal-deep)', color: 'var(--ivory)' }}
      initial={{ opacity: 0, scale: 0.94, rotateY: 5 }}
      animate={{ opacity: 1, scale: 1, rotateY: 0 }}
      exit={{ opacity: 0, scale: 1.11, rotateX: 4, filter: 'blur(8px)', transition: { duration: 0.46, ease } }}
      transition={{ duration: 0.56, ease }}
    >
      <div className="film-label" style={{ position: 'absolute', left: '7%', top: '8%', color: 'var(--gold-pale)' }}>A CONVERSATION, IN TWO DIRECTIONS</div>
      <motion.div
        aria-hidden="true"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ delay: 0.2, duration: 0.7, ease }}
        style={{ position: 'absolute', top: '51%', left: '7%', right: '7%', height: '1px', background: 'var(--gold)', transformOrigin: 'left' }}
      />
      <motion.span
        aria-hidden="true"
        initial={{ x: '-50vw', opacity: 0 }}
        animate={{ x: '44vw', opacity: [0, 1, 1, 0] }}
        transition={{ delay: 0.8, duration: 1.5, ease }}
        style={{ position: 'absolute', left: '7%', top: 'calc(51% - 0.4vmin)', width: '1.1vmin', height: '1.1vmin', borderRadius: '50%', background: 'var(--gold-pale)' }}
      />

      <motion.div
        className="paper-shadow"
        initial={{ x: -28, opacity: 0, rotateZ: -2 }}
        animate={{ x: 0, opacity: 1, rotateZ: 0 }}
        transition={{ delay: 0.2, duration: 0.66, ease }}
        style={{ position: 'absolute', left: '8%', top: '26%', width: '38%', minHeight: '23%', padding: '3.4vmin 3.6vmin', background: 'var(--paper)', color: 'var(--ink)', borderLeft: '0.65vmin solid var(--gold)' }}
      >
        <div className="film-label" style={{ color: 'var(--green)' }}>YOU / ASK</div>
        <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45, duration: 0.55, ease }} style={{ margin: '2.2vmin 0 0', fontFamily: 'var(--font-display)', fontSize: '5.1vmin', lineHeight: 1.04, letterSpacing: '-.045em' }}>I’ve been feeling short of breath.</motion.p>
      </motion.div>

      <motion.div
        initial={{ x: 30, opacity: 0, rotateZ: 2 }}
        animate={{ x: 0, opacity: 1, rotateZ: 0 }}
        transition={{ delay: 1.05, duration: 0.68, ease }}
        style={{ position: 'absolute', right: '8%', top: '53%', width: '39%', minHeight: '22%', padding: '3.2vmin 3.6vmin', background: 'var(--sand)', color: 'var(--ink)', borderRight: '0.65vmin solid var(--green)' }}
      >
        <div className="film-label" style={{ color: 'var(--teal)' }}>PATIENT / SCRIPTED</div>
        <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.34, duration: 0.56, ease }} style={{ margin: '2.0vmin 0 0', fontFamily: 'var(--font-display)', fontSize: '4.8vmin', lineHeight: 1.05, letterSpacing: '-.04em' }}>It’s been worse when I walk upstairs.</motion.p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 8, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ delay: 2.3, duration: 0.44, ease }}
        style={{ position: 'absolute', left: '8%', bottom: '8%', display: 'flex', alignItems: 'center', gap: '2vmin' }}
      >
        <span style={{ display: 'block', width: '2.8vmin', height: '2.8vmin', border: '1px solid var(--gold)', borderRadius: '50%' }} />
        <span style={{ fontFamily: 'var(--font-display)', fontSize: '4.4vmin', color: 'var(--gold-pale)', fontStyle: 'italic' }}>Ask. Listen. Clarify.</span>
      </motion.div>
      <motion.div
        className="film-label"
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.72 }}
        transition={{ delay: 3.25, duration: 0.45 }}
        style={{ position: 'absolute', right: '8%', bottom: '8%', maxWidth: '37%', textAlign: 'right', color: 'var(--green-pale)' }}
      >LOCALLY SCRIPTED PATIENT CONVERSATION</motion.div>
      <motion.div
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 4.15, duration: 0.42, ease }}
        style={{ position: 'absolute', left: '8%', top: '75%', maxWidth: '48%', color: 'var(--paper)', fontFamily: 'var(--font-body)', fontSize: '3.4vmin', letterSpacing: '-.02em' }}
      >When did you first notice it?</motion.div>
      <motion.div
        initial={{ opacity: 0, scaleX: 0 }}
        animate={{ opacity: 1, scaleX: 1 }}
        transition={{ delay: 5.1, duration: 0.7, ease }}
        style={{ position: 'absolute', bottom: '4.7%', left: '8%', width: '34%', height: '1px', background: 'var(--gold)', transformOrigin: 'left' }}
      />
    </motion.section>
  );
}
