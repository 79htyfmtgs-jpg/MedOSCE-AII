import { useEffect, useRef, useState } from 'react';
import { addActiveSeconds, type Module } from './store';

/**
 * Counts seconds only while the tab is visible and the hook is enabled.
 * Flushes measured time to the learner store every 15s and on unmount.
 */
export function useActiveTimer(module: Module, enabled = true, attemptId?: string, initialSeconds = 0) {
  const [seconds, setSeconds] = useState(initialSeconds);
  const pending = useRef(0);
  const [paused, setPaused] = useState(typeof document !== 'undefined' && document.hidden);

  useEffect(() => { setSeconds(initialSeconds); }, [initialSeconds, attemptId]);

  useEffect(() => {
    const onVis = () => setPaused(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const flush = () => {
      const n = pending.current;
      pending.current = 0;
      if (n > 0) addActiveSeconds(module, n, attemptId);
    };
    const tick = window.setInterval(() => {
      if (document.hidden) return;
      pending.current += 1;
      setSeconds((s) => s + 1);
      if (pending.current >= 15) flush();
    }, 1000);
    const onHide = () => { if (document.hidden) flush(); };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', flush);
    window.addEventListener('medosce-flush-time', flush);
    return () => {
      window.clearInterval(tick);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('medosce-flush-time', flush);
      flush();
    };
  }, [enabled, module, attemptId]);

  return { seconds, paused };
}

export function clock(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
