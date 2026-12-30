// « Ce soir » / « Tonight » in Découvrir: a few games of YOUR library for tonight, each with
// the reason it is there, written by us. Local data only: the last session and the time played (Steam's library), the
// achievements Steam keeps (appAchievementProgressCache), HowLongToBeat when that option is on, the Favorites collection.
// Rules, in this order (one reason per game, the first that holds):
// 1. almost finished — 75 % of the achievements or more, not all, played within 4 months: « Presque terminé · 92 % des succès »;
// 2. one evening is enough — what is left of its length (HLTB for Deck's own base, read on the console: hltb.ts) is 4 h or
//    less: « Une soirée suffit (≈ 3 h) », or how far it is, « Une soirée suffit · 6 h jouées, environ 9 h pour finir »;
// 3. left after a while — last session 2 weeks to 4 months ago, after 2 h or more: « Laissé il y a 3 semaines après 6 h »;
// 4. installed, never played — « Installé, jamais lancé »;
// 5. in your Favorites, not played for a week: « Dans vos favoris ».
// Then « À finir en une soirée », every game rule 2 holds for (the least left first), and one drawn at random among the
// installed games. A game the player marked « Terminé » (X) is in none of them, only in « Terminés », where X takes the
// mark back.
// Only installed games (playable tonight); never the games hidden from the home; never a friend's name; Steam's trends
// (most played) are not in this first version. Deterministic: the same library gives the same evening.
// Nothing here imports Steam, Decky or React: this file also runs as it is under Node.

export type Game = { appid: number; display_name: string; installed?: boolean; rt_last_time_played?: number; minutes_playtime_forever?: number };
import { type Length, hoursText, sofar } from './hltb';

export type Known = { achievements?: (appid: number) => { unlocked: number; total: number } | undefined; length?: (appid: number) => Length | undefined;
  favorite?: (appid: number) => boolean; /** marked « Terminé » by the player */ finished?: (appid: number) => boolean;
  /** false: a shortcut whose game is not on the console (Steam takes every shortcut for installed) */ here?: (appid: number) => boolean };
export type Why = 'almost' | 'evening' | 'left' | 'fresh' | 'favorite';
export type Pick = { appid: number; title: string; why: Why; text: string };

const DAY = 86400;
const ORDER: Why[] = ['almost', 'evening', 'left', 'fresh', 'favorite'];
export const MAX = 6, EVENING_H = 4, EVENING_MAX = 12, DONE_MAX = 24;

/** Whether a game may be proposed: on the console, not marked finished. */
export const playable = (g: Game, k: Known) => !!g.installed && k.here?.(g.appid) !== false && !k.finished?.(g.appid);
/** What is left of a game's length in hours when it fits in an evening, else null. */
export function evening(g: Game, k: Known): number | null {
  const l = k.length?.(g.appid);
  if (!l || !(l.hours > 0)) return null;
  const left = l.hours - (g.minutes_playtime_forever || 0) / 60;
  return left > 0 && left <= EVENING_H ? left : null;
}

/** The reason a game is there tonight, or null. `now` in seconds. */
export function reason(g: Game, k: Known, now: number): Why | null {
  if (!playable(g, k)) return null;
  const last = g.rt_last_time_played || 0, mins = g.minutes_playtime_forever || 0, age = last ? (now - last) / DAY : Infinity;
  const a = k.achievements?.(g.appid);
  if (a && a.total > 0 && a.unlocked < a.total && a.unlocked / a.total >= 0.75 && age <= 120) return 'almost';
  if (evening(g, k) !== null) return 'evening';
  if (last && age >= 14 && age <= 120 && mins >= 120) return 'left';
  if (!last && mins === 0) return 'fresh';
  if (k.favorite?.(g.appid) && age >= 7) return 'favorite';
  return null;
}

/** The sentence of a reason, in the language of the interface. `ago` gives « il y a 3 semaines » / « 3 weeks ago ». */
export function words(g: Game, why: Why, k: Known, fr: boolean, ago: (ms: number) => string): string {
  const pc = (n: number) => (fr ? `${n} %` : `${n}%`);
  if (why === 'almost') { const a = k.achievements!(g.appid)!; const p = Math.floor((100 * a.unlocked) / a.total); return fr ? `Presque terminé · ${pc(p)} des succès` : `Almost done · ${pc(p)} of the achievements`; }
  if (why === 'evening') { const l = k.length!(g.appid)!, at = sofar(g.minutes_playtime_forever || 0, l, fr); const h = hoursText(l.hours, fr);
    return at ? (fr ? `Une soirée suffit · ${at}` : `One evening is enough · ${at}`) : fr ? `Une soirée suffit (≈ ${h})` : `One evening is enough (≈ ${h})`; }
  if (why === 'left') { const h = Math.floor((g.minutes_playtime_forever || 0) / 60); return fr ? `Laissé ${ago((g.rt_last_time_played || 0) * 1000)} après ${h} h` : `Left ${ago((g.rt_last_time_played || 0) * 1000)} after ${h} h`; }
  if (why === 'fresh') return fr ? 'Installé, jamais lancé' : 'Installed, never played';
  return fr ? 'Dans vos favoris' : 'In your Favorites';
}

/** Tonight's games: at most `max`, one reason each, by the order of the reasons then the latest session; hidden games out. */
export function tonight(games: Game[], k: Known, hidden: number[], now: number, fr: boolean, ago: (ms: number) => string, max = MAX): Pick[] {
  const out: (Pick & { rank: number; last: number })[] = [];
  const seen = new Set<number>();
  for (const g of games) {
    if (!g || seen.has(g.appid) || hidden.includes(g.appid)) continue;
    seen.add(g.appid);
    const why = reason(g, k, now);
    if (!why) continue;
    out.push({ appid: g.appid, title: String(g.display_name || '').trim(), why, text: words(g, why, k, fr, ago), rank: ORDER.indexOf(why), last: g.rt_last_time_played || 0 });
  }
  // two of a kind at most, so that the evening is varied
  const kinds = new Map<Why, number>();
  return out.sort((a, b) => a.rank - b.rank || b.last - a.last || a.appid - b.appid)
    .filter((p) => { const n = kinds.get(p.why) || 0; if (n >= 2) return false; kinds.set(p.why, n + 1); return true; })
    .slice(0, max).map(({ appid, title, why, text }) => ({ appid, title, why, text }));
}

/** « À finir en une soirée »: the games whose length leaves an evening at most, a game started first, then the least left; without
 *  those `not` already shows. */
export function evenings(games: Game[], k: Known, hidden: number[], fr: boolean, ago: (ms: number) => string, not: readonly number[] = [], max = EVENING_MAX): Pick[] {
  const seen = new Set<number>([...hidden, ...not]);
  const out: { p: Pick; left: number; begun: boolean }[] = [];
  for (const g of games) {
    if (!g || seen.has(g.appid) || !playable(g, k)) continue;
    seen.add(g.appid);
    const left = evening(g, k);
    if (left !== null) out.push({ left, begun: (g.minutes_playtime_forever || 0) > 0, p: { appid: g.appid, title: String(g.display_name || '').trim(), why: 'evening', text: words(g, 'evening', k, fr, ago) } });
  }
  return out.sort((a, b) => Number(b.begun) - Number(a.begun) || a.left - b.left || a.p.appid - b.p.appid).slice(0, max).map((x) => x.p);
}

/** A game drawn at random among those on the console (`not`: those on screen, the one drawn before); null when none is left. */
export function draw(games: Game[], k: Known, hidden: number[], not: readonly number[] = [], random: () => number = Math.random): Game | null {
  const out = new Set<number>([...hidden, ...not]);
  const list = games.filter((g) => !!g && !out.has(g.appid) && playable(g, k));
  return list.length ? list[Math.min(list.length - 1, Math.floor(random() * list.length))] : null;
}
