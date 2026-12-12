export function getElapsedSeconds(state) {
  if (!state.running || !state.clockStartedAt) return state.clockBaseSeconds || 0;
  return (state.clockBaseSeconds || 0) + Math.max(0, Math.floor((Date.now() - state.clockStartedAt) / 1000));
}

export function formatMMSS(totalSeconds) {
  const m = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const s = String(totalSeconds % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export function getMatchMinuteLabel(state) {
  const sec = getElapsedSeconds(state);
  return Math.floor(sec / 60) + (sec % 60 > 0 ? 1 : 0) || 1;
}