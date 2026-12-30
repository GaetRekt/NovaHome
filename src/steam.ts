// What Nova Home reads from Steam: the games played lately and their pictures, and how to start or open one.
// Everything comes from Steam's own stores in the page; nothing is asked of any server. Only whether a GameDeck game is
// installed is asked of NovaHome's own backend, which reads GameDeck's launcher file.
import { Navigation } from '@decky/ui';
import { callable } from '@decky/api';
import * as shelf from './shelf';
import { fill } from './resume';
import { playTarget, readLibrary } from './gameDeckLibrary';
import { titleOf } from './title';
import { steamGameOf } from './origin';

export type App = { appid: number; display_name: string; app_type: number; gameid?: string; installed?: boolean;
  rt_last_time_played?: number; rt_recent_activity_time?: number; minutes_playtime_forever?: number };

declare const collectionStore: any, appStore: any, SteamClient: any;
export const SHORTCUT = 1073741824;
const GAME = 1, SOFTWARE = 2;
const KINDS = new Set([GAME, SOFTWARE, SHORTCUT]);
const SPACEWAR_SDK = 480;

function visible(id: string): App[] {
  try { return [...(collectionStore.GetCollection(id)?.visibleApps ?? [])]; } catch { return []; }
}

// The games played most recently first: Steam's own "recent" list, completed from the library (resume.fill). `gone`: the games of the
// library whose files are not there (filesGone).
export function recent(limit: number, gone?: ReadonlySet<number>): App[] {
  let list: App[] = [];
  // The Steamworks sample can be recorded alongside a non-Steam title. It remains in Steam's library.
  try { list = [...(collectionStore.recentAppsCollection?.visibleApps ?? [])].filter((a: App) => a.appid !== SPACEWAR_SDK && KINDS.has(a.app_type)); } catch { /* below */ }
  return fill(list, visible('type-games').filter((a) => a.appid !== SPACEWAR_SDK && KINDS.has(a.app_type)), gone).slice(0, limit);
}

// One game as Steam's interface holds it (the games « Prêt à jouer », readyToPlay.ts), undefined when unknown.
export function overview(id: number): App | undefined {
  try { return appStore.GetAppOverviewByAppID(id) ?? undefined; } catch { return undefined; }
}

// The whole library of games as Steam's interface holds it (the card « On this day », onThisDay.ts).
export function library(): App[] { return visible('type-games'); }

// SplitDeck prepares a session in its own page before Steam launches this generated shortcut: « SplitDeck » once, then named as its
// page, in French or in English. Every name it ever had stays here: a console may keep an older SplitDeck.
const SPLITDECK_NAMES = ['SplitDeck', 'Jeu à plusieurs', 'Play together', 'Jeu à deux', 'Two-player game'];
export function splitDeckShortcut(): number | undefined {
  try {
    const id = Number(window.localStorage.getItem('splitdeck.shortcut'));
    if (!Number.isInteger(id) || id <= 0 || id > 0xffffffff) return undefined;
    const app = appStore.GetAppOverviewByAppID(id);
    if (app?.app_type === SHORTCUT && SPLITDECK_NAMES.includes(String(app.display_name || '').normalize('NFC').trim())) return id;
  } catch { /* Leave the Steam listing intact. */ }
  return undefined;
}

// What the home leaves out of its strip, its rows and its hero: the games hidden by the player, the ones gone from the disk and
// SplitDeck's generated shortcut, a door to SplitDeck's own page rather than a game. That shortcut is known by its name and kind
// alone, whatever the dock shows: Decky loads the plugins one after the other, and a home made before SplitDeck's page was
// there (or with the plugins' pages left out of the dock) put it at the head of the strip until it was made again. A
// SplitDeck session running stays, to be resumed from the strip.
export function homeExcluded(hidden: number[], dead: Iterable<number>): number[] {
  const out = [...hidden, ...dead];
  const shortcut = splitDeckShortcut();
  return shortcut && ((running() ?? 0) >>> 0) !== shortcut ? [...out, shortcut] : out;
}

function custom(fn: string, app: App): string[] {
  try { const u = appStore[fn]?.(app); return Array.isArray(u) ? u : u ? [u] : []; } catch { return []; }
}
// Steam keeps the library pictures of every game it knows under /assets; custom ones (SteamGridDB, shortcuts) first.
const own = (app: App, file: string) => (app.app_type === SHORTCUT ? [] : [`/assets/${app.appid}/${file}`]);
// A community client's shortcut that plays a Steam game (origin.steamGameOf: OldUnreal's Unreal
// Tournament) takes that game's pictures from Steam's servers FIRST — its own custom pictures are GameDeck's drawn cards of
// it (the client's name at the top, « OldUnreal », and the title: their words reach the middle
// band, so drawnTile.ts cannot tell them from a cover); its own stay after, should Steam's fail
const CDN = 'https://cdn.akamai.steamstatic.com/steam/apps/';
export function knownGame(app: App): number {
  if (app?.app_type !== SHORTCUT) return 0;
  const t = titleOf(app.display_name, true);
  return steamGameOf(t.title, t.edition);
}
const known = (app: App, file: string) => { const id = knownGame(app); return id ? [`${CDN}${id}/${file}`] : []; };
export const hero = (app: App) => [...known(app, 'library_hero.jpg'), ...custom('GetCustomHeroImageURLs', app), ...own(app, 'library_hero.jpg')];
export function logo(app: App): string[] {
  // Steam can replace an overview when artwork changes while the home still holds its recent games.
  let artworkApp = app;
  try { artworkApp = appStore.GetAppOverviewByAppID(app.appid) ?? app; } catch { /* The collection still has an overview. */ }
  return [...new Set([...custom('GetCustomLogoImageURLs', artworkApp), ...own(app, 'logo.png')]
    .filter((url) => typeof url === 'string' && url.length > 0))];
}
export const portrait = (app: App) => [...known(app, 'library_600x900.jpg'), ...custom('GetCustomVerticalCapsuleURLs', app), ...custom('GetCachedVerticalCapsuleURL', app), ...own(app, 'library_600x900.jpg')];
export const landscape = (app: App) => [...known(app, 'header.jpg'), ...custom('GetCustomLandcapeImageURLs', app), ...own(app, 'header.jpg')];

// GameDeck's games that are not installed. Steam takes every non-Steam shortcut for installed, and GameDeck
// shows its whole catalogue as shortcuts: a game uninstalled keeps its shortcut, whose page offers « Install ». The
// target of such a shortcut is GameDeck's launcher of that game, which then holds only a fixed waiting text (it starts
// nothing). The backend compares the file with that text; any doubt (no target, another launcher, an unreadable file,
// no answer) leaves the game as installed, as before.
declare const appDetailsStore: any;
const CATALOG = /\/gamedeck\/launchers\/catalog-[^/"]+\.sh"?$/;
const waitingLaunchers = callable<[string[]], boolean[]>('not_installed');
/** How many launchers the backend tells at once (gamedeck.py MOST). */
const WAITING_LOT = 64;

// The target of a shortcut and its launch options, as Steam keeps them (« "…/catalog-gd-….sh" »); asked to Steam when
// not loaded yet, then kept for the session. The target also finds GameDeck's game of a transfer on the strip
// (installs.ts) and where a game without Steam comes from (origin.ts).
export type Target = { exe: string; options: string };
const targets = new Map<number, Target>();
export const knownTarget = (app: App): Target | undefined => targets.get(app.appid >>> 0);
export function shortcutTarget(app: App): Promise<Target> {
  const id = app.appid >>> 0, was = targets.get(id);
  if (was) return Promise.resolve(was);
  const keep = (d: any): Target => {
    const t = { exe: typeof d?.strShortcutExe === 'string' ? d.strShortcutExe : '', options: typeof d?.strShortcutLaunchOptions === 'string' ? d.strShortcutLaunchOptions : '' };
    if (t.exe) targets.set(id, t);
    return t;
  };
  try { const d = appDetailsStore?.GetAppDetails?.(app.appid); if (typeof d?.strShortcutExe === 'string' && d.strShortcutExe) return Promise.resolve(keep(d)); } catch { /* asked below */ }
  return new Promise((done) => {
    let over = false, handle: any;
    const end = (d?: any) => {
      if (over) return; over = true; clearTimeout(late);
      try { handle?.unregister?.(); } catch { /* gone */ }
      done(keep(d));
    };
    const late = setTimeout(() => end(), 1500);
    try {
      handle = SteamClient.Apps.RegisterForAppDetails(app.appid, (d: any) => { if (d?.strShortcutExe) end(d); });
      if (over) handle?.unregister?.();
    } catch { end(); }
  });
}
export const shortcutExe = (app: App): Promise<string> => shortcutTarget(app).then((t) => t.exe);

// The shortcuts among these whose program no longer exists (origin.ts says why they leave the home): their targets asked
// of NovaHome's backend, which only reads; a doubt (no target, no answer) counts as alive.
const missingExes = callable<[string[]], boolean[]>('missing_exes');
export async function deadOf(apps: App[]): Promise<Map<number, boolean>> {
  const out = new Map<number, boolean>();
  try {
    const mine = apps.filter((a) => a.app_type === SHORTCUT).slice(0, 200);
    const exes = await Promise.all(mine.map(shortcutExe));
    const ask = mine.map((a, n) => ({ a, e: exes[n] })).filter((x) => x.e.trim().replace(/^"/, '').startsWith('/'));
    if (!ask.length) return out;
    const said = await missingExes(ask.map((x) => x.e));
    if (!Array.isArray(said)) return out;
    ask.forEach((x, n) => out.set(x.a.appid >>> 0, said[n] === true));
  } catch { /* nothing known */ }
  return out;
}

// Which of these games are GameDeck games that are not installed (their ids); none when it cannot be told.
export async function notInstalled(apps: App[]): Promise<Set<number>> {
  try {
    const mine = apps.filter((a) => a.app_type === SHORTCUT);
    const exes = await Promise.all(mine.map(shortcutExe));
    const ask = mine.map((a, n) => ({ a, e: exes[n] })).filter((x) => CATALOG.test(x.e));
    if (!ask.length) return new Set();
    // the backend answers 64 at most at once: the Catalogue's other launchers in the next lots (past the 64th, a game
    // not installed counted as installed)
    const said: boolean[] = [];
    for (let n = 0; n < ask.length; n += WAITING_LOT) {
      const part = await waitingLaunchers(ask.slice(n, n + WAITING_LOT).map((x) => x.e));
      if (Array.isArray(part)) part.slice(0, WAITING_LOT).forEach((v, i) => { said[n + i] = v === true; });
    }
    return new Set(ask.filter((_, n) => said[n] === true).map((x) => x.a.appid));
  } catch { return new Set(); }
}

// Of these shortcuts, those GameDeck knows without their files: not installed, their folder gone, their drive unplugged.
export async function filesGone(apps: App[]): Promise<Map<number, boolean>> {
  const mine = apps.filter((a) => a.app_type === SHORTCUT);
  const [waiting, library] = await Promise.all([notInstalled(mine), readLibrary()]);
  return new Map(mine.map((a) => { const s = library.get(a.appid >>> 0)?.state; return [a.appid >>> 0, waiting.has(a.appid) || s === 'missing' || s === 'offline']; }));
}

// X on a game: it plays, unless it is a GameDeck game that is not installed (checked again at the press): its page
// opens then, where it can be installed, instead of a launch that would start nothing.
const starting = new Set<number>();
export async function start(app: App) {
  if (app.app_type !== SHORTCUT || running() === app.appid) return play(app);
  if (starting.has(app.appid)) return;
  starting.add(app.appid);
  try {
    const [library, missing] = await Promise.all([readLibrary(), notInstalled([app])]);
    if (missing.has(app.appid)) return details(app);
    const target = await playTarget(library.get(app.appid >>> 0));
    if (target === 'details') return details(app);
    if (target === 'shortcut') return play(app);
    if (running() !== undefined) return details(app);
    await Promise.resolve(SteamClient.Apps.RunGame(((BigInt(target) << 32n) | 0x02000000n).toString(), '', -1, 100));
  } catch { details(app); }
  finally { starting.delete(app.appid); }
}

// A plays the game, or goes back into it when it is the one running (Steam's own « Resume »).
export function play(app: App) {
  if (running() === app.appid) return resume();
  try { SteamClient.Apps.RunGame(app.gameid || String(app.appid), '', -1, 100); } catch { details(app); }
}
export function resume() {
  try { (window as any).SteamUIStore.NavigateToRunningApp(); } catch { /* nothing runs */ }
}
export function quit(app: App) {
  try { SteamClient.Apps.TerminateApp(app.gameid || String(app.appid), false); } catch { /* already gone */ }
}
export function details(app: App) { Navigation.Navigate(`/library/app/${app.appid}`); }
export function properties(app: App) { Navigation.Navigate(`/app/${app.appid}/properties`); }

// Steam's « Favorites » collection, read and changed like the library's own menu does.
export function favorite(app: App): boolean {
  try { return !!collectionStore.GetCollection('favorite')?.apps?.has(app.appid); } catch { return false; }
}
export function setFavorite(app: App, on: boolean) {
  try { collectionStore.AddOrRemoveApp([app.appid], on, 'favorite'); } catch { /* left as it was */ }
}

export function running(): number | undefined {
  try { return (window as any).SteamUIStore?.MainRunningApp?.appid ?? undefined; } catch { return undefined; }
}

// Whether Steam is downloading a game now (its download overview names one and it is not paused).
declare const downloadsStore: any;
export function downloading(): boolean {
  try { const o = downloadsStore?.DownloadOverview; return !!(o?.update_appid && !o?.paused); } catch { return false; }
}
// How far the download in progress is, from 0 to 1 (undefined when nothing downloads or its size is not known yet).
export function progress(): number | undefined {
  try {
    const o = downloadsStore?.DownloadOverview;
    const total = Number(o?.update_bytes_to_download) || 0, done = Number(o?.update_bytes_downloaded) || 0;
    return o?.update_appid && !o?.paused && total > 0 ? Math.min(1, done / total) : undefined;
  } catch { return undefined; }
}

// The game's small icon (the one of the library list): what is left to show for a game without any other picture.
export const icon = (app: App) => custom('GetIconURLForApp', app).filter((u) => typeof u === 'string' && u.length > 0);

// The row of a collection (shelf.ts), read in the same store.
const collections = (): any => { try { return collectionStore; } catch { return undefined; } };
export const collectionChoices = () => shelf.choices(collections());
export const collectionName = (id: string) => shelf.nameOf(collections(), id);
export const collectionGames = (id: string, hidden: number[]) => shelf.games<App>(collections(), id, hidden);
