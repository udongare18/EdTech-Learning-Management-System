export function serverClockOffset(serverNow, localNow = Date.now()) {
  const serverTimestamp = Date.parse(serverNow);
  return Number.isFinite(serverTimestamp) ? serverTimestamp - localNow : 0;
}

export function remainingSeconds(expiresAt, serverOffsetMs = 0, localNow = Date.now()) {
  const expiration = Date.parse(expiresAt);
  if (!Number.isFinite(expiration)) return 0;
  return Math.max(0, Math.ceil((expiration - (localNow + serverOffsetMs)) / 1000));
}

export function formatRemainingTime(seconds) {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safeSeconds / 60);
  const remainder = safeSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
}
