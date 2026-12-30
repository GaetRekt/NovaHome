// « Ciel des jeux », the home's rest: after a few minutes without a press on the home,
// your games become a sky. One star per game played lately with time played (24 at most), placed by real data:
// across, the date of its last session (the oldest at the left, tonight at the right); up, the time spent in it (a
// logarithmic scale, mixed with the rank: place). No more line in the order they were played (sorted
// by date, it zigzagged across the whole screen: a chart, not a sky) — thin lines join only near stars into small
// constellations (constellations: the shortest links, none longer than a fifth of the screen, three at most per star,
// six stars at most in one),
// over a faint dust of fixed stars; the stars grow with the time played and are seen from a sofa (6 to 12 px, the lit one
// 16 px with a halo). Every 40 s the next star lights up in mint and its picture passes behind the time; nothing moves
// between two changes (charter: only opacity and transform, no endless animation). Each change also shifts the whole
// composition by up to 8 px, against the marking of a panel.
// Nothing here imports Steam, Decky or React: this file also runs as it is under Node.
import { titleOf } from './title';
import { restWatch } from './motion';

export type Game = { appid: number; display_name: string; app_type?: number; rt_last_time_played?: number; minutes_playtime_forever?: number };
/** The last time a game was played (unix seconds) and its minutes: Steam's line by default, playTimes.ts from the home. */
export type Times = (g: Game) => { last: number; minutes: number };
const steamTimes: Times = (g) => ({ last: g.rt_last_time_played || 0, minutes: g.minutes_playtime_forever || 0 });
export type Star = { appid: number; title: string; x: number; y: number; last: number; minutes: number };

/** The rest's delays offered (minutes; 0 = never) and the default. */
export const IDLE_CHOICES = [0, 2, 3, 5, 10];
export const IDLE_DEFAULT = 3;
/** One star after the other, every 40 s (once a minute with reduced animations, with the time). */
export const STEP_MS = 40000, CALM_STEP_MS = 60000;
/** The picture's fade (ms), the wake's fade, and how long the press that woke is ignored. */
export const FADE_MS = 600, WAKE_MS = 220, SWALLOW_MS = 300;
/** Fewer games than this: no sky, the time alone with the last game's picture and its title. */
export const MIN_STARS = 4, MAX_STARS = 24;
/** The sky's room on the screen (fractions): the clock keeps the bottom left. */
const X0 = 0.08, X1 = 0.92, Y0 = 0.1, Y1 = 0.58;

/** A delay among the choices (3 for anything else). */
export const idleMinutes = (v: unknown) => (IDLE_CHOICES.includes(Number(v)) ? Number(v) : IDLE_DEFAULT);

const round = (n: number) => Math.round(n * 1000) / 1000;

/** A number of its own for each game, in [-1, 1] (the same at each rest): the small offset that keeps the sky from a grid. */
function wobble(appid: number, salt: number): number {
  let h = (Math.imul(appid | 0, 2654435761) ^ Math.imul(salt, 40503)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = (h ^ (h >>> 13)) >>> 0;
  return (h % 2001) / 1000 - 1;
}

/** The stars of these games: the ones played at least once AND with time played (a
 *  shortcut or a game without time would sit at the frame's foot, all on one line), the latest first, 24 at most.
 *  Stable for the same games. Each axis mixes the real value (log scale) with the rank among the stars shown, so that a
 *  week of sessions does not crowd one edge and the same time played does not make a line: a sky, still read the same way
 *  (right = more recent, higher = longer played); the small offset per game never swaps two neighbours. */
export function place(all0: Game[], max = MAX_STARS, times: Times = steamTimes): Star[] {
  const games = all0.filter(Boolean).map((g): Game => { const t = times(g); return { appid: g.appid, display_name: g.display_name, rt_last_time_played: t.last, minutes_playtime_forever: t.minutes }; });
  const seen = new Set<number>();
  const played = games.filter((g) => g && Number.isFinite(g.appid) && (g.rt_last_time_played || 0) > 0 && (g.minutes_playtime_forever || 0) > 0
    && !seen.has(g.appid) && !!seen.add(g.appid))
    .sort((a, b) => (b.rt_last_time_played! - a.rt_last_time_played!) || a.appid - b.appid).slice(0, max);
  if (!played.length) return [];
  const n = played.length;
  const newest = played[0].rt_last_time_played!, oldest = played[n - 1].rt_last_time_played!;
  const all = Math.max(1, newest - oldest) / 86400;
  const mins = played.map((g) => g.minutes_playtime_forever!);
  const most = Math.max(...mins), least = Math.min(...mins);
  // the rank up: by time played, the same time by the date (the older lower): two games of 45 min are two heights
  const up = new Map([...played].sort((a, b) => (a.minutes_playtime_forever! - b.minutes_playtime_forever!) || (a.rt_last_time_played! - b.rt_last_time_played!) || a.appid - b.appid)
    .map((g, i) => [g.appid, i]));
  const step = n > 1 ? 1 / (n - 1) : 1;
  return played.map((g, at) => {
    const m = g.minutes_playtime_forever!;
    // across: the age of the last session on a logarithmic scale of days, mixed with the rank (tonight at the right)
    const byTime = n === 1 ? 1 : 1 - Math.log1p((newest - g.rt_last_time_played!) / 86400) / Math.log1p(all);
    const ax = n === 1 ? 1 : 0.4 * byTime + 0.6 * (1 - at * step) + 0.6 * step * 0.3 * wobble(g.appid, 1);
    // up: the time played on a logarithmic scale between the least and the most, mixed with its rank
    const byMinutes = most > least ? (Math.log1p(m) - Math.log1p(least)) / (Math.log1p(most) - Math.log1p(least)) : 0.5;
    const ay = n === 1 ? 1 : 0.25 * byMinutes + 0.75 * up.get(g.appid)! * step + 0.75 * step * 0.3 * wobble(g.appid, 2);
    const cx = Math.min(1, Math.max(0, ax)), cy = Math.min(1, Math.max(0, ay));
    return { appid: g.appid, title: String(g.display_name || '').trim(), x: round(X0 + cx * (X1 - X0)), y: round(Y1 - cy * (Y1 - Y0)),
      last: g.rt_last_time_played!, minutes: m };
  });
}

/** The games of the sky: the home's « Récents » completed with the library's games that have time played, the
 *  latest played first (the recent games alone may be mostly shortcuts without time, too few stars for a sky, while the
 *  library holds many games with time). Only games with time played and none
 *  of `hidden` (the home's hidden games, a SplitDeck session); each game once. */
export function skyGames<T extends Game>(recent: T[], library: T[], hidden: number[] = [], times: Times = steamTimes): T[] {
  const out = new Map<number, T>(), last = new Map<number, number>();
  const no = new Set(hidden.map((x) => Number(x) >>> 0));
  for (const g of [...(Array.isArray(recent) ? recent : []), ...(Array.isArray(library) ? library : [])]) {
    if (!g || !Number.isFinite(g.appid) || no.has(g.appid >>> 0) || out.has(g.appid)) continue;
    const t = times(g);
    if (t.last > 0 && t.minutes > 0) { out.set(g.appid, g); last.set(g.appid, t.last); }
  }
  return [...out.values()].sort((a, b) => (last.get(b.appid)! - last.get(a.appid)!) || a.appid - b.appid);
}

const SHORTCUT = 1073741824;
/** A game's title on the rest: a shortcut's without the edition GameDeck writes after « · » (title.ts), as on the home. */
export const nameOf = (g: Game | undefined) => (g ? titleOf(g.display_name, g.app_type === SHORTCUT).title : '');

/** The game of a rest with fewer than 4 stars (no sky): the latest with time played, else the latest played, else the first. */
export function restGame<T extends Game>(games: T[], stars: Star[]): T | undefined {
  const by = (id: number) => games.find((g) => g.appid === id);
  return (stars[0] && by(stars[0].appid)) || games.find((g) => (g.rt_last_time_played || 0) > 0) || games[0];
}

/** The longest link of a constellation (a fraction of the screen's width), the most links of one star, the most stars of one
 *  constellation. */
export const LINK_MAX = 0.2, LINKS_PER_STAR = 3, STARS_PER_GROUP = 6;
/** The constellations of the sky: the shortest links first (the screen's 16:9 counted), a link only between two
 *  stars not joined yet (a tree: no closed loop), none longer than `LINK_MAX`, at most `LINKS_PER_STAR` per star and
 *  `STARS_PER_GROUP` per constellation. Pairs of indices into `stars`; the same stars give the same lines. */
export function constellations(stars: Star[], maxLen = LINK_MAX, perStar = LINKS_PER_STAR, perGroup = STARS_PER_GROUP): [number, number][] {
  const n = stars.length;
  const pairs: { a: number; b: number; d: number }[] = [];
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
    const dx = stars[a].x - stars[b].x, dy = (stars[a].y - stars[b].y) * 9 / 16;
    pairs.push({ a, b, d: Math.hypot(dx, dy) });
  }
  pairs.sort((p, q) => p.d - q.d || p.a - q.a || p.b - q.b);
  const up = stars.map((_, i) => i), deg = stars.map(() => 0), size = stars.map(() => 1);
  const root = (i: number): number => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; };
  const out: [number, number][] = [];
  for (const { a, b, d } of pairs) {
    if (d > maxLen) break;
    if (deg[a] >= perStar || deg[b] >= perStar) continue;
    const ra = root(a), rb = root(b);
    if (ra === rb || size[ra] + size[rb] > perGroup) continue;
    up[ra] = rb; size[rb] += size[ra]; deg[a]++; deg[b]++; out.push([a, b]);
  }
  return out;
}

/** A star's size (px, before the screen's scale): 6 px for the least played, 12 px for the most (logarithmic). */
export function starSize(s: Star, stars: Star[]): number {
  const mins = stars.map((x) => x.minutes);
  const most = Math.max(...mins), least = Math.min(...mins);
  const f = most > least ? (Math.log1p(s.minutes) - Math.log1p(least)) / (Math.log1p(most) - Math.log1p(least)) : 0.5;
  return Math.round(6 + 6 * f);
}

/** The faint fixed stars behind the games' (the same at each rest): `count` points away from the clock's corner. */
export function dust(count = 48): { x: number; y: number; o: number }[] {
  const out: { x: number; y: number; o: number }[] = [];
  for (let k = 0; out.length < count && k < count * 3; k++) {
    const x = 0.02 + 0.96 * (wobble(7919 + k, 3) + 1) / 2, y = 0.03 + 0.8 * (wobble(104729 + k, 4) + 1) / 2;
    if (x < 0.36 && y > 0.6) continue;   // the clock's corner stays clear
    out.push({ x: round(x), y: round(y), o: round(0.12 + 0.14 * (wobble(k, 5) + 1) / 2) });
  }
  return out;
}

/** The star after this one: back in time from the latest game, then round again. */
export const next = (at: number, count: number) => (count > 0 ? (at + 1) % count : 0);

/** The shift of the whole composition at the n-th change (± 8 px, never twice the same in a row). */
const SHIFTS: [number, number][] = [[0, 0], [8, -8], [-8, 8], [8, 8], [-8, -8], [0, 8], [0, -8]];
export const shift = (n: number): [number, number] => SHIFTS[((n % SHIFTS.length) + SHIFTS.length) % SHIFTS.length];

/** « 42 h » / « 35 min »; '' for none. */
export function hoursOf(minutes: number): string {
  if (!(minutes > 0)) return '';
  if (minutes < 60) return `${Math.round(minutes)} min`;
  return `${Math.floor(minutes / 60)} h`;
}

/** The line under a star's title: « Joué hier · 42 h » / « Played yesterday · 42 h » within two weeks, « Laissé il y a 3
 *  semaines après 6 h » / « Left 3 weeks ago after 6 h » beyond. `ago` gives « hier », « il y a 3 semaines »… */
export function lineOf(s: Star, nowMs: number, fr: boolean, ago: (ms: number) => string): string {
  const when = ago(s.last * 1000), h = hoursOf(s.minutes);
  if (nowMs - s.last * 1000 < 14 * 86400000) return fr ? `Joué ${when}${h ? ` · ${h}` : ''}` : `Played ${when}${h ? ` · ${h}` : ''}`;
  return fr ? `Laissé ${when}${h ? ` après ${h}` : ''}` : `Left ${when}${h ? ` after ${h}` : ''}`;
}

/** Whether the rest may come: the home shown and seen, no game, no call, no invitation to play waiting (DeckLink's,
 *  `decklink.holdsSky`: for 15 minutes the sky never covers it; one that comes wakes the sky, so that its pill shows), nothing playing in MediaDeck (its
 *  mini-player stays over the home, never under a sky), the choice not « never ». */
export const mayRest = (o: { minutes: number; seen: boolean; idle: boolean; call: boolean; invite?: boolean; media?: boolean }) => o.minutes > 0 && o.seen && !o.idle && !o.call && !o.invite && !o.media;

/** The wake: a press within `SWALLOW_MS` of the rest's start is a press from before (the one that brought the home back) and
 *  does not count; any other one wakes, and does nothing else. */
export const wakes = (since: number) => since >= SWALLOW_MS;

/** What follows the wake is eaten for `AFTER_WAKE_MS` (a pad that wakes up sends a button of its own first — Steam's
 *  29 — that wakes the sky, and a B pressed with it would come after the veil has gone, on the home's tile, and go back
 *  in Steam's history). Every gamepad event of Steam (`vgp_*`) in that time
 *  goes no further; after it, the home is the home. */
export const AFTER_WAKE_MS = 700;
export const GAMEPAD_EVENTS = ['vgp_onbuttondown', 'vgp_onbuttonup', 'vgp_onok', 'vgp_oncancel', 'vgp_onsecondaryaction', 'vgp_onoptions', 'vgp_onmenu'];
export const eatenAfterWake = (type: string, sinceWake: number) => sinceWake >= 0 && sinceWake <= AFTER_WAKE_MS && GAMEPAD_EVENTS.includes(type);
/** A press of the pad anywhere in Steam's main window wakes the sky — after Steam's own
 *  screensaver, Steam gave the focus back to the home's tile UNDER the sky, so the veil heard nothing and ▼ walked the focus
 *  under it. Every button wakes, but Steam's own (Steam: 27, « … »: 28), which open their menu, and an unknown one (0). */
export const padWakes = (button: unknown) => { const b = Number(button); return Number.isFinite(b) && b > 0 && b !== 27 && b !== 28; };
/** The focus landed in the home outside the sky while it is shown (Steam's screensaver gone, a menu closed):
 *  the sky takes it back. `inHome`, `inSky`: where the element that took it stands. */
export const takesBack = (inHome: boolean, inSky: boolean, waking: boolean) => inHome && !inSky && !waking;

/** Whether a node stands in the sky (its own focus, a press on it): not a press on the home. */
export function inSkyNode(node: any): boolean {
  try { return !!node?.closest?.('.nh-sky'); } catch { return false; }
}

type Timers = { set: (f: () => void, ms: number) => any; clear: (id: any) => void };
/** The rest's watch on the home's root `el`: `came()` once nothing has been pressed on the home for `ms`. What happens in
 *  the sky (its autofocus, a press on it) is no press on the home: it never re-arms the delay, which would bring the rest
 *  again under the sky and take the sky itself as the button to give back. The button that had Steam's focus when the sky
 *  came is kept once, until the wake (`wake()` gives it, never a node of the sky). */
export function watchHomeRest(el: any, ms: number, came: () => void, timers?: Timers) {
  const doc = el.ownerDocument;
  let before: any = null, sky = false;
  const w = restWatch(ms, (r) => {
    if (!r || sky) return;
    sky = true;
    let b: any = null;
    try { b = el.querySelector('.gpfocus'); } catch { b = null; }
    before = b && !inSkyNode(b) ? b : null;
    came();
  }, timers);
  const poke = (e?: { target?: any }) => { if (!inSkyNode(e?.target)) w.poke(); };
  el.addEventListener('focusin', poke);
  el.addEventListener('vgp_onbuttondown', poke, true);
  el.addEventListener('pointerdown', poke, true);
  doc?.addEventListener('keydown', poke, true);
  return {
    wake: () => { sky = false; w.poke(); const b = before; before = null; return b; },
    stop: () => {
      w.stop();
      el.removeEventListener('focusin', poke); el.removeEventListener('vgp_onbuttondown', poke, true);
      el.removeEventListener('pointerdown', poke, true); doc?.removeEventListener('keydown', poke, true);
    },
  };
}
