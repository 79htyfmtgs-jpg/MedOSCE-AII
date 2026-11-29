export type TimerStatus = 'ready' | 'running' | 'paused';
export type StationTimer = { status: TimerStatus; elapsedMs: number; runningSince: number | null };
export const stationTimerKey = (id: string) => `medosce-station-timer-${id}`;

export function elapsedMs(timer: StationTimer, now: number): number {
  return timer.elapsedMs + (timer.status === 'running' && timer.runningSince !== null ? Math.max(0, now - timer.runningSince) : 0);
}

export function transitionTimer(timer: StationTimer, event: 'start' | 'pause' | 'resume', now: number): StationTimer {
  if ((event === 'start' && timer.status === 'ready') || (event === 'resume' && timer.status === 'paused'))
    return { ...timer, status: 'running', runningSince: now };
  if (event === 'pause' && timer.status === 'running')
    return { status: 'paused', elapsedMs: elapsedMs(timer, now), runningSince: null };
  return timer;
}

export function restoreTimer(raw: string | null, startedAt: string, now: number): StationTimer {
  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw);
      const t = parsed as StationTimer;
      if (t && ['ready', 'running', 'paused'].includes(t.status) && Number.isFinite(t.elapsedMs) && t.elapsedMs >= 0 &&
        (t.status === 'running' ? typeof t.runningSince === 'number' && Number.isFinite(t.runningSince) : t.runningSince === null))
        return t;
    } catch { /* Invalid timer data must not break the saved clinical encounter. */ }
  }
  // Existing attempts retain their original wall-clock timing. New attempts
  // explicitly save a ready state at creation, rather than inferring their age.
  const started = Date.parse(startedAt);
  return { status: 'running', elapsedMs: Number.isFinite(started) ? Math.max(0, now - started) : 0, runningSince: now };
}

export function prepareStationTimer(id: string) {
  window.localStorage.setItem(stationTimerKey(id), JSON.stringify({ status: 'ready', elapsedMs: 0, runningSince: null } satisfies StationTimer));
}
