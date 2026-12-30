// Back from a game: the home gives the focus back to the game just left, and says in one quiet line how long the session was
// and how many achievements it brought (« Partie de 1 h 12 · 2 nouveaux succès »). What a session is made of: Steam's own
// notifications of a game starting and stopping (game.ts), the achievements Steam tells one by one, and for a game without
// Steam what GameDeck counted before and after it. Nothing is asked of anyone, nothing is written: the last session is kept
// while Steam runs. A game launched under a plugin's trial mark is no session of the player's. The line comes from
// 5 minutes of play, for half an hour after the end; the focus goes back whatever the length, once, when the home comes back
// within half a minute (a player who went elsewhere since is left where they are). An invitation to play waiting comes first
// (home.tsx homeStart).
// Nothing here imports Steam or Decky: this file also runs as it is under Node.
import { onAppStart, onAppStop, onGameActivity, playing } from './game';
import { underTrial } from './trialPlays';

export const LINE_FROM_MIN = 5, LINE_MS = 30 * 60_000, FOCUS_MS = 30_000, TOGETHER_MS = 20_000;
export type Session = { appid: number; from: number; to: number; /** achievements Steam told unlocked */ got: number;
  /** what GameDeck counted when it started (a game without Steam), undefined when unknown */ before?: number };
type Open = { from: number; before?: number; got: Set<string> };

const open = new Map<number, Open>();
let ended: Session | null = null;      // stopped, while Steam still lists a game
let last: Session | null = null, focus = 0;
const heard = new Set<(appid: number) => void>();
const id32 = (v: unknown) => { const n = Number(v); return Number.isFinite(n) && n !== 0 && Math.abs(n) <= 0xffffffff ? n >>> 0 : 0; };

/** No game ran when one starts: what was still open (a stop Steam never told) or never settled is no part of its session. */
export function fresh(): void { open.clear(); ended = null; }
/** Steam told a game started; `trial`: under a trial mark; `before`: the achievements GameDeck counts of it now. */
export function started(appid: unknown, trial: boolean, before?: number, now = Date.now()): void {
  const id = id32(appid);
  if (!id) return;
  if (trial) { open.delete(id); return; }
  if (last?.appid === id) last = null;   // a new session of it: the line of the one before goes
  focus = 0;
  // told twice for one launch (a launcher, then its game): the first one counts
  if (!open.has(id)) open.set(id, { from: now, got: new Set(), ...(before !== undefined ? { before } : {}) });
  while (open.size > 8) open.delete(open.keys().next().value as number);
}
/** Steam told it stopped (`trial`: a mark set meanwhile leaves it out). */
export function stopped(appid: unknown, trial: boolean, now = Date.now()): void {
  const id = id32(appid), s = open.get(id);
  if (!s) return;
  open.delete(id);
  if (trial) return;
  const mine: Session = { appid: id, from: s.from, to: Math.max(s.from, now), got: s.got.size, ...(s.before !== undefined ? { before: s.before } : {}) };
  // two apps of one game stopping together (a launcher and its game): the longer one is the session; else the one left last
  if (!ended || mine.to - ended.to > TOGETHER_MS || mine.to - mine.from >= ended.to - ended.from) ended = mine;
}
/** One notification of Steam: an achievement unlocked during a session (a progress, « 12 / 50 », is none), counted once. */
export function achieved(n: any): void {
  const s = open.get(id32(n?.unAppID)), a = n?.achievement;
  if (!s || !a || typeof a !== 'object' || typeof a.strID !== 'string' || !a.strID || a.bAchieved === false) return;
  const max = Number(n?.nMaxProgress) || 0;
  if (max > 0 && (Number(n?.nCurrentProgress) || 0) < max) return;
  s.got.add(a.strID);
}
/** No game runs any more: the session that ended is the last one, and the home is told. */
export function settled(): void {
  if (!ended) return;
  last = ended; ended = null; focus = last.appid;
  for (const f of [...heard]) { try { f(last.appid); } catch { /* one listener never stops the others */ } }
}
export function onSettled(f: (appid: number) => void): () => void { heard.add(f); return () => { heard.delete(f); }; }

/** The game the focus goes back to (0: none), while its session ended less than FOCUS_MS ago; `took()` once it was given. */
export const toFocus = (now = Date.now()): number => (focus && last && now - last.to <= FOCUS_MS ? focus : 0);
export const took = () => { focus = 0; };

/** How long the last session of `appid` was (minutes) and its new achievements; null: nothing to say. `now0`: what GameDeck counts
 *  of it now (a game without Steam). */
export function lineOf(appid: unknown, counted?: number, now = Date.now()): { minutes: number; trophies: number } | null {
  if (!last || last.appid !== id32(appid) || now - last.to > LINE_MS) return null;
  const minutes = Math.floor((last.to - last.from) / 60_000);
  if (minutes < LINE_FROM_MIN) return null;
  const more = last.before !== undefined && counted !== undefined ? Math.max(0, counted - last.before) : 0;
  return { minutes, trophies: Math.max(last.got, more) };
}
/** « Partie de 1 h 12 · 2 nouveaux succès » / « Played for 1 h 12 min · 2 new achievements ». */
export function words(l: { minutes: number; trophies: number }, fr: boolean): string {
  const h = Math.floor(l.minutes / 60), m = l.minutes % 60;
  const time = !h ? `${m} min` : !m ? `${h} h` : fr ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h ${m} min`;
  const n = l.trophies;
  const more = !n ? '' : fr ? ` · ${n} ${n > 1 ? 'nouveaux' : 'nouveau'} succès` : ` · ${n} new achievement${n > 1 ? 's' : ''}`;
  return (fr ? `Partie de ${time}` : `Played for ${time}`) + more;
}
/** The plugin's watch: Steam's starts and stops (game.ts, told before « a game runs » is read again), the achievements it tells one by
 *  one, and `counted`, what GameDeck counts of a game without Steam now. Nothing is read while a game runs. Returns what stops it. */
export function watch(counted: (appid: number) => number | undefined, client: any = (globalThis as any).SteamClient): () => void {
  const offs = [onAppStart((id) => { if (!playing()) fresh(); started(id, underTrial(), counted(id)); }),
    // Steam's list may be empty before the stop is told: the end is then this moment
    onAppStop((id) => { stopped(id, underTrial()); if (!playing()) settled(); }),
    onGameActivity((on) => { if (!on) settled(); })];
  let unlocks: any = null;
  try { unlocks = client?.GameSessions?.RegisterForAchievementNotification?.((n: any) => achieved(n)) || null; } catch { unlocks = null; }
  return () => { offs.forEach((off) => off()); try { unlocks?.unregister?.(); } catch { /* gone */ } forget(); };
}
/** Everything forgotten (the plugin goes). */
export function forget(): void { open.clear(); heard.clear(); ended = null; last = null; focus = 0; }
