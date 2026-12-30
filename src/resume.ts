// « Resume » — the games played last, by their last session, at the head of the strip of games (the strip was
// already the row of recent games: it is improved, not doubled). Steam's recent list sorts by recent activity (an install,
// a purchase count too); these few are put first by the last time they were played, with X to resume them at once.
// Nothing here imports Steam or Decky: this file also runs as it is under Node.
export type Played = { appid: number; rt_last_time_played?: number; rt_recent_activity_time?: number; installed?: boolean };
export const COUNTS = [3, 4, 5, 6];
export const DEFAULT_COUNT = 4;

/** Steam's recent list holds only the last few games its client started (a handful of numbers, taken as well by shortcuts removed since):
 * on 30/12/2026 it held two games when a dozen had been played in the month. It is completed from the library: the games installed, by
 * the last time they were played, each at its date among Steam's, whose order stays. `gone`: those whose files are not there. */
export function fill<T extends Played>(recent: T[], library: T[], gone: ReadonlySet<number> = new Set()): T[] {
  const id = (a: T) => a.appid >>> 0, played = (a: T) => Number(a.rt_last_time_played) || 0, at = (a: T) => Math.max(Number(a.rt_recent_activity_time) || 0, played(a));
  const has = new Set(recent.map(id));
  const more = library.filter((a) => a && !has.has(id(a)) && played(a) > 0 && a.installed !== false && !gone.has(id(a))).sort((a, b) => played(b) - played(a));
  const out: T[] = [];
  for (const a of recent) {
    // a game of Steam's without a date (just bought) keeps its place
    while (at(a) > 0 && more.length && played(more[0]) > at(a)) out.push(more.shift()!);
    out.push(a);
  }
  return [...out, ...more];
}

/** How many games « Resume » holds: 3 to 6, 4 when the choice saved is not one of them. */
export const count = (n: any) => (COUNTS.includes(Number(n)) ? Number(n) : DEFAULT_COUNT);

/** The strip: with « Resume » on, the `n` games played last first (latest session first), then the rest of Steam's
 * list in its own order; `limit` games in all. `lead` is how many lead the strip (0: none, the strip as before). */
export function arrange<T extends Played>(pool: T[], limit: number, n: number, on: boolean, played?: (a: T) => number): { games: T[]; lead: number } {
  const list = Array.isArray(pool) ? pool.filter((a) => a && a.appid) : [];
  if (!on) return { games: list.slice(0, limit), lead: 0 };
  // `played`: the time the home counts (trialPlays.lastPlayed: the time from before a trial's launch), Steam's by default
  const when = (a: T) => (played ? played(a) : Number(a.rt_last_time_played) || 0);
  const head = list.filter((a) => when(a) > 0).sort((a, b) => when(b) - when(a)).slice(0, Math.min(count(n), limit));
  const ids = new Set(head.map((a) => a.appid));
  return { games: [...head, ...list.filter((a) => !ids.has(a.appid))].slice(0, limit), lead: head.length };
}

/** The width « Resume » spans over its tiles, the open one (wider) included. */
export const span = (lead: number, open: number, tileW: number, openW: number, gap: number) =>
  lead > 0 ? lead * tileW + (lead - 1) * gap + (open >= 0 && open < lead ? openW - tileW : 0) : 0;
