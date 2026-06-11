/**
 * A prediction target is locked once its `lockedAt` is set and in the past.
 * Null/undefined means "no deadline set yet" → still open.
 */
export function isLocked(lockedAt: Date | null | undefined): boolean {
  return !!lockedAt && lockedAt.getTime() <= Date.now();
}

/**
 * A knockout match accepts predictions once both real teams are assigned,
 * its `opensAt` (if set) has passed, and it isn't locked yet.
 */
export function isMatchOpen(match: {
  homeTeamId: string | null;
  awayTeamId: string | null;
  opensAt: Date | null;
  lockedAt: Date | null;
}): boolean {
  if (!match.homeTeamId || !match.awayTeamId) return false;
  if (match.opensAt && match.opensAt.getTime() > Date.now()) return false;
  return !isLocked(match.lockedAt);
}
