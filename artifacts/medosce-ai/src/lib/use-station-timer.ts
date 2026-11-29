import { useCallback, useEffect, useState } from 'react';
import { elapsedMs, restoreTimer, stationTimerKey, transitionTimer, type StationTimer } from './station-timer';

export function useStationTimer(id: string, startedAt: string, locked: boolean) {
  const load = useCallback(() => {
    let raw: string | null = null;
    try { raw = window.localStorage.getItem(stationTimerKey(id)); } catch { /* Expose write failures below. */ }
    return restoreTimer(raw, startedAt, Date.now());
  }, [id, startedAt]);
  const [timer, setTimer] = useState<StationTimer>(load);
  const [now, setNow] = useState(Date.now);
  const [error, setError] = useState('');
  const save = useCallback((next: StationTimer) => {
    try { window.localStorage.setItem(stationTimerKey(id), JSON.stringify(next)); setError(''); }
    catch { setError('Timer changes could not be saved on this device. Keep this page open to preserve the timer.'); }
  }, [id]);
  useEffect(() => { setTimer(load()); setNow(Date.now()); }, [load]);
  useEffect(() => {
    if (locked) {
      setTimer(t => {
        const next = transitionTimer(t, 'pause', Date.now());
        save(next);
        return next;
      });
    }
  }, [locked, save]);
  useEffect(() => {
    if (locked || timer.status !== 'running') return;
    const interval = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(interval);
  }, [locked, timer.status]);
  const change = (event: 'start' | 'pause' | 'resume') => {
    if (locked) return;
    const at = Date.now();
    setTimer(t => { const next = transitionTimer(t, event, at); save(next); return next; });
    setNow(at);
  };
  return {
    elapsed: Math.floor(elapsedMs(timer, now) / 1000), status: timer.status, error,
    start: () => change('start'), pause: () => change('pause'), resume: () => change('resume'),
  };
}
