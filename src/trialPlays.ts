// The games launched during a trial of the console's plugins are never put forward on the home.
// A plugin under trial sets its mark (`globalThis.<Plugin>Trial`: GameDeckTrial, MediaDeckTrial, DeckLinkTrial, ROMDeckTrial,
// SplitDeckTrial — ConsoleDeck's trial.ts names the same). A game Steam says started while one is set was played for the
// trial, not by the player: Bubble Bobble, the ROM of the invitation trials, held the home's hero and the first place of
// « Derniers jeux joués » for a night (24/12/2026). Such a launch is remembered, by the game, with the time Steam knew
// it was last played before (`prev`); the home then counts that time, not the trial's, so the game keeps the place it had
// (none in « Reprendre » when it was never played). A launch of the same game without a mark is the player's again: the
// memory of it goes. Kept in the page's storage while Steam runs and after (a trial's game stays out of the hero after a
// restart of Steam), 40 games at most. Nothing here imports Steam or Decky: this file also runs as it is under Node.
export const TRIAL_MARKS = ['GameDeckTrial', 'MediaDeckTrial', 'DeckLinkTrial', 'ROMDeckTrial', 'SplitDeckTrial'] as const;
export const KEY = 'novahome.trialPlays.v1';
const MOST = 40;

/** One launch made under a trial: when (unix seconds) and the last time played Steam knew before it (0: never). */
export type TrialPlay = { at: number; prev: number };
export type TrialPlays = Record<string, TrialPlay>;
type Store = { getItem(k: string): string | null; setItem(k: string, v: string): void };

/** Whether a trial mark is set now in `scope` (the page's globals). */
export function underTrial(scope: any = globalThis): boolean {
  try { return TRIAL_MARKS.some((m) => !!scope?.[m]); } catch { return false; }
}

export function read(store: Store | null | undefined): TrialPlays {
  try {
    const raw = JSON.parse(store?.getItem(KEY) || '{}');
    const out: TrialPlays = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    for (const [id, v] of Object.entries(raw as Record<string, any>)) {
      const at = Number(v?.at), prev = Number(v?.prev);
      if (/^\d{1,10}$/.test(id) && Number.isFinite(at) && at > 0 && Number.isFinite(prev) && prev >= 0) out[id] = { at, prev };
    }
    return out;
  } catch { return {}; }
}

/** Steam said `appid` started at `now` (unix seconds); `marked`: a trial mark was set then; `prev`: the last time played
 *  Steam knew before the launch (0 when unknown or never). Returns the new memory (written to `store`). */
export function noteLaunch(plays: TrialPlays, appid: number, now: number, marked: boolean, prev: number): TrialPlays {
  const id = String(Math.trunc(Number(appid)) >>> 0);
  if (!Number(id)) return plays;
  const out = { ...plays };
  if (!marked) { delete out[id]; return out; }
  // a second launch of the same trial keeps the time from before the first one
  const was = out[id];
  out[id] = { at: Math.trunc(now), prev: was ? was.prev : Math.max(0, Math.trunc(Number(prev) || 0)) };
  const ids = Object.keys(out).sort((a, b) => out[b].at - out[a].at);
  for (const old of ids.slice(MOST)) delete out[old];
  return out;
}

export function write(store: Store | null | undefined, plays: TrialPlays): void {
  try { store?.setItem(KEY, JSON.stringify(plays)); } catch { /* the page's storage full or gone: the home ranks by Steam's time */ }
}

/** The last time `app` was played as the home counts it: Steam's own, or the time from before a trial's launch while the
 *  game has not been played since (Steam's time at most a day after the trial's launch: a session of the trial that ended
 *  later). */
export function lastPlayed(app: { appid: number; rt_last_time_played?: number }, plays: TrialPlays): number {
  const t = Number(app?.rt_last_time_played) || 0;
  const p = plays[String(Number(app?.appid) >>> 0)];
  if (!p) return t;
  return t <= p.at + 86400 ? p.prev : t;
}

/** Whether `app` was last played under a trial (the home never puts it forward: not first in the strip, not its hero). */
export const trialOnly = (app: { appid: number; rt_last_time_played?: number }, plays: TrialPlays) =>
  lastPlayed(app, plays) !== (Number(app?.rt_last_time_played) || 0);

/** The strip's games as if the trials had not been: a game played last under one stands at the date the player left it, and is not
 *  there when the player never played it (put after the others, the trials' games still held the places 2 to 9 of a short strip,
 *  30/12/2026). `running`: the game that runs stays, last. */
export function withoutTrials<T extends { appid: number; rt_last_time_played?: number }>(list: T[], plays: TrialPlays, running = 0): T[] {
  const tried = list.filter((a) => trialOnly(a, plays));
  if (!tried.length) return list;
  const out = list.filter((a) => !trialOnly(a, plays)), at = (a: T) => lastPlayed(a, plays);
  for (const a of tried) {
    const mine = at(a), n = out.findIndex((b) => at(b) > 0 && at(b) < mine);
    if (mine) out.splice(n < 0 ? out.length : n, 0, a);
  }
  return [...out, ...tried.filter((a) => !at(a) && a.appid >>> 0 === running >>> 0)];
}

// ---- the watch: once, when the plugin loads ---------------------------------------------------------------------------
let memory: TrialPlays | null = null;
const storage = (): Store | null => { try { return (globalThis as any).localStorage || null; } catch { return null; } };
/** What is remembered now (read once from the page's storage). */
export const current = (): TrialPlays => (memory ??= read(storage()));
// The last times played the home read when it opened (Steam may have set a game's time to its launch before telling the start)
const seen = new Map<number, number>();
/** The home's games as it read them: their last time played, before any launch to come. */
export function rememberTimes(apps: { appid: number; rt_last_time_played?: number }[]): void {
  for (const a of apps) { const id = Number(a?.appid) >>> 0; if (id) seen.set(id, Number(a?.rt_last_time_played) || 0); }
  while (seen.size > 400) seen.delete(seen.keys().next().value as number);
}
/** The time Steam knew before a launch at `now` (s): the home's reading, else Steam's own when older than the launch's two
 *  minutes, else 0. */
export const timeBefore = (appid: number, steamNow: number, now: number): number => {
  const k = seen.get(Number(appid) >>> 0);
  if (k !== undefined) return k;
  return steamNow > 0 && steamNow < now - 120 ? steamNow : 0;
};
/** Steam told a start of `appid`: remembered when a trial mark is set (`steamNow`: the time Steam gives at that moment). */
export function onStart(appid: number, steamNow: number, scope: any = globalThis, now = Date.now()): void {
  const s = Math.floor(now / 1000);
  const next = noteLaunch(current(), appid, s, underTrial(scope), timeBefore(appid, steamNow, s));
  if (next === memory) return;
  memory = next;
  write(storage(), next);
}
