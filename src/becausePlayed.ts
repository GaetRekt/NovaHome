// « Parce que vous avez joué à F.E.A.R. 3 »: among the games the page knows already, those that share the genres of the game played the
// most in the last 30 days. One game a day: what the page knows grows as its lists come (the first game answered with few of them is not
// the one answered with all), so the lists of its genres are waited for before a game is chosen, and the choice is kept until midnight.
// A genre so wide that half the store bears it (action, adventure) weighs little: a game that shares nothing else is no answer, unless the
// game played is nothing else itself.
// Nothing here imports Steam, Decky or React: this file also runs as it is under Node.
import { genreOf } from './genres';

export type Played = { appid: number; title: string; minutes: number; /** seconds */ last: number; genres: readonly string[] };
export const DAYS = 30, BECAUSE_LEAST = 4;
const weight = (id: string) => { const g = genreOf(id); return !g || g.mood ? 0.5 : g.wide ? 1 : 3; };
/** The games played in the last `days` days that say a genre, the most played first (then the last played). `now` in seconds. */
export const playedLately = (games: readonly Played[], now: number, days = DAYS): Played[] => games.filter((g) => g.last > 0 && now - g.last <= days * 86400 && g.genres.some((x) => !genreOf(x)?.mood))
  .sort((a, b) => b.minutes - a.minutes || b.last - a.last || a.appid - b.appid);
/** How close a game's genres are to those of the game played; 0: no answer. */
export function closeness(played: readonly string[], genres: readonly string[]): number {
  const narrow = played.some((x) => weight(x) >= 3), shared = played.filter((x) => genres.includes(x));
  if (!shared.some((x) => weight(x) >= (narrow ? 3 : 1))) return 0;
  // (its own first genres count a little more: Steam gives the strongest tags first)
  return shared.reduce((n, x) => n + weight(x) * (1 + 0.5 / (1 + played.indexOf(x))), 0) / Math.sqrt(1 + genres.length);
}
/** The lists of genres that answer a game: its two strongest that say something of it. */
export const listsFor = (g: Played): string[] => g.genres.filter((x) => !genreOf(x)?.wide).slice(0, 2);
/** The row: the first game played that `least` known games answer, and those games, the closest first, in the order they came
 *  otherwise. `known` gives the games worth proposing (without that game, those the player has or hid). `first`: the game chosen
 *  already, before all others. `ready`: whether all there is to know of a game came; until then no other takes its place (`waits`). */
export function becausePlayed<T>(played: readonly Played[], known: (g: Played) => readonly T[], genresOf: (t: T) => readonly string[], o: { least?: number; most?: number; tries?: number; first?: number; ready?: (g: Played) => boolean } = {}): { game: Played; list: T[]; waits?: true } | undefined {
  const kept = played.filter((g) => g.appid === o.first);
  for (const game of [...kept, ...played.filter((g) => !kept.includes(g))].slice(0, o.tries ?? 4)) {
    if (o.ready && !o.ready(game)) return { game, list: [], waits: true };
    const list = known(game).map((t, n) => ({ t, n, c: closeness(game.genres, genresOf(t)) })).filter((x) => x.c > 0).sort((a, b) => b.c - a.c || a.n - b.n).slice(0, o.most ?? 28).map((x) => x.t);
    if (list.length >= (o.least ?? BECAUSE_LEAST)) return { game, list };
  }
  return undefined;
}

// ---- the day's game, kept in Steam's browser (not secret, nothing to sync): the page opened again, or Steam started again, says the same
export const DAY_KEY = 'nova-home-because';
type Store = Pick<Storage, 'getItem' | 'setItem'> | null | undefined;
const storage = (): Store => { try { return (globalThis as any).localStorage; } catch { return null; } };
const dayOf = (at: number) => { const d = new Date(at); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
/** The day's first moment, in seconds: « the last 30 days » do not pass over a game in the middle of the day. */
export const dayStart = (at = Date.now()) => Math.floor(new Date(at).setHours(0, 0, 0, 0) / 1000);
export function dayGame(at = Date.now(), store: Store = storage()): number | undefined {
  try { const k = JSON.parse(store?.getItem(DAY_KEY) || 'null'); return k?.day === dayOf(at) && Number.isInteger(k.app) ? k.app : undefined; } catch { return undefined; }
}
export function keepDayGame(app: number, at = Date.now(), store: Store = storage()): void {
  if (dayGame(at, store) === app) return;
  try { store?.setItem(DAY_KEY, JSON.stringify({ day: dayOf(at), app })); } catch { /* lasts as long as the page */ }
}
