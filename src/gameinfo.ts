// What the home tells about the game in focus, under its title, in one quiet line: the time played, the
// achievements unlocked, its genre and studio, its size on the disk, how it runs on a Steam Deck. Only what Steam already
// keeps in memory: no request of NovaHome's own, nothing asked to a server, nothing that makes Steam load something.
// Read in Steam's interface code as archived publicly (SteamDatabase/SteamTracking, ClientExtracted/steamui/ui.js,
// December 2026):
// - the game's overview: `appStore.GetAppOverviewByAppID(appid)` (l. 442781: a lookup in its map, nothing loaded;
// `window.appStore`, l. 443082) — `minutes_playtime_forever`, `size_on_disk` (l. 442094), `store_tag` (l. 442067,
// the store's tags in their order), `steam_deck_compat_category` (Steam's filters, l. 167909: 3 verified, 2 playable,
// 1 unsupported), `steam_os_compat_category` (l. 167933: 2 compatible, 1 unsupported);
// - the names of the tags: `appStore.m_mapStoreTagLocalization` (l. 442594), read as it is (its getter,
// `GetLocalizationForStoreTag`, l. 442836, may ask Steam's servers again: not called);
// - the studio: what Steam's game page already loaded, `appDetailsStore` (l. 166474) — `GetAppData(appid)
// .associationData.rgDevelopers` (l. 166061 and 166226), else `GetAppDetails(appid).strDeveloperName` — only when
// Steam has this game in its map (`m_mapAppData`, l. 166092): `GetAppData` would make an empty entry otherwise, and
// `GetAssociations` (l. 166193) would ask the server;
// - the achievements: `appAchievementProgressCache` (platinum.ts: `m_achievementProgress.mapCache`, { unlocked, total }).
// A GameDeck game (a non-Steam shortcut): what Steam knows of the shortcut, and its achievements as GameDeck
// read them in its Steam emulator's files at the end of each session — `globalThis.GameDeckAchievements` (version 1
// of its interface: `list()` gives summaries { appid, unlocked, total, all_unlocked }, copies, nothing asked to its
// backend), the event `gamedeck-achievements` on each change. GameDeck absent or older: nothing, as before.
// Read when a game takes the focus on the home, then kept for the game (`info`); never while a game runs; forgotten when
// a game ends (its time and achievements may have changed). Anything unknown is left out.
// Nothing here imports Steam or Decky: this file also runs as it is under Node.

const get = (o: any, k: string): any => { try { return o?.[k]; } catch { return undefined; } };
const call0 = (o: any, k: string, ...a: any[]): any => { try { return typeof get(o, k) === 'function' ? o[k](...a) : undefined; } catch { return undefined; } };
const SHORTCUT = 1073741824;

// The minutes of a game without Steam that Steam did not count, told by playTimes.ts (which says it here: this file imports nothing)
let missed: (app: { appid: number; app_type?: number }) => number = () => 0;
export const countMissed = (f: typeof missed): void => { missed = f; };

export type Info = { minutes: number; unlocked?: number; total?: number; genre?: string; studio?: string; bytes?: number; deck?: 1 | 2 | 3; steamos?: 1 | 2 };
type Game = { appid: number; app_type?: number; minutes_playtime_forever?: number; rt_last_time_played?: number };

const name = (v: any): string => (typeof v === 'string' ? v.trim() : '');

export const GAMEDECK_EVENT = 'gamedeck-achievements';
export type Unlocks = { unlocked: number; total: number; all: boolean };
// GameDeck's summaries by the shortcut's app id (unsigned, as Steam writes it); empty when GameDeck does not offer them.
export function fromGameDeck(scope: any = globalThis): Map<number, Unlocks> {
  const out = new Map<number, Unlocks>();
  try {
    const face = get(scope, 'GameDeckAchievements');
    if (!face || !(Number(get(face, 'version')) >= 1)) return out;
    const list = call0(face, 'list');
    for (const s of Array.isArray(list) ? list : []) {
      const id = Number(get(s, 'appid')) >>> 0, total = Number(get(s, 'total')), unlocked = Number(get(s, 'unlocked'));
      if (!id || !Number.isFinite(total) || !(total > 0) || !Number.isFinite(unlocked) || unlocked < 0) continue;
      const n = Math.min(unlocked, total);
      out.set(id, { unlocked: n, total, all: get(s, 'all_unlocked') === true || n >= total });
    }
  } catch { /* nothing known */ }
  return out;
}

export function read(app: Game, scope: any = globalThis): Info {
  const id = Number(app?.appid) || 0;
  const store = get(scope, 'appStore');
  const o = call0(store, 'GetAppOverviewByAppID', id) || app;
  const shortcut = Number(get(o, 'app_type') ?? app?.app_type) === SHORTCUT;
  const appDetails = get(scope, 'appDetailsStore');
  const cached = call0(get(appDetails, 'm_mapAppData'), 'has', id) === true;
  const details = cached ? call0(appDetails, 'GetAppDetails', id) : undefined;
  const minutes = [get(o, 'minutes_playtime_forever'), app?.minutes_playtime_forever, get(details, 'nPlaytimeForever')]
    .map(Number).filter((value) => Number.isFinite(value) && value > 0);
  // a game without Steam: also the minutes played while Steam was stopped, which Steam never counted (playTimes.ts)
  const out: Info = { minutes: Math.floor(Math.max(0, ...minutes)) + (shortcut ? missed({ appid: id, app_type: SHORTCUT }) : 0) };
  // achievements: what GameDeck read for its game without Steam, else what Steam keeps for its library
  const gd = shortcut ? fromGameDeck(scope).get(id >>> 0) : undefined;
  if (gd) { out.total = gd.total; out.unlocked = gd.unlocked; }
  else if (!shortcut) {
    try {
      const e = get(scope, 'appAchievementProgressCache')?.m_achievementProgress?.mapCache?.get?.(id);
      const total = Number(e?.total), unlocked = Number(e?.unlocked);
      if (Number.isFinite(total) && total > 0 && Number.isFinite(unlocked) && unlocked >= 0) { out.total = total; out.unlocked = Math.min(unlocked, total); }
    } catch { /* unknown */ }
  }
  // genre: the first of the store's tags Steam has a name for
  try {
    const names = get(store, 'm_mapStoreTagLocalization');
    const tags: any = get(o, 'store_tag') ?? get(o, 'm_setStoreTags');
    for (const t of tags && typeof tags[Symbol.iterator] === 'function' ? Array.from(tags as Iterable<any>).slice(0, 6) : []) {
      const n = name(get(names, String(t)));
      if (n) { out.genre = n; break; }
    }
  } catch { /* unknown */ }
  // studio: only what Steam's game page already loaded
  try {
    if (!shortcut && cached) {
      const dev = get(call0(appDetails, 'GetAppData', id)?.associationData?.rgDevelopers?.[0], 'strName');
      const studio = name(dev) || name(get(details, 'strDeveloperName'));
      if (studio) out.studio = studio;
    }
  } catch { /* unknown */ }
  // size on the disk: a game installed only
  const bytes = Number(get(o, 'size_on_disk'));
  if (Number.isFinite(bytes) && bytes > 0) out.bytes = bytes;
  const deck = Number(get(o, 'steam_deck_compat_category'));
  if (deck === 1 || deck === 2 || deck === 3) out.deck = deck;
  const os = Number(get(o, 'steam_os_compat_category'));
  if (os === 1 || os === 2) out.steamos = os;
  return out;
}

// Per game, for the session; `live` false (a game runs, the home is not shown): only what was already read.
const kept = new Map<number, Info>();
export function info(app: Game | undefined, live: boolean, scope: any = globalThis): Info | undefined {
  const id = Number(app?.appid) || 0;
  if (!id) return undefined;
  if (kept.has(id) || !live) return kept.get(id);
  const r = read(app as Game, scope);
  kept.set(id, r);
  return r;
}
export function forget() { kept.clear(); }

/** The minutes played: a game of Steam's by its library's line; a game without Steam by what Steam keeps of its page, and the
 *  minutes it missed. */
export const minutesOf = (app: Game, scope: any = globalThis): number => (app?.app_type === SHORTCUT && app.rt_last_time_played ? read(app, scope).minutes : Number(app?.minutes_playtime_forever) || 0);
/** The same, from what was already read of it (`info`). */
export const minutesFrom = (i: Info | undefined, app: Game): number => i?.minutes ?? (Number(app.minutes_playtime_forever) || 0) + missed(app);

// « 12 h de jeu » / « 45 min de jeu »; nothing when never played.
export function playtime(minutes: number, fr: boolean): string {
  if (!(minutes > 0)) return '';
  if (minutes < 60) return fr ? `${minutes} min de jeu` : `${minutes} min played`;
  const h = Math.floor(minutes / 60), remaining = Math.floor(minutes % 60);
  if (remaining) return fr ? `${h} h ${String(remaining).padStart(2, '0')} de jeu` : `${h} h ${remaining} min played`;
  return fr ? `${h} h de jeu` : `${h} hour${h > 1 ? 's' : ''} played`;
}
// « 23,4 Go » / « 23.4 GB », as Steam counts them (1024).
export function size(bytes: number, fr: boolean): string {
  if (!(bytes > 0)) return '';
  const gb = bytes / 1024 ** 3, mb = bytes / 1024 ** 2;
  const n = gb >= 1 ? gb : mb, one = n >= 100 ? String(Math.round(n)) : n.toFixed(1);
  return `${fr ? one.replace('.', ',') : one} ${gb >= 1 ? (fr ? 'Go' : 'GB') : (fr ? 'Mo' : 'MB')}`;
}
// The line under the title, without the time played (the home says it with the last session): each part known only.
export function details(i: Info | undefined, fr: boolean): string[] {
  if (!i) return [];
  const out: string[] = [];
  if (i.total) out.push(fr ? `Succès ${i.unlocked}/${i.total}` : `Achievements ${i.unlocked}/${i.total}`);
  const about = [i.genre, i.studio].filter(Boolean).join(' · ');
  if (about) out.push(about);
  if (i.bytes) out.push(size(i.bytes, fr));
  const c = compat(i, fr);
  if (c) out.push(c.label);
  return out;
}

// The same facts as parts, for the home to draw them (chips, a gauge) instead of one grey line.
export type Parts = { achievements?: { unlocked: number; total: number; pct: number; all: boolean }; about?: string; size?: string;
  deck?: Compat };
// How the game plays with a controller, without the name nor the yellow of another
// device: Steam's « Verified » is « Great with a controller » (mint), « Playable » is « Playable » (neutral), « Unsupported »
// « Hard with a controller » (neutral; Steam says it does not run well on a handheld, not why: no « keyboard required »
// that could be untrue); nothing when Steam does not know (« SteamOS compatible » says nothing of the controller).
export type Compat = { label: string; tone: 'ac' | 'plain' };
export function compat(i: Info | undefined, fr: boolean): Compat | undefined {
  if (i?.deck === 3) return { label: fr ? 'Bien à la manette' : 'Great with a controller', tone: 'ac' };
  if (i?.deck === 2) return { label: fr ? 'Jouable' : 'Playable', tone: 'plain' };
  if (i?.deck === 1) return { label: fr ? 'Peu jouable à la manette' : 'Hard with a controller', tone: 'plain' };
  return undefined;
}
export function parts(i: Info | undefined, fr: boolean): Parts {
  const out: Parts = {};
  if (!i) return out;
  if (i.total) {
    const unlocked = Math.min(i.unlocked || 0, i.total);
    out.achievements = { unlocked, total: i.total, pct: Math.floor((100 * unlocked) / i.total), all: unlocked >= i.total };
  }
  const about = [i.genre, i.studio].filter(Boolean).join(' · ');
  if (about) out.about = about;
  if (i.bytes) out.size = size(i.bytes, fr);
  const c = compat(i, fr);
  if (c) out.deck = c;
  return out;
}
