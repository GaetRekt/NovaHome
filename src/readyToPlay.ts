// « Prêt à jouer » / « Ready to play »: a game whose install has just finished comes first on the home's strip with that
// badge, until it is first launched (or uninstalled). On by default; NovaHome › Jeux › « Prêt à jouer » turns it off.
// Where « finished » comes from:
// - Steam: its own list of the transfers finished lately (downloadsStore.RecentlyCompleted, what its Downloads page shows
//   under « Terminés »). A first install is one that had no build on the console before (`buildid` 0); an update has one.
//   Steam does not put a game it has just installed in its « recent » list (that list is made of the games played), so
//   the home adds it itself.
// - GameDeck, when it is there (NovaHome works without it): the feed it already pushes to every page
//   (`gamedeck-transfer-changed`, detail.feed.completed: the installs finished during this Steam session, with the
//   shortcut they made). An update (`update_mode`) is not news.
// The marks are kept in the page's storage, so they outlive a restart of the plugin or of Steam; a mark goes when Steam
// says the game was played after it, when the game starts, or when Steam says it is no longer installed.
// Nothing here imports Steam or Decky: this file also runs as it is under Node.
export type Mark = { id: number; at: number; from: 'steam' | 'gamedeck' };
export const KEY = 'nova-home-ready';
/** Sent on the window when the marks change; detail.added: the games that just became ready, detail.removed: those no longer. */
export const EVENT = 'nova-home-ready';
/** At most this many games lead the strip as ready (the newest installs). */
export const MAX = 6;
/** A Steam install found older than this when first seen (the day this version came, say) is not news any more. */
export const FRESH_S = 3 * 24 * 3600;
const GAME = 1, SOFTWARE = 2, SHORTCUT = 1073741824;

type Store = { getItem(k: string): string | null; setItem(k: string, v: string): void } | null | undefined;
const storage = (): Store => { try { return (globalThis as any).localStorage || null; } catch { return null; } };
const appid = (v: any): number => { const n = Number(v); return Number.isInteger(n) && n !== 0 && n >= -0x80000000 && n <= 0xffffffff ? n >>> 0 : 0; };

/** The marks kept, checked: one per game, the newest first, MAX at most. */
export function load(store: Store = storage()): Mark[] {
  let raw: any;
  try { raw = JSON.parse(store?.getItem(KEY) || '[]'); } catch { raw = []; }
  return tidy(Array.isArray(raw) ? raw : []);
}

function tidy(list: any[]): Mark[] {
  const seen = new Set<number>(), out: Mark[] = [];
  const ok = list.map((m) => ({ id: appid(m?.id), at: Number(m?.at), from: m?.from === 'gamedeck' ? 'gamedeck' as const : 'steam' as const }))
    .filter((m) => m.id && Number.isFinite(m.at) && m.at > 0).sort((a, b) => b.at - a.at);
  for (const m of ok) { if (seen.has(m.id)) continue; seen.add(m.id); out.push(m); }
  return out.slice(0, MAX);
}

export function save(marks: Mark[], store: Store = storage()): void {
  try { store?.setItem(KEY, JSON.stringify(tidy(marks))); } catch { /* lasts until Steam restarts */ }
}

/** Steam's first installs finished lately (its RecentlyCompleted), of a game Steam says installed and not played since. */
export function fromSteam(done: any, overview: (id: number) => any, nowS: number): Mark[] {
  const out: Mark[] = [];
  let list: any[] = [];
  try { list = Array.from(done || []); } catch { list = []; }
  for (const x of list) {
    const id = appid(x?.appid), t = Number(x?.completed_time);
    if (!id || x?.completed !== true || Number(x?.buildid) !== 0 || !(Number(x?.target_buildid) > 0)) continue;
    if (Number(x?.update_result) || x?.update_error) continue;   // ended on an error: nothing to play
    if (!(t > 0) || nowS - t > FRESH_S) continue;
    let o: any;
    try { o = overview(id); } catch { o = undefined; }
    if (!o || (o.app_type !== GAME && o.app_type !== SOFTWARE) || o.installed === false) continue;   // tools, runtimes: never
    if ((Number(o.rt_last_time_played) || 0) >= t) continue;   // played since (Steam may launch at the end of the download)
    out.push({ id, at: t * 1000, from: 'steam' });
  }
  return out;
}

/** GameDeck's installs finished (its feed's `completed`): a first install of a game of its own, by the shortcut it made. */
export function fromGameDeck(completed: any, nowS: number): Mark[] {
  const out: Mark[] = [];
  if (!Array.isArray(completed)) return out;
  for (const x of completed) {
    if (x?.status && x.status !== 'installed') continue;
    if (x?.update_mode || x?.automatic_update) continue;   // an update: the game was there before
    const id = appid(x?.shortcut_appid ?? x?.steam_appid);
    if (!id || id < 0x80000000) continue;   // a Steam game installed through GameDeck: Steam's own list tells it
    const t = Number(x?.completed_at);
    if (!(t > 0) || nowS - t > FRESH_S) continue;
    out.push({ id, at: t * 1000, from: 'gamedeck' });
  }
  return out;
}

// The games started since the plugin loaded: a feed of GameDeck that comes before Steam wrote the launch does not mark them again
const launched = new Set<number>();

/** The marks with the new ones added (a game already marked keeps its mark). */
export function merge(marks: Mark[], found: Mark[]): Mark[] {
  const known = new Set(marks.map((m) => m.id));
  return tidy([...marks, ...found.filter((m) => !known.has(m.id) && !launched.has(m.id))]);
}

/** What Steam says of a marked game: undefined when it does not know it (yet). */
export type Seen = { installed?: boolean; played?: number } | undefined;

/** The marks still true: the game not played since its install (Steam's time, in s), not uninstalled. A game Steam does not
 *  know keeps its mark (the library may still be loading); it is simply not shown. */
export function still(marks: Mark[], look: (id: number) => Seen): Mark[] {
  return marks.filter((m) => {
    let s: Seen;
    try { s = look(m.id); } catch { s = undefined; }
    if (!s) return true;
    if (s.installed === false) return false;
    return !((Number(s.played) || 0) * 1000 > m.at);
  });
}

/** What Steam's overview says of a game, for `still`. */
export function seenIn(overview: (id: number) => any): (id: number) => Seen {
  return (id) => {
    const o = overview(id);
    if (!o) return undefined;
    // a shortcut is « installed » as long as it exists; its files are GameDeck's business (the tile says « Not installed »)
    return { installed: o.app_type === SHORTCUT ? undefined : o.installed === false ? false : o.installed === true ? true : undefined, played: Number(o.rt_last_time_played) || 0 };
  };
}

const same = (a: Mark[], b: Mark[]) => a.length === b.length && a.every((m, n) => m.id === b[n].id && m.at === b[n].at);

/** The strip with the ready games first (newest install first), out of the « Recently played » ones, `limit` at most.
 *  `lead` (how many « Recently played » lead the strip) counts those left after them. */
export function first<T extends { appid: number }>(ready: T[], games: T[], lead: number, limit: number): { games: T[]; lead: number; ready: number } {
  if (!ready.length) return { games, lead, ready: 0 };
  const ids = new Set(ready.map((a) => a.appid >>> 0)), out = (a: T) => !ids.has(a.appid >>> 0);
  const top = ready.slice(0, Math.min(MAX, limit));
  const head = games.slice(0, lead).filter(out), rest = games.slice(lead).filter(out);
  const all = [...top, ...head, ...rest].slice(0, limit);
  return { games: all, lead: Math.max(0, Math.min(head.length, all.length - top.length)), ready: top.length };
}

/** The ready games the home shows: known to Steam, not left out (hidden, gone). */
export function apps<T extends { appid: number }>(marks: Mark[], overview: (id: number) => T | undefined | null, excluded: number[] = []): T[] {
  const off = new Set(excluded.map((x) => Number(x) >>> 0));
  const out: T[] = [];
  for (const m of marks) {
    if (off.has(m.id)) continue;
    let a: T | undefined | null;
    try { a = overview(m.id); } catch { a = undefined; }
    if (a && a.appid) out.push(a);
  }
  return out;
}

export type Env = {
  downloads: () => any;                    // Steam's RecentlyCompleted
  overview: (id: number) => any;           // appStore.GetAppOverviewByAppID
  store?: Store;
  target?: any;                            // the window: GameDeck's feed comes on it, EVENT goes on it
  onStart?: (cb: (id: number) => void) => () => void;   // game.ts onAppStart
  listen?: (told: () => void) => (() => void) | null;   // Steam's store changing (observe.ts), when it can be listened to
  now?: () => number;                      // ms
};

/** Steam's stores as the page holds them (the home's own look when it opens; the plugin adds its subscriptions). */
export function steamEnv(): Env {
  const g: any = globalThis;
  return {
    downloads: () => g.downloadsStore?.RecentlyCompleted,
    overview: (id) => g.appStore?.GetAppOverviewByAppID?.(id),
    target: g.window ?? g,
  };
}

/** Looks once: the marks found added, the false ones dropped, saved and told when they changed. Returns the marks. */
export function look(env: Env, gameDeck: any[] = []): Mark[] {
  const store = env.store === undefined ? storage() : env.store, nowS = Math.floor((env.now ? env.now() : Date.now()) / 1000);
  const was = load(store);
  const next = still(merge(was, [...fromSteam(env.downloads(), env.overview, nowS), ...fromGameDeck(gameDeck, nowS)]), seenIn(env.overview));
  if (!same(was, next)) {
    save(next, store);
    const before = new Set(was.map((m) => m.id)), after = new Set(next.map((m) => m.id));
    tell(env.target, next.filter((m) => !before.has(m.id)).map((m) => m.id), was.filter((m) => !after.has(m.id)).map((m) => m.id));
  }
  return next;
}

// detail: `added` the games that became ready, `removed` those no longer ready, `started` when it is because a game starts now
function tell(target: any, added: number[], removed: number[], started = false) {
  try {
    const Ev = (globalThis as any).CustomEvent;
    if (typeof Ev === 'function') target?.dispatchEvent?.(new Ev(EVENT, { detail: started ? { added, removed, started } : { added, removed } }));
  } catch { /* nobody listens */ }
}

/** Drops a game's mark (it starts now). */
export function played(id: number, env: Pick<Env, 'store' | 'target'> = {}): boolean {
  const store = env.store === undefined ? storage() : env.store, n = Number(id) >>> 0;
  if (n) launched.add(n);
  const was = load(store), next = was.filter((m) => m.id !== n);
  if (next.length === was.length) return false;
  save(next, store);
  tell(env.target, [], [n], true);
  return true;
}

/** Once, when the plugin loads: a look now, at each change of Steam's finished list (when it can be listened to), at each feed
 *  of GameDeck naming a finished install, and the mark dropped when its game starts. Returns the stop. */
export function watch(env: Env): () => void {
  let soon: any = null, over = false;
  const later = (gd: any[] = []) => { if (over) return; clearTimeout(soon); soon = setTimeout(() => { soon = null; if (!over) { try { look(env, gd); } catch { /* the home goes on */ } } }, 1500); };
  try { look(env); } catch { /* Steam not ready: the home looks again when it opens */ }
  let stopSteam: (() => void) | null = null;
  try { stopSteam = env.listen?.(() => later()) || null; } catch { stopSteam = null; }
  const onFeed = (e: any) => { const c = e?.detail?.feed?.completed; if (Array.isArray(c) && c.length) later(c); };
  try { env.target?.addEventListener?.('gamedeck-transfer-changed', onFeed); } catch { /* no window */ }
  let stopStart: (() => void) | null = null;
  try { stopStart = env.onStart?.((id) => { played(id, env); }) || null; } catch { stopStart = null; }
  return () => {
    over = true; clearTimeout(soon);
    try { stopSteam?.(); } catch { /* gone */ }
    try { stopStart?.(); } catch { /* gone */ }
    try { env.target?.removeEventListener?.('gamedeck-transfer-changed', onFeed); } catch { /* gone */ }
  };
}

/** How far the heading « Recently played » stands from the strip's start: the ready tiles before it, the open one wider. */
export const before = (ready: number, open: number, tileW: number, openW: number, gap: number) =>
  ready > 0 ? ready * (tileW + gap) + (open >= 0 && open < ready ? openW - tileW : 0) : 0;

/** Whether `s` holds whole in `room` px of bold text at `px` px: a letter is counted 0.62 of its size, a little more than
 *  Steam's sans takes, so that what is said to hold is never cut by the ellipsis. */
export const holds = (s: string, room: number, px: number) => s.length * px * 0.62 <= room;
/** The words of the badge: « Prêt à jouer » when they hold whole in `room` px of text at `px` px, else the short form
 *  « Prêt » / « Ready » (a narrow tile: the open one says it in full). */
export const words = (french: boolean, room = Infinity, px = 16) => {
  const full = french ? 'Prêt à jouer' : 'Ready to play';
  return holds(full, room, px) ? full : french ? 'Prêt' : 'Ready';
};
