// The sources of « Découvrir » NovaHome brings:
// - Steam, built in: NovaHome registers it in nova.stores (Steam is always there, so the page works without any other
// plugin). Its search and new releases come from NovaHome's backend (steamstore.py, Steam's public store); whether a game
// is owned or installed from Steam's own `appStore` (a global on both of Steam's clients). Open: an owned game's page,
// else its page in the Steam Store. Install: an owned game not installed opens its page in the library, where Steam's own
// « Installer » asks the disk; buying stays in the Steam Store.
// - bridges, read only, for the plugins that do not register themselves (yet). A bridge steps aside by itself as soon as
// its plugin registers the same id:
// · ROMDeck: its catalogue search (`get_store_games`), checked field by field; open goes to ROMDeck's home (it has no
// link to a game yet: the offer says « Voir dans Consoles »); never an install (its previews need a token of its own);
// · SkullKey: its library, read by NovaHome's backend from two tables
// of its databases (skullkey.py) — never a sign-in file, never an install, never a store asked; each game says its shop
// (`store`: one offer per shop); open: the game's shortcut when SkullKey installed it, else SkullKey's own page; play: that
// shortcut (0.35.0);
// · Free Loader, off by default (a choice of the panel): its free games of the moment, opened only on a Steam, Epic or
// GOG page.
// Nothing here searches Steam's modules: it works the same on both of Steam's clients.
import { Navigation } from '@decky/ui';
import { callable } from '@decky/api';
import { pluginBackend } from './deckyLocal';
import { french, lang as uiLang, locale } from './i18n';
import { prefs, type Prefs } from './prefs';
import * as steam from './steam';
import { MAX_ITEMS, type Details as SourceDetails, type Lang, type Shelf, type StoreItem, type StoreSource, detailsOf, registerStore, stores } from './ui/novaStores';
import type { SheetExtra } from './sheetModel';
import { withEnglish } from './storeFacts';
import { ADDON_SHELF, FREE_FACTS, FREE_SHELF, NOWHERE, RANKED, editionOf, hereKey, inTurn, isAddOn, norm, noteFamed, noteSold, romTitle, type Here } from './storeMerge';
import { here as installedHere } from './installedHere';
import { told } from './storeTold';
import { type Details, makeDetailsCache, partial } from './storeDetails';
import { playing } from './game';
import { onJobs } from './gamedeckTransfers';
import { steamProgress } from './installs';
import { isScreen, noteScreen } from './screenArt';
import { genresOfTags } from './genres';
import { makeGenreLists } from './genreLists';

declare const appStore: any, SteamClient: any;

// ---- Steam -------------------------------------------------------------------------------------------------------------

// `portrait` and `hero` are the pictures Steam gives for the game (steamstore.py), never a path made up from its id
// `dlc` — Steam says the item is a downloadable content (steamstore.py): on a shelf of its own, never among the games
// `adult` — Steam's content descriptors say it is for adults (3 or 4, steamstore.py); `wide` — Steam's
// 460 × 215 header, sharp in a wide tile (the search's 231 × 87 capsule was stretched and blurred, « REDmo » cut)
// `free` — Steam says the game is free to play (steamstore.py): « Gratuit », never « À acheter »
type SteamApp = { id: number; name: string; image: string; portrait?: string; hero?: string; wide?: string; dlc?: boolean; adult?: boolean; free?: boolean; rank?: number; day?: string; year?: number; /** those of its Steam tags that are Découvrir's genres (genres.ts) */ tags?: number[] };
const storeSearch = callable<[string, string, string], { ok: boolean; items: SteamApp[] }>('store_search');
/** The country of the interface's region (« fr-FR » → FR), which Steam's search needs; '' lets the backend say US. */
export const countryOf = (loc: string) => { const m = /^[a-z]{2,3}[-_]([A-Za-z]{2})\b/.exec(String(loc || '')); return m ? m[1].toUpperCase() : ''; };
// `force` (the last argument, sent only when true): the backend does not wait after a failure — « Try again », « Ask the
// sources again » and the network back (forceSteam), for the calls of the next 15 s
type Force = [force?: boolean];
let forceUntil = 0;
export const forceSteam = () => { forceUntil = Date.now() + 15_000; };
const force = (): Force => (Date.now() < forceUntil ? [true] : []);
const storeFeatured = callable<[string, string, ...Force], { ok: boolean; items: SteamApp[]; top?: SteamApp[]; deals?: SteamApp[] }>('store_featured');
const storeDetails = callable<[number[], string, string, ...Force], { ok: boolean; items: Record<string, Details> }>('store_details');
/** The country of the console's Steam store (`SteamClient.User.GetIPCountry`, read once per session), else the region's
 *  (countryOf(locale)): the shelves, the search and the prices are the ones the player's own store shows. */
let storeCountry = '';
const countryAsked = (async () => {
  try { const c = String(await (SteamClient as any)?.User?.GetIPCountry?.() || '').trim().toUpperCase(); if (/^[A-Z]{2}$/.test(c)) storeCountry = c; } catch { /* the region's */ }
})();
export const country = () => storeCountry || countryOf(locale);
/** What Steam's store says of its games (prices, reviews, description, platform, controller, genres), asked in batches of
 *  24 for the shelves drawn (storeDetails.makeDetailsCache), never during a game. */
export const steamDetails = makeDetailsCache(async (ids) => {
  await countryAsked;
  const r = await storeDetails(ids.map(Number).filter((n) => Number.isInteger(n) && n > 0), uiLang, country(), ...force());
  return r?.ok ? r.items : r?.items && Object.keys(r.items).length ? partial(r.items) : null;
}, { may: () => !playing() });

const storeFactsCall = callable<[number[], string, string, ...Force], { ok: boolean; items: Record<string, { genres?: string[]; press?: number }> }>('store_facts');
/** Steam's store genres and Metacritic's score of games (the store's rule of facts: shared/storeText.ts), asked for the tile engaged
 *  and the sheet opened — four games a call at most, never a shelf at once, never during a game; kept 6 h. */
export const steamStoreFacts = makeDetailsCache(async (ids) => {
  await countryAsked;
  const r = await storeFactsCall(ids.map(Number).filter((n) => Number.isInteger(n) && n > 0), uiLang, country(), ...force());
  return r?.ok ? r.items as Record<string, Details> : r?.items && Object.keys(r.items).length ? partial(r.items as Record<string, Details>) : null;
}, { may: () => !playing(), batch: 4, wait: 80 });
/** Steam's facts of a game with what its store page said (genres, press), marked as a game on Steam (shared/storeText.ts). */
export function withStoreFacts(d: Details | undefined, id: number | undefined): Details | undefined {
  if (!id) return d;
  const f = steamStoreFacts.get(id) as { genres?: string[]; press?: number } | undefined;
  return { ...(d || {}), onSteam: true, ...(f ? { store: { ...(f.genres ? { genres: f.genres } : {}), ...(typeof f.press === 'number' ? { press: f.press } : {}) } } : {}) };
}

const storeBrowse = callable<[string, string, string, ...Force], { ok: boolean; items: SteamApp[] }>('store_browse');
/** The games Steam puts first in each genre of Découvrir (genres.ts), and its free games: asked when « Genres » is open or a genre
 *  searched (genreLists.ts), never during a game. */
export const genreLists = makeGenreLists<StoreItem>(async (id) => {
  await countryAsked;
  const r = await storeBrowse(id, uiLang, country(), ...force());
  return r ? { ok: r.ok === true, items: (Array.isArray(r.items) ? r.items : []).map((a) => steamItem(a)).filter((x): x is StoreItem => !!x) } : null;
}, { may: () => !playing() });
// Découvrir's genres of the games Steam listed, by their number: what puts games side by side, never said of one
const genresById = new Map<number, string[]>();
export const steamGenres = (id: number | undefined): readonly string[] => (id && genresById.get(id)) || [];

function overview(id: number): any {
  try { return appStore?.GetAppOverviewByAppID?.(id) ?? null; } catch { return null; }
}
/** Whether the player really has a game Steam knows: Steam keeps an entry for a demo, a tool or a store page seen too (19 of 392 on this
 *  console), and any plugin may answer `GetAppOverviewByAppID`. The app has to be in the library's own list under its own number, and
 *  owned or lent by the family. In doubt (a client that no longer says it): not owned, so a price and its promotion stay in sight. */
export function ownedInSteamLibrary(id: number, store: any = (globalThis as any).appStore): boolean {
  if (!Number.isInteger(id) || id <= 0 || id >= 0x80000000) return false;
  try {
    const app = store?.m_mapApps?.get?.(id);
    return !!app && Number(app.appid) === id && (app.BIsOwned?.() === true || app.BIsBorrowed?.() === true);
  } catch { return false; }
}
/** Steam's state of an app id: installed (its update too: Steam finishes it by itself when the game is played), on its way (downloaded
 *  for the first time, waiting or paused too), owned (in the library), else available. */
export function steamState(id: number, ov = overview(id)): StoreItem['state'] {
  if (!ov) return 'available';
  if (ov.installed === true) return 'installed';
  return steamProgress([id]).has(id) ? 'installing' : ownedInSteamLibrary(id) ? 'owned' : 'available';
}
export function steamItem(a: SteamApp, ov?: any): StoreItem | null {
  const id = Number(a?.id);
  if (!Number.isInteger(id) || id <= 0 || id >= 0x80000000 || typeof a?.name !== 'string' || !a.name.trim()) return null;
  const state = steamState(id, ov === undefined ? overview(id) : ov);
  if (Array.isArray(a.tags) && a.tags.length) { if (genresById.size > 4000) genresById.clear(); genresById.set(id, genresOfTags(a.tags)); }
  const landscape = a.wide || a.image;
  return { source: 'steam', id: String(id), title: a.name.trim().slice(0, 120), platform: 'pc', keys: { steam: id }, state,
    art: { ...(a.portrait ? { portrait: a.portrait } : {}), ...(landscape ? { landscape } : {}), ...(a.hero ? { hero: a.hero } : {}) },
    ...(a.adult === true ? { adult: true as const } : {}), ...(Number.isInteger(a.year) ? { year: a.year } : {}),
    ...(a.dlc === true || a.free === true ? { facts: [...(a.dlc === true ? [french ? 'Contenu additionnel' : 'Add-on'] : []), ...(a.free === true ? [french ? FREE_FACTS[0] : FREE_FACTS[1]] : [])] } : {}) };
}
/** Whether an item is a downloadable content (storeMerge.isAddOn: its source says so; Steam's fact set by steamItem from Steam's own kind, never from its name). */
export { isAddOn };

// The day of Steam's games to come, said before their facts are asked
const days = new Map<number, string>();
export const steamDay = (id: number | undefined): string | undefined => (id ? days.get(id) : undefined);
/** Steam's shelves, each named for the player, short (« sur Steam » is said by the shelf's quiet words, never in its title): its games
 *  on sale (its « specials »), its chart of the week in its own order (the hardware, the add-ons and the free games left out: a tile
 *  wears its place among the games sold, 1, 2, 3… without a hole), else its top sellers of the moment, its free games (« Gratuits »:
 *  those of the chart and of the new games, in the chart's order first; never twice), its new games, its games to come, then its new add-ons on a shelf of their
 *  own (never among the games); an empty one is left out. */
export function steamShelves(r: { items?: SteamApp[]; top?: SteamApp[]; deals?: SteamApp[]; soon?: SteamApp[]; weekly?: SteamApp[] } | null | undefined, state?: (id: number) => any): Shelf[] {
  const make = (l: SteamApp[] | undefined) => (Array.isArray(l) ? l : []).map((a) => steamItem(a, state ? state(Number(a?.id)) : undefined)).filter((x): x is StoreItem => !!x);
  const chart = (Array.isArray(r?.weekly) ? r!.weekly : []).filter((a) => Number.isInteger(a?.rank) && a.rank! > 0).sort((a, b) => a.rank! - b.rank!);
  for (const a of Array.isArray(r?.soon) ? r!.soon : []) if (typeof a?.day === 'string') days.set(Number(a.id), a.day);
  while (days.size > 200) days.delete(days.keys().next().value as number);
  for (const a of [...chart, ...(Array.isArray(r?.top) ? r!.top : [])]) noteSold('steam', String(a?.id));
  const isFree = (i: StoreItem) => (i.facts || []).some((f) => FREE_FACTS.includes(f));
  const ranked = make(chart.length ? chart : r?.top).filter((i) => !isAddOn(i)), fresh = make(r?.items).filter((i) => !isAddOn(i));
  const seen = new Set<string>(), free: StoreItem[] = [];
  for (const i of [...ranked, ...make(r?.top), ...fresh]) if (isFree(i) && !isAddOn(i) && !seen.has(i.id)) { seen.add(i.id); free.push(i); }
  const out: Shelf[] = [
    // Steam's games on sale, their price and its end said by the scene (storeDetails.ts)
    { id: 'steam-deals', title: { fr: 'En promotion', en: 'On sale' }, items: make(r?.deals).filter((i) => !isAddOn(i)) },
    { id: chart.length ? RANKED : 'steam-top', title: chart.length ? { fr: 'Les plus vendus cette semaine', en: 'Top sellers this week' } : { fr: 'Les plus vendus', en: 'Top sellers' },
      items: ranked.filter((i) => !isFree(i)) },
    { id: FREE_SHELF, title: { fr: 'Gratuits', en: 'Free to play' }, items: free },
    { id: 'steam-new', title: { fr: 'Nouveautés', en: 'New releases' }, items: fresh.filter((i) => !seen.has(i.id)) },
    // the games to come Steam puts first: their tiles wear their day (storeDetails.badgeOf)
    { id: 'steam-soon', title: { fr: 'À venir', en: 'Coming soon' }, items: make(r?.soon).filter((i) => !isAddOn(i)) },
    { id: ADDON_SHELF, title: { fr: 'Contenus additionnels', en: 'Add-ons' }, items: make(r?.items).filter(isAddOn) },
  ];
  return out.filter((sh) => sh.items.length);
}

export function steamSource(): StoreSource {
  const open = (item: StoreItem): boolean => {
    const id = Number(item.id);
    try {
      if (steamState(id) !== 'available') { Navigation.Navigate(`/library/app/${id}`); return true; }
      Navigation.NavigateToSteamWeb(`https://store.steampowered.com/app/${id}`);
      return true;
    } catch { return false; }
  };
  return {
    version: 1, id: 'steam', plugin: 'NovaHome', place: { fr: 'Magasin Steam', en: 'Steam Store' }, kinds: ['pc', 'owned'],
    async search(q) {
      await countryAsked;
      const r = await storeSearch(q, uiLang, country());
      // the games first, the add-ons after them
      const items = (r?.items || []).map((a) => steamItem(a)).filter((x): x is StoreItem => !!x);
      return [...items.filter((i) => !isAddOn(i)), ...items.filter(isAddOn)];
    },
    // Steam silent: an error (never « nothing »), or the shelves the backend kept from before, marked so (asked again soon)
    async featured() {
      await countryAsked;
      const r = await storeFeatured(uiLang, country(), ...force());
      const shelves = steamShelves(r);
      if (r?.ok === false && !shelves.length) throw new Error('Steam does not answer');
      return r?.ok === false ? Object.assign(shelves, { stale: true }) : shelves;
    },
    open,
    install(item) {
      const id = Number(item.id);
      const st = steamState(id);
      try {
        if (st === 'installed') { steam.play({ appid: id, display_name: item.title, app_type: 1 }); return true; }
        // a game owned: its page in the library, where Steam's own « Installer » asks the disk (the install wizard called from
        // here opened an empty window on Steam's client of December 2026, nothing shown: 23/12)
        if (st === 'owned') { Navigation.Navigate(`/library/app/${id}`); return true; }
      } catch { /* the page below */ }
      return open(item);
    },
  };
}

// ---- bridges ------------------------------------------------------------------------------------------------------------

/** A call to another plugin's backend, bounded (the reader bounds it again). Only the methods listed here are ever called:
 *  all of them read. */
export const BRIDGE_METHODS = { ROMDeck: ['get_store_games'], 'Free Loader': ['read_deals'] } as const;
async function callPlugin(plugin: keyof typeof BRIDGE_METHODS, method: string, args: unknown[], ms: number, scope: any = globalThis): Promise<any> {
  if (!(BRIDGE_METHODS[plugin] as readonly string[]).includes(method)) return undefined;
  const backend = pluginBackend(plugin, scope);
  if (!backend) return undefined;
  let t: any;
  try {
    return await Promise.race([backend.call('loader/call_plugin_method', plugin, method, ...args), new Promise((done) => { t = setTimeout(done, ms); })]);
  } catch { return undefined; } finally { clearTimeout(t); }
}

const ID = /^[A-Za-z0-9:_.-]{1,180}$/;
const SYSTEM = /^[a-z0-9_-]{1,32}$/;

/** One card of ROMDeck's catalogue as an item; null when a field is missing or of the wrong type. ROMDeck's
 *  catalogue does not say what is installed; a game whose shortcut ROMDeck made on this console (same console, same title:
 *  the console's index, installedHere) is « installed », never « available » again (Nova the Squirrel). */
export function romDeckItem(c: any, here: Here = NOWHERE): StoreItem | null {
  if (!c || typeof c !== 'object' || typeof c.id !== 'string' || typeof c.title !== 'string' || typeof c.system !== 'string') return null;
  const system = c.system.trim().toLowerCase();
  if (!ID.test(c.id) || !SYSTEM.test(system) || !c.title.trim()) return null;
  const label = typeof c.platform_label === 'string' ? c.platform_label.trim().slice(0, 40) : '';
  const art = c.artwork && typeof c.artwork === 'object' ? c.artwork : {};
  // A capture of the game (GameSourceHub's hero and header, libretro's title screens) is no wide
  // art: kept apart (screenArt.ts), never the tile's hero or landscape
  const meta = c.artwork_meta && typeof c.artwork_meta === 'object' ? c.artwork_meta : {};
  const artOf = (k: 'hero' | 'header') => (typeof art[k] === 'string' && art[k] && !isScreen(meta[k], art[k]) ? art[k] as string : '');
  const shot = (['hero', 'header'] as const).map((k) => (typeof art[k] === 'string' && art[k] && isScreen(meta[k], art[k]) ? art[k] as string : '')).find(Boolean);
  if (shot) noteScreen('romdeck', c.id, shot);
  const igdb = typeof c.igdb_id === 'string' && /^\d{1,12}$/.test(c.igdb_id) ? c.igdb_id : undefined;
  noteFamed('romdeck', c.id, c.release_count);
  const title = c.title.trim().slice(0, 120);
  const state: StoreItem['state'] = here.titles.has(hereKey(system, title)) || here.titles.has(hereKey(system, romTitle(title))) ? 'installed' : 'available';
  // ROMDeck's own word that a game is for adults (`adult`, or IGDB's erotic theme among its themes)
  const themes = [...(Array.isArray(c.themes) ? c.themes : []), ...(Array.isArray(c.genres) ? c.genres : [])].filter((x: unknown) => typeof x === 'string').slice(0, 8);
  const adult = c.adult === true || themes.some((x: string) => /^(erotic|érotique|adult|nsfw|hentai)$/i.test(x.trim()));
  return { source: 'romdeck', id: c.id, title, platform: system, state, ...(adult ? { adult: true as const } : {}),
    keys: { gsh: c.id, ...(igdb ? { igdb } : {}) },
    art: { ...(typeof art.cover === 'string' ? { portrait: art.cover } : {}), ...(artOf('hero') ? { hero: artOf('hero') } : {}), ...(artOf('header') ? { landscape: artOf('header') } : {}) },
    ...(label ? { facts: [label] } : {}) };
}
const romDeckPage = (r: any, here: Here = NOWHERE): StoreItem[] => (r && typeof r === 'object' && Array.isArray(r.items)
  ? r.items.map((c: any) => romDeckItem(c, here)).filter((x: StoreItem | null): x is StoreItem => !!x) : []);

// What the relay keeps (its shelf, a late search) is kept only while ROMDeck has told nothing new since it was asked
// (the `nova-stores` event with « romdeck » from elsewhere: ROMDeck registering or withdrawing its own source, storeTold.ts);
// the relay's own announces never make its own answers stale (else a slow ROMDeck would ask itself again without end).
// A search ROMDeck answers after the reader's bound is kept for its words and told like a late shelf: the page asks again and
// gets it at once (before, a search typed while ROMDeck's catalogue was starting found no retro game, for good).
export const ROMDECK_SEARCH_MS = 3800, ROMDECK_LATE_MS = 30000, ROMDECK_SHELF_MS = 30 * 60000, ROMDECK_KEEP_SEARCH_MS = 5 * 60000;
/** How many of ROMDeck's games a search takes: the best known ones, and the first ones by title. */
export const ROMDECK_FOUND = 48, ROMDECK_TITLED = 12, ROMDECK_WIDER_MS = 1500;
/** How many games the search page asks each source for: at twenty, « mario » stopped before « Super Mario ». */
export const SEARCH_LIMIT = 30;
/** What a search takes of ROMDeck. By title, « mario » gave eighteen « Mario & Luigi », in the alphabet's order, and none of the Super
 *  Mario games: the games with the most releases first (the best known: Super Mario Bros. 3, Super Mario 64 DS…), then the first
 *  ones by title, which hold the very title searched. */
async function romDeckFind(q: string, scope: any, titled = ROMDECK_TITLED): Promise<{ items: any[] }> {
  const ask = (sort: string, limit: number) => callPlugin('ROMDeck', 'get_store_games', [q, '', '', '', '', '', sort, false, false, limit, 0, ''], ROMDECK_LATE_MS, scope);
  const pages = await Promise.all([ask('variants', ROMDECK_FOUND), titled ? ask('title', titled) : null]), seen = new Set<string>();
  return { items: pages.flatMap((r) => (Array.isArray(r?.items) ? r.items : [])).filter((c: any) => c && typeof c.id === 'string' && !seen.has(c.id) && !!seen.add(c.id)) };
}
/** ROMDeck's own source answers a search by title alone: the best known games are added to what it finds, at their head, for the page
 *  that searches (a sheet, which looks for one title, asks the source as it is). The same ids: the source opens and installs them.
 *  Its own word of a game (its state, its year) is kept. Late or silent, the source's answer stands alone. */
const widened = new WeakMap<StoreSource, StoreSource>();
export function widerConsoles(s: StoreSource, scope: any = globalThis, index: () => Here = installedHere): StoreSource {
  if (typeof s.search !== 'function') return s;
  const was = widened.get(s);
  if (was) return was;
  const wide: StoreSource = { ...s, search: async (q, o) => {
    const own = s.search!(q, o);
    if (o.limit < SEARCH_LIMIT) return own;
    const known = romDeckFind(q.trim(), scope, 0).then((r) => romDeckPage(r, index())).catch(() => [] as StoreItem[]);
    const got = await own, more = await Promise.race([known, new Promise<StoreItem[]>((done) => setTimeout(() => done([]), ROMDECK_WIDER_MS))]);
    if (!Array.isArray(got) || !more.length) return got;
    const mine = new Map(got.map((i) => [i.id, i])), first = more.map((i) => mine.get(i.id) || i), there = new Set(first.map((i) => i.id));
    // room for both under the reader's own bound (MAX_ITEMS): the very titles are in the source's first ones
    return [...first.slice(0, MAX_ITEMS - ROMDECK_TITLED), ...got.filter((i) => !there.has(i.id))];
  } };
  widened.set(s, wide);
  return wide;
}
export function romDeckBridge(scope: any = globalThis, index: () => Here = installedHere, toldOf: (id: string) => number = told.of): StoreSource {
  let shelf: { at: number; items: StoreItem[]; news: number } | null = null;
  let pending: Promise<StoreItem[]> | null = null;
  let late: { q: string; at: number; items: StoreItem[]; news: number } | null = null;
  let flying: { q: string; news: number; answer: Promise<StoreItem[]> } | null = null;
  let lastQ = '';
  let own = 0;   // what the relay's own announces raised
  const news = () => toldOf('romdeck') - own;
  const announce = () => {
    const before = toldOf('romdeck');
    try { scope.dispatchEvent?.(new scope.CustomEvent('nova-stores', { detail: { id: 'romdeck' } })); } catch { /* nobody listens */ }
    own += toldOf('romdeck') - before;
  };
  const shelfOf = (items: StoreItem[]): Shelf => ({ id: 'romdeck-catalog', title: { fr: 'Consoles', en: 'Consoles' }, items });
  // a search within the reader's 4 s; the first shelf may wait for ROMDeck's catalogue to start (within the reader's 8 s)
  const ask = (q: string, sort: string, limit: number, available: boolean, ms = ROMDECK_SEARCH_MS) =>
    callPlugin('ROMDeck', 'get_store_games', [q, '', '', '', '', '', sort, available, false, limit, 0, ''], ms, scope);
  return {
    version: 1, id: 'romdeck', plugin: 'ROMDeck', place: { fr: 'Consoles', en: 'Consoles' }, product: 'ROMDeck', kinds: ['retro'],
    async search(q) {
      const words = q.trim();
      if (words.length < 2) return [];
      lastQ = words;
      if (late && late.q === words && late.news === news() && Date.now() - late.at < ROMDECK_KEEP_SEARCH_MS) return late.items;
      if (!flying || flying.q !== words || flying.news !== news()) {
        const mine: { q: string; news: number; answer: Promise<StoreItem[]> } = { q: words, news: news(), answer: Promise.resolve([]) };
        const started = Date.now();
        mine.answer = romDeckFind(words, scope).then((r) => {
          const items = romDeckPage(r, index());
          if (flying === mine) flying = null;
          // past the reader's bound: kept for these words, and told when they are still the last asked
          if (Date.now() - started >= ROMDECK_SEARCH_MS && items.length && words === lastQ) {
            late = { q: words, at: Date.now(), items, news: mine.news };
            if (mine.news === news()) announce();
          }
          return items;
        });
        flying = mine;
      }
      const got = await Promise.race([flying.answer, new Promise<null>((done) => setTimeout(() => done(null), ROMDECK_SEARCH_MS))]);
      return got || [];
    },
    // ROMDeck asks GameSourceHub, which may answer in 6 s or more: an answer that comes after the reader's bound is kept
    // and told (the window's `nova-stores` event with this id), so that the page asks again and gets it at once
    async featured(o) {
      if (shelf && shelf.news === news() && Date.now() - shelf.at < ROMDECK_SHELF_MS) return shelf.items.length ? [shelfOf(shelf.items)] : [];
      if (!pending) {
        const started = Date.now(), asked = news();
        pending = ask('', 'variants', Math.min(24, o.limit), true, ROMDECK_LATE_MS).then((r) => {
          const items = romDeckPage(r, index());
          const slow = Date.now() - started >= 7000;
          shelf = { at: Date.now(), items, news: asked };
          if (slow && items.length) announce();
          return items;
        }).finally(() => { pending = null; });
      }
      const items = await Promise.race([pending, new Promise<null>((done) => setTimeout(() => done(null), 7000))]);
      return items && items.length ? [shelfOf(items)] : [];
    },
    open() { try { Navigation.Navigate('/romdeck'); return true; } catch { return false; } },
  };
}

type SkullKeyGame = { id: string; store: string; title: string; installed: boolean; shortcut: number | null; year: number | null; genres: string[]; portrait: string; landscape: string };
const skullKeyLibrary = callable<[string], SkullKeyGame[] | null>('skullkey_library');
const STORE_NAMES: Record<string, string> = { epic: 'Epic', gog: 'GOG', amazon: 'Amazon' };

/** One game of SkullKey's library as an item; null when it cannot be one. */
export function skullKeyItem(g: any): StoreItem | null {
  if (!g || typeof g !== 'object' || typeof g.id !== 'string' || typeof g.title !== 'string' || !(g.store in STORE_NAMES)) return null;
  const id = `${g.store}:${g.id}`;
  if (!ID.test(id) || !g.title.trim()) return null;
  return { source: 'skullkey', id, store: g.store, title: g.title.trim().slice(0, 120), platform: 'pc', state: g.installed ? 'installed' : 'owned',
    art: { ...(typeof g.portrait === 'string' && g.portrait ? { portrait: g.portrait } : {}), ...(typeof g.landscape === 'string' && g.landscape ? { landscape: g.landscape } : {}) },
    facts: [STORE_NAMES[g.store]], ...(Array.isArray(g.genres) && g.genres.length ? { genres: g.genres.filter((x: unknown) => typeof x === 'string').slice(0, 3) } : {}),
    ...(Number.isInteger(g.year) ? { year: g.year } : {}) };
}

/** The Steam account's 32-bit id, to find SkullKey's folder of this account ('' when Steam does not say). */
function accountId(): string {
  try {
    const sid = String((globalThis as any).App?.m_CurrentUser?.strSteamID || '');
    if (!/^\d{17}$/.test(sid)) return '';
    return String(BigInt(sid) - 76561197960265728n);
  } catch { return ''; }
}

// The games of the other stores, as last read: a game proposed on a shelf (Steam's deals…) that the player owns there says so
let elsewhere: StoreItem[] = [];
const NOTHING: readonly StoreItem[] = [];
export const ownedElsewhere = (): readonly StoreItem[] => (prefs().discoverOff.includes('skullkey') ? NOTHING : elsewhere);
export function skullKeyBridge(read: (account: string) => Promise<SkullKeyGame[] | null> = skullKeyLibrary): StoreSource {
  let kept: { at: number; items: StoreItem[]; shortcuts: Map<string, number> } | null = null;
  const library = async () => {
    if (kept && Date.now() - kept.at < 60000) return kept;
    const raw = await read(accountId());
    if (!Array.isArray(raw)) throw new Error('SkullKey’s library cannot be read');   // not « no game »: what is shown stays
    const games = raw;
    const shortcuts = new Map<string, number>();
    const items: StoreItem[] = [];
    for (const g of games) { const i = skullKeyItem(g); if (!i) continue; items.push(i); if (g.installed && Number.isInteger(g.shortcut) && (g.shortcut as number) > 0) shortcuts.set(i.id, (g.shortcut as number) >>> 0); }
    kept = { at: Date.now(), items, shortcuts };
    // the same list while nothing of it changed (the page's tiles are not merged again for it)
    const said = (l: readonly StoreItem[]) => l.map((i) => `${i.id} ${i.state}`).join('\n');
    if (said(items) !== said(elsewhere)) elsewhere = items;
    return kept;
  };
  return {
    version: 1, id: 'skullkey', plugin: 'SkullKey', place: { fr: 'Possédés', en: 'Owned' }, product: 'SkullKey', kinds: ['owned'],
    async search(q, o) {
      const n = norm(q);
      if (n.length < 2) return [];
      return (await library()).items.filter((i) => norm(i.title).includes(n)).slice(0, o.limit);
    },
    async featured(o) {
      const items = (await library()).items.filter((i) => i.state === 'owned').slice(0, o.limit);
      return items.length ? [{ id: 'skullkey-owned', title: { fr: 'Possédés', en: 'Owned' }, items }] : [];
    },
    open(item) {
      const sc = kept?.shortcuts.get(item.id);
      try { Navigation.Navigate(sc ? `/library/app/${sc}` : '/skullkey'); return true; } catch { return false; }
    },
    // A game SkullKey installed plays by its shortcut in Steam's library (what SkullKey itself does); false otherwise
    play(item) {
      const sc = kept?.shortcuts.get(item.id);
      if (!sc) return false;
      const app = steam.library().find((x) => x.appid === sc);
      if (!app) return false;
      try { void steam.start(app); return true; } catch { return false; }
    },
  };
}

// ---- what the sheet asks once (0.35.0) ----------------------------------------------------------------------------------

const storeSheet = callable<[number, string, string, ...Force], { ok: boolean; sheet: SheetExtra }>('store_sheet');
const sheets = new Map<string, { at: number; d: SheetExtra | null }>();
/** The sheet's own Steam facts (languages, long description, add-ons): asked once when a sheet opens, never during a game;
 *  kept 6 h in memory (the backend keeps them too, never on disk). `told` once they came. */
export function sheetExtra(appid: number | undefined, told?: () => void): SheetExtra | undefined {
  if (!appid || !Number.isInteger(appid)) return undefined;
  const k = `${uiLang}:${appid}`;
  const kept = sheets.get(k);
  if (kept && Date.now() - kept.at < 6 * 3600e3) return kept.d || undefined;
  if (!playing()) {
    sheets.set(k, { at: Date.now(), d: kept?.d || null });
    void (async () => {
      await countryAsked;
      let d: SheetExtra | null = null;
      try { const r = await storeSheet(appid, uiLang, country(), ...force()); d = r?.ok ? r.sheet || {} : null; } catch { d = null; }
      // a failure, or a sheet Steam said only part of, is asked again a minute later at the soonest (the backend spaces
      // Steam's own calls)
      sheets.set(k, { at: d && !d.partial ? Date.now() : Date.now() - 6 * 3600e3 + 60e3, d: d || kept?.d || null });
      while (sheets.size > 60) sheets.delete(sheets.keys().next().value as string);
      told?.();
    })();
  }
  return undefined;
}

/** What the sources of revision 4 tell of an item (`details()`): asked for a shelf drawn (its first 24 tiles without a
 *  Steam id: storeFacts.sourceAsks), the results of a search, or a sheet opened — by source, at most 24 items a call, 4 s;
 *  kept 6 h per (language, country, source, id), a failure 30 minutes; never during a game, never at a press. The page's
 *  scene and the sheet read the same answers (one call for both). */
/** `going`: a call is out for it; `bySheet`: the last call was a sheet's (a failure of a shelf's never holds a sheet back). */
const told4 = new Map<string, { at: number; d: SourceDetails | null; asked: number; again: number; going?: true; bySheet?: true }>();
/** The sheets waiting for an item another call is asking: told when it comes, found or not (they ask again if not). */
const waiting = new Map<string, Set<() => void>>();
/** A sheet's item a source did not tell in time (a catalogue asked cold computes its versions longer than the bound): asked
 *  again 20 s later while the sheet shows it, not 30 minutes later (its source keeps what it computed meanwhile). */
export const SHEET_RETRY_MS = 20_000;
const factsHeard = new Set<() => void>();
/** Told once a source answered facts (the scene reads its game's lines again, the sheet its blocks). */
export function listenSourceFacts(f: () => void): () => void { factsHeard.add(f); return () => { factsHeard.delete(f); }; }
let factsVersion = 0;
/** How many answers came: a shelf's memo key. */
export const sourceFactsVersion = () => factsVersion;
const factKey = (i: Pick<StoreItem, 'source' | 'id'>) => `${uiLang}:${country()}:${i.source}:${i.id}`;
/** What is known already of an item (nothing asked). */
export function knownSourceFacts(i: Pick<StoreItem, 'source' | 'id'>): SourceDetails | undefined {
  const kept = told4.get(factKey(i));
  return kept?.d && Date.now() - kept.at < 6 * 3600e3 ? kept.d : undefined;
}
/** Everything the sources told is asked again at the next shelf (Options › « Actualiser les magasins »), what is
 *  known still given until then; `failed`: only what they did not answer (the network is back). */
export function renewSourceFacts(failed = false) {
  for (const k of told4.values()) if (!failed || !k.d) k.asked = 0;
  for (const [k, s] of [...sheets]) if (!s.d) sheets.delete(k);
}
export function sourceDetails(list: StoreSource[], items: Pick<StoreItem, 'source' | 'id'>[], told?: () => void): Record<string, SourceDetails | undefined> {
  const out: Record<string, SourceDetails | undefined> = {};
  const ask = new Map<string, StoreItem[]>();
  for (const i of items) {
    const k = factKey(i);
    const kept = told4.get(k);
    const known = kept?.d && Date.now() - kept.at < 6 * 3600e3 ? kept.d : null;
    if (known) out[`${i.source}:${i.id}`] = known;
    // a call is out for it already (a shelf's): the sheet hears its answer, never a second call at once
    if (kept?.going) { if (told && !known) waiting.set(k, (waiting.get(k) || new Set()).add(told)); continue; }
    // a sheet is never held back by what a shelf asked and did not get: it asks at once (its own misses wait SHEET_RETRY_MS)
    const gate = told && !known && !kept?.bySheet ? 0 : kept?.again ?? 0;
    if (kept && Date.now() - kept.asked < gate) continue;
    const s = list.find((x) => x.id === i.source);
    if (!s || typeof s.details !== 'function' || playing()) continue;
    told4.set(k, { at: kept?.at ?? 0, d: known, asked: Date.now(), again: 30 * 60e3, going: true, ...(told ? { bySheet: true as const } : {}) });
    ask.set(s.id, [...(ask.get(s.id) || []), i as StoreItem]);
  }
  for (const [id, its] of ask) {
    const s = list.find((x) => x.id === id)!;
    for (let n = 0; n < its.length; n += 24) {
      const part = its.slice(n, n + 24);
      let raw: unknown;
      void detailsOf({ ...s, details: async (...a) => { const r = await s.details!(...a); raw = r; return r; } }, part, uiLang, country()).then((x) => withEnglish(x, raw)).catch(() => [] as SourceDetails[]).then((got) => {
        // a failure (nothing for an item) is asked again 30 minutes later by a shelf, 20 s later by a sheet; nothing heard
        // during a game is no answer: asked again once the game is over
        let missed = false;
        const heard = new Set<() => void>();
        const inGame = playing();
        for (const i of part) { const k = factKey(i), d = got.find((x) => x.id === i.id) || null, was = told4.get(k);
          const bySheet = !!was?.bySheet;
          told4.set(k, { at: d ? Date.now() : was?.at ?? 0, d: d || was?.d || null, asked: !d && inGame ? 0 : Date.now(), again: d ? 6 * 3600e3 : bySheet ? SHEET_RETRY_MS : 30 * 60e3, ...(bySheet ? { bySheet: true as const } : {}) });
          missed = missed || !d;
          waiting.get(k)?.forEach((f) => heard.add(f)); waiting.delete(k); }
        // a sheet waiting for it reads again a little later (its redraw asks again)
        if (missed && told) setTimeout(() => { if (!playing()) told(); }, SHEET_RETRY_MS + 500);
        while (told4.size > 600) told4.delete(told4.keys().next().value as string);
        factsVersion++;
        told?.();
        heard.delete(told as () => void);
        heard.forEach((f) => { try { f(); } catch { /* a sheet gone */ } });
        factsHeard.forEach((f) => { try { f(); } catch { /* a reader gone */ } });
      });
    }
  }
  return out;
}

/** The Steam app id of a game of the stores (Epic, GOG, Amazon) — Steam's search for its exact title (the same normalised
 *  title, the same edition words, the year equal or unknown), asked when its sheet opens; kept in memory for the session
 *  only (the player's games are never written anywhere). At most two questions at once, 250 ms apart, never during a game. */
const steamIds = new Map<string, number | null>();
let asking = 0, lastAsk = 0;
export function steamIdOf(title: string, year: number | undefined, told?: () => void): number | undefined {
  const k = `${norm(title)}\n${year || ''}`;
  if (steamIds.has(k)) return steamIds.get(k) ?? undefined;
  if (playing() || asking >= 2 || norm(title).length < 2) return undefined;
  steamIds.set(k, null);
  asking++;
  const wait = Math.max(0, lastAsk + 250 - Date.now());
  lastAsk = Date.now() + wait;
  setTimeout(async () => {
    try {
      await countryAsked;
      const r = await storeSearch(title, uiLang, country());
      const want = norm(title), ed = editionOf(title);
      const hit = (r?.items || []).find((a) => norm(a.name) === want && editionOf(a.name) === ed && !a.dlc);
      if (hit && Number.isInteger(hit.id)) { steamIds.set(k, hit.id); told?.(); }
    } catch { /* not found: none */ } finally { asking--; }
  }, wait);
  return undefined;
}

/** A Steam id already found for a game of the stores (nothing asked). */
export const knownSteamId = (title: string, year: number | undefined) => steamIds.get(`${norm(title)}\n${year || ''}`) ?? undefined;
// The Steam ids of the games of the stores in a shelf drawn (« Possédés »: its first 24 tiles), asked one after the other
// through steamIdOf (2 at most at once, 250 ms apart), each once a session; the queue stops during a game.
const idQueue: { title: string; year?: number }[] = [];
let pumping = false, pumpAt: ReturnType<typeof setTimeout> | undefined;
const stopPump = () => { clearTimeout(pumpAt); idQueue.length = 0; pumping = false; };
export function wantSteamIds(games: { title: string; year?: number }[], told?: (id: number) => void) {
  for (const g of games.slice(0, 24)) {
    const k = `${norm(g.title)}\n${g.year || ''}`;
    if (!steamIds.has(k) && !idQueue.some((q) => `${norm(q.title)}\n${q.year || ''}` === k)) idQueue.push(g);
  }
  if (pumping) return;
  pumping = true;
  const step = () => {
    if (playing() || !idQueue.length) { pumping = false; return; }
    const g = idQueue[0], k = `${norm(g.title)}\n${g.year || ''}`;
    if (!steamIds.has(k)) steamIdOf(g.title, g.year, () => { const id = steamIds.get(k); if (id) told?.(id); });
    // a title too short to be searched (« N++ ») is left out: it never holds the queue
    if (steamIds.has(k) || norm(g.title).length < 2) idQueue.shift();
    pumpAt = setTimeout(step, 300);
  };
  step();
}

const MONTHS = { fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
/** The end of a free offer in words — « Offert jusqu’au 26 décembre » / « Free until December 26 » (« 1er » in
 *  French); the year only when it is not the current one. '' for a date that cannot be read (Free Loader gives
 *  « 2026-12-26 17:00 »). */
export function freeUntil(end: string, fr: boolean, now = new Date()): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(end || ''));
  if (!m) return '';
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return '';
  const year = y !== now.getFullYear() ? ` ${y}` : '';
  return fr ? `Offert jusqu’au ${d === 1 ? '1er' : d} ${MONTHS.fr[mo - 1]}${year}` : `Free until ${MONTHS.en[mo - 1]} ${d}${year ? `,${year}` : ''}`;
}

/** Whether an offer is over: its end day gone by (« 2026-12-19 » ends that day at midnight), or its hour passed
 *  (« 2026-12-26 17:00 », the console's time); an end that cannot be read (« N/A ») is not over. */
export function freeEnded(end: string, now = new Date()): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/.exec(String(end || ''));
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return false;
  const until = m[4] !== undefined ? new Date(y, mo - 1, d, Number(m[4]), Number(m[5])) : new Date(y, mo - 1, d + 1);
  return now.getTime() >= until.getTime();
}

/** The pages an offer of Free Loader may open — the links it really gives (GamerPower's page of the offer, Amazon
 *  Luna's claim) and the stores' own pages; HTTPS, one of these hosts exactly, no name or password, no port. Anything else:
 *  the offer is left out (Free Loader gives no link to Steam, Epic or GOG themselves: those alone would leave the shelf empty). */
export const FREE_HOSTS = ['www.gamerpower.com', 'gamerpower.com', 'luna.amazon.com', 'gaming.amazon.com', 'store.steampowered.com',
  'store.epicgames.com', 'www.gog.com', 'gog.com', 'itch.io'] as const;
export function freeLink(u: unknown): string {
  if (typeof u !== 'string' || u.length > 500) return '';
  let url: URL;
  try { url = new URL(u); } catch { return ''; }
  if (url.protocol !== 'https:' || url.username || url.password || url.port || !(FREE_HOSTS as readonly string[]).includes(url.hostname)) return '';
  return url.href;
}

const yes = (v: unknown) => v === true || (typeof v === 'string' && v.trim().toLowerCase() === 'true');
// Offers this console cannot play — a phone's (« The Dark Meadow (Mobile) », Android, iOS), or only another console's
const MOBILE = /\b(mobile|android|ios|iphone|ipad)\b/i, OTHER_CONSOLE = /\b(xbox|playstation|ps[345]|nintendo|switch)\b/i;
/** Whether a deal of Free Loader is for a phone or only for another console (its title or every one of its platforms). */
export function notHere(title: string, platforms: unknown): boolean {
  if (MOBILE.test(String(title || ''))) return true;
  const list = typeof platforms === 'string' ? platforms.split(',').map((x) => x.trim()).filter(Boolean) : [];
  return list.length > 0 && list.every((x) => MOBILE.test(x) || OTHER_CONSOLE.test(x));
}
const PLATFORM = /^[\p{L}\p{N} .,&+'’-]{1,40}$/u;

/** Free Loader's free games of the moment: only an offer still on (« Active », not over, not hidden) whose link is one of
 *  `FREE_HOSTS`. Its facts: « Offert jusqu’au 26 décembre » (« Offert » without an end), then where it is (« Epic Games
 *  Store »). */
export function freeLoaderItem(d: any, fr = french, now = new Date()): { item: StoreItem; url: string } | null {
  if (!d || typeof d !== 'object' || yes(d.hidden) || typeof d.title !== 'string' || !d.title.trim()) return null;
  if (typeof d.status === 'string' && d.status.trim() && d.status.trim().toLowerCase() !== 'active') return null;
  if (typeof d.end_date === 'string' && freeEnded(d.end_date, now)) return null;
  if (notHere(d.title, d.platforms)) return null;
  const url = freeLink(d.open_giveaway_url);
  if (!url) return null;
  const id = `fl:${String(d.id ?? '').replace(/[^A-Za-z0-9_.-]/g, '').slice(0, 60)}`;
  if (!ID.test(id) || id === 'fl:') return null;
  const end = typeof d.end_date === 'string' ? freeUntil(d.end_date, fr, now) : '';
  const where = typeof d.platforms === 'string' ? (d.platforms.split(',').pop() || '').trim() : '';   // « PC, Steam »: Steam
  return { url, item: { source: 'freeloader', id, title: d.title.trim().slice(0, 120), platform: 'pc', state: 'available',
    ...(typeof d.image === 'string' && d.image.startsWith('https://') ? { art: { landscape: d.image } } : {}),
    facts: [end || (fr ? 'Offert' : 'Free'), ...(where && PLATFORM.test(where) ? [where] : [])] } };
}

export function freeLoaderBridge(scope: any = globalThis, now: () => Date = () => new Date()): StoreSource {
  const links = new Map<string, string>();
  return {
    version: 1, id: 'freeloader', plugin: 'Free Loader', place: { fr: 'Offerts en ce moment', en: 'Free right now' }, product: 'Free Loader', kinds: ['free'],
    async featured(o) {
      const raw = await callPlugin('Free Loader', 'read_deals', [], 3800, scope);
      if (!raw || typeof raw !== 'object') throw new Error('Free Loader does not answer');
      // One store after the other (Free Loader lists itch.io first and Amazon Luna last: with 12 at most, Luna was
      // never seen), in the order each store came
      const by = new Map<string, StoreItem[]>();
      for (const d of Object.values(raw)) {
        const x = freeLoaderItem(d, french, now()); if (!x) continue; links.set(x.item.id, x.url);
        const where = x.item.facts?.[1] || '';
        if (!by.has(where)) by.set(where, []);
        by.get(where)!.push(x.item);
      }
      const items = inTurn([...by.values()], o.limit);
      return items.length ? [{ id: 'free-now', title: { fr: 'Offerts en ce moment', en: 'Free right now' }, items }] : [];
    },
    open(item) { const u = links.get(item.id); if (!u) return false; try { Navigation.NavigateToSteamWeb(u); return true; } catch { return false; } },
  };
}

// ---- the sources of the page ------------------------------------------------------------------------------------------

let stopSteam: (() => void) | null = null;
let stopTold: (() => void) | null = null;
/** NovaHome's own source, in the registry while the plugin runs; what each source tells, counted (storeTold.ts) from
 *  the start (Steam's own registration included) to the unload. */
export function startStores(): () => void {
  stopSteam?.(); stopTold?.();
  stopTold = told.watch(globalThis);
  stopSteam = registerStore(steamSource());
  // an install of the Catalogue that starts or ends while no store is shown: known at the next opening
  const stopJobs = onJobs((came) => { if (came) told.raise('gamedeck'); });
  return () => { stopJobs(); stopSteam?.(); stopSteam = null; stopTold?.(); stopTold = null; stopPump(); steamDetails.reset(); steamStoreFacts.reset(); genreLists.reset(); };
}

const bridges = new Map<string, StoreSource>();
function bridge(id: string, make: () => StoreSource): StoreSource {
  let b = bridges.get(id);
  if (!b) { b = make(); bridges.set(id, b); }
  return b;
}

/** Every source of the page: the registered ones, then each bridge whose plugin is loaded and has not registered itself
 *  (Free Loader only when chosen), without the places turned off in Options (`off`). */
export function sources(scope: any = globalThis, freeLoader = prefs().discoverFree, off: readonly string[] = prefs().discoverOff): StoreSource[] {
  const reg = stores(scope);
  const has = new Set(reg.map((s) => s.id));
  const loaded = (name: string) => !!pluginBackend(name, scope);
  const out = reg.map((s) => (s.id === 'romdeck' && loaded('ROMDeck') ? widerConsoles(s, scope) : s));
  if (!has.has('romdeck') && loaded('ROMDeck')) out.push(bridge('romdeck', () => romDeckBridge(scope)));
  if (!has.has('skullkey') && loaded('SkullKey')) out.push(bridge('skullkey', () => skullKeyBridge()));
  if (freeLoader && !has.has('freeloader') && loaded('Free Loader')) out.push(bridge('freeloader', () => freeLoaderBridge(scope)));
  return off.length ? out.filter((s) => !off.includes(s.id)) : out;
}
/** The sources there are, those turned off too: a game the player owns is installed by its store, shown or not. */
export const everySource = (scope: any = globalThis): StoreSource[] => sources(scope, undefined, []);
/** The places Options lists, one switch each, in the page's order: those whose source is on the console. */
export function places(scope: any = globalThis): { id: string; place: StoreSource['place']; on: boolean }[] {
  const { discoverOff: off, discoverFree } = prefs(), ORDER = ['steam', 'gamedeck', 'romdeck', 'skullkey'], at = (id: string) => { const n = ORDER.indexOf(id); return n < 0 ? ORDER.length : n; };
  const all = sources(scope, false, []), own = all.some((s) => s.id === 'freeloader');
  const list = all.map((s) => ({ id: s.id, place: s.place, on: !off.includes(s.id) })).sort((a, b) => at(a.id) - at(b.id));
  return own || !pluginBackend('Free Loader', scope) ? list : [...list, { id: 'freeloader', place: { fr: 'Jeux offerts', en: 'Free games' }, on: discoverFree }];
}
/** The choice of a place turned on or off (Free Loader's keeps its own field). */
export const placeChoice = (id: string, on: boolean, scope: any = globalThis): Partial<Prefs> => (id === 'freeloader' && !stores(scope).some((s) => s.id === id) ? { discoverFree: on }
  : { discoverOff: [...prefs().discoverOff.filter((x) => x !== id), ...(on ? [] : [id])] });

export type { Lang, Shelf };
