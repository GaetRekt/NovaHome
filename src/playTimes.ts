// When a game was last played and for how long: the one place every screen reads it (the home's scene, « Derniers jeux joués »,
// « Reprendre », the sheet, « Parce que vous avez joué à… », the games of the day, « Ce soir », the sky).
// Steam's own values for its games. For a game without Steam (a shortcut), Steam keeps the moment it was LAUNCHED, not the one it
// was left, and counts nothing while a launcher has it stopped: NovaHome's service knows the end and the minutes missed
// (plays.py), the page asks it once Steam is back and at the home (`watch`). The later of the two moments counts, and the
// minutes missed are added to Steam's, never those Steam counted. A launch made for a trial of a plugin counts for nothing
// (trialPlays.ts).
// Nothing here imports Steam or Decky: this file also runs as it is under Node.
import { countMissed } from './gameinfo';
import { current, lastPlayed as beforeTrial, underTrial, type TrialPlays } from './trialPlays';

const SHORTCUT = 1073741824;
export type App = { appid: number; display_name?: string; app_type?: number; rt_last_time_played?: number; minutes_playtime_forever?: number };
/** What the service knows of a game: when it was left (unix seconds, 0: unknown) and the minutes Steam did not count. */
export type Kept = Record<string, { end: number; minutes: number }>;

let kept: Kept = {};
const heard = new Set<() => void>();
const idOf = (v: unknown) => String(Number(v) >>> 0);

export function read(raw: any): Kept {
  const out: Kept = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [id, v] of Object.entries(raw as Record<string, any>)) {
    const end = Number(v?.end), minutes = Number(v?.minutes);
    const one = { end: Number.isFinite(end) && end > 0 ? Math.floor(end) : 0, minutes: Number.isFinite(minutes) && minutes > 0 ? Math.floor(minutes) : 0 };
    if (/^\d{1,10}$/.test(id) && Number(id) && (one.end || one.minutes)) out[id] = one;
  }
  return out;
}
/** What the service said, kept; the screens are told when it changes something. */
export function keep(raw: any): void {
  const next = read(raw);
  if (JSON.stringify(next) === JSON.stringify(kept)) return;
  kept = next;
  for (const f of [...heard]) { try { f(); } catch { /* one listener never stops the others */ } }
}
export function onChange(f: () => void): () => void { heard.add(f); return () => { heard.delete(f); }; }

const mine = (app: App | null | undefined) => (app?.app_type === SHORTCUT ? kept[idOf(app.appid)] : undefined);
/** The last time `app` was played (unix seconds, 0: never): the end known for a game without Steam, else Steam's. */
export function lastPlayed(app: App | null | undefined, trials: TrialPlays = current(), now = Date.now() / 1000): number {
  if (!app) return 0;
  const t = beforeTrial(app, trials), end = mine(app)?.end || 0;
  return end > t && end <= now + 60 ? end : t;
}
/** The minutes of a game without Steam that Steam did not count. */
export const missed = (app: App | null | undefined): number => mine(app)?.minutes || 0;
countMissed(missed);   // the time played of gameinfo.ts holds them
/** The games as the rules read them (tonight.ts, onThisDay.ts): plain copies, with the time above and `minutes` (gameinfo.minutesOf). */
export const timed = (app: App, minutes: number) => { const o = app as any; return { appid: app.appid, display_name: String(app.display_name ?? ''), installed: o.installed as boolean | undefined,
  rt_original_release_date: o.rt_original_release_date as number | undefined, rt_steam_release_date: o.rt_steam_release_date as number | undefined,
  rt_last_time_played: lastPlayed(app), minutes_playtime_forever: minutes }; };

// ---- the watch ------------------------------------------------------------------------------------------------------------
export type Answer = { games?: any; running?: boolean } | null | undefined;
export type Source = {
  ask: (launches: [number, number][]) => Promise<Answer>;
  told: (appid: number, start: number, end: number) => Promise<Answer>;
  /** Steam's library, the games played last first or not */ games: () => App[];
  app: (appid: number) => App | undefined;
  onStop: (cb: (appid: number) => void) => () => void;
};
/** How many shortcuts are asked of, how long the page waits between two looks while a game still runs without Steam. */
export const ASKED = 6, AGAIN_MS = 30_000;
let source: Source | null = null, timer: any = 0, asking = false;

/** The shortcuts launched last, with Steam's moment of the launch; none whose last launch was a plugin's trial. */
export function launches(games: App[], trials: TrialPlays = current()): [number, number][] {
  return games.filter((a) => a?.app_type === SHORTCUT && (Number(a.rt_last_time_played) || 0) > 0 && !trials[idOf(a.appid)])
    .sort((a, b) => b.rt_last_time_played! - a.rt_last_time_played!).slice(0, ASKED).map((a) => [Number(a.appid) >>> 0, Math.floor(a.rt_last_time_played!)]);
}
const take = (r: Answer) => { if (r && typeof r === 'object') keep(r.games); return !!r?.running; };
/** Asks the service: when the plugin loads (Steam is back) and when the home opens; again only while a game still runs without Steam. */
export async function look(): Promise<void> {
  const s = source;
  if (!s || asking) return;
  asking = true; clearTimeout(timer);
  let more = false;
  try { more = take(await s.ask(launches(s.games()))); } catch { /* the service is not there: Steam's values */ }
  asking = false;
  if (more && source === s) timer = setTimeout(() => { void look(); }, AGAIN_MS);
}
/** Steam told a shortcut stopped: the moment it was left, kept by the service. Never a trial's launch. */
export async function stopped(appid: number, now = Date.now(), scope: any = globalThis): Promise<void> {
  const s = source, app = s?.app(appid);
  if (!s || app?.app_type !== SHORTCUT || underTrial(scope) || current()[idOf(appid)]) return;
  const start = Math.floor(Number(app.rt_last_time_played) || 0), end = Math.floor(now / 1000);
  if (!(start > 0) || end < start) return;
  try { take(await s.told(Number(appid) >>> 0, start, end)); } catch { /* the launch's time stays */ }
}
export function watch(s: Source): () => void {
  source = s;
  const off = s.onStop((id) => { void stopped(id); });
  void look();
  return () => { off(); clearTimeout(timer); source = null; asking = false; heard.clear(); kept = {}; };
}
