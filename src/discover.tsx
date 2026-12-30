// « Découvrir », the console's merged store: one place to find a game and get it, whatever
// its source. A full-screen page of NovaHome (/nova-discover) on the charter's rail template (CxRailPage: rubrics of
// different natures), and a row of the home (in place of a collection's row, chosen in the panel).
// Rubrics: « Ce soir » (your installed games, each with its reason: tonight.ts), « À la une » (one shelf that mixes the
// sources, then one shelf per source), « Rechercher » (every source at once, one page of results: a game, a tile),
// « Jeux PC », « Genres » (twelve genres and two ways to play together, each a whole page: genres.ts), « Consoles » (with ROMDeck), « Possédés » (SkullKey's games, Steam's games owned and not installed, one shelf per store).
// The page is one with the Catalogue's: the same measures (shared/storeLayout.ts, the same file there), the same tile and scene.
// A rubric opens on its scene (discoverStage.tsx: the game in focus, its picture, its price, what X does) and its first shelf
// WHOLE, titles included, with the next shelf's title under it; ▼ puts the next shelf at the same place. The scene follows the
// focus once it stays 250 ms on a tile (stageFocus.ts); nothing is asked per press.
// Every shelf ends with « Tout voir · 48 jeux »: its category's page (rubric « list », over the rubric it was opened from, no line of the
// rail) — a title, three buttons (sort, place, price: storeBrowse.ts), then its games by pages of two rows, as the search's; B comes
// back to the shelf's « Tout voir ». « Rechercher » has the place's button beside its field.
// A tile: A opens the game's sheet, X does the main offer's verb (the scene's button and Steam's legend say it), Y searches
// (« Ce soir »: « Terminé »), ≡ opens the game's own menu (« À suivre »: watchList.ts; hide it: storeHidden.ts; go to a row; the store's options); « A = Jouer » chosen in the panel, a game installed plays with A.
// The sheet (discoverSheet.tsx): the scene, the ways to get the game as cells (the recommended one first), the captures, then all
// that is known of it. Nothing is ever installed from here: an offer opens its SOURCE's own question (version, storage,
// confirmation) or page; B there comes back to the sheet, the focus on the same cell (`returnTo`, 30 minutes).
// The focus: a door (an invisible first control of the content) sends ▶ from the rail to the tile left in the rubric, ▼
// from the search field to the first tile, ▲ from the first row back to the field; B on the sheet gives the focus back to the
// tile it was opened from (cxTakeFocus: the rail page knows the page gave it). Never a filter menu: the rubrics are the
// filters (« Chargement… » never stood for a list filtered empty again).
// Nothing reads Steam's modules (globals and routes only): the same on both of Steam's clients. No plugin's name on the page;
// adult content left out unless chosen.
import { CSSProperties, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Focusable, GamepadButton, Menu, MenuItem, MenuSeparator, NavEntryPositionPreferences, Navigation, TextField, showContextMenu } from '@decky/ui';
import { FaCheck, FaChevronDown, FaDesktop, FaGamepad, FaLayerGroup, FaMoon, FaSearch, FaSlidersH, FaStar, FaTags } from 'react-icons/fa';
import { CX_SCROLL_TOP, CxButton, CxRailPage, CxRow, CxSection, CxSwitchRow, confirmDestructive, cx, cxFont, cxLegend, cxMix, cxOn, cxSpace, cxTakeFocus, type CxRubric } from './ui/console';
import { LIST, PAGE, RAIL, SHELF, TILE, TOP } from './shared/storeLayout';
import { CX_BUTTON_CLASS, CX_BUTTON_FOCUS_CLASS, cxFrenchSpaces } from './ui/charter';
import { usePlaceLook } from './consoleLook';
import { PLACE } from './accent';
import { MAX_ITEMS, SEARCH_MS, type Details as SourceDetails, type StoreItem, type StoreSource, bounded, cleanItem, featuredOf, installIn, playIn } from './ui/novaStores';
import { gamesAndFiles, inTiers, withoutOthersAddOns, freshWords, recentSearches, recentWith, lateLine, silentLine, techCountry } from './searchWords';
import { byWork, makeSheetSearch } from './sheetSearch';
import { FIRST_ROWS, GAP, makeArrivals, makeChoiceMemo, makeRubricMemo, restOf, rowsStep, warmOrder, warmRubrics } from './rubricMemo';
import { ADDONS, ADDON_SHELF, MULTI, OTHER, RANKED, acrossConsoles, addOnTile, answers, ownedAmong, completeTile, consoleTwins, sheetQuery, byFamily, consoleLabel, consoleName, consoleSaid, coversVersion, discoverable, editorial, family, featuredMix, foldPorts, hereKey, isFamed, lentToWindow, onePerSource, romTitle, FREE_SHELF, SOON_SHELF, forPlayer, hiddenIn, linkWorks, markHere, merge,
  installed, lendCovers, norm, orderOffers, preferred, row, spread, steamCapsule, stateOf, withAddOns, featuredOrder, leastOf, windowOrder, adultTile, withWindow, mine, placeOff, placeWords, workOf, PREFERS, type Going, type Merged, type Offer, type Prefer } from './storeMerge';
import { type HiddenLine, hiddenLines, hidesOf, hideGame, showLine } from './storeHidden';
import { type Known, type News, type Watched, WATCH_MOST, addWatch, canWatch, learnWatch, newsCount, newsOf, newsWords, removeWatch, watched } from './watchList';
import { DiscoverSheet } from './discoverSheet';
import { preferChoices, withSteamOffer, type Told, type Yours } from './sheetModel';
import { here, refreshHere } from './installedHere';
import * as tonightRules from './tonight';
import { SEARCH_LIMIT, country, everySource, places, placeChoice, forceSteam, genreLists, steamGenres, ownedElsewhere, renewSourceFacts, knownSteamId, knownSourceFacts, wantSteamIds, listenSourceFacts, sheetExtra, sourceDetails, sources, steamDetails, steamDay, steamIdOf, steamState, steamStoreFacts, withStoreFacts } from './stores';
import { factsOf, sourceAsks } from './storeFacts';
import { FIRST as FIRST_GENRES, GENRES, genreOf, genresOfTags, genresOfWords, listAsked, woven } from './genres';
import { type Played, becausePlayed, dayGame, dayStart, keepDayGame, listsFor, playedLately } from './becausePlayed';
import { type Cell, GENRE_GAP, GenreCell, GenreRows, genreGrid } from './genreTiles';
import { french, lang, locale, tr, ago, agoShort } from './i18n';
import { prefs, save as savePrefs, CHANGED as PREFS_CHANGED } from './prefs';
import { onGameActivity, playing } from './game';
import { novaToast } from './toast';
import { dialogLook } from './dialogLook';
import { type Answer, makeFeaturedKeep, wordGap } from './featuredKeep';
import { jobs, onJobs } from './gamedeckTransfers';
import { storeIdOf } from './gameDeckLibrary';
import { pictures } from './pictureTrust';
import { forgetUnread } from './pictureTone';
import * as steam from './steam';
import * as platinum from './platinum';
import * as hltb from './hltb';
import * as gameinfo from './gameinfo';
import { lastPlayed, timed as timedGame } from './playTimes';
import { makeRestore, makeSearch, sourcesKey, enterProps } from './searchKeep';
import { told } from './storeTold';
import { forgetFailed, steamHeroes } from './widePicture';
import { snapUrls } from './romArt';
import { currentPlatforms, gameTitle } from './romDeckPlatforms';
import { screenOf } from './screenArt';
import { bornOn, firstYear, hoursShort, hoursWords, lines, makeYearBook, shownName, yearOf, type Details, type Local } from './storeDetails';
import { hide, isHidden } from './hidden';
import { makeCoverSearch } from './coverSearch';
import { nameWith, namesApart } from './sameNames';
import { DiscoverStage, type StageLook } from './discoverStage';
import { PlainTile, RING, LISTED, Results, Shelf, acts, type Doors, brokenTold, captionOf, countWords, coverOf, hasPicture, kept, nav, picturesOf, placeOf, stage, tellBroken, tellCovers,
  askRowsAgain, brokenVersion, forgetBroken, keepRow, nearest, SaidLine, type Note, type Rubric } from './discoverTiles';
import { dealOf, quietOf } from './storeOffers';
import { type Buttons, type Choice, type Facts, PLAIN, browse, browseFacts, buttonWords, choicesFor, countSaid, filtered, heldOrder, isPlain } from './storeBrowse';
import { LARGE, lineWidth, useStoreMeasure } from './storeMeasure';

export { rowNeighbour } from './discoverTiles';
export { captionOf, coverOf, hasPicture, picturesOf, placeOf, tellBroken };
export { Tile } from './discoverTiles';
export { cardShort, cardTag } from './storeMerge';
export const DISCOVER = '/nova-discover';
/** What a rubric shows (DiscoverPage's dataOf: computed once per change of its data). */
type ShelvesData = { sh: { s: ReturnType<typeof featuredNow>[number]; t: Merged[] }[]; mixed: Merged[]; retroRows: ReturnType<typeof byFamily>; because?: Because; /** « À suivre » */ watch: Merged[]; tiles: Merged[]; lists: Lists };
type OwnedData = { shops: [string, Merged[]][]; watch: Merged[]; tiles: Merged[]; lists: Lists };
/** The category behind each shelf, by the shelf's id: every game its source gave for it — those the shelf leaves out (installed, owned, put
 *  forward by another shelf) and those past its end too. */
type Category = { title: string; tiles: Merged[]; /** its source (its lines say that offer's facts) */ place?: string; mixed?: boolean; ranked?: boolean; note?: string };
type Lists = Map<string, Category>;
/** A whole category: `more` in its order, what its shelf shows and `more` does not hold after it. */
const wholeOf = (more: Merged[], shown: Merged[]) => { const there = new Set(more.map((t) => t.key)); return [...more, ...shown.filter((t) => !there.has(t.key))]; };
/** The player's Steam games « Possédés » reads: more than any library shows at once. */
const OWNED_MOST = 1000;
/** The games of a shop's shelf there: a few screens, « Tout voir » soon after them; its title says how many the player owns. */
const OWNED_ROW = 24;
const PICKED = 'picked';
/** « À suivre » (watchList.ts): its row at the head of « À la une », the last one of « Possédés »; `WATCH_ROW` of its games there, « Tout voir » once
 *  they are more than a row of large tiles shows. */
const WATCHING = 'watching', WATCH_ROW = 24;
const watchTitle = () => tr('À suivre', 'Watching');
/** « Parce que vous avez joué à… » (becausePlayed.ts): its title, its games; `BECAUSE_ROW` of them on its shelf. */
type Because = { app: number; title: string; list: Merged[] };
const BECAUSE = 'because', BECAUSE_ROW = 14;
/** The category of a genre's page, by its genre (« genre:racing »). */
const GENRE = 'genre:', FREE_LIST = 'free';
const shelfId = (s: { source: Pick<StoreSource, 'id'>; id?: string; title: string }) => `${s.source.id}:${s.id || s.title}`;
// what the player chose on each category's page and in each search, while Steam runs
const choices = makeChoiceMemo<Choice>(PLAIN);
type SearchData = { /** how many of its answers the player hid */ away: number; tiles: Merged[]; /** what nobody recognised and has no picture, behind « Voir aussi N fichiers » */ files: Merged[] };
// The way back from a source's page or question (an offer chosen on a sheet): the sheet and its line, kept 30 minutes,
// taken at the first return to Découvrir; opening Découvrir another way (the menu, the home) forgets it.
export const RETURN_MS = 30 * 60000;
export const returnTo = { sheet: '', offer: '', at: 0 };
/** Whether a way back is still good: an offer chosen less than 30 minutes ago. */
export const keepsSheet = (now: number, offerAt: number) => offerAt > 0 && now - offerAt < RETURN_MS;
export const sheetKeep = { get offerAt() { return returnTo.at; }, set offerAt(v: number) { returnTo.at = v; } };
// What the sources put forward, kept 6 hours per source (and per language) for the page and the home's row (featuredKeep.ts:
// what is shown is never taken away before its replacement, a failure never replaces good shelves).
type FeaturedShelf = { source: StoreSource; id?: string; title: string; items: StoreItem[] };
const featured = makeFeaturedKeep<FeaturedShelf>({ same: (a, b) => JSON.stringify(a.map(({ id, title, items }) => [id, title, items])) === JSON.stringify(b.map(({ id, title, items }) => [id, title, items])) });
const keyOfSource = (s: Pick<StoreSource, 'id'>) => s.id + lang;
// Tiles known by their key (the home's row hands its tile to the page's sheet).
const tiles = new Map<string, Merged>();
// « Ce soir »'s reasons, by tile (the scene says them)
const whyOf = new Map<string, string>();
// The places of Steam's chart, by tile
const chartPlaces = new Map<string, number>();
acts.rank = (t) => chartPlaces.get(t.key);
// Steam's facts of a game with a Steam id, whatever the tile's source (the Catalogue, Possédés): asked by the shelves drawn
// (a game of the stores only — Epic, GOG, Amazon — by the Steam id found for its exact title, in memory only: § 2.6)
const storesOnlyTile = (t: Merged) => !t.steam && family(t.platform) === 'pc' && t.offers.length > 0 && t.offers.every((o) => o.item.source === 'skullkey' || o.item.source === 'library');
// (a game GameDeck installed is a shortcut of the library: GameDeck knows its number)
const adoptedId = (t: Merged) => (t.key.startsWith('lib:') ? storeIdOf(Number(t.key.slice(4))) : undefined);
const steamIdOfTile = (t: Merged) => t.steam || (storesOnlyTile(t) ? adoptedId(t) ?? knownSteamId(t.title, t.year) : undefined);
/** Whether Steam's facts of a Steam id found by a title belong to the same game: their year within 2 of the tile's (§ 2.6,
 *  checked once the facts come — the search gives no year). */
export const sameYears = (year: number | undefined, d: { released?: { year?: number; date?: string } } | undefined) => {
  const y = Number(d?.released?.year) || Number(String(d?.released?.date || '').slice(0, 4)) || 0;
  return !year || !y || Math.abs(y - year) <= 2;
};
/** Steam's facts of a tile's game with its store page's (genres, press); `ask`: the tile is engaged or its sheet open, its
 *  store page is asked once (never a shelf of them). */
const withSteamFacts = (t: Merged, ask = false) => {
  const id = steamIdOfTile(t), d = acts.details(t);
  if (!id || (id !== t.steam && !d)) return d;
  if (ask) steamStoreFacts.want([id]);
  return withStoreFacts(d, id);
};
acts.details = (t) => {
  const id = steamIdOfTile(t), d = id ? steamDetails.get(id) : undefined;
  const day = !d && t.steam ? steamDay(t.steam) : undefined;   // a game to come, its facts not asked yet
  if (day) return { released: { soon: true, date: day } };
  if (id && id !== t.steam && !sameYears(t.year, d)) return undefined;   // another game of the same title
  // a game of the other stores runs their Windows build through Proton here: Steam's « Linux natif » is not its own
  return d && id !== t.steam && d.runs?.linux ? { ...d, runs: { proton: true } } : d;
};
acts.want = (ids) => steamDetails.want(ids);
// what the Catalogue told of an offer's size: the line under a cover, never an ask
acts.size = (o) => knownSourceFacts(o.item)?.size;
acts.aPlays = () => prefs().aPlays;
acts.prefer = () => prefs().discoverPrefer;
acts.prices = () => prefs().discoverPrices;
// …and what the Catalogue and Consoles tell of a game without a Steam id (revision 4), asked of them for a shelf drawn
acts.wantSources = (list) => {
  void wantCovers(list);
  const all = sources();
  const asks = sourceAsks(list, (id) => all.some((s) => s.id === id && typeof s.details === 'function'));
  if (asks.size) sourceDetails(all, [...asks.values()].flat());
  // the games of the stores whose Steam id nobody knows: found by their title (then Steam's facts of it) — asked one after the other, once a session
  const stores = list.slice(0, 24).filter((t) => storesOnlyTile(t) && !adoptedId(t));
  if (stores.length) wantSteamIds(stores.map((t) => ({ title: t.title, year: t.year })), (id) => steamDetails.want([id]));
};
// …and the box of a console game that came with a banner alone, asked of Consoles by its very title
const wantCovers = makeCoverSearch({ playing, told: () => tellCovers(), find: async (q) => {
  const s = sources().find((x) => x.id === 'romdeck' && typeof x.search === 'function');
  return s ? sheetFind(s)(q) : null;
} });
/** What is known of a tile's game: Steam's facts first (its store's genres and press with them: shared/storeText.ts), completed by
 *  its sources' (storeFacts.ts) — never an ask. */
export const factsOfTile = (t: Merged) => factsOf(withSteamFacts(t), t.offers.filter((o) => o.item.source !== 'steam' && o.item.source !== 'library')
  .map((o) => knownSourceFacts(o.item)), french);
// one year a game, on every shelf, page and scene
let yearsAt: ReturnType<typeof setTimeout> | undefined;
const yearsTold = new Set<() => void>(), years = makeYearBook(() => { yearsAt ??= setTimeout(() => { yearsAt = undefined; yearsTold.forEach((f) => f()); }, 60); });
const sureYear = (t: Merged, d = factsOfTile(t)) => years.sure(t, firstYear(t, d), d);
acts.year = (t) => { const d = factsOfTile(t), first = sureYear(t, d); return first === undefined ? undefined : yearOf(t, d, first) ?? first; };
acts.dated = (t) => { const d = factsOfTile(t), first = sureYear(t, d), y = yearOf(t, d, first); return first === undefined ? years.guess(t, y) : y; };
acts.name = (t) => shownName(t, acts.details(t));   // read for every tile drawn: Steam's name alone
// « Rechercher »'s results, kept while Steam runs (searchKeep.ts): B from a source's page finds its tiles at once.
// A source that told something since it was asked (storeTold.ts) is asked again (searchKeep.ts)
// The page waits SEARCH_MS for a source, then goes on without it: a slower one is waited for in the background (SEARCH_PATIENCE_MS: the
// consoles' catalogue may take 14 s), one that failed (it threw, or was later still: never a source that found nothing) is asked again. The
// page says it in one pale line (searchWords.lateLine, silentLine), and « Hors ligne » when none answered.
const SEARCH_PATIENCE_MS = 30_000, SEARCH_RETRY = [3000, 10_000, 30_000];
const searched = makeSearch(async (s, q, l) => {
  if (typeof s.search !== 'function') return [];
  const got = await bounded(() => s.search!(q, { limit: SEARCH_LIMIT, lang: l as any }), SEARCH_PATIENCE_MS);
  return Array.isArray(got) ? got.slice(0, MAX_ITEMS).map((x) => cleanItem(x, s.id)).filter((x): x is StoreItem => !!x) : null;
}, undefined, undefined, told.of, { gap: wordGap, may: () => !playing(), slow: SEARCH_MS, retry: SEARCH_RETRY });
// The searches made, 5 at most, the newest first: in Steam's own memory while it runs, so that the plugin loaded again (an update)
// finds them (searchWords.recentSearches; never written anywhere)
const recents = recentSearches();
const restore = makeRestore();
// what makes the scene read its game's lines again: Steam's facts of a batch, a search's results coming source by source
export const stageTold = (f: () => void) => { const a = steamDetails.listen(f), b = searched.listen(f), c = listenSourceFacts(f), d = steamStoreFacts.listen(f), e = onJobs(f); wholeTold.add(f); yearsTold.add(f); return () => { a(); b(); c(); d(); e(); wholeTold.delete(f); yearsTold.delete(f); }; };
// The tile left when the page MOUNTED (B from a source's page): given the focus back once, by the page's code
const entry = { tile: '', options: false };
// The page on screen: it opens its options itself (the panel is over it, its route does not change)
const shownPage: { options: (() => void) | null } = { options: null };

/** Opens Découvrir; `sheet`: the key of a tile whose sheet opens at once (the home's row). */
export function openDiscover(sheet = '') {
  enterDiscover(sheet);
  try { Navigation.Navigate(DISCOVER); } catch { /* stays */ }
}
/** What Découvrir opens on (Steam's menu goes to the page by itself). */
export function enterDiscover(sheet = '') {
  // A sheet opened from the home's row: B on it goes back to the home (where the player came from)
  returnTo.sheet = ''; returnTo.offer = ''; returnTo.at = 0;
  rowBack.key = '';
  // a category's page is left with Découvrir: the store opens again on the rubric it was over
  if (kept.rubric === 'list') { kept.rubric = kept.list?.from || 'featured'; kept.tile = kept.tiles[kept.rubric] || ''; }
  if (sheet) { kept.sheet = sheet; kept.tile = sheet; kept.fromHome = true; } else { kept.sheet = ''; kept.fromHome = false; }
}
/** The store's options, from the panel or NovaHome's settings: the only way the page opens on them. */
export function openDiscoverOptions() {
  if (shownPage.options) { shownPage.options(); return; }
  enterDiscover();
  entry.options = true;
  try { Navigation.Navigate(DISCOVER); } catch { entry.options = false; }
}
/** The home's magnifier — Découvrir open on « Rechercher » (every source at once). */
export function openDiscoverSearch() {
  returnTo.sheet = ''; returnTo.offer = ''; returnTo.at = 0;
  kept.rubric = 'search'; kept.sheet = ''; kept.tile = ''; kept.fromHome = false;
  try { Navigation.Navigate(DISCOVER); } catch { /* stays */ }
}

const toldAt = new Map<string, number>();   // what each source had told when its shelves were asked (storeTold.ts)
/** A source's shelves, and whether it answered at all: it threw, was late (the reader's bound) or gave no list — a failure,
 *  never « nothing »; `stale`: Steam's shelves kept by the backend while Steam does not answer. */
async function askFeatured(s: StoreSource): Promise<Answer<FeaturedShelf>> {
  toldAt.set(keyOfSource(s), told.of(s.id));
  if (typeof s.featured !== 'function') return { ok: true, shelves: [] };
  let raw: any = null;
  const got = await featuredOf({ ...s, featured: async (o) => (raw = await s.featured!(o)) }, lang, 12);
  return { ok: Array.isArray(raw), stale: raw?.stale === true, shelves: got.map((sh) => ({ source: s, id: sh.id, title: french ? sh.title.fr : sh.title.en, items: sh.items })) };
}
/** The shelves of every source due, each source as it answers (never during a game). */
export async function loadFeatured(list: StoreSource[], toldPage: () => void, force = false): Promise<void> {
  if (playing()) return;
  // the games owned elsewhere and the offers of the moment may honestly become none
  await featured.load(list.map((s) => ({ key: keyOfSource(s), mayEmpty: s.kinds.every((k) => k === 'owned' || k === 'free'), ask: () => askFeatured(s) })), toldPage, { force, may: () => !playing() });
}
export const featuredNow = (list: StoreSource[]) => list.flatMap((s) => featured.get(keyOfSource(s)));

/** An item of the Catalogue on its way as GameDeck tells it now (gamedeckTransfers.ts), installed for the first time or updated:
 *  « being installed », its progress read at each drawing — the state of its last answer would stay the one of before. A game being
 *  updated still plays (`plays`: « Jouer » is then its second way). */
const liveItem = (i: StoreItem): StoreItem => {
  if (i.source !== 'gamedeck') return i;
  const on = jobs().has(i.id), plays = i.state === 'installed' || i.state === 'update' || (i as Going).plays || (i.state === 'installing' && !!i.facts?.some((f) => f === 'Installé' || f === 'Installed'));
  if (!on && !(plays && i.state === 'installing')) return i;
  return { ...i, state: 'installing', ...(plays ? { plays: true } : {}), ...(on ? { get progress() { return jobs().get(i.id); } } : {}) } as Going;
};
const jobsKey = () => [...jobs().keys()].sort().join('\n');
/** A game the shelves put forward and that is being installed for the first time stays on them; one Steam downloads is the player's already. */
const beingInstalled = (t: Merged) => !installed(t) && t.offers.some((o) => o.item.state === 'installing' && o.item.source !== 'steam') && t.offers.every((o) => o.item.state === 'installing' || o.item.state === 'available' || o.item.state === 'unavailable');

/** The network is back: what failed for want of it is forgotten and may be asked at once — the shelves, Steam's facts, the
 *  sources', the pictures. Nothing is asked here, but the pictures waiting on screen. */
function renewFailed() {
  forceSteam(); featured.wake();
  steamDetails.renew(); steamStoreFacts.renew(); genreLists.renew(true); renewSourceFacts(true);
  forgetFailed(); forgetUnread(); forgetBroken(0); pictures.back();
  for (const id of searched.get().silent) told.raise(id);   // the search's silent sources: asked again
}
let backAt = 0;
/** The system says the network is back: once per 10 s (a connection that comes and goes). */
const networkBack = (now = Date.now()) => { if (now - backAt < 10_000) return; backAt = now; renewFailed(); };

/** What A does on an offer (§ 2.2): « Jouer » by the source's own launcher (`play`, revision 4), else the library's app of
 *  the game; « Installer » by the source's own question (`install`, bounded: no answer in 4 s, its page); buying, claiming,
 *  following a download or a source without a question: its page. Never an install by NovaHome itself. */
export async function act(o: Offer, list: StoreSource[], t?: Merged): Promise<boolean> {
  // (a game the player owns there is installed by its store, that place shown or not)
  const s = list.find((x) => x.id === o.item.source) || everySource().find((x) => x.id === o.item.source);
  if (!s) return false;
  try {
    if (o.verb === 'play') {
      if (o.item.source !== 'library' && typeof s.play === 'function' && await playIn(s, o.item)) return true;
      if (o.item.source === 'library' || o.item.source === 'steam') { if (typeof s.install === 'function') return !!(await s.install(o.item)); }
      const lib = t?.offers.find((x) => x.item.source === 'library');
      if (lib) { const l = list.find((x) => x.id === 'library'); if (l?.install) return !!(await l.install(lib.item)); }
      return !!(await s.open(o.item));
    }
    if (o.verb === 'install' && typeof s.install === 'function') {
      if (o.item.source === 'steam') return !!(await s.install(o.item));
      if (await installIn(s, o.item)) return true;
      return !!(await s.open(o.item));
    }
    return !!(await s.open(o.item));
  } catch { return false; }
}

/** The tiles with Steam's offer added where Steam says the game is the player's (owned or installed) and no source gave it —
 *  « Installer avec Steam » is then one of the ways; a price-only offer is added by the sheet. */
export function withOwnedSteam(tiles: Merged[]): Merged[] {
  return tiles.map((t) => {
    if (!t.steam || family(t.platform) !== 'pc' || t.offers.some((o) => o.item.source === 'steam')) return t;
    const st = steamState(t.steam);
    // installed by Steam: the library's « Jouer » (markHere) plays it already, a line « Magasin Steam · Installé » would say it again
    if (st === 'installed' && t.offers.some((o) => o.item.source === 'library')) return t;
    return st !== 'available' ? withSteamOffer(t, st, undefined, french) : t;
  });
}

// ONE ANSWER PER GAME, by every door: the tile, the scene, X and the sheet read the same ways in the same order (`offered`). A shelf
// holds the offers its source put in it; the game the scene takes is looked for in the Catalogue (once, a local index, never during
// a game), so that a game of Steam's promotions says there what its sheet says.
/** Told when the Catalogue answered about a game, found there or not (its tile's key). */
const catalogueTold = new Set<(key: string) => void>();
const wholes = new Map<string, Offer>(), wholeTold = new Set<() => void>(), foundTold = new Map<string, Set<() => void>>();
const sceneSearch = makeSheetSearch<StoreItem>({ playing, told: told.of }), sceneFound = new Map<string, StoreItem[]>();
/** A tile with the ways known now: the Catalogue's found for it, Steam's (owned, or its price), in the store's one order. */
export function offered(t: Merged): Merged {
  const off = prefs().discoverOff, more = off.includes('gamedeck') ? undefined : wholes.get(t.key), had = t.offers.find((o) => o.item.source === 'gamedeck');
  let m = !more || (had && (had.item.id === more.item.id || had.item.state !== 'available')) ? t : { ...t, offers: [...t.offers.filter((o) => o !== had), { ...more, item: liveItem(more.item) }] };
  const id = family(t.platform) === 'pc' && !t.form ? steamIdOfTile(t) : undefined, d = acts.details(t);
  if (id && (id === t.steam || d)) {
    const st = steamState(id), have = st !== 'available';
    // installed by Steam: the library's « Jouer » plays it already
    // (its facts whatever the choice of prices: a free game stays free, and Steam a way to get the others; the figures are held back later)
    if (!(st === 'installed' && m.offers.some((o) => o.item.source === 'library')) && (have || !off.includes('steam'))) m = withSteamOffer({ ...m, steam: id }, have ? st : 'available', d, french);
  }
  return m === t && m.offers.length < 2 ? t : { ...m, offers: orderOffers(m.offers, prefs().discoverPrefer) };
}
acts.offered = offered;
acts.found = (key, f) => { const l = foundTold.get(key) || new Set(); l.add(f); foundTold.set(key, l); return () => { l.delete(f); if (!l.size && foundTold.get(key) === l) foundTold.delete(key); }; };
/** The Catalogue asked for the game the scene shows, when its shelf did not come from there (or came without the game's size). */
function lookInCatalogue(t: Merged) {
  if (playing() || family(t.platform) !== 'pc' || t.form || t.key.startsWith('lib:') || installed(t) || addOnTile(t)) return;
  const had = t.offers.find((o) => o.item.source === 'gamedeck');
  if (had && (had.item.state !== 'available' || knownSourceFacts(had.item)?.size)) return;
  const all = sources(), s = all.find((x) => x.id === 'gamedeck' && typeof x.search === 'function'), q = sheetQuery(t.title);
  if (!s || !q) return;
  const take = () => {
    const got = sceneSearch(sheetKey(q), q, [{ id: s.id, ask: sheetFind(s) }], take);
    if (!got || sceneFound.get(t.key) === got) return;
    sceneFound.set(t.key, got);
    if (sceneFound.size > 200) sceneFound.delete(sceneFound.keys().next().value as string);
    for (const f of catalogueTold) f(t.key);
    const o = got.length ? completeTile(t, got, (items) => forPlayer(merge(items, all), prefs().adult)).offers.find((x) => x.item.source === 'gamedeck') : undefined;
    if (!o) return;
    // (kept even when this tile had it: the same game may stand elsewhere without it)
    wholes.delete(t.key); wholes.set(t.key, o);
    if (wholes.size > 200) wholes.delete(wholes.keys().next().value as string);
    if (o.item.id === had?.item.id) return;
    sourceDetails(all, [o.item]);   // its size: told to the scene as the other facts are (listenSourceFacts)
    for (const f of [...wholeTold, ...(foundTold.get(t.key) || [])]) { try { f(); } catch { /* a reader gone */ } }
  };
  take();
}

/** Whether the Catalogue has a game: undefined while it was not asked, or did not answer. By the scene's own search alone, whose finds `wholes`
 *  holds: what a sheet's search finds stands on that sheet's tile, not on the list's. */
const inCatalogue = (t: Merged): boolean | undefined => {
  if (!sources().some((s) => s.id === 'gamedeck')) return undefined;
  if (wholes.has(t.key) || t.offers.some((o) => o.item.source === 'gamedeck')) return true;
  const q = family(t.platform) === 'pc' ? sheetQuery(t.title) : '';
  return q && sceneSearch.current(sheetKey(q), 'gamedeck') ? false : undefined;
};
const knownNow = (t: Merged): Known => ({ price: acts.details(t)?.price, catalogue: inCatalogue(t) });
/** What came to a game of « À suivre » since the player added it (never a price they chose not to see). */
const newsNow = (t: Merged): News[] => { const w = watched(prefs().watch, t); return w ? newsOf(w, { ...knownNow(t), ...(acts.prices() ? {} : { price: undefined }) }) : []; };

const remember = (m: Merged[]) => { for (const t of m) tiles.set(t.key, t); if (tiles.size > 2000) { const first = tiles.keys().next().value; if (first) tiles.delete(first); } return m; };

// ---- the scene ------------------------------------------------------------------------------------------------------------

declare const appStore: any;
/** The library's app of a tile, when the console has it: a game installed by any way, a Steam game owned, « Ce soir »'s. */
function libraryApp(t: Merged): steam.App | undefined {
  const ids = [t.here, t.key.startsWith('lib:') ? Number(t.key.slice(4)) : undefined, t.steam].filter((x): x is number => typeof x === 'number' && x > 0);
  for (const id of ids) {
    try {
      const ov = appStore?.GetAppOverviewByAppID?.(id);
      if (ov) return { appid: id, display_name: String(ov.display_name || t.title), app_type: Number(ov.app_type) || 1 };
    } catch { /* not known */ }
  }
  return undefined;
}
/** « 6 h jouées, environ 12 h pour finir », when the length of a game is known on the console (hltb.ts) and that was chosen. */
const sofarOf = (id: number, minutes: number): { sofar?: string } => {
  const l = prefs().hltb ? hltb.lengthOf(id) : undefined, words = l ? hltb.sofar(minutes, l, french) : '';
  return words ? { sofar: words } : {};
};
const localOf = (app: steam.App | undefined): Local | undefined => {
  if (!app) return undefined;
  const i = gameinfo.info(app, !playing());
  return i ? { ...sofarOf(app.appid, i.minutes), minutes: i.minutes, unlocked: i.unlocked, total: i.total, deck: i.deck } : undefined;
};
/** What the scene shows of a tile: Steam's own pictures of a game the console has (custom ones first), the source's, then
 *  Steam's by the app id; its logo when Steam has one; its lines (storeDetails.ts). */
export function lookOf(t: Merged): StageLook {
  const app = libraryApp(t);
  const owned = app ? app : undefined;
  return {
    key: t.key, title: t.title,
    wides: [...(owned ? steam.hero(owned) : []), t.art?.hero || '', ...(t.steam ? steamHeroes(t.steam) : []), t.art?.landscape || '', ...(owned ? steam.landscape(owned) : [])].filter(Boolean),
    covers: [...(owned ? steam.portrait(owned) : []), t.art?.portrait || '', ...(t.steam ? [steamCapsule(t.steam, 'portrait').replace('library_600x900.jpg', 'library_600x900_2x.jpg')] : [])].filter(Boolean),
    // its logo: the player's own (Steam's files of a game owned), else the store's (Steam's, a source's) when known already
    logos: [...(owned ? steam.logo(owned) : []), ...[factsOfTile(t)?.logo].filter((u): u is string => !!u && /^https:\/\//.test(u))],
    // a console game's screenshots (its source's facts): the scene's picture when it has no wide one
    // …else an old console's own screen (libretro's captures, by its title)
    shots: ((l) => (l.length || family(t.platform) === 'pc' ? l : [...new Set([...t.offers.map((o) => screenOf(o.item.source, o.item.id)), ...(t.consoles || [t.platform]).slice(0, 1).flatMap((p) => snapUrls(family(p), t.title))])].filter(Boolean)))(
      [...(acts.details(t)?.shots || []).map((u) => u.replace(/\.600x338\.jpg/, '.1920x1080.jpg')), ...t.offers.filter((o) => o.item.source !== 'steam' && o.item.source !== 'library').flatMap((o) => knownSourceFacts(o.item)?.shots || [])].filter((u) => /^https:\/\//.test(u)).slice(0, 2)),
    // the tile as it is now (a search's results come source by source: the same game gains offers after the scene took it)
    lines: () => { const held = tiles.get(t.key) || t, now = (lookInCatalogue(held), offered(held)), d = (withSteamFacts(now, true), factsOfTile(now));
      return { ...lines(now, d, localOf(owned), french, { locale, year: acts.dated(now), why: whyOf.get(t.key) || newsNow(now).map((n) => newsWords(n, french)).join(' · ') }), deal: dealOf(now, acts.details(now), french, { prices: acts.prices(), locale, size: acts.size, prefer: prefs().discoverPrefer }) }; },
  };
}

// the scene's first picture of a tile, asked ahead (the neighbours of the tile in focus, at rest): decoded once in the cache
const preloaded = new Set<string>();
acts.preload = (t) => {
  if (playing()) return;
  const l = lookOf(t);
  const u = l.wides[0] || l.shots?.[0] || l.covers[0];
  if (!u || preloaded.has(u)) return;
  preloaded.add(u); if (preloaded.size > 300) preloaded.clear();
  try { const i = new Image(); i.decoding = 'async'; i.src = u; } catch { /* a guess only */ }
};

// ---- the sheet ------------------------------------------------------------------------------------------------------------

/** The sheet's main button takes Steam's focus, again until it holds it. `holds` says whether the focus is in the sheet;
 *  `take` gives it to the button. Tries at once, then at each delay, and stops as soon as the sheet holds it. */
export function focusSheet(holds: () => boolean, take: () => void, later: (f: () => void, ms: number) => unknown, delays = [0, 60, 160, 320, 640]): void {
  for (const ms of delays) later(() => { if (!holds()) take(); }, ms);
}
/** B on the sheet: it closes first, and goes no further (never Steam's history while the sheet is shown). */
export const sheetCancel = (onClose: () => void) => (e?: any) => { try { e?.preventDefault?.(); e?.stopPropagation?.(); } catch { /* a plain call */ } onClose(); };

/** An offer's state in words (« À acheter » in the Steam Store, « Pas installé » for a game owned). */
export const stateWords = (i: StoreItem) => stateOf(i, french);

/** What Steam keeps of a game the player has (its time, its last session, its achievements, its size on the disk). */
function yoursOf(t: Merged): Yours | undefined {
  const app = libraryApp(t);
  if (!app) return undefined;
  const i = gameinfo.info(app, !playing());
  let last = 0, owned = false;
  try { const ov = appStore?.GetAppOverviewByAppID?.(app.appid); last = lastPlayed(ov); owned = !!ov; } catch { /* unknown */ }
  return { ...(i ? { ...sofarOf(app.appid, i.minutes), minutes: i.minutes, unlocked: i.unlocked, total: i.total, deck: i.deck, bytes: i.bytes } : {}), ...(last > 0 ? { last } : {}), owned };
}

// ---- « Ce soir » ---------------------------------------------------------------------------------------------------------

/** « Ce soir »'s shelf, named by its most frequent reason: « Laissés en route », « À finir », else « Vos jeux installés »
 *  (never « Pour ce soir » again under the rubric « Ce soir »). */
export function tonightTitle(whys: string[]): string {
  const n = (w: string) => whys.filter((x) => x === w).length;
  const left = n('left'), almost = n('almost');
  if (left > 0 && left >= almost && left * 2 >= whys.length) return tr('Laissés en route', 'Left halfway');
  if (almost > 0 && almost * 2 >= whys.length) return tr('À finir', 'To finish');
  return tr('Vos jeux installés', 'Your installed games');
}
let tonightKind = '';
// (a game started by its own launcher may have a last session and no time counted: never « Jamais lancé » then)
const playedOf = (t: Merged): { minutes?: number; last: number } | undefined => {
  const a = libraryApp(t);
  if (!a) return undefined;
  let last = 0;
  try { last = lastPlayed(appStore?.GetAppOverviewByAppID?.(a.appid)); } catch { /* unknown */ }
  return { minutes: gameinfo.info(a, !playing())?.minutes, last };
};
acts.played = (t) => {
  const p = playedOf(t);
  return !p ? '' : hoursWords(p.minutes, french) || (p.last > 0 ? tr(`Joué ${ago(p.last * 1000)}`, `Played ${ago(p.last * 1000)}`) : tr('Jamais lancé', 'Never played'));
};
// « 72 h », « il y a 6 j »: where « PC · 2019 » leaves no room for the whole words
acts.playedShort = (t) => { const p = playedOf(t); return !p ? '' : hoursShort(p.minutes, french) || (p.last > 0 ? agoShort(p.last * 1000) : ''); };

/** The line Consoles has of a game of the library (its year), asked by its title once it is shown: one after the other, never during a game. */
const romLines = new Map<string, StoreItem | null>();
const romYear = (system: string, title: string): number | undefined => { const i = romLines.get(hereKey(system, title)); return i ? i.year ?? knownSourceFacts(i)?.released?.year : undefined; };
let romLine: Promise<void> = Promise.resolve();
function wantRomYears(list: readonly Merged[]) {
  for (const t of list) {
    const key = hereKey(t.platform, t.title);
    if (!t.key.startsWith('lib:') || family(t.platform) === 'pc' || t.year || romLines.has(key)) continue;
    romLines.set(key, null);
    romLine = romLine.then(async () => {
      const all = sources(), s = playing() ? undefined : all.find((x) => x.id === 'romdeck' && typeof x.search === 'function'), got = s ? await sheetFind(s)(sheetQuery(t.title)).catch(() => null) : null;
      if (!got) { romLines.delete(key); return; }   // no answer: asked again at the next page drawn
      const line = got.find((i) => hereKey(i.platform, i.title) === key || hereKey(i.platform, romTitle(i.title)) === key);
      if (!line) return;
      romLines.set(key, line);
      if (!line.year) sourceDetails(all, [line]);   // (told as the other facts are: listenSourceFacts)
      tellCovers();
    });
  }
}
type Tonight = { picks: Merged[]; evenings: Merged[]; drawn: Merged | null; more: boolean; done: Merged[] };
/** The game drawn at random, kept while Steam runs (B from its page finds it again). */
let drawnGame = 0;
/** The library as « Ce soir » reads it, and what it knows of its games (never asked of anyone: the console's own memory). */
function tonightSource(): { lib: steam.App[]; games: tonightRules.Game[]; known: tonightRules.Known; hidden: number[]; finished: number[] } {
  const p = prefs(), cache = platinum.cacheOf(), on = here().origin;
  // a game without Steam has no time played in its library's line: what Steam keeps of its page, when it holds it (as the home)
  const lib = steam.library();
  const timed = (a: steam.App): tonightRules.Game => timedGame(a, gameinfo.minutesOf(a));
  return { lib, games: lib.map(timed), hidden: [...hidesOf(p).apps], finished: p.finished, known: {
    achievements: (id) => { try { const e = cache?.m_achievementProgress?.mapCache?.get?.(id); return e && Number(e.total) > 0 ? { unlocked: Number(e.unlocked) || 0, total: Number(e.total) } : undefined; } catch { return undefined; } },
    length: (id) => (p.hltb ? hltb.lengthOf(id) : undefined),
    favorite: (id) => steam.favorite({ appid: id, display_name: '', app_type: 1 }),
    finished: (id) => isHidden(p.finished, id),
    here: (id) => !on?.size || on.has(id >>> 0),   // not read yet: as Steam says
  } };
}
function tonightNow(): Tonight {
  const { lib, games, known, hidden, finished } = tonightSource(), now = Date.now() / 1000;
  const tile = (k: { appid: number; title: string; text: string }): Merged => {
    const a = lib.find((x) => x.appid === k.appid)!, on = a.app_type === steam.SHORTCUT ? currentPlatforms().get(k.appid >>> 0) : undefined, title = gameTitle(k.title, on), year = on && romYear(on.system, title);
    const portrait = steam.portrait(a)[0], landscape = steam.landscape(a)[0], hero = steam.hero(a)[0];
    // (a game of Consoles is on its console, as in its own rubric: « PSP · 2006 », never « PC »)
    const t: Merged = { key: `lib:${k.appid}`, title, platform: on?.system || 'pc', ...(year ? { year } : {}), ...(a.app_type !== steam.SHORTCUT ? { steam: k.appid } : {}),
      art: { ...(portrait ? { portrait } : {}), ...(landscape ? { landscape } : {}), ...(hero ? { hero } : {}) },
      offers: [{ item: { source: 'library', id: String(k.appid), title, platform: on?.system || 'pc', state: 'installed', ...(on ? { facts: [on.label] } : {}) }, place: { fr: 'Bibliothèque', en: 'Library' }, verb: 'play' }] };
    if (k.text) whyOf.set(t.key, k.text); else whyOf.delete(t.key);
    return t;
  };
  const picks = tonightRules.tonight(games, known, hidden, now, french, ago);
  tonightKind = tonightTitle(picks.map((k) => k.why));
  const shown = picks.map((k) => k.appid);
  // a game is on one shelf of the page: the one drawn first, then the picks, then the evenings
  const g = drawnGame && !shown.includes(drawnGame) ? lib.find((x) => x.appid === drawnGame && tonightRules.playable(x, known) && !isHidden(hidden, x.appid)) : undefined;
  if (g) shown.push(g.appid);
  const evenings = tonightRules.evenings(games, known, hidden, french, ago, shown);
  shown.push(...evenings.map((k) => k.appid));
  const done = [...finished].reverse().map((id) => lib.find((x) => x.appid >>> 0 === id)).filter((x): x is steam.App => !!x && !!x.installed && known.here?.(x.appid) !== false).slice(0, tonightRules.DONE_MAX);
  return { picks: picks.map(tile), evenings: evenings.map(tile), drawn: g ? tile({ appid: g.appid, title: g.display_name.trim(), text: '' }) : null,
    more: !!tonightRules.draw(games, known, hidden, shown, () => 0), done: done.map((x) => tile({ appid: x.appid, title: x.display_name.trim(), text: '' })) };
}
/** Y on a tile of « Ce soir »: the game marked « Terminé » leaves the proposals (« Terminés », at the foot, takes the mark back with
 *  the same button). The focus goes to the tile beside it, else to the page's first. */
function markFinished(t: Merged, at: HTMLElement | null, on: boolean) {
  const id = Number(t.offers[0]?.item.id) >>> 0;
  if (!id) return;
  const doc = at?.ownerDocument, shelf = at?.closest('[data-nd-shelf]');
  const row = shelf ? [...shelf.querySelectorAll('[data-nd-tile]')].map((x) => x.getAttribute('data-nd-tile') || '') : [];
  const n = row.indexOf(t.key), beside = n < 0 ? '' : row[n + 1] || row[n - 1] || '';
  const p = prefs();
  if (drawnGame && drawnGame >>> 0 === id) drawnGame = 0;
  savePrefs({ finished: on ? hide(p.finished, id) : p.finished.filter((x) => x !== id) });
  if (doc) giveFocus(() => ((beside ? doc.querySelector(`[data-nd-tile="${beside}"]`) : null) || doc.querySelector('[data-nd-tile]') || doc.querySelector('[data-nd-draw]')) as HTMLElement | null, [60, 200, 400]);
}
const setFinished = (t: Merged, at: HTMLElement | null) => markFinished(t, at, true);
const setUnfinished = (t: Merged, at: HTMLElement | null) => markFinished(t, at, false);

// The library's own « source » for « Ce soir »: « Jouer » plays the game as the home's X does (steam.start: GameDeck's games
// through their launcher, a game not installed to its page), its page otherwise.
const LIBRARY: StoreSource = { version: 1, id: 'library', plugin: 'NovaHome', place: { fr: 'Bibliothèque', en: 'Library' }, kinds: ['owned'],
  open(item) { try { Navigation.Navigate(`/library/app/${Number(item.id) >>> 0}`); return true; } catch { return false; } },
  install(item) {
    const a = steam.library().find((x) => x.appid === Number(item.id) >>> 0 || x.appid === Number(item.id));
    // A game installed under another name (a hidden shortcut too): its page in the library
    if (!a) { try { Navigation.Navigate(`/library/app/${Number(item.id) >>> 0}`); return true; } catch { return false; } }
    void steam.start(a);
    return true;
  } };

// ---- the page --------------------------------------------------------------------------------------------------------------

const STORES_GROUP_MS = 2000, AFTER_GAME_MS = 1500, OPEN_MS = 60_000;
const sameSources = (a: StoreSource[], b: StoreSource[]) => a.length === b.length && a.every((s, n) => s === b[n]);
type Stores = { list: StoreSource[]; /** the sources read now */ fresh: () => StoreSource[]; /** how many times a source spoke */ news: number; /** asks every source now */ again: () => void };
/** The sources and their shelves for the page and the home's row, while `live`: asked when due (their first answer, 6 hours,
 *  a failure's next try: featuredKeep.ts), when a source says something changed — the window's `nova-stores` event, its own
 *  `subscribe`, an install of the Catalogue that starts or ends —, when a game ends and when the network is back; never
 *  during a game. `quiet`: only the sources never heard (a sheet or a search is shown: the shelves wait for it to close).
 *  `redraw` when what is known changed, `back` (the page's) after a game or once the network is back. */
function useStores(live: boolean, quiet: boolean, redraw: () => void, back?: () => void): Stores {
  const [list, setList] = useState(() => sources());
  const [news, setNews] = useState(0);
  const go = useRef<(force?: boolean) => void>(() => undefined);
  const heard = useRef({ ids: new Set<string>(), timer: null as ReturnType<typeof setTimeout> | null });
  const cb = useRef({ redraw, back });
  cb.current = { redraw, back };
  // the words of 2 s taken together (a plugin that loads tells several times): asked once, not at each word
  const spoke = useCallback((id: string) => {
    const h = heard.current;
    h.ids.add(id);
    if (h.timer) return;
    h.timer = setTimeout(() => {
      h.timer = null;
      h.ids.forEach((x) => featured.changed(x + lang)); h.ids.clear();
      const now = sources();
      setList((was) => (sameSources(was, now) ? was : now)); setNews((n) => n + 1);
      go.current();
    }, STORES_GROUP_MS);
  }, []);
  // what a source told while nothing of the stores was shown (the player in the Catalogue's page); the page opens on what is
  // kept, and asks again a source that signals its changes when its answer is older than a minute
  useEffect(() => {
    for (const s of list) {
      const k = keyOfSource(s);
      if ((toldAt.has(k) && toldAt.get(k) !== told.of(s.id)) || (back && typeof s.subscribe === 'function' && Date.now() - featured.asked(k) > OPEN_MS)) featured.changed(k);
    }
  }, []);
  useEffect(() => {
    const on = (e: any) => { const id = e?.detail?.id; if (typeof id === 'string') spoke(id); };
    window.addEventListener('nova-stores', on);
    // an install came or went: the Catalogue's shelves, search and sheet say its state again
    const offJobs = onJobs((came) => { if (came) spoke('gamedeck'); });   // (counted by stores.ts startStores)
    return () => { window.removeEventListener('nova-stores', on); offJobs();
      const h = heard.current;
      if (h.timer) clearTimeout(h.timer);
      h.timer = null; h.ids.forEach((x) => featured.changed(x + lang)); h.ids.clear();   // heard, not asked yet: at the next opening
    };
  }, []);
  // a place turned on or off (Options, the panel): its shelves come or go at once
  useEffect(() => {
    const f = () => { const now = sources(); setList((was) => (sourcesKey(was) === sourcesKey(now) ? was : now)); };
    window.addEventListener(PREFS_CHANGED, f);
    return () => window.removeEventListener(PREFS_CHANGED, f);
  }, []);
  // each source's own signal (the contract's `subscribe`), given back with the source or the page
  useEffect(() => {
    const offs = list.map((s) => {
      try { return typeof s.subscribe === 'function' ? s.subscribe(() => { told.raise(s.id); spoke(s.id); }) : null; } catch { return null; }
    });
    return () => offs.forEach((off) => { try { if (typeof off === 'function') off(); } catch { /* a source gone */ } });
  }, [list]);
  useEffect(() => {
    if (!live) return undefined;
    let alive = true, timer: ReturnType<typeof setTimeout> | undefined;
    const say = () => { if (alive) cb.current.redraw(); };
    const mine = () => (quiet ? list.filter((s) => !featured.said(keyOfSource(s))) : list);
    const plan = () => {
      clearTimeout(timer);
      if (!alive || playing()) return;
      const at = featured.next(mine().map(keyOfSource));
      if (at !== Infinity) timer = setTimeout(ask, Math.max(1000, at - Date.now()));
    };
    const ask = (force = false) => {
      if (!alive || playing()) return;
      void loadFeatured(force ? list : mine(), say, force === true).then(plan);
      plan();
    };
    go.current = ask;
    ask();
    const offGame = onGameActivity((on) => { clearTimeout(timer); if (!on) timer = setTimeout(() => { ask(); cb.current.back?.(); }, AFTER_GAME_MS); });
    const online = () => { networkBack(); setNews((n) => n + 1); if (playing()) return; ask(); cb.current.back?.(); say(); };
    window.addEventListener('online', online);
    return () => { alive = false; clearTimeout(timer); go.current = () => undefined; offGame(); window.removeEventListener('online', online); };
  }, [live, quiet, list]);
  // Read again at each search (a bridge's plugin loaded since the page opened tells nobody)
  const fresh = () => { const now = sources(); setList((was) => (sourcesKey(was) === sourcesKey(now) ? was : now)); return now; };
  return { list, fresh, news, again: () => go.current(true) };
}

/** A row's title: « Jeux PC », else the console's name as its source says it (ROMDeck's label: « Game Boy Color »). */
const familyTitle = (platform: string, list: Merged[]) => (platform === 'pc' ? tr('Jeux PC', 'PC games') : platform === OTHER ? tr('Autres consoles', 'Other consoles')
  : platform === MULTI ? tr('Sur plusieurs consoles', 'On several consoles')
  : platform === ADDONS ? tr('Contenus additionnels', 'Add-ons')
  : consoleSaid(platform, consoleLabel({ offers: list.flatMap((t) => t.offers) })));
const isPc = (t: Merged) => t.platform === 'pc';

/** Gives the focus to an element of the page by the page's own code, again until it holds it (the page may be drawn a
 *  moment later, the rail may take it first). */
export function giveFocus(find: () => HTMLElement | null, delays = [0, 60, 200, 400]) {
  let said: HTMLElement | null = null;
  for (const ms of delays) setTimeout(() => {
    const el = find();
    if (!el) return;
    if (!el.classList.contains('gpfocus') && el.ownerDocument.activeElement !== el) cxTakeFocus(el, '');
    if (said !== el) { said = el; toldTile(el); }   // (Steam may have given it back by itself already)
  }, ms);
}
/** Steam tells a control of its focus once it listens: a tile given it in the moment that draws it is not told. What its focus does is
 *  done here then: its shelf at the first one's place, the scene on its game, the shelf below drawn. */
function toldTile(el: HTMLElement) {
  const key = el.getAttribute('data-nd-tile'), shelf = el.closest('[data-nd-shelf]'), t = key ? tiles.get(key) : undefined;
  if (shelf && el.hasAttribute('data-nd-all') && !el.closest('[data-cx-sheet]')) { const n = Number(shelf.getAttribute('data-nd-shelf')) || 0; nav.last = 'tile'; nav.row = n; acts.reach(n); keepRow(el, true); return; }
  if (!key || !shelf || !t || el.closest('[data-cx-sheet]')) return;
  const row = Number(shelf.getAttribute('data-nd-shelf')) || 0;
  nav.last = 'tile'; nav.row = row; kept.tile = key; kept.tiles[kept.rubric] = key;
  stage.focus(key, t); acts.reach(row); keepRow(el, true);
}

// ONE SHEET WHATEVER THE DOOR (« À la une », a row, « Ce soir », « Rechercher »): a shelf holds the offers its source put in it,
// a search those every source finds. At its opening a sheet asks every source once for its game's title (bounded, never
// during a game, kept while Steam runs) and the tile is completed by the search's own chain — the Catalogue's versions and
// sizes, a console's version (PS5), Steam's offer — so that Elden Ring opened from « À la une » says what « Rechercher » says.
const sheetSearch = makeSheetSearch<StoreItem>({ playing, told: told.of });
/** The items of every searchable source for a title (sheetSearch.ts: asked once, again after a late source). */
const sheetKey = (q: string) => `${lang}\n${q.toLowerCase()}`;
const sheetFind = (s: StoreSource) => (w: string) => bounded(() => s.search!(w, { limit: 24, lang: lang as any }), SHEET_SEARCH_MS)
  .then((r) => (Array.isArray(r) ? r.slice(0, MAX_ITEMS).map((x) => cleanItem(x, s.id)).filter((x): x is StoreItem => !!x) : null));
const itemsFor = (q: string, all: StoreSource[], said: () => void): StoreItem[] | null => sheetSearch(sheetKey(q), q,
  all.filter((s) => typeof s.search === 'function').map((s) => ({ id: s.id, ask: sheetFind(s) })), said);
/** The console versions of a PC game that go by another name, once its title found none of its number (sheetSearch.byWork): asked
 *  after the other sources, whose answer is often what tells the number (a game opened from Steam's own shelf). */
const versionSearch = makeSheetSearch<StoreItem>({ playing, told: told.of });
const versionsFor = (q: string, all: StoreSource[], igdb: readonly string[], said: () => void): StoreItem[] => {
  const s = all.find((x) => x.id === 'romdeck' && typeof x.search === 'function');
  if (!s || !igdb.length || !sheetSearch.current(sheetKey(q), s.id)) return [];
  return versionSearch(`${sheetKey(q)}\n${igdb.join()}`, q, [{ id: s.id, ask: (w) => byWork(sheetFind(s), w, igdb) }], said) || [];
};
/** A sheet's search waits longer than the page's (a catalogue asked cold answers in 5 s): it never holds the sheet. */
const SHEET_SEARCH_MS = 8000;

// What the sheet hears: Steam's facts of a batch, the sheet's own facts, a source's details
const sheetTold = new Set<() => void>();
const tellSheet = () => sheetTold.forEach((f) => { try { f(); } catch { /* a sheet gone */ } });
const listenSheet = (f: () => void) => { sheetTold.add(f); const off = steamDetails.listen(f), off2 = steamStoreFacts.listen(f), off3 = onJobs(f); return () => { sheetTold.delete(f); off(); off2(); off3(); }; };

/** The sheet of a tile, with what only the sheet adds: Steam's offer when Steam says the game is owned or gives a price,
 *  the Steam id of a game of the stores (its exact title on Steam: § 2.6), the facts asked once at its opening. */
function SheetOf({ t, all, prefer, onClose, onOffer, onOptions, focusOffer, onMore, onAll, doors, note }: { note: (Note & { where: 'sheet' | 'more' }) | null; t: Merged; all: StoreSource[]; prefer: Prefer; onClose: () => void; onOffer: (o: Offer) => void;
  onOptions: () => void; focusOffer?: string; onMore: (t: Merged) => void; onAll: () => void; doors?: Doors }) {
  const [, redraw] = useState(0);
  useEffect(() => listenSheet(() => redraw((n) => n + 1)), []);
  // one sheet whatever the door: the tile completed by every source's offers for its title
  t = acts.complete(t);
  // a game of the stores only: its Steam id, by its exact title (asked once, kept for the session in memory only)
  const storesOnly = family(t.platform) === 'pc' && !t.steam && t.offers.length > 0 && t.offers.every((o) => o.item.source === 'skullkey' || o.item.source === 'library');
  const said = storesOnly ? steamIdOf(t.title, t.year, tellSheet) : undefined;
  const found = said && sameYears(t.year, steamDetails.get(said)) ? said : undefined;
  let tile: Merged = found ? { ...t, steam: found } : t;
  const id = tile.steam;
  // a console game whose PC version is the same work (linkWorks: an IGDB id shared, the same edition, the years within 2):
  // Steam's words and pictures of that work (its description, genres, date, studio, screenshots, logo) — never its price,
  // its reviews, how it runs on PC nor its controller
  const pcTwin = family(tile.platform) !== 'pc' ? tile.linked?.find((l) => family(l.platform) === 'pc' && l.steam)?.steam : undefined;
  // …else the same work on another console (consoleTwins: an IGDB id shared): its PC twin's Steam words, and the words and
  // pictures its own source told of it where this one told nothing (24/12/2026: Secret of Mana's sheet had three lines)
  const twins = family(tile.platform) !== 'pc' && !pcTwin ? consoleTwins(tile, tiles.values()) : [];
  useEffect(() => { if (family(tile.platform) !== 'pc' && !pcTwin && !twins.length) lookForTwins(tile, all, tellSheet); }, [tile.key]);
  const twin = pcTwin ?? twins.flatMap((k) => k.linked || []).find((l) => family(l.platform) === 'pc' && l.steam)?.steam;
  const twinItems = twins.flatMap((k) => k.offers).map((o) => o.item).filter((i) => i.source !== 'library' && i.source !== 'steam');
  useEffect(() => { if (id) { acts.want([id]); steamStoreFacts.want([id]); } else if (twin) { acts.want([twin]); steamStoreFacts.want([twin]); } }, [id, twin]);
  tile = offered(tile);
  const items = [...tile.offers, ...(tile.linked || []).flatMap((l) => l.offers)].map((o) => o.item).filter((i) => i.source !== 'library' && i.source !== 'steam');
  // the add-ons found with the game: their own facts of Steam (their price), asked with the sheet
  const addonIds = (tile.addons || []).map((a) => a.steam).filter((x): x is number => !!x);
  useEffect(() => { if (addonIds.length) acts.want(addonIds); }, [addonIds.join(',')]);
  const told = (): Told => ({ steam: id ? withStoreFacts(steamDetails.get(id), id) : workFacts(twin ? withStoreFacts(steamDetails.get(twin), twin) : undefined), extra: id ? sheetExtra(id, tellSheet) : twin ? ((x) => (x ? { ...(x.about ? { about: x.about } : {}), ...(x.about_en ? { about_en: x.about_en } : {}) } : undefined))(sheetExtra(twin, tellSheet)) : undefined,
    sources: withTwinFacts(sourceDetails(all, [...items, ...twinItems], tellSheet), items, twinItems),
    steamOf: (x: number) => steamDetails.get(x), born: bornOn(tile, itemsFor(sheetQuery(t.title), all, tellSheet) || []) });
  // more games to look at, among those known already (nothing asked): those of its console, those that share its genres
  const [more, setMore] = useState(() => moreLike(tile, onAll));
  // a tile without picture shows its series: the games its sheet's own search found count as soon as they come
  const kin = !hasPicture(t) ? kinOf(t, all) : 0;
  useEffect(() => { if (kin) setMore(moreLike(tile, onAll)); }, [kin]);
  // …without a game hidden from that very row
  const hides = hidesOf(prefs()), were = useRef(hides);
  useEffect(() => { if (were.current !== hides) { were.current = hides; setMore(moreLike(tile, onAll)); } }, [hides]);
  const shop = all.find((x) => x.id === 'steam');
  const onY = id && shop ? () => { void shop.open({ source: 'steam', id: String(id), title: tile.title, platform: 'pc', state: steamState(id) }); } : undefined;
  const eye = watched(prefs().watch, tile) ? [tr('Dans votre liste À suivre', 'On your Watching list'), ...newsNow(tile).map((n) => newsWords(n, french))] : [];
  return <DiscoverSheet t={tile} eye={eye} note={note} told={told} yours={yoursOf(tile)} prefer={prefer} prices={acts.prices()} locale={locale} look={lookOf} listen={listenSheet} more={more} onMore={onMore} doors={doors}
    onClose={onClose} onOffer={onOffer} onY={tile.offers.some((o) => o.item.source === 'steam' && o.item.state === 'available') ? undefined : onY} onOptions={onOptions} focusOffer={focusOffer} />;
}

/** How many games the search of a sheet found beside its own, once they stand among the tiles known (`sheetKin`, by the page). */
const kinOf = (t: Merged, all: StoreSource[]): number => { const items = itemsFor(sheetQuery(t.title), all, tellSheet) || []; const n = `${t.key}\n${items.length}`; if (items.length && n !== kinSaid) { kinSaid = n; sheetKin(items); } return items.length; };
let kinSaid = '';
/** The tiles of a sheet's search, made by the page's own chain (its console's index, the choices) and remembered. */
let sheetKin = (_items: StoreItem[]): void => undefined;
/** The games of the series a tile without any picture belongs to, by its name (« Elden Ring (Seamless Co-op Edition) » → ELDEN RING,
 *  Nightreign; « RESIDENT EVIL 1 » → Resident Evil…), pictured ones only, seven at most: what a sheet nearly empty has to show. */
export function sameSeries(t: Merged, known: Iterable<Merged>): Merged[] {
  const p = prefs(), shown = (m: Merged) => hasPicture(m) && !hiddenIn(m, hidesOf(p)) && !placeOff(m, p.discoverOff) && forPlayer([m], p.adult).length > 0;
  const near = [...known].filter((m) => m.key !== t.key && !m.key.startsWith('lib:') && shown(m));
  const addons = [...near.filter(addOnTile), ...near.flatMap((m) => m.addons || []).filter(shown)], list = near.filter((m) => !addOnTile(m));
  const words = workOf(sheetQuery(t.title)).split(' ');
  for (let n = words.length; n >= Math.min(2, words.length); n--) {
    const base = words.slice(0, n).join(' '), out = base.length < 4 ? [] : list.filter((m) => ` ${workOf(m.title)} `.includes(` ${base} `));
    // one tile a name: the PC game first, its console versions are on its own sheet
    const once = new Set<string>();
    // too few games: the add-ons of the series keep them company (Shadow of the Erdtree beside NIGHTREIGN)
    const one = (m: Merged) => { const w = workOf(m.title); return !once.has(w) && !!once.add(w); };
    const games = out.sort((a, b) => Number(isPc(b)) - Number(isPc(a))).filter(one).slice(0, 7);
    if (games.length) return games.length < LEAST ? [...games, ...addons.filter((m) => ` ${workOf(m.title)} `.includes(` ${base} `) && one(m)).slice(0, LEAST - games.length)] : games;
  }
  return [];
}

/** Under a sheet: « Aussi sur Super Nintendo » (the games of its console), « Dans le même genre » (a PC game: the same genres), the
 *  pictured ones first, seven at most — from what the page knows, never an ask; none under four. */
export function moreLike(t: Merged, all: () => void, known: Iterable<Merged> = tiles.values()): { title: string; list: Merged[]; all?: () => void } | undefined {
  if (!hasPicture(t)) { const list = sameSeries(t, known); if (list.length) return { title: tr('Dans la même série', 'From the same series'), list }; }
  const fam = family(t.platform), out: { m: Merged; n: number }[] = [], seen = new Set([t.key, ...(t.linked || []).map((l) => l.key)]), name = workOf(t.title);
  const genres = (m: Merged) => new Set((factsOfTile(m)?.genres || m.offers.flatMap((o) => o.item.genres || [])).map((g) => g.toLowerCase()));
  const own = genres(t), off = prefs();
  for (const m of known) {
    if (seen.has(m.key) || m.key.startsWith('lib:') || family(m.platform) !== fam || !hasPicture(m) || workOf(m.title) === name || addOnTile(m) || hiddenIn(m, hidesOf(off)) || placeOff(m, off.discoverOff) || !forPlayer([m], off.adult).length) continue;
    seen.add(m.key);
    const n = fam === 'pc' ? [...genres(m)].filter((g) => own.has(g)).length : 1;
    if (n) out.push({ m, n });
  }
  const list = out.map((x, i) => ({ ...x, i })).sort((a, b) => b.n - a.n || a.i - b.i).slice(0, fam === 'pc' ? 7 : 6).map((x) => x.m);
  if (list.length < LEAST) return undefined;
  return fam === 'pc' ? { title: tr('Dans le même genre', 'More like this'), list } : { title: tr(`Aussi sur ${consoleName(fam)}`, `Also on ${consoleName(fam)}`), list, all };
}
/** A shelf of fewer games is not one: it goes with others, or stays out (« Ce soir » excepted). */
export const LEAST = 4;

/** The facts of the sheet's own items completed by those of the same work on another console (`twins`' items): its words and
 *  pictures only — description, genres, studio, publisher, screenshots, logo — where the item's own source said nothing;
 *  never its date, price, rating, players, how it runs nor its versions (those are that machine's). The twins' own entries
 *  stay out of the result (the sheet lists only its own offers). */
export function withTwinFacts(told: Record<string, SourceDetails | undefined>, own: Pick<StoreItem, 'source' | 'id'>[], twins: Pick<StoreItem, 'source' | 'id'>[]): Record<string, SourceDetails | undefined> {
  const key = (i: Pick<StoreItem, 'source' | 'id'>) => `${i.source}:${i.id}`;
  const lent: Partial<SourceDetails> = {};
  for (const i of twins) {
    const d = told[key(i)];
    if (!d) continue;
    for (const f of ['about', 'genres', 'developer', 'publisher', 'shots', 'logo'] as const) {
      // words only in the sheet's language (a description, genres): never English on a French sheet
      if ((f === 'about' || f === 'genres') && d.lang !== lang) continue;
      if (lent[f] === undefined && d[f] !== undefined && (!Array.isArray(d[f]) || (d[f] as unknown[]).length)) (lent as any)[f] = d[f];
    }
  }
  const out: Record<string, SourceDetails | undefined> = {};
  for (const i of own) {
    const d = told[key(i)];
    if (!Object.keys(lent).length) { out[key(i)] = d; continue; }
    const base: SourceDetails = d || { id: i.id, lang: lang as SourceDetails['lang'] };
    const merged: any = { ...base };
    for (const [f, v] of Object.entries(lent)) if (merged[f] === undefined || (Array.isArray(merged[f]) && !merged[f].length)) merged[f] = v;
    out[key(i)] = merged;
  }
  return out;
}

// A console game whose work is not known on another console yet: ROMDeck asked once for its title (bounded, never during a
// game, once per tile while Steam runs); the tiles found go into the memory of tiles (remember) and the sheet is told.
const twinsAsked = new Set<string>();
function lookForTwins(t: Merged, all: StoreSource[], said: () => void) {
  if (twinsAsked.has(t.key) || !t.igdb?.length || playing()) return;
  twinsAsked.add(t.key);
  const rom = all.find((s) => s.id === 'romdeck' && typeof s.search === 'function');
  if (!rom) return;
  void bounded(() => rom.search!(t.title, { limit: 20, lang: lang as any }), SEARCH_PATIENCE_MS).then((got) => {
    if (!Array.isArray(got)) return;
    const items = got.slice(0, MAX_ITEMS).map((x) => cleanItem(x, rom.id)).filter((x): x is StoreItem => !!x);
    const found = consoleTwins(t, merge(items, all));
    if (!found.length) return;
    remember(found);
    said();
  });
}

/** What Steam says of a work that holds for its console version too: its words and pictures, never its price, reviews,
 *  platforms, controller, age nor languages (those are the PC version's). */
export function workFacts(d: Details | undefined): Details | undefined {
  if (!d) return undefined;
  const { lang, about, about_en, genres, released, developer, publisher, developers, publishers, shots, logo, modes, onSteam, store } = d;
  const out: Details = { ...(lang ? { lang } : {}), ...(about ? { about } : {}), ...(about_en ? { about_en } : {}), ...(genres ? { genres } : {}), ...(released && !released.soon ? { released: { ...(released.date ? { date: released.date } : {}), ...(released.year ? { year: released.year } : {}) } } : {}),
    ...(developer ? { developer } : {}), ...(publisher ? { publisher } : {}), ...(developers ? { developers } : {}), ...(publishers ? { publishers } : {}),
    ...(shots ? { shots } : {}), ...(logo ? { logo } : {}), ...(modes ? { modes } : {}), ...(onSteam ? { onSteam } : {}), ...(store ? { store: { ...(store.genres ? { genres: store.genres } : {}) } } : {}) };
  return Object.keys(out).length ? out : undefined;
}

/** What each place of Options › « Lieux montrés » holds; a source not named here says its own place. */
const PLACES: Record<string, { label: [string, string]; about: [string, string] }> = {
  steam: { label: ['Magasin Steam', 'Steam Store'], about: ['Nouveautés et promotions. Vos jeux Steam restent dans Possédés.', 'New releases and deals. Your Steam games stay in Owned.'] },
  gamedeck: { label: ['Catalogue', 'Catalog'], about: ['Les jeux à installer depuis vos sources.', 'Games to install from your sources.'] },
  romdeck: { label: ['Consoles', 'Consoles'], about: ['Les jeux de console, à jouer avec un émulateur.', 'Console games, played with an emulator.'] },
  skullkey: { label: ['Boutiques', 'Stores'], about: ['Vos jeux possédés sur Epic, GOG et Amazon.', 'Your games owned on Epic, GOG and Amazon.'] },
  freeloader: { label: ['Jeux offerts', 'Free games'], about: ['Les jeux offerts en ce moment dans les autres boutiques.', 'The games free right now in other stores.'] },
};
/** The hidden games Options lists; past them, one line says how many more there are. */
const HIDDEN_ROWS = 60;
const appName = (id: number): string => { try { const n = String(appStore?.GetAppOverviewByAppID?.(id)?.display_name || '').trim(); if (n) return n; } catch { /* not known */ } return tr('Jeu absent de la bibliothèque', 'Game not in the library'); };

/** Options: the places shown, what the page says and holds, the source offered first, the hidden games, where Découvrir is found. The
 *  panel of the Quick Access menu has the same choices. A list of choices, the one in place marked (never a switch for a choice). */
export function OptionsView({ sources: list, again }: { sources: StoreSource[]; again: () => void }) {
  const [p, setP] = useState(prefs());
  const [, redraw] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const steamAt = featured.at('steam' + lang);
  useEffect(() => { const f = () => setP(prefs()); window.addEventListener(PREFS_CHANGED, f); return () => window.removeEventListener(PREFS_CHANGED, f); }, []);
  const has = (id: string) => id === 'auto' || list.some((s) => s.id === id) || (id === 'steam' && !p.discoverOff.includes('steam'));
  const choose = (id: Prefer) => setP(savePrefs({ discoverPrefer: id }));
  // (a source turned off or gone is preferred to nothing: the order is the automatic one, and says so)
  const chosen: Prefer = has(p.discoverPrefer) ? p.discoverPrefer : 'auto';
  const there = places(), away = hiddenLines(p, appName);
  /** The focus once line `n` of the hidden games went: the one that took its place, the last one, else the line after the section. */
  const after = (n: number) => giveFocus(() => { const rows = [...(box.current?.querySelectorAll('[data-nd-away]') || [])] as HTMLElement[]; return rows[Math.min(n, rows.length - 1)] || box.current?.querySelector('[data-nd-access]') as HTMLElement | null; }, [60, 200, 400]);
  const back = (l: HiddenLine, n: number) => { setP(savePrefs(showLine(prefs(), l))); after(n); };
  const backAll = () => void confirmDestructive({ title: tr(`Réafficher les ${away.length} jeux masqués ?`, `Show the ${away.length} hidden games again?`),
    loss: [away.some((l) => l.home.length) ? tr('Ils reviennent sur l’accueil et dans Découvrir.', 'They come back on Home and in Discover.') : tr('Ils reviennent dans Découvrir.', 'They come back in Discover.')],
    confirm: tr('Tout réafficher', 'Show all again') }, dialogLook(PLACE.discover)).then((yes) => { if (yes) { setP(savePrefs({ hidden: [], hiddenStore: [] })); after(0); } });
  // the first line brings the page's title back with it
  const top = (e: any) => { const col = (e?.currentTarget as HTMLElement | null)?.closest?.('[data-cx-main]'); if (col?.scrollTop) col.scrollTo({ top: 0, behavior: 'smooth' }); };
  return <div ref={box} data-nd-options="" style={{ display: 'flex', flexDirection: 'column', maxWidth: 960 }}>
    <h1 style={{ margin: 0, fontSize: cxFont('h1'), fontWeight: 600, lineHeight: 1.15, color: cx.text }}>{tr('Options du magasin', 'Store options')}</h1>
    {there.length ? <CxSection title={tr('Lieux montrés', 'Places shown')} style={{ marginTop: cxSpace('xl') }}>
      {there.map((x, n) => { const w = PLACES[x.id]; return <CxSwitchRow key={x.id} label={w ? tr(...w.label) : french ? x.place.fr : x.place.en} description={w ? tr(...w.about) : undefined} on={x.on}
        onChange={(v) => setP(savePrefs(placeChoice(x.id, v)))} props={{ 'data-nd-place': x.id, ...(n ? {} : { onGamepadFocus: top }) }} />; })}
    </CxSection> : null}
    <CxSection title={tr('Contenu', 'Content')}>
      <CxSwitchRow label={tr('Prix et promotions', 'Prices and deals')} description={tr('Les prix du Magasin Steam et la rangée « En promotion ».', 'The Steam Store’s prices and the “On sale” row.')}
        on={p.discoverPrices} onChange={(v) => setP(savePrefs({ discoverPrices: v }))} props={{ 'data-nd-prices': '' }} />
      <CxSwitchRow label={tr('Montrer les jeux pour adultes', 'Show adult games')} description={tr('Les jeux que Steam ou leur source marquent pour adultes apparaissent aussi.', 'The games Steam or their source mark as adult show too.')}
        on={p.adult} onChange={(v) => setP(savePrefs({ adult: v }))} />
    </CxSection>
    <CxSection title={tr('Source préférée', 'Preferred source')}>
      <div style={{ fontSize: cxFont('meta'), color: cx.dim, marginTop: `calc(-1 * ${cxSpace('s')})`, maxWidth: cx.measure }}>
        {tr('Proposée d’abord quand un jeu est disponible à plusieurs endroits.', 'Offered first when a game is available in several places.')}</div>
      {/* the choice in place: its mark (cxOn) and its check, as every list of choices of the console (charter § 3) */}
      {preferChoices(french).filter((c) => has(c.id)).map((c) => <CxRow key={c.id} label={c.label} description={c.description}
        onActivate={() => choose(c.id)} legend={{ ok: tr('Choisir', 'Choose') }} props={chosen === c.id ? { 'data-nd-chosen': '' } : undefined}
        style={chosen === c.id ? { ...cxOn } : undefined}>{chosen === c.id ? <FaCheck aria-hidden="true" data-nd-check="" style={{ display: 'block', fontSize: cxFont('body') }} /> : null}</CxRow>)}
    </CxSection>
    <CxSection title={tr('Jeux masqués', 'Hidden games')}>
      {!away.length ? <div data-nd-none="" style={{ fontSize: cxFont('body'), color: cx.dim, maxWidth: cx.measure }}>{tr('Aucun jeu masqué. ≡ sur un jeu, puis « Masquer ce jeu », le retire de Découvrir.', 'No hidden game. ≡ on a game, then “Hide this game”, takes it out of Discover.')}</div> : null}
      {away.slice(0, HIDDEN_ROWS).map((l, n) => <CxRow key={l.id} label={l.title} description={l.home.length ? tr('Masqué de l’accueil et de Découvrir', 'Hidden from Home and Discover') : tr('Masqué de Découvrir', 'Hidden from Discover')}
        onActivate={() => back(l, n)} legend={{ ok: tr('Réafficher', 'Show again') }} props={{ 'data-nd-away': l.id }}><span aria-hidden="true" style={{ fontSize: cxFont('meta'), opacity: 0.74 }}>{tr('Réafficher', 'Show again')}</span></CxRow>)}
      {away.length > HIDDEN_ROWS ? <div style={{ fontSize: cxFont('meta'), color: cx.dim }}>{tr(`Et ${away.length - HIDDEN_ROWS} autres`, `And ${away.length - HIDDEN_ROWS} more`)}</div> : null}
      {away.length > 1 ? <div style={{ display: 'flex', marginTop: cxSpace('s') }}><CxButton data-nd-back-all="" onClick={backAll} legend={{ ok: tr('Tout réafficher', 'Show all again') }}>{tr('Tout réafficher', 'Show all again')}</CxButton></div> : null}
    </CxSection>
    <CxSection title={tr('Accès', 'Access')}>
      <CxSwitchRow label={tr('Dans le menu Steam', 'In the Steam menu')} description={tr('« Découvrir » figure dans le menu du bouton Steam, avec la Bibliothèque et le Catalogue.', '“Discover” is in the Steam button’s menu, with the Library and the Catalog.')}
        on={p.steamMenu} onChange={(v) => setP(savePrefs({ steamMenu: v }))} props={{ 'data-nd-access': '' }} />
    </CxSection>
    {/* what the page reads, said plainly: the store's country, how fresh Steam's shelves are; the sources asked again */}
    <CxSection title={tr('Détails techniques', 'Technical details')}>
      <div data-nd-tech="" style={{ display: 'flex', flexDirection: 'column', gap: cxSpace('xs'), fontSize: cxFont('meta'), lineHeight: 1.5, color: cx.dim, maxWidth: cx.measure }}>
        <div>{techCountry(country(), french, cxFrenchSpaces)}</div>
        {steamAt > 0 && <div>{freshWords(steamAt, Date.now(), french, cxFrenchSpaces)}</div>}
      </div>
      <div style={{ display: 'flex', marginTop: cxSpace('m') }}>
        <CxButton onClick={() => { again(); redraw((n) => n + 1); }} legend={{ ok: tr('Actualiser', 'Refresh') }}>{tr('Actualiser les magasins', 'Refresh the stores')}</CxButton>
      </div>
    </CxSection>
  </div>;
}

export function DiscoverPage() {
  const storeLook = usePlaceLook(PLACE.discover);
  const page = useRef<HTMLDivElement>(null);
  const [, redraw] = useState(0);
  const [told4, setTold4] = useState(0);   // the sources' facts came (the sizes under the covers)
  // (never opened again on « Options »: on the rubric open before it — unless they were asked for, openDiscoverOptions)
  const [rubric, setRubric] = useState<Rubric>(() => (entry.options ? ((kept.rubric !== 'options' && (kept.before = kept.rubric)), 'options') : kept.rubric === 'options' ? (kept.before !== 'options' && (kept.before === 'list' ? kept.list?.from : kept.before)) || 'featured' : kept.rubric));
  useState(() => { entry.tile = kept.tile; return 0; });   // the tile left, given the focus back at the mount only
  // the sheet kept for the way back (an offer chosen on it, 30 minutes) or opened from the home's row; its line given the
  // focus back once
  const [sheet, setSheet] = useState<Merged | null>(() => (kept.sheet && (kept.fromHome || keepsSheet(Date.now(), returnTo.at)) ? tiles.get(kept.sheet) || null : null));
  const m = useStoreMeasure(page, sheet ? 's' : 'p');
  const under = useRef<Merged[]>([]);   // the sheets a sheet was opened from (« Dans le même genre »)
  const { list, fresh, news, again } = useStores(true, !!sheet || rubric === 'search' || rubric === 'list', () => redraw((n) => n + 1), askRowsAgain);
  const [gaming, setGaming] = useState(playing);
  // the shelves still to come: when the next one may, and when it must (makeArrivals); a game's end starts the wait again
  const [arrivals] = useState(makeArrivals);
  useEffect(() => { setGaming(playing()); return onGameActivity((g) => { arrivals.press(); setGaming(g); }); }, []);
  const [focusOffer, setFocusOffer] = useState(() => { const o = sheet && returnTo.sheet === sheet.key ? returnTo.offer : ''; returnTo.at = 0; returnTo.offer = ''; returnTo.sheet = ''; return o; });
  const [q, setQ] = useState(kept.q);
  const typed = useRef(kept.q);   // the field's words now (Steam's virtual keyboard calls an Enter of the moment it opened)
  const found = searched.get();
  const all = useMemo(() => [...list, LIBRARY], [list]);
  const [cold, setCold] = useState(true);
  // after 8 s without any source, the page says it is offline (counted again when the sources are asked again: `tried`)
  const [tried, setTried] = useState(0);
  useEffect(() => { if (gaming) return undefined; setCold(true); const t = setTimeout(() => setCold(false), 8000); return () => clearTimeout(t); }, [gaming, tried]);
  // the tiles found without a picture long ago get another chance, before the first shelf is computed
  useState(() => { forgetBroken(); return 0; });
  // What the console has installed under another name than its source's, read once the page opens, then when a source speaks
  // (once a minute at most) or an install of the Catalogue comes or goes
  const installing = jobsKey(), wasInstalling = useRef(installing);
  useEffect(() => {
    const moved = wasInstalling.current !== installing;
    wasInstalling.current = installing;
    void refreshHere(() => redraw((n) => n + 1), moved && !playing());
  }, [news]);
  const doc = () => page.current?.ownerDocument || (typeof document !== 'undefined' ? document : null);
  // a game may stand on two shelves of a page: the one of the row left, else the first
  const tileEl = (key: string) => (key ? (doc()?.querySelector(`[data-nd-shelf="${nav.row}"] [data-nd-tile="${key}"]`) || doc()?.querySelector(`[data-nd-tile="${key}"]`)) as HTMLElement | null : null);
  // The shelves mount one per frame after the first two (0.39.0: a pair per frame, with the tiles of the shelves above,
  // made frames of 60 to 80 ms after LB / RB with the theme; LB/RB and B from a sheet never draw a whole page in one task):
  // the shelf of the tile the focus goes back to is always in the first frame
  const [rowsShown, setRowsShown] = useState(2);
  const rowsTotal = useRef(0);
  // the shelves the screen shows and one more, frame by frame; those below it at the page's rest, one per moment of rest, never
  // sooner than 700 ms after the last LB / RB (rowsStep) — a second later they come all the same, one by one, on a page that
  // something animates without end (25/12/2026: no shelf after the third ever came); the shelf under the focus and the one
  // below it are always there (cap, acts.reach): ▼ always finds the next one
  useEffect(() => {
    if (sheet) return undefined;
    const step = rowsStep(rowsShown, rowsTotal.current);
    if (step !== 'idle') arrivals.whole();
    if (step === 'none') return undefined;
    if (step === 'frame') { const f = requestAnimationFrame(() => setRowsShown((n) => n + 1)); return () => cancelAnimationFrame(f); }
    return warmRubrics(['row'], () => { arrivals.came(); setRowsShown((n) => n + 1); }, { playing, activity: onGameActivity, shelf: true, gap: GAP,
      ...arrivals.next(), ...restOf(page.current?.ownerDocument?.defaultView || (typeof window !== 'undefined' ? window : undefined)) });
  });
  acts.reach = (row) => { if (row + 2 > FIRST_ROWS) setRowsShown((n) => Math.max(n, row + 2)); };   // the first ones come by themselves, a frame each
  const cap = <X,>(l: X[], base = 0): X[] => { rowsTotal.current = Math.max(rowsTotal.current, l.length + base); return l.slice(0, Math.max(rowsShown - base, nav.row + 1 - base, 1)); };
  // a rubric opened (LB / RB, the rail): its first shelf in the first frame, the next ones two by two (0.39.0)
  // the rail tells the same press twice (LB / RB, then the focus that follows it): the shelves already drawn stay
  const pick = (r: Rubric) => {
    if (r === kept.rubric) { setRubric(r); return; }
    if (r === 'options') kept.before = kept.rubric; else fromSheet.current = null;
    arrivals.press(); kept.rubric = r; kept.tile = ''; entry.tile = ''; stage.reset(); rowsTotal.current = 0; setRowsShown(1); setRubric(r);
  };
  // LB / RB pressed on a game (or the field, a line of Options) open the rubric with the focus in it, never on the rail: the game
  // left there, else the first one; Rechercher's field; Options' choice in place. Pressed on the rail, the focus stays there.
  const inContent = () => { try { const a = page.current?.querySelector('.gpfocus') || page.current?.ownerDocument?.activeElement; return !!a?.closest?.('[data-cx-main]') && !!page.current?.contains(a); } catch { return false; } };
  const into = (r: Rubric) => {
    if (r === 'search') { giveFocus(tillNextPress(fieldEl)); return; }
    if (r === 'options') { giveFocus(tillNextPress(optionsEntry)); return; }
    giveFocus(tillNextPress(() => {
      const box = page.current?.querySelector(`[data-nd-rubric="${r}"]`);
      if (!box) return null;
      const left = kept.tiles[r];
      const all = [...box.querySelectorAll('[data-nd-tile]')] as HTMLElement[];
      return all.find((e) => e.getAttribute('data-nd-tile') === left) || all[0] || cellEl(box);
    }), [0, 60, 200, 400, 800]);
  };
  /** The cell left in « Genres », else its first one. */
  const cellEl = (box: Element | null | undefined): HTMLElement | null => { const all = [...(box?.querySelectorAll('[data-nd-genre]') || [])] as HTMLElement[]; return all.find((e) => e.getAttribute('data-nd-genre') === kept.genre) || all[0] || null; };
  const onPick = (id: string) => { const content = inContent(); pick(id as Rubric); if (content) into(id as Rubric); };
  const prefer: Prefer = prefs().discoverPrefer;
  const openSheet = (t: Merged) => { fromEyes.current = onEyes(); beside.at = besideOf(tileEl(t.key)); kept.tile = t.key; kept.sheet = t.key; kept.fromHome = false; under.current = []; setFocusOffer(''); setSheet(t); };
  // the main offer's verb, straight away: its source's own question or page (the scene and the legend said it before the press)
  const go = (t: Merged) => { kept.tile = t.key; const now = offered(tiles.get(t.key) || t); void act(now.offers[0], all, now); };
  // Options open on their first line, under their title (never on the line Steam's focus left last)
  const optionsEntry = () => page.current?.querySelector('[data-nd-options] [data-cx-row]') as HTMLElement | null;
  const toOptions = () => goOptions();
  /** `from`: what had the focus on a sheet when its menu opened (the menu has it by then). */
  const goOptions = (from?: HTMLElement | null) => {
    if (sheet) {
      // the sheet, the sheets under it, the tile it was opened from and the cell in focus: kept for B
      const a = from || page.current?.querySelector('[data-cx-sheet] .gpfocus') || page.current?.ownerDocument?.activeElement;
      const cell = a?.closest?.('[data-cx-offer]')?.getAttribute('data-cx-offer') || '';
      const was = { key: sheet.key, under: [...under.current], tile: kept.tile, home: kept.fromHome, rubric: kept.rubric, cell };
      kept.sheet = ''; setSheet(null); pick('options'); fromSheet.current = was;
    } else {
      const list = kept.rubric === 'list', tile = kept.tile;
      pick('options');
      if (list) fromSheet.current = { key: '', under: [], tile, home: false, rubric: 'list', cell: '' };
    }
    giveFocus(optionsEntry);
  };
  const fromSheet = useRef<{ key: string; under: Merged[]; tile: string; home: boolean; rubric: Rubric; cell: string } | null>(null);
  /** B in Options opened from a sheet: the same sheet again, on the same cell, over the rubric it was opened from. */
  const backToSheet = (): boolean => {
    const f = fromSheet.current, t = f ? tiles.get(f.key) : undefined;
    fromSheet.current = null;
    // …opened from a category's page: that page again, on the same tile
    if (f && !f.key) { pick(f.rubric); kept.tile = f.tile; giveFocus(tillNextPress(() => tileEl(f.tile) || (page.current?.querySelector('[data-nd-rubric="list"] [data-nd-tile]') as HTMLElement | null))); return true; }
    if (!f || !t) return false;
    pick(f.rubric);
    under.current = f.under; kept.sheet = f.key; kept.tile = f.tile; kept.fromHome = f.home;
    setFocusOffer(f.cell);
    setSheet(t);
    return true;
  };
  /** « Tout voir » on a shelf: its category's page, the focus on its first game. */
  acts.all = (id, row) => {
    const from = kept.rubric;
    kept.list = { from, id, row };
    pick('list');
    delete kept.tiles.list; setTurned({ q: '', page: 0 });
    // (a genre Steam has not answered yet: its first game takes the focus when it comes, unless something was pressed)
    arriving.current = true; pressed.current = false;
    giveFocus(tillNextPress(() => page.current?.querySelector('[data-nd-rubric="list"] [data-nd-tile]') as HTMLElement | null), [0, 60, 200, 400, 800]);
  };
  /** B on a category's page: the shelf it was opened from, the focus on its « Tout voir ». */
  const closeList = () => {
    const l = kept.list;
    pick(l?.from || 'featured');
    if (!l) return;
    nav.last = 'tile'; nav.row = l.row; kept.all = l.id;
    const box = () => page.current?.querySelector(`[data-nd-rubric="${l.from}"]`);
    giveFocus(tillNextPress(() => ([...(box()?.querySelectorAll('[data-nd-all]') || [])].find((e) => e.getAttribute('data-nd-all') === l.id)
      || box()?.querySelector(`[data-nd-shelf="${l.row}"] [data-nd-tile]`) || null) as HTMLElement | null), [0, 60, 200, 400, 800]);
  };
  const fieldEl = () => page.current?.querySelector('[data-cx-search] input') as HTMLElement | null;
  const toSearch = () => { pick('search'); giveFocus(fieldEl); };
  // the shelves by name: one in two presses (never eleven ▼), the menu on the shelf the player is on, then the store's options
  const rowsMenu = (at?: EventTarget | null, t?: Merged) => {
    const names = jump.current;
    if (names.length < 3) { toOptions(); return; }
    const here = Math.max(0, Math.min(names.length - 1, nav.last === 'tile' ? nav.row : 0));
    const to = (n: number) => { acts.reach(n); giveFocus(tillNextPress(() => shelfTile(n, (at as HTMLElement | null) || null)), [60, 200, 400]); };
    showContextMenu(<Menu label={tr('Aller à une rangée', 'Go to a row')}>{names.map((name, n) => <MenuItem key={`${n}:${name}`} selected={n === here} onSelected={() => to(n)}>{name}</MenuItem>)}<MenuSeparator />
      {t ? watchItem(t, at) : null}{t ? <MenuItem onSelected={() => hideOne(t, (at as HTMLElement | null) || null)}>{tr('Masquer ce jeu', 'Hide this game')}</MenuItem> : null}
      <MenuItem onSelected={toOptions}>{tr('Options du magasin', 'Store options')}</MenuItem></Menu>, (at as any) || undefined);
  };
  // ≡ on a game, on a tile or its sheet: its own menu. « Consoles » keeps its consoles first; elsewhere « Aller à une rangée » opens them
  const gameMenu = (at?: EventTarget | null, t?: Merged) => {
    const over = !!sheet;
    if (!t || (!over && open === 'retro' && jump.current.length > 2)) { rowsMenu(at, t); return; }
    showContextMenu(<Menu label={acts.name(t)}>{watchItem(t, at)}<MenuItem onSelected={() => hideOne(t, (at as HTMLElement | null) || null)}>{tr('Masquer ce jeu', 'Hide this game')}</MenuItem><MenuSeparator />
      {!over && jump.current.length > 2 ? <MenuItem onSelected={() => setTimeout(() => rowsMenu(at), MENU_MS)}>{tr('Aller à une rangée', 'Go to a row')}</MenuItem> : null}
      <MenuItem onSelected={() => goOptions((at as HTMLElement | null) || null)}>{tr('Options du magasin', 'Store options')}</MenuItem></Menu>, (at as any) || undefined);
  };
  // « Masquer ce jeu »: it leaves every shelf at once, the page says where it can be had back, the focus goes to the game beside it (from
  // its sheet: the page it was opened from, or the sheet before it)
  // What the page says of the player's own press, for a few seconds: on the very line of the row (or of the bar, of the sheet) it is about,
  // in place of its count — it covers nothing
  const [note, setNote] = useState<(Note & { where: 'page' | 'sheet' | 'more' }) | null>(null);
  useEffect(() => { if (!note) return undefined; const id = setTimeout(() => setNote(null), NOTE_MS); return () => clearTimeout(id); }, [note]);
  const hideOne = (t: Merged, at: HTMLElement | null) => {
    const inRow = !!at?.closest('[data-nd-more]'), own = !!sheet && !inRow, next = own ? beside.at : besideOf(at?.closest('[data-nd-tile]') as HTMLElement | null || tileEl(t.key)), name = acts.name(t);
    // (completed by what its sheet's search found: its console's version is the same game)
    savePrefs({ hiddenStore: hideGame(prefs().hiddenStore, tiles.get(t.key) || t, name) });
    if (own && !under.current.length && kept.fromHome) {
      // (the home has no line of its own: said as « Masquer de l'accueil » is)
      sayHidden(name);
      closeSheet();
      return;
    }
    const gone = tr('Jeu masqué', 'Game hidden');
    setNote({ short: gone, text: `${gone} · ${tr('≡ › Options du magasin pour le réafficher', '≡ › Store options to show it again')}`, where: inRow ? 'more' : own && under.current.length ? 'sheet' : 'page' });
    if (own && under.current.length) { closeSheet(); return; }
    if (own) { kept.sheet = ''; returnTo.at = 0; rowsTotal.current = 0; setRowsShown((next?.row || 0) + 2); setSheet(null); }
    if (!inRow) { kept.tile = next?.keys[0] || ''; kept.tiles[kept.rubric] = kept.tile; }
    giveFocus(tillNextPress(() => {
      const box = page.current?.querySelector(inRow ? '[data-nd-more]' : '[data-nd-rubric]');
      if (!box) return inRow ? page.current?.querySelector('[data-cx-sheet-main]') as HTMLElement | null : null;
      const all = [...box.querySelectorAll('[data-nd-tile]')] as HTMLElement[];
      if (all.some((e) => e.getAttribute('data-nd-tile') === t.key)) return null;   // not drawn without it yet
      const row = inRow ? all : [...box.querySelectorAll(`[data-nd-shelf="${next?.row ?? 0}"] [data-nd-tile]`)] as HTMLElement[];
      const named = next?.keys.map((k) => row.find((e) => e.getAttribute('data-nd-tile') === k)).find(Boolean);
      return named || row[Math.min(next?.col || 0, row.length - 1)] || all[all.length - 1] || (inRow ? page.current?.querySelector('[data-cx-sheet-main]') : box.querySelector('[data-nd-empty] [data-cx-button], [data-nd-choice]')) as HTMLElement | null;
    }), [60, 200, 400, 800]);
  };
  /** The menu's line of « À suivre »: a game the player has already is not added; one of the list can always leave it. */
  const watchItem = (t: Merged, at?: EventTarget | null) => {
    const whole = tiles.get(t.key) || t, on = !!watched(prefs().watch, whole);
    if (!on && (mine(whole) || !canWatch(whole) || addOnTile(whole))) return null;
    return <MenuItem onSelected={() => watchOne(whole, (at as HTMLElement | null) || null, !on)}>{on ? tr('Retirer d’À suivre', 'Remove from Watching') : tr('Ajouter à À suivre', 'Add to Watching')}</MenuItem>;
  };
  const eyes = useRef(0), fromEyes = useRef(false);   // the games of « À suivre » on the page; whether the sheet was opened from them
  const onEyes = () => (open === 'list' ? kept.list?.id === WATCHING : jump.current[nav.row] === watchTitle());
  /** « Ajouter à À suivre », « Retirer d'À suivre »: the focus stays on the game, its shelf in its place though the row of the list came above
   *  it or went; on the game beside it when that very row loses it. */
  const watchOne = (t: Merged, at: HTMLElement | null, on: boolean) => {
    const was = prefs().watch, inRow = !!at?.closest('[data-nd-more]'), own = !!sheet && !inRow;
    const next = on ? addWatch(was, t, acts.name(t), knownNow(offered(t))) : removeWatch(was, t);
    const words = next === was ? (on ? tr(`La liste À suivre est pleine : ${WATCH_MOST} jeux`, `The Watching list is full: ${WATCH_MOST} games`) : '') : on ? tr('Ajouté à À suivre', 'Added to Watching') : tr('Retiré d’À suivre', 'Removed from Watching');
    // (its own sheet says « Dans votre liste À suivre » at once)
    setNote(!words || (own && on && next !== was) ? null : { text: words, short: words, where: own ? 'sheet' : inRow ? 'more' : 'page' });
    if (next === was) return;
    const there = !inRow && (own ? fromEyes.current : onEyes()), next1 = besideOf(at?.closest('[data-nd-tile]') as HTMLElement | null);
    // the head row of « À la une » comes with the first game, goes with the last one
    if (open === 'featured' && !there) { if (on && !eyes.current) nav.row++; else if (!on && eyes.current === 1) nav.row = Math.max(0, nav.row - 1); acts.reach(nav.row); }
    if (there && !on && eyes.current === 1 && open !== 'list') nav.row = Math.max(0, nav.row - 1);   // the row goes with its last game: the one above it
    savePrefs({ watch: next });
    if (own || inRow) return;
    if (there && !on) { leftEyes(t.key, next1); return; }
    giveFocus(tillNextPress(() => tileEl(t.key)), [0, 60, 200, 400]);
  };
  /** The focus once a game left the row (or the page) of « À suivre »: the game beside it, else the page's first one. */
  const leftEyes = (key: string, at: Beside | null) => {
    if (open === 'list' && eyes.current <= 1) { closeList(); return; }
    kept.tile = at?.keys[0] || ''; kept.tiles[kept.rubric] = kept.tile;
    const to = nav.row;
    giveFocus(tillNextPress(() => {
      const box = page.current?.querySelector('[data-nd-rubric]'), of = (n: number) => [...(box?.querySelectorAll(`[data-nd-shelf="${n}"] [data-nd-tile]`) || [])] as HTMLElement[];
      const row = of(to), named = at?.keys.map((k) => row.find((e) => e.getAttribute('data-nd-tile') === k)).find(Boolean);
      if (onEyes() && row.some((e) => e.getAttribute('data-nd-tile') === key)) return null;   // not drawn without it yet
      return named || row[Math.min(at?.col || 0, row.length - 1)] || of(0)[0] || box?.querySelector('[data-nd-tile], [data-nd-empty] [data-cx-button]') as HTMLElement | null;
    }), [60, 200, 400, 800]);
  };
  /** The tile of shelf `n` in the column of `from` (a tile): the nearest one, else its first. */
  const shelfTile = (n: number, from: HTMLElement | null): HTMLElement | null => {
    const tiles = [...(page.current?.querySelectorAll(`[data-nd-rubric] [data-nd-shelf="${n}"] [data-nd-tile]`) || [])] as HTMLElement[];
    if (!tiles.length) return null;
    const col = from?.closest('[data-nd-shelf]') ? [...from.closest('[data-nd-shelf]')!.querySelectorAll('[data-nd-tile],[data-nd-all]')].indexOf(from.closest('[data-nd-tile],[data-nd-all]') as Element) : 0;
    return tiles[Math.max(0, Math.min(tiles.length - 1, col))];
  };
  const jump = useRef<string[]>([]);
  const ahead = useRef<boolean | undefined>(undefined);   // « Genres »: whether « Parce que vous avez joué à… » stands before the genres
  // a category's page is no rubric: LB / RB do nothing in it (its legend holds one line: the page, the choices, B)
  const noBumpers = (e: any) => { const b = Number(e?.detail?.button); if (b === GamepadButton.BUMPER_LEFT || b === GamepadButton.BUMPER_RIGHT) { try { e.preventDefault?.(); e.stopPropagation?.(); } catch { /* a plain event */ } } };
  acts.sheet = openSheet; acts.go = go; acts.find = toSearch; acts.options = gameMenu;
  acts.menu = (t) => (t ? tr('Options du jeu', 'Game options') : jump.current.length > 2 ? tr('Aller à une rangée', 'Go to a row') : tr('Options du magasin', 'Store options'));
  // LT / RT on a game: the top shelf, the bottom one, in the same column (the search turns its pages with them)
  const LT = Number((GamepadButton as any)?.TRIGGER_LEFT ?? 7), RT = Number((GamepadButton as any)?.TRIGGER_RIGHT ?? 8);
  const ends = (e: any) => {
    const b = Number(e?.detail?.button);
    if ((b !== LT && b !== RT) || jump.current.length < 2) return;
    const a = (page.current?.querySelector('[data-cx-main] .gpfocus') || page.current?.ownerDocument?.activeElement) as HTMLElement | null, from = a?.closest?.('[data-nd-tile],[data-nd-all]') as HTMLElement | null;
    if (!from || !from.closest('[data-nd-shelf]')) return;
    try { e.preventDefault?.(); e.stopPropagation?.(); } catch { /* a plain event */ }
    if (e?.detail?.is_repeat) return;
    const n = b === LT ? 0 : jump.current.length - 1;
    acts.reach(n);
    giveFocus(tillNextPress(() => shelfTile(n, from)), [0, 60, 200, 400]);
  };
  // An offer chosen on the sheet: its source's page or question; the sheet and the line stay kept for the way back
  const onOffer = (o: Offer) => { returnTo.sheet = sheet?.key || ''; returnTo.offer = `${o.item.source}\n${o.item.id}`; returnTo.at = Date.now(); void act(o, all, sheet || undefined); };
  // what the games of a sheet's own row do: nothing on the page hidden under the sheet (no search, no shelf to go to)
  const sheetDoors: Doors = { sheet: (t) => { under.current.push(sheet!); kept.sheet = t.key; setSheet(t); }, go: (t) => { const now = offered(tiles.get(t.key) || t); void act(now.offers[0], all, now); },
    options: gameMenu, menu: () => tr('Options du jeu', 'Game options') };
  const closeSheet = () => {
    const before = under.current.pop();
    if (before) { kept.sheet = before.key; setSheet(before); return; }
    const back = kept.tile, home = kept.fromHome, left = fromEyes.current && !home && !watched(prefs().watch, sheet!);
    kept.sheet = ''; kept.fromHome = false; returnTo.at = 0;
    // opened from the home's row: B goes back there (the page was only its way)
    if (home) { rowBack.at = Date.now(); try { Navigation.NavigateBack(); return; } catch { /* the page below */ } }
    rowsTotal.current = 0; setRowsShown(1);
    setSheet(null);
    // the tile it was opened from takes the focus back, by the page's own code (the rail page knows it): as soon as the page is
    // drawn again (before Steam gives its rail the focus for a moment), then again until it holds it
    if (left) { leftEyes(back, beside.at); return; }   // taken out of « À suivre » from its sheet
    backTo.current = back;
    giveFocus(() => tileEl(back));
  };
  const backTo = useRef('');
  useLayoutEffect(() => {
    if (sheet || !backTo.current) return;
    const el = tileEl(backTo.current);
    backTo.current = '';
    if (el) cxTakeFocus(el, '');
  }, [sheet]);
  // The sheet is forgotten when the page goes (B, the home, Steam's menu) — kept only for its source's page
  useEffect(() => () => { if (!keepsSheet(Date.now(), returnTo.at)) { kept.sheet = ''; kept.fromHome = false; } stage.leave(); nav.last = 'rail'; }, []);
  // a choice changed (Options, the panel): the tiles say the new preferred source
  useEffect(() => { const f = () => redraw((n) => n + 1); window.addEventListener(PREFS_CHANGED, f); return () => window.removeEventListener(PREFS_CHANGED, f); }, []);
  // B from a source's page: the tile left takes the focus back, once
  useEffect(() => { if (entry.tile && !sheet) { const k = entry.tile; entry.tile = ''; giveFocus(() => tileEl(k)); } }, []);
  // Opened on its options (openDiscoverOptions), from the panel over it too
  useEffect(() => {
    const asked = entry.options;
    entry.options = false;
    if (asked) giveFocus(optionsEntry);
  }, []);
  useEffect(() => { const f = () => { if (kept.rubric !== 'options' || sheet) toOptions(); }; shownPage.options = f; return () => { if (shownPage.options === f) shownPage.options = null; }; });
  // Opened from the home, the dock or a menu: the first tile (the one left, else) takes the focus as soon as it is there, so that the
  // scene's X answers at once — unless the player pressed something meanwhile
  const arriving = useRef(!entry.tile && !sheet && rubric !== 'search' && rubric !== 'options'), pressed = useRef(false);
  /** A focus the page gives after a press is given until the next press only (B pressed at once is never undone). */
  const presses = useRef(0);
  const tillNextPress = (find: () => HTMLElement | null) => { const n = presses.current; return () => (presses.current === n ? find() : null); };
  useEffect(() => {
    const el = page.current, stop = () => { arriving.current = false; pressed.current = true; presses.current++; };
    el?.addEventListener('vgp_onbuttondown', stop, true); el?.addEventListener('pointerdown', stop, true);
    return () => { el?.removeEventListener('vgp_onbuttondown', stop, true); el?.removeEventListener('pointerdown', stop, true); };
  }, []);
  useEffect(() => {
    if (!arriving.current || sheet) return;
    const left = tileEl(kept.tiles[kept.rubric] || ''), to = left || page.current?.querySelector('[data-nd-tile]') as HTMLElement | null || cellEl(page.current);
    if (!to) return;
    arriving.current = false;
    if (!left) atFirst.current = to.getAttribute('data-nd-tile') || '';
    giveFocus(() => (pressed.current ? null : to));
  });
  // …and stays on the first one while the stores still answer: a shelf that comes above it a moment later, nothing pressed yet
  const atFirst = useRef('');
  useEffect(() => {
    if (!atFirst.current || pressed.current || sheet) return;
    const to = page.current?.querySelector('[data-nd-tile]') as HTMLElement | null, key = to?.getAttribute('data-nd-tile');
    if (!to || !key || key === atFirst.current) return;
    atFirst.current = key;
    giveFocus(() => (pressed.current ? null : to));
  });
  // The lengths another plugin keeps on the console (hltb.ts), read in one go when the page opens and when « Ce soir » does
  const evening = rubric === 'tonight', tonightList = useRef<Merged[]>([]);
  useEffect(() => { if (!playing() && prefs().hltb) void hltb.loadAll().then((changed) => { if (changed) redraw((n) => n + 1); }); }, [evening]);
  /** « Au hasard »: another installed game than those shown, its tile then takes the focus (A plays it, as on every tile). */
  const drawOne = () => {
    const now = tonightNow(), { games, known, hidden: off } = tonightSource();
    const shown = [...now.picks, ...now.evenings, ...(now.drawn ? [now.drawn] : [])].map((t) => Number(t.offers[0].item.id));
    const g = tonightRules.draw(games, known, off, shown);
    if (!g) return;
    drawnGame = g.appid;
    redraw((n) => n + 1);
    giveFocus(() => tileEl(`lib:${g.appid}`), [60, 200, 400]);
  };
  // Where the focus is: a line of the rail (the scene keeps its game), the field
  useEffect(() => {
    const el = page.current?.parentElement;
    if (!el) return undefined;
    const on = (e: Event) => {
      const at = e.target as Element | null;
      if (!at || typeof (at as any).closest !== 'function') return;
      if (at.closest('[data-cx-rail]')) { nav.last = 'rail'; stage.leave(); } else if (at.closest('[data-cx-search]')) { nav.last = 'field'; stage.leave(); }
      else if (at.closest('[data-nd-bar]')) { nav.last = 'bar'; stage.leave(); }
      else if (nav.last === 'field') {
        // ▼ from the field: Steam goes back to the child its column focused last (a tile of an older search, or one far
        // down the page) — the first tile takes it, as the door would have given it
        const tile = at.closest('[data-nd-tile]');
        const firstTile = el.querySelector('[data-nd-tile]') as HTMLElement | null;
        if (tile) { nav.last = 'tile'; if (firstTile && tile !== firstTile) setTimeout(() => cxTakeFocus(firstTile, ''), 0); }
      } else if (nav.last === 'rail') {
        // ▶ from the rail: Steam may go back to the row its column focused last (another rubric's, in the middle of this one) —
        // the tile left in this rubric takes it, else the first one, as the door gives it
        // (« Au hasard », above the first shelf, is one press further up: ▶ goes to a game in every rubric)
        const tile = at.closest('[data-nd-tile]') || at.closest('[data-nd-draw]') || at.closest('[data-nd-all]'), want = tileEl(kept.tiles[kept.rubric] || '') || el.querySelector('[data-nd-tile]') as HTMLElement | null || cellEl(el);
        if (tile) { nav.last = 'tile'; if (want && tile !== want) setTimeout(() => cxTakeFocus(want, ''), 0); }
        else if (!at.closest('[data-nd-door]')) nav.last = '';   // another control of the page (« Aller à »): what it does next is its own
      }
    };
    el.addEventListener('vgp_onfocus', on, true); el.addEventListener('focusin', on, true);
    return () => { el.removeEventListener('vgp_onfocus', on, true); el.removeEventListener('focusin', on, true); };
  }, [sheet]);
  // the search: every source at once, the results shown as they come (never waiting for the slowest); kept while Steam runs
  const run = (text: string) => {
    const query = text.trim();
    if (query !== kept.q) { kept.tile = ''; entry.tile = ''; delete kept.tiles.search; }   // a new search: the tile left belongs to the old one
    kept.q = query;
    recents.keep(recentWith(recents.list(), query));
    searched.run(fresh(), query, lang);
  };
  // Enter: the search asked, its first result takes the focus as soon as it is there — unless the player left the field meanwhile
  const firstAfter = useRef({ q: '', at: 0 });
  const entered = (text: string) => { run(text); firstAfter.current = { q: kept.q, at: Date.now() }; };
  useEffect(() => {
    const f = firstAfter.current;
    if (!f.q) return;
    if (nav.last !== 'field' || kept.rubric !== 'search' || found.q !== f.q || Date.now() - f.at > 15000) { if (nav.last !== 'field' || Date.now() - f.at > 15000) firstAfter.current = { q: '', at: 0 }; return; }
    const el = page.current?.querySelector(`[data-nd-grid] :is(${LISTED})`) as HTMLElement | null;
    if (!el) return;
    firstAfter.current = { q: '', at: 0 };
    giveFocus(() => (nav.last === 'field' || nav.last === 'tile' ? el : null), [0, 60]);
  });
  useEffect(() => searched.listen(() => redraw((n) => n + 1)), []);
  // Steam's facts came for a batch: the shelves' pills (a discount, « Gratuit ») drawn again
  useEffect(() => steamDetails.listen(() => redraw((n) => n + 1)), []);
  useEffect(() => genreLists.listen(() => redraw((n) => n + 1)), []);
  useEffect(() => { const f = () => redraw((n) => n + 1); yearsTold.add(f); return () => { yearsTold.delete(f); }; }, []);
  // …the sizes the Catalogue told, the answers of one moment together
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const off = listenSourceFacts(() => { timer ??= setTimeout(() => { timer = undefined; setTold4((n) => n + 1); }, 120); });
    return () => { off(); clearTimeout(timer); };
  }, []);
  // the shelves are drawn again when Steam's facts come or the preferred source changes (their legends say its verb)
  const dv = [steamDetails.version(), years.version(), told4, PREFERS.indexOf(prefs().discoverPrefer), prefs().aPlays, prefs().discoverPrices, m.id].join('|');
  const mounted = useRef(false);
  useEffect(() => {
    const first = !mounted.current; mounted.current = true;
    if (!kept.q || rubric !== 'search') return;
    // results asked again (kept too long, or a source came since: searchKeep.ts): at the page's return, the tile left takes
    // the focus back when it comes
    if (searched.run(list, kept.q, lang) && first && kept.tile) restore.arm(kept.tile);
  }, [list, rubric, news]);
  useEffect(() => {
    const k = restore.take(kept.tile, (key) => !!tileEl(key));
    if (k) giveFocus(() => tileEl(k));
  });
  // ▲ at the top of the page's content is an edge: nothing happens (Steam would take the focus out to its own search, at the
  // top of the window); the search field, when the rubric has one, is above the first row and takes it as before
  const up = Number((GamepadButton as any)?.DIR_UP ?? 9);
  const upEdge = (e: any): boolean => {
    const b = Number(e?.detail?.button);
    if (b !== up) return false;
    if (nav.last === 'tile' && nav.row > 0) return false;
    try {
      const a = page.current?.ownerDocument?.activeElement as HTMLElement | null;
      const main = a?.closest('[data-cx-main]');
      if (!a || !main) return false;
      const top = a.getBoundingClientRect().top;
      const above = [...main.querySelectorAll('.Focusable')].some((el) => !el.closest('[data-nd-door]') && el !== a && !el.contains(a) && !a.contains(el)
        && el.getBoundingClientRect().bottom <= top + 1);
      return !above;
    } catch { return false; }
  };
  const { hidden: homeHidden, hiddenStore, adult, discoverOff } = prefs(), hidden = hidesOf({ hidden: homeHidden, hiddenStore });
  const index = here();
  useEffect(() => { const f = () => redraw((n) => n + 1); brokenTold.cbs.add(f); return () => { brokenTold.cbs.delete(f); }; }, []);
  const shelves = featuredNow(list);
  // « À suivre »: what its games' places gave of them that day, after what the shelves say of the same games now
  const watch = prefs().watch, watchKeys = watch.map((w) => w.key).join('\n');
  const eyeItems = useMemo(() => { const on = new Set(list.map((s) => s.id)); return watch.flatMap((w) => w.items).filter((i) => on.has(i.source)); }, [list, watchKeys]);
  // every source's tiles, merged once per change of the shelves, the console's index or the choices (never at a press)
  // the sources that launch what they installed themselves (one « Jouer » per sheet: markHere)
  const players = useMemo(() => new Set(['steam', 'skullkey', ...all.filter((x) => typeof x.play === 'function').map((x) => x.id)]), [all]);
  const { keyOf, works } = useMemo(() => {
    const items = [...shelves.flatMap((s) => s.items), ...eyeItems];
    const m = remember(lendCovers(preferred(withOwnedSteam(markHere(merge([...items, ...ownedAmong(items, ownedElsewhere())].map(liveItem), all), index, players)), prefer)));
    const k = new Map<string, Merged>();
    for (const t of m) for (const o of t.offers) k.set(o.item.source + '\n' + o.item.id, t);
    // the works shared by a PC game and its console version (one sheet: linkWorks), by tile
    const w = new Map<string, Merged[]>();
    for (const t of linkWorks(acrossConsoles(m, hasPicture), false)) if (t.linked?.length) w.set(t.key, t.linked);
    return { keyOf: k, works: w };
  }, [featured.version(), installing, index, all, adult, hidden, prefer, players, ownedElsewhere(), coversVersion(), eyeItems]);
  /** The list's games as the page's tiles, the last added first; one tile a game, whatever the consoles it is on. */
  const watching = useMemo(() => {
    const seen = new Set<string>(), out: { w: Watched; t: Merged }[] = [];
    for (const w of [...watch].reverse()) {
      const of = [...new Set(w.items.map((i) => keyOf.get(i.source + '\n' + i.id)).filter((m): m is Merged => !!m))];
      const t = linkWorks(acrossConsoles(of, hasPicture), true)[0];
      if (!t || seen.has(t.key) || hiddenIn(t, hidden) || !forPlayer([t], adult).length) continue;
      seen.add(t.key); out.push({ w, t: works.has(t.key) && !t.linked ? { ...t, linked: works.get(t.key) } : t });
    }
    remember(out.map((x) => x.t));
    return out;
  }, [keyOf, works, watch, hidden, adult]);
  // (the games of the list when the page opened leave the selection to others; one added since stays where the player sees it)
  const settled = useRef<Set<string> | null>(null);
  settled.current ??= new Set(watch.map((w) => w.key));
  // « À suivre »: the first price told of a game and the Catalogue's first answer about it are kept, for what comes later to be compared to
  const [heard, setHeard] = useState(0);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const f = (key: string) => { if (watching.some((x) => x.t.key === key)) timer ??= setTimeout(() => { timer = undefined; setHeard((n) => n + 1); }, 200); };
    catalogueTold.add(f);
    return () => { catalogueTold.delete(f); clearTimeout(timer); };
  }, [watching]);
  useEffect(() => {
    if (gaming || !watching.length) return;
    const by = new Map(watching.map((x) => [x.w.key, x.t])), was = prefs().watch;
    const next = learnWatch(was, (w) => { const t = by.get(w.key); return t ? knownNow(offered(t)) : {}; });
    if (next !== was) savePrefs({ watch: next });
  }, [watching, dv, heard, gaming, sheet]);
  // …and the Catalogue is asked about the list's games while a page shows them, one after the other at the page's rest: once a session
  const eyed = !sheet && !gaming && (rubric === 'featured' || rubric === 'elsewhere' || (rubric === 'list' && kept.list?.id === WATCHING));
  useEffect(() => {
    const todo = eyed ? watching.map((x) => x.t).filter((t) => inCatalogue(t) === undefined).slice(0, WATCH_ROW) : [];
    if (!todo.length) return undefined;
    let n = 0, timer = setTimeout(function next() { lookInCatalogue(todo[n++]); if (n < todo.length) timer = setTimeout(next, 700); }, 1500);
    return () => clearTimeout(timer);
  }, [eyed, watchKeys, news]);
  /** `t`: what the shelf proposes (nothing installed); `all`: its category, what is installed too. */
  const shelfTiles = (items: StoreItem[], fold = false): { t: Merged[]; all: Merged[] } => {
    const seen = new Set<string>(), out: Merged[] = [];
    for (const i of items) { const m = keyOf.get(i.source + '\n' + i.id); if (m && !seen.has(m.key)) { seen.add(m.key); out.push(m); } }
    const one = (l: Merged[]) => {
      // One work on several consoles, one tile; a list that mixes families folds a console tile into its PC tile
      const across = acrossConsoles(l, hasPicture);
      // a port and its console's own game in one shelf (Super Mario Galaxy in « Nintendo Wii »): one tile (foldPorts)
      return fold ? linkWorks(across, true) : foldPorts(across.map((t) => (works.has(t.key) && !t.linked ? { ...t, linked: works.get(t.key) } : t)));
    };
    const may = forPlayer(markHere(out, index), adult).filter((m) => !hiddenIn(m, hidden)), free = may.filter((m) => !installed(m)), t = one(free);
    return { t, all: free.length === may.length ? t : one(may) };
  };
  const retro = list.some((s) => s.kinds.includes('retro'));
  const rubrics: CxRubric[] = [
    // (the rubrics; « Options » last, after a space)
    { id: 'tonight', label: tr('Ce soir', 'Tonight'), icon: FaMoon },
    { id: 'featured', label: tr('À la une', 'Featured'), icon: FaStar },
    { id: 'search', label: tr('Rechercher', 'Search'), icon: FaSearch },
    { id: 'pc', label: tr('Jeux PC', 'PC games'), icon: FaDesktop },
    // (its lists are Steam's: with that place turned off there is none)
    ...(list.some((s) => s.id === 'steam') ? [{ id: 'genres', label: tr('Genres', 'Genres'), icon: FaTags }] : []),
    // PS4 and PS5 are no retro games — « Consoles »
    ...(retro ? [{ id: 'retro', label: tr('Consoles', 'Consoles'), icon: FaGamepad }] : []),
    { id: 'elsewhere', label: tr('Possédés', 'Owned'), icon: FaLayerGroup },
    { id: 'options', label: tr('Options', 'Options'), icon: FaSlidersH, gap: true },
  ];
  const open = (rubrics.some((r) => r.id === rubric) || (rubric === 'list' && kept.list && (kept.list.from === 'retro' ? retro : true)) ? rubric : 'featured') as Rubric;
  kept.rubric = open;
  // a page of results (the search, a category): its own bar, two rows of games, no scene nor scroll
  const paged = open === 'search' || open === 'list' || open === 'genres', over = open === 'list' ? kept.list!.from : open;
  type Act = { label: string; run: () => void };
  const empty = (title: string, hint?: string, ...acts: Act[]) => <div data-nd-empty="" style={{ paddingTop: 150, maxWidth: 640 }}>
    <div style={{ fontSize: cxFont('h1'), fontWeight: 500, lineHeight: 1.15 }}>{title}</div>
    {hint ? <div style={{ marginTop: 10, fontSize: cxFont('body'), lineHeight: 1.4, color: cx.dim }}>{hint}</div> : null}
    {acts.length ? <Focusable flow-children="row" style={{ display: 'flex', gap: 16, marginTop: 24 }}>{acts.map((a, n) => <CxButton key={a.label} kind={n ? 'plain' : 'main'} {...(n ? {} : { 'data-nd-retry': '' })} onClick={a.run} legend={{ ok: a.label }}>{a.label}</CxButton>)}</Focusable> : null}
  </div>;
  // the sources' state: none answered yet (cold), all answered with nothing (offline), some answered
  const answered = list.filter((s) => featured.said(keyOfSource(s))).length;
  const offline = list.length > 0 && answered >= list.length && !shelves.some((s) => s.items.length);
  const waiting = !shelves.some((s) => s.items.length) && !offline;
  const retry = () => { renewFailed(); setTried((n) => n + 1); again(); askRowsAgain(); };
  // cold: still frames at the very places the scene and the first shelf will take (never « Chargement… », nothing that shimmers);
  // after 8 s, offline
  const frame = (w: number | string, h: number, mt = 0, r = 8) => <span style={{ display: 'block', width: w, height: h, marginTop: mt, borderRadius: r, background: cx.raised }} />;
  const skeleton = <div data-nd-skeleton="" aria-hidden="true">
    <div style={{ height: m.shelf.scene, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', boxSizing: 'border-box' }}>{frame(300, 36 * m.s)}{frame(420, 18 * m.s, 14)}{frame(180, 52, 18, 26)}</div>
    <div style={{ marginTop: SHELF.above }}>{frame(240, SHELF.title * m.s)}</div>
    <div style={{ display: 'flex', gap: TILE.gap, marginTop: SHELF.toCovers }}>{Array.from({ length: open === 'featured' ? LARGE : m.shelf.columns }, (_, n) => { const t = open === 'featured' ? m.large : m.shelf.tile;
      return <div key={n}>{frame(t.w, t.h, 0, TILE.radius)}{frame(t.w * 0.7, 18 * m.s, 14)}</div>; })}</div>
  </div>;
  const gridFrames = <div data-nd-skeleton="" aria-hidden="true" style={{ position: 'relative' }}>{[0, 1].map((r) => <div key={r} style={{ position: 'absolute', top: r * m.list.row, display: 'flex', gap: LIST.gap }}>
    {Array.from({ length: m.list.columns }, (_, n) => <div key={n}>{frame(m.list.tile.w, m.list.tile.h, 0, TILE.radius)}{frame(m.list.tile.w * 0.7, 18 * m.s, 14)}</div>)}</div>)}</div>;
  // every place turned off in Options: said so, with the way back; some of them: an empty page says they are off
  const openOptions: Act = { label: tr('Ouvrir les options', 'Open the options'), run: toOptions };
  const closed = !list.length && discoverOff.length > 0 && everySource().length > 0;
  const noPlace = () => empty(tr('Aucun lieu montré', 'No place shown'), tr('Tous les lieux de Découvrir sont désactivés dans les options.', 'Every place of Discover is turned off in the options.'), openOptions);
  const nothingNew = () => (discoverOff.length ? empty(tr('Rien de nouveau ici pour l’instant', 'Nothing new here for now'), tr('Certains lieux sont désactivés dans les options.', 'Some places are turned off in the options.'), openOptions)
    : empty(tr('Rien de nouveau ici pour l’instant', 'Nothing new here for now')));
  // opened during a game before any shelf was read: said so, and read by itself when the game ends
  const afterGame = () => empty(tr('Les magasins se chargent après la partie', 'The stores load after the game'), tr('Rien n’est demandé au réseau pendant un jeu.', 'Nothing is loaded from the network while a game is running.'));
  const offlineView = () => empty(tr('Les magasins ne répondent pas', 'The stores are not answering'), tr('Ils reviendront avec le réseau. Vos jeux installés restent jouables.', 'They will be back with the network. Your installed games still play.'),
    { label: tr('Réessayer', 'Try again'), run: retry }, { label: tr('Voir la bibliothèque', 'View library'), run: () => { try { Navigation.Navigate('/library'); } catch { /* stays */ } } });
  // What a rubric shows, computed ONCE per change of its data and kept by rubric (24/12/2026, LB / RB with the theme: each
  // press merged, folded and ordered every shelf of the rubric again in the press's own task — 13 ms of it, before React and
  // the style pass); the rubrics beside the open one are computed ahead when the page rests (warmRubrics). The key: the merged
  // tiles (keyOf: the shelves, the console's index, the choices), the pictures found broken, the library, the search's results.
  const rubricData = useMemo(() => makeRubricMemo<unknown>(), [keyOf]);
  const dataOf = (r: Rubric): unknown => {
    const key = `${r}|${acts.prices()}|${brokenVersion()}|${r === 'elsewhere' ? steam.library().length : r === 'featured' ? `${gamesEnded.current}/${becauseOf()?.app ?? ''}` : ''}|${r === 'search' ? `${found.q}|${found.items.length}|${found.waiting}|${searched.version()}|${installing}` : ''}`;
    const known = rubricData.has(key);
    const d = rubricData.get(key, () => (r === 'search' ? searchData() : r === 'elsewhere' ? ownedData() : shelvesData(r))) as { tiles?: Merged[] };
    if (known && d.tiles) remember(d.tiles);
    return d;
  };
  // ---- genres
  /** The genres of a tile's game: Steam's tags, else its sources' words (never said of it: storeDetails.genresSaid does). */
  const genresOfTile = (t: Merged): readonly string[] => { const own = steamGenres(t.steam); return own.length ? own : genresOfWords([...t.offers.flatMap((o) => o.item.genres || []), ...(factsOfTile(t)?.genres || [])]); };
  const genresOfItem = (i: StoreItem): readonly string[] => { const own = steamGenres(i.keys?.steam); return own.length ? own : genresOfWords([...(i.genres || []), ...(knownSourceFacts(i)?.genres || [])]); };
  /** Items as the page's tiles, by its own chain, without what the player hid nor an add-on. */
  const tilesFrom = (items: StoreItem[]): Merged[] => remember(linkWorks(acrossConsoles(forPlayer(lendCovers(preferred(withOwnedSteam(markHere(merge([...items, ...ownedAmong(items, ownedElsewhere())].map(liveItem), all), index, players)), prefer)), adult)
    .filter((t) => !hiddenIn(t, hidden) && !addOnTile(t)), hasPicture), true));
  /** What the shelves hold already: one entry a game. */
  const known = () => { const seen = new Set<string>(); return shelves.filter((s) => s.id !== ADDON_SHELF && s.id !== SOON_SHELF && s.source.id !== 'skullkey').flatMap((s) => s.items).filter((i) => { const k = `${i.source}\n${i.id}`; return !seen.has(k) && !!seen.add(k); }); };
  const pictureFirst = (l: Merged[]) => [...l.filter(hasPicture), ...l.filter((t) => !hasPicture(t))];
  /** A genre's page: Steam's games in its order, with the Catalogue's and the consoles' the page knows of that genre among them. */
  const genreData = (id: string): Category => rubricData.get([GENRE, id, genreLists.version(), genreLists.waiting(id), brokenVersion()].join('|'), () => {
    // (nothing until Steam answered the first time: a few games of the Catalogue would stand there, then seventy more push them)
    const coming = genreLists.waiting(id), list = genreLists.get(id) || [], ids = new Set(list.map((i) => i.keys?.steam)), more = coming ? [] : known().filter((i) => i.source !== 'steam' && (ids.has(i.keys?.steam) || (id !== FREE_LIST && genresOfItem(i).includes(id))));
    // Steam silent: the page's own few games of that genre are no page (it says the stores do not answer)
    const m = list.length || more.length >= LEAST ? tilesFrom([...list, ...more]) : [], sold = m.filter((t) => t.offers.some((o) => o.item.source === 'steam')), others = m.filter((t) => !sold.includes(t)), g = genreOf(id);
    return { title: g ? tr(g.fr, g.en) : tr('Gratuits', 'Free to play'), tiles: pictureFirst(woven(sold, others)), mixed: true, ...(others.length ? {} : { note: tr('sur Steam', 'on Steam') }) };
  }) as Category;
  /** The games played lately and their genres: Steam's own tags of its games, what the page knows of the others. */
  const playedNow = (): Played[] => {
    const now = Date.now() / 1000, byApp = new Map<number, Merged>();
    for (const t of keyOf.values()) if (t.here !== undefined) byApp.set(t.here >>> 0, t);
    return playedLately(steam.library().filter((a) => lastPlayed(a) > now - 31 * 86400 && !hidden.apps.includes(a.appid)).map((a) => {
      const o = a as any, own = a.app_type === steam.SHORTCUT ? undefined : o.store_tag ?? o.m_setStoreTags, t = own ? undefined : byApp.get(a.appid >>> 0);
      return { appid: a.appid, title: String(a.display_name || '').trim(), minutes: gameinfo.minutesOf(a), last: lastPlayed(a),
        genres: own ? genresOfTags(own, 8) : t && !adultTile(t) ? genresOfTile(t) : [] };
    }), dayStart());
  };
  /** « Parce que vous avez joué à… », from what the page knows and the lists of that game's own genres (two at most, those « Genres »
   *  shows, kept 6 hours, never asked during a game): `waits` for them rather than name another game first. */
  const becauseNow = (chosen?: number): { v?: Because; waits: boolean } => {
    const base = known(), steamOn = list.some((s) => s.id === 'steam');
    const got = becausePlayed(playedNow(), (g) => { const name = workOf(g.title);
      return editorial(tilesFrom([...base, ...listsFor(g).flatMap((x) => genreLists.get(x) || [])]), hasPicture).filter((t) => !mine(t) && t.steam !== g.appid && workOf(t.title) !== name); }, genresOfTile,
      { first: chosen ?? dayGame(), ready: (g) => !steamOn || listsFor(g).every(genreLists.answered) });
    if (got?.waits) { genreLists.want(listsFor(got.game)); return { waits: true }; }
    if (!got) return { waits: false };
    keepDayGame(got.game.appid);
    return { v: { app: got.game.appid, title: tr(`Parce que vous avez joué à ${got.game.title}`, `Because you played ${got.game.title}`), list: got.list }, waits: false };
  };
  // (computed once per change of the page's tiles, after each game, and as the lists it waits for come; its game stays the page's)
  const because = useRef<{ of: unknown; at: number; lists: number; v?: Because; waits: boolean } | null>(null), gamesEnded = useRef(0);
  useEffect(() => { if (!gaming) gamesEnded.current++; }, [gaming]);
  const becauseOf = (): Because | undefined => {
    const c = because.current, lists = genreLists.version();
    if (c?.of !== keyOf || c.at !== gamesEnded.current || (c.waits && c.lists !== lists)) because.current = { of: keyOf, at: gamesEnded.current, lists, ...becauseNow(c?.v?.app) };
    return because.current!.v;
  };
  /** The category open on « list »: a genre's, « Parce que… », else one of its rubric's shelves. */
  const categoryOf = (l: { from: Rubric; id: string }): Category | undefined => (l.id.startsWith(GENRE) ? genreData(l.id.slice(GENRE.length)) : l.id === BECAUSE ? ((b) => (b ? { title: b.title, tiles: b.list, mixed: true } : undefined))(becauseOf())
    : (dataOf(l.from) as { lists?: Lists }).lists?.get(l.id));
  // the covers of a genre's cell: its first games' that no cell before it shows, chosen once (a list that comes later moves none)
  const fans = useRef<{ of: unknown; by: Map<string, string[]> }>({ of: null, by: new Map() });
  if (fans.current.of !== hidden) fans.current = { of: hidden, by: new Map() };
  const fanOf = (id: string, own?: string[]): string[] => {
    const by = fans.current.by, was = by.get(id);
    if (was) return was;
    const pick = (urls: string[]) => { const used = new Set([...by.values()].flatMap((l) => l.slice(0, 3))), out = [...urls.filter((u) => !used.has(u)), ...urls].slice(0, 6); if (urls.length) by.set(id, out); return out; };
    if (own) return pick(own);
    const list = (genreLists.get(id) || []).filter((i) => i.art?.portrait && (adult || !i.adult) && !hidden.apps.includes(i.keys?.steam || 0) && !hidden.keys.has(`steam:${i.id}`));
    return pick(list.map((i) => i.art!.portrait!));
  };
  const cellOf = (g: { id: string; fr: string; en: string }): Cell => ({ id: GENRE + g.id, name: tr(g.fr, g.en), covers: fanOf(g.id) });
  const wantGenres = (ids: readonly string[]) => { if (list.some((s) => s.id === 'steam')) genreLists.want(ids); };
  const searchData = (): SearchData => {
    // Without adult content unless chosen; an add-on of a game found goes on that game's sheet; one title on several consoles
    // is one tile (its sheet lists each console)
    // the game meant first: its very title, then the known games of its series, each with its picture; what nobody recognised, hacks
    // and add-ons behind (byAnswer); the add-ons of other games are none of the results
    const all1 = remember(linkWorks(lendCovers(acrossConsoles(withAddOns(forPlayer(remember(preferred(withOwnedSteam(markHere(merge(found.items.map(liveItem), all), index, players)), prefer)), adult)), hasPicture)), true));
    const read = [workOf, norm];
    // a hidden game is hidden here too: the page says how many, never « no game found » without a word of it
    const seen = hiddenStore.length ? all1.filter((t) => !hiddenIn(t, { apps: [], keys: hidden.keys })) : all1;
    const { games, files } = gamesAndFiles(inTiers(found.q, seen, read, (x) => (addOnTile(x) ? 1 : 0), answers(hasPicture)));
    return { tiles: withoutOthersAddOns(found.q, games, read, addOnTile), files, away: all1.length - seen.length };
  };
  // the sheet's tile, completed: its own items and every source's for its title, through the search's chain (searchData)
  acts.complete = (t: Merged): Merged => {
    const going = [...t.offers, ...(t.linked || []).flatMap((l) => l.offers)].map((o) => o.item);
    const q = sheetQuery(t.title), held = new Map(going.map((i) => [`${i.source}\n${i.id}`, i]));
    // a source that spoke since the sheet asked it: the state the tile holds is the newer one until it answers again
    const known = (itemsFor(q, all, tellSheet) || []).map((i) => {
      const own = held.get(`${i.source}\n${i.id}`);
      return own && own.state !== i.state && !sheetSearch.current(sheetKey(q), i.source) ? { ...i, state: own.state, progress: own.progress } : i;
    });
    const chain = (items: StoreItem[]) => linkWorks(lendCovers(acrossConsoles(withAddOns(forPlayer(preferred(withOwnedSteam(markHere(merge(items, all), index, players)), prefer), adult)), hasPicture)), true);
    sheetKin = (items) => { remember(chain(items)); };
    const whole = (list: StoreItem[]) => { const found = list.map(liveItem).filter((i) => !going.includes(i)); return found.length ? completeTile(t, found, chain) : t; };
    let m = whole([...known, ...going]);
    // a PC game whose title found none of its console versions: they may go by another name
    if (family(m.platform) === 'pc' && !m.form && m.igdb?.length && !m.linked?.length) {
      const more = versionsFor(q, all, m.igdb, tellSheet);
      if (more.length) m = whole([...known, ...going, ...more]);
    }
    if (m !== t) remember([m]);
    return m;
  };
  const ownedData = (): OwnedData => {
    const lib = steam.library().filter((a) => a.app_type !== steam.SHORTCUT && a.installed !== true && !hidden.apps.includes(a.appid))
      .sort((a, b) => (b.rt_last_time_played || 0) - (a.rt_last_time_played || 0)).slice(0, OWNED_MOST);
    // An owned game's pictures are Steam's own (its files and the player's custom ones), never a path made up
    const steamOwned: StoreItem[] = lib.map((a) => {
      const portrait = steam.portrait(a)[0], landscape = steam.landscape(a)[0], hero = steam.hero(a)[0];
      return { source: 'steam', id: String(a.appid), title: a.display_name, platform: 'pc', state: 'owned', keys: { steam: a.appid },
        art: { ...(portrait ? { portrait } : {}), ...(landscape ? { landscape } : {}), ...(hero ? { hero } : {}) } };
    });
    const sk = shelves.filter((s) => s.source.id === 'skullkey').flatMap((s) => s.items);
    const mm = remember(preferred(discoverable(merge([...sk, ...steamOwned], all), hidden, index, adult), prefer));
    // one shelf per store (« Magasin Steam », « Epic », « GOG », « Amazon », « EA »), OWNED_ROW games each at most: the shelf's
    // title says the place, its tiles carry no place pill
    const byShop = new Map<string, Merged[]>();
    for (const m of mm) {
      const o = m.offers.find((x) => x.item.source === 'steam' || x.item.source === 'skullkey') || m.offers[0];
      const shop = o?.item.source === 'steam' ? tr('Magasin Steam', 'Steam Store') : placeWords(o, french);
      const l = byShop.get(shop) || [];
      l.push(m);
      byShop.set(shop, l);
    }
    // a store of a few games goes with the others of its size (« Autres boutiques »): the player's games are always there
    const few = [...byShop.entries()].filter(([, l]) => l.length < LEAST);
    if (few.length > 1) { few.forEach(([shop]) => byShop.delete(shop)); byShop.set(tr('Autres boutiques', 'Other stores'), few.flatMap(([, l]) => l)); }
    // Steam's own first, then the other stores by name
    const steamShop = tr('Magasin Steam', 'Steam Store');
    const shops = [...byShop.entries()].sort(([a], [b]) => (a === steamShop ? -1 : b === steamShop ? 1 : a.localeCompare(b)));
    const eye = watching.map((x) => x.t);
    return { shops: shops.map(([shop, l]) => [shop, l.slice(0, OWNED_ROW)] as [string, Merged[]]), watch: eye, tiles: [...mm, ...eye],
      lists: new Map<string, Category>([...shops.map(([shop, l]) => [shop, { title: shop, tiles: l }] as [string, Category]), [WATCHING, { title: watchTitle(), tiles: eye, mixed: true }]]) };
  };
  const shelvesData = (r: Rubric): ShelvesData => {
    const fam = (t: Merged) => (r === 'pc' ? isPc(t) : r === 'retro' ? !isPc(t) : true);
    // « À la une » is a place of honour — no card without picture, no test tool (editorial)
    // « Possédés » has its own rubric: the player's games elsewhere are never in « À la une » nor in « Jeux PC »; « À la une »
    // proposes — nothing installed nor owned in it
    // an add-on stands on the shelf of Steam's add-ons alone, never among the games of another one nor in the selection
    let sh = shelves.filter((s) => s.source.id !== 'skullkey' && (acts.prices() || s.id !== 'steam-deals')).map((s) => { const x = shelfTiles(s.items, r === 'featured'), may = (m: Merged) => fam(m) && (s.id === ADDON_SHELF || !addOnTile(m)); return { s, t: x.t.filter(may), all: x.all.filter(may) }; })
      .map((x) => (r === 'featured' ? { ...x, t: editorial(x.t, hasPicture).filter((m) => !mine(m) || beingInstalled(m)), all: editorial(x.all, () => true) } : x)).filter((x) => x.t.length);
    // Steam's chart of the week keeps every one of its games (one installed or owned says so), in its order; every
    // other shelf of the page leaves them to it (the Catalogue's in « Jeux PC » too): a game is not twice under the eyes
    const chart = sh.find((x) => x.s.id === RANKED) || (r !== 'retro' ? shelves.filter((s) => s.id === RANKED).map((s) => ({ s, t: [] as Merged[], all: [] as Merged[] }))[0] : undefined);
    if (chart) {
      const seen = new Set<string>(), all: Merged[] = [];
      for (const i of chart.s.items) { const m = keyOf.get(i.source + '\n' + i.id); if (m && !seen.has(m.key)) { seen.add(m.key); all.push(works.has(m.key) && !m.linked ? { ...m, linked: works.get(m.key) } : m); } }
      // (a chart too short to be shown leaves its games to the other shelves)
      // (each game keeps its own place in the chart: hiding the second one never makes the third « n° 2 »)
      const placed = forPlayer(all, adult), t = placed.filter((m) => !hiddenIn(m, hidden));
      chartPlaces.clear(); placed.forEach((m, n) => chartPlaces.set(m.key, n + 1));
      const thinned = t.length < LEAST && sh.some((x) => x.s.id !== RANKED && x.t.length >= LEAST), keys = new Set(thinned ? [] : t.map((m) => m.key));
      sh = [{ s: chart.s, t: thinned ? [] : t, all: t }, ...sh.filter((x) => x.s.id !== RANKED).map((x) => ({ ...x, t: x.t.filter((m) => !keys.has(m.key)) }))].filter((x) => x.t.length);
    }
    // « À suivre » at the head of « À la une »: what the player still has to get
    const eye = r === 'featured' ? watching.filter(({ t }) => !mine(t) || beingInstalled(t)) : [], there0 = new Set(eye.filter(({ w }) => settled.current!.has(w.key)).map(({ t }) => t.key)), entire = new Set([RANKED, 'steam-deals', FREE_SHELF, SOON_SHELF]);
    if (there0.size) sh = sh.map((x) => (entire.has(x.s.id || '') ? x : { ...x, t: x.t.filter((m) => !there0.has(m.key)) })).filter((x) => x.t.length);
    // « À la une »: one shelf for the Catalogue (« Dans le Catalogue »), one for the consoles (« Consoles »: a console after another,
    // taken in turn), whatever the number of shelves their sources give
    if (r === 'featured') {
      const named = (id: string) => (id === 'gamedeck' ? tr('Dans le Catalogue', 'In the Catalogue') : id === 'romdeck' ? tr('Consoles', 'Consoles') : '');
      sh = onePerSource(sh.map((x) => ({ x, source: x.s.source.id, id: x.s.id, title: x.s.title, tiles: x.t })), named)
        .map((y) => (y.id === y.x.s.id ? y.x : { s: { ...y.x.s, id: y.id, title: y.title }, t: y.tiles, all: featuredMix(sh.filter((x) => x.s.source.id === y.x.s.source.id).map((x) => x.all), Infinity) }));
    }
    // « À la une » starts with the sources mixed (each source in turn), then each source's shelves without what the mix showed
    let mixed: Merged[] = [], picked: Merged[] = [];
    if (r === 'featured' && sh.length) {
      const bySource = new Map<string, Merged[]>(), pools = new Map<string, Merged[]>();
      // Steam's own part: its new games (and its top sellers without a chart); its games on sale, free and to come keep their own
      // shelves, whole — a game to come is never proposed beside what can be had now
      const own = new Set([RANKED, ADDON_SHELF, 'steam-deals', FREE_SHELF, SOON_SHELF]);
      for (const x of sh.filter((y) => !(y.s.source.id === 'steam' && own.has(y.s.id || '')) && y.s.id !== RANKED && y.s.id !== ADDON_SHELF)) { const id = x.s.source.id; bySource.set(id, [...(bySource.get(id) || []), ...x.t]); pools.set(id, [...(pools.get(id) || []), ...x.all]); }
      mixed = bySource.size > 1 ? withWindow(featuredMix([...bySource.values()], 12), bySource.get('gamedeck') || [], LARGE) : [];
      // (nothing of the Catalogue yet: Steam's best known games on sale open the window; they leave their own shelf, which stays one)
      const deals = sh.find((x) => x.s.id === 'steam-deals')?.t || [], lent = mixed.length && !bySource.has('gamedeck') ? lentToWindow(mixed, deals, Math.min(LARGE, Math.max(0, deals.length - LEAST))) : [], away = new Set(lent.map((m) => m.key));
      mixed = [...lent, ...mixed];
      if (away.size) sh = sh.map((x) => (x.s.id === 'steam-deals' ? { ...x, t: x.t.filter((m) => !away.has(m.key)) } : x));
      const shown = new Set(mixed.map((m) => m.key)), whole = entire;
      if (mixed.length) sh = sh.map((x) => ({ ...x, t: whole.has(x.s.id || '') ? x.t : x.t.filter((m) => !shown.has(m.key)) })).filter((x) => x.t.length);
      // a fixed order, 8 shelves at most; a thin shelf goes into the selection, unless its title says what they would lose there (leastOf)
      const order = featuredOrder(sh.map((x) => ({ ...x, source: x.s.source.id, id: x.s.id, tiles: x.t })));
      sh = order.shelves;
      for (const m of order.spill) if (!addOnTile(m) && !shown.has(m.key) && mixed.length < 18) { shown.add(m.key); mixed.push(m); }
      // the page opens on large pictures: the first ones seen are games that have a wide one
      mixed = windowOrder(mixed, LARGE, new Set([...order.spill, ...lent, ...mixed.filter(isFamed)].map((m) => m.key)));
      if (mixed.length) picked = wholeOf(mixed, featuredMix([...pools.values()], Infinity));
    }
    let retroRows = r === 'retro' ? byFamily(foldPorts(sh.flatMap((x) => x.t)), true) : [];
    // no row of fewer than four games: the consoles of a few go together (« Autres consoles »), a source's thin shelf stays out
    const thin = retroRows.filter((x) => x.tiles.length < LEAST);
    if (thin.length && thin.length < retroRows.length) {
      const rest = thin.flatMap((x) => x.tiles);
      retroRows = [...retroRows.filter((x) => !thin.includes(x)), ...(rest.length >= LEAST ? [{ family: OTHER, tiles: rest }] : [])];
      const others = retroRows.filter((x) => x.family === OTHER);
      if (others.length > 1) retroRows = [...retroRows.filter((x) => x.family !== OTHER), { family: OTHER, tiles: others.flatMap((x) => x.tiles) }];
    }
    if (r !== 'retro' && sh.some((x) => x.t.length >= LEAST)) sh = sh.filter((x) => x.t.length >= leastOf(x.s.source.id, x.s.id, LEAST));
    // the category behind each shelf
    const lists: Lists = new Map(), steamSays = (x: { s: { source: { id: string } } }) => (x.s.source.id === 'steam' ? tr('sur Steam', 'on Steam') : undefined);
    // (a game without a picture after the others, except in the chart, which keeps its order)
    const seen = (l: Merged[]) => [...l.filter(hasPicture), ...l.filter((t) => !hasPicture(t))];
    if (mixed.length) lists.set(PICKED, { title: tr('Sélection du moment', 'Picked for now'), tiles: seen(picked), mixed: true });
    if (r === 'retro') {
      const every = byFamily(foldPorts(featuredMix(sh.map((x) => x.all), Infinity)), true);
      for (const x of retroRows) lists.set(x.family, { title: familyTitle(x.family, x.tiles), tiles: seen(wholeOf(every.find((y) => y.family === x.family)?.tiles || [], x.tiles)), mixed: x.family === OTHER || x.family === MULTI });
    } else for (const x of sh) { const ranked = x.s.id === RANKED, tiles = wholeOf(x.all, x.t); lists.set(shelfId(x.s), { title: x.s.title, tiles: ranked ? tiles : seen(tiles), place: x.s.source.id, ranked, note: steamSays(x) }); }
    // « Parce que vous avez joué à… », the page's last shelf: the games its other shelves do not show first
    const b = r === 'featured' ? becauseOf() : undefined, there = new Set([...mixed, ...sh.flatMap((x) => x.t.slice(0, 12))].map((t) => t.key));
    const close = b ? { ...b, list: [...b.list.filter((t) => !there.has(t.key)), ...b.list.filter((t) => there.has(t.key))].slice(0, BECAUSE_ROW) } : undefined;
    if (eye.length) lists.set(WATCHING, { title: watchTitle(), tiles: eye.map((x) => x.t), mixed: true });
    if (b) lists.set(BECAUSE, { title: b.title, tiles: b.list, mixed: true });
    for (const x of lists.values()) remember(x.tiles.filter((t) => !tiles.has(t.key)));
    return { sh, mixed, retroRows, because: close, watch: eye.map((x) => x.t), tiles: [...eye.map((x) => x.t), ...mixed, ...sh.flatMap((x) => x.t), ...(close?.list || [])], lists };
  };
  // the rubrics beside the open one, computed when the page rests (never during a game, never at a press): LB / RB finds them
  useEffect(() => {
    if (sheet) return undefined;
    const ids = rubrics.map((x) => x.id as Rubric).filter((x) => x === 'featured' || x === 'pc' || x === 'retro' || x === 'elsewhere' || (x === 'search' && !!found.q));
    // one rubric per idle moment of the page's window, and only when it has room for it (a rubric is 20 to 30 ms of work: never
    // in a frame that draws the open rubric's tiles); never sooner than 700 ms after the last LB / RB
    // (on a page that never rests: after 5 s, one per second)
    return warmRubrics(warmOrder(ids, open), (r) => { dataOf(r as Rubric); }, { playing, activity: onGameActivity,
      ...restOf(page.current?.ownerDocument?.defaultView || (typeof window !== 'undefined' ? window : undefined)) });
    // …again when pictures were found broken (the rubrics' tiles change: computed anew while the page rests, not at a press)
  }, [open, rubricData, sheet, brokenVersion()]);
  // The door: the content's first control, invisible. ▶ from the rail reaches it first (cxFocusInto), ▼ from the field too,
  // ▲ from the first row: it sends the focus on to where the player means to go — the tile left in this rubric, the first
  // tile, or back to the field.
  const door = () => setTimeout(() => {
    const d = doc();
    if (!d) return;
    // the first tile; without any: the first line of Options, what an empty page offers
    const firstTile = (page.current?.querySelector('[data-nd-tile]') || optionsEntry() || page.current?.querySelector('[data-nd-empty] [data-cx-button], [data-nd-recent]') || cellEl(page.current)) as HTMLElement | null;
    const field = fieldEl();
    const left = tileEl(kept.tiles[open] || '');
    let to: HTMLElement | null;
    if (nav.last === 'field') to = firstTile;
    else if (nav.last === 'tile' && nav.row === 0) to = field || left || firstTile;
    else to = left || firstTile;
    if (to) cxTakeFocus(to, '');
  }, 0);
  const doorEl = () => <Focusable data-nd-door="" noFocusRing onGamepadFocus={door} onFocus={door} {...cxLegend({ ok: '' })}
      style={{ position: 'absolute', top: 0, left: 0, width: 1, height: 1, opacity: 0, pointerEvents: 'none' }}><span aria-hidden="true" /></Focusable>;
  // the results on screen: their order is kept once the player walks in them (a source that answers late adds its games after)
  const order = useRef<{ q: string; keys: string[] }>({ q: '', keys: [] });
  const [turned, setTurned] = useState({ q: '', page: 0 });
  const [opened, setOpened] = useState('');   // the search whose files are shown
  /** Turns to page `n` of the results of `q`, the focus on its tile of that row and column. */
  const turnTo = (q: string) => (n: number, row: number, col: number) => {
    setTurned({ q, page: n });
    giveFocus(() => { const rows = page.current?.querySelectorAll(`[data-nd-grid="${n}"] [data-nd-shelf]`), l = rows?.[Math.min(row, (rows?.length || 1) - 1)]?.querySelectorAll(LISTED); return (l?.[Math.min(col, (l?.length || 1) - 1)] as HTMLElement) || null; }, [0, 60, 200]);
  };
  /** What is known of a game, as its page of a category sorts and filters it. */
  const browsed = (place?: string) => { const kept = new Map<Merged, Facts>();
    return (t: Merged): Facts => { let f = kept.get(t); if (!f) { const now = offered(t); f = browseFacts(now, factsOfTile(now), french, { prices: acts.prices(), locale, place, prefer, year: acts.year(now) ?? acts.dated(now) }); kept.set(t, f); } return f; }; };
  const sorted = useRef<{ key: string; of: Merged[]; list: Merged[]; buttons: Buttons } | null>(null);
  /** The games of a category as the player asked for them, and the choices its buttons offer: once per change of what is known. */
  const browsedList = (key: string, list: Merged[], c: Choice, place?: string) => {
    const k = [key, c.sort, c.where, c.price, dv].join('|');
    if (sorted.current?.key !== k || sorted.current.of !== list) { const f = browsed(place); sorted.current = { key: k, of: list, list: remember(browse(list, c, f)), buttons: choicesFor(list, c, f, french, { locale }) }; }
    return sorted.current;
  };
  /** A choice made on a button of the bar: the first page again, the focus kept on the button. */
  const choose = (key: string, c: Partial<Choice>, id: string) => {
    choices.set(key, c); setTurned({ q: '', page: 0 }); kept.tile = ''; delete kept.tiles[open]; order.current = { q: '', keys: [] };
    redraw((n) => n + 1);
    giveFocus(tillNextPress(() => (page.current?.querySelector(`[data-nd-choice="${id}"]`) || page.current?.querySelector('[data-nd-choice]')) as HTMLElement | null), [60, 200, 400]);
  };
  const barButtons = (key: string, c: Choice, b: Buttons, short: boolean) => {
    const of = <K extends string>(id: keyof Choice, name: string, all: string, list: { id: K; label: string }[], ok: string) => {
      if (!list.length) return null;
      const now = list.find((x) => x.id === c[id]) || list[0], first = now === list[0], words = buttonWords(name, now.label, french);
      const openMenu = (e?: any) => showContextMenu(<Menu label={name}>{list.map((x) => <MenuItem key={x.id} selected={x === now} onSelected={() => choose(key, { [id]: x.id } as Partial<Choice>, id)}>{x.label}</MenuItem>)}</Menu>,
        (e?.currentTarget as any) || page.current?.querySelector(`[data-nd-choice="${id}"]`) || undefined);
      return <CxButton key={id} data-nd-choice={id} size="meta" on={first ? undefined : true} aria-label={words} onClick={openMenu as () => void} legend={{ ok, menu: tr('Options du magasin', 'Store options') }}
        style={{ flex: '0 0 auto', minHeight: LIST.control, padding: '0 18px', fontWeight: 500, whiteSpace: 'nowrap' }}><span data-nd-said="">{short ? (first ? all : now.label) : words}</span><FaChevronDown aria-hidden="true" style={{ marginLeft: 10, width: 11, height: 11, verticalAlign: 'baseline' }} /></CxButton>;
    };
    return [of('sort', tr('Trier', 'Sort'), tr('Pertinence', 'Relevance'), b.sort, tr('Trier', 'Sort')), of('where', tr('Où', 'Where'), tr('Tous les lieux', 'Everywhere'), b.where, tr('Filtrer', 'Filter')),
      of('price', tr('Prix', 'Price'), tr('Tous les prix', 'Any price'), b.price, tr('Filtrer', 'Filter'))].filter(Boolean);
  };
  /** ▲ ▼ in the bar: ▼ to the game under the button (what an empty page offers, without any), ▲ is an edge. */
  const barSteps = (e: any): boolean => {
    const b = Number(e?.detail?.button), at = (page.current?.querySelector('[data-nd-bar] .gpfocus') || page.current?.ownerDocument?.activeElement) as HTMLElement | null;
    if (b === up) return true;
    if (b !== Number((GamepadButton as any)?.DIR_DOWN ?? 10) || !at) return false;
    const to = nearest([...(page.current?.querySelectorAll(`[data-nd-grid] [data-nd-shelf="0"] :is(${LISTED})`) || [])] as HTMLElement[], at) || page.current?.querySelector('[data-nd-empty] [data-cx-button]') as HTMLElement | null;
    if (to) cxTakeFocus(to, '');
    return true;
  };
  // (its button is no main one: the filter in focus above it is the one filled)
  const noMatch = (key: string) => <div data-nd-empty="" style={{ paddingTop: 150 }}><div style={{ fontSize: cxFont('title'), fontWeight: 500 }}>{tr('Aucun jeu avec ces filtres', 'No game with these filters')}</div>
    <CxButton style={{ marginTop: 20 }} onClick={() => choose(key, { where: 'all', price: 'all' }, 'where')}>{tr('Tout afficher', 'Show all')}</CxButton></div>;
  const whole = (lists: Lists, id: string) => { const l = lists.get(id); return l?.tiles.length ? { id, n: l.tiles.length } : undefined; };
  let body: JSX.Element;
  let first: Merged | undefined;
  let scene = true;   // the rubric has a scene (never the search nor Options)
  jump.current = []; eyes.current = 0;
  /** The row of « À suivre »: how many of its games have news beside its title; « Tout voir » when they do not all show at once. */
  const watchShelf = (l: Merged[], lists: Lists, row: number, of: number, large: boolean) => <Shelf version={dv} key={WATCHING} title={watchTitle()} list={l.slice(0, WATCH_ROW)} count={l.length} row={row} all={l.length > LARGE ? whole(lists, WATCHING) : undefined} of={of} rubric={open} mixed large={large}
    note={newsCount(l.map((t) => newsNow(offered(t))), french) || undefined} said={saidAt(row)} />;
  const saidAt = (row: number) => (note?.where === 'page' && nav.row === row ? note : undefined);
  if (open !== 'genres') ahead.current = undefined;
  if (open === 'tonight') {
    const tn = tonightNow();
    remember([...tn.picks, ...tn.evenings, ...tn.done, ...(tn.drawn ? [tn.drawn] : [])]);
    const over = tr('Marquer terminé', 'Mark finished');
    // the game drawn at random stands at the head of the first shelf, beside the tile that draws another one
    const head = [...(tn.drawn ? [tn.drawn] : []), ...tn.picks];
    const shelvesOf: { title: string; list: Merged[]; done?: boolean }[] = [...(head.length ? [{ title: tn.picks.length ? tonightKind : tr('Au hasard', 'Picked at random'), list: head }] : []),
      ...(tn.evenings.length ? [{ title: tr('À finir en une soirée', 'Finish in one evening'), list: tn.evenings }] : []), ...(tn.done.length ? [{ title: tr('Terminés', 'Finished'), list: tn.done, done: true }] : [])];
    first = shelvesOf[0]?.list[0];
    jump.current = shelvesOf.map((x) => x.title);
    const draw = tn.more || tn.drawn ? <PlainTile key="draw" w={m.shelf.tile.w} icon="draw" data="data-nd-draw" words={tn.drawn ? tr('Un autre au hasard', 'Another at random') : tr('Au hasard', 'Pick at random')} ok={tr('Tirer un jeu', 'Pick a game')}
      off={!tn.more} onPress={drawOne} onFocusTile={(el) => { nav.row = 0; keepRow(el); }} /> : null;
    // one shelf in the first frame, the others in the next ones (cap), the focused one with the first
    body = shelvesOf.length ? <>{cap(shelvesOf).map((x, n) => <Shelf version={dv} key={x.title} title={x.title} list={x.list} row={n} of={shelvesOf.length} rubric={open} noSpread mixed={false} evening lead={n ? undefined : draw}
      said={saidAt(n)} onY={x.done ? setUnfinished : setFinished} yWords={x.done ? tr('Retirer la marque', 'Remove the mark') : over} />)}</>
      : empty(tr('Rien de particulier ce soir', 'Nothing in particular tonight'), tr('Les jeux installés presque terminés, laissés en route ou jamais lancés apparaissent ici.', 'Installed games almost finished, left halfway or never played show here.'),
        ...(tn.more ? [{ label: tr('Un jeu au hasard', 'Pick a game at random'), run: drawOne }] : []));
    tonightList.current = [...head, ...tn.evenings, ...tn.done];
  } else if (open === 'options') {
    scene = false;
    body = <OptionsView sources={list} again={() => { steamDetails.renew(true); steamStoreFacts.renew(true); renewSourceFacts(); sheetSearch.renew(); versionSearch.renew(); retry(); }} />;
  } else if (open === 'search') {
    scene = false;
    const data = dataOf('search') as SearchData, filesOpen = opened === found.q && !!found.q;
    // « Tout / PC / Consoles / Jouable maintenant », for this search
    const wKey = `search\n${found.q}`, choice = choices.of(wKey), only = (l: Merged[]) => browse(l, choice, () => ({}));
    const buttons = found.q ? choicesFor([...data.tiles, ...data.files], choice, () => ({}), french, { reduced: true }) : { sort: [], where: [], price: [] };
    // the words name a genre (« course », « coop »), or the free games: its cell stands before the results
    const named = found.q && list.some((x) => x.id === 'steam') ? listAsked(found.q) : undefined;
    const every = filesOpen ? [...data.tiles, ...data.files] : data.tiles;
    const all1 = remember(only(every)), now = new Map(all1.map((x) => [x.key, x]));
    // (a slower source is still searched: the page goes on without it, its games come in after those shown)
    const late = found.late.filter((id) => list.some((x) => x.id === id && typeof x.search === 'function')), coming = found.waiting > 0 || (late.length > 0 && !every.length);
    const files = filesOpen || found.waiting > 0 || late.length ? 0 : only(data.files).length;   // counted once every source answered: the tile does not move
    const oKey = `${found.q}\n${choice.where}`;
    if (order.current.q !== oKey) order.current = { q: oKey, keys: [] };
    const results = heldOrder(all1, nav.last === 'tile' ? order.current.keys.filter((k) => now.has(k)) : []);
    order.current.keys = results.map((x) => x.key);
    // a source still searched, else one silent (or all of them: offline), said once the page no longer waits
    const searchable = list.filter((x) => typeof x.search === 'function').length;
    const quiet = !found.q || found.waiting > 0 ? '' : late.length ? lateLine(late, french, cxFrenchSpaces) : silentLine(found.silent, searchable, french, cxFrenchSpaces);
    const allQuiet = !!quiet && !late.length && found.silent.length >= searchable;
    const before = named ? 1 : 0, pages = Math.max(1, Math.ceil((before + results.length + (files ? 1 : 0)) / m.list.size));
    // the page of the tile left (B from its sheet), else the one turned to
    const leftAt = turned.q === found.q ? turned.page : ((n) => (n < 0 ? 0 : Math.floor((n + before) / m.list.size)))(results.findIndex((x) => x.key === kept.tile));
    const pageNow = Math.min(leftAt, pages - 1);
    const onPage = turnTo(found.q);
    const gone = data.away ? tr(`${data.away} masqué${data.away > 1 ? 's' : ''}`, `${data.away} hidden`) : '';
    const count = !found.q || found.waiting > 0 || !results.length ? '' : `${filtered(choice) ? countSaid(results.length, every.length, french) : countWords(results.length)}${gone ? ` · ${gone}` : ''}${pages > 1 ? ` · ${tr(`Page ${pageNow + 1} sur ${pages}`, `Page ${pageNow + 1} of ${pages}`)}` : ''}`;
    const proposed = !found.q && !closed && list.some((x) => x.id === 'steam') ? FIRST_GENRES.filter((id) => !m.narrow || id !== 'platformer').map((id) => cellOf(genreOf(id)!)) : [];
    const ask = emptyField(m, recents.list().length, proposed.length > 0);
    // Enter asks the search from a physical or remote keyboard and from Steam's virtual keyboard (searchKeep.enterProps)
    // No spelling check under the words typed (a title is no sentence); the virtual keyboard closes on Enter
    const bar = <Focusable flow-children="row" style={{ position: 'absolute', left: 0, right: 0, top: LIST.bar - TOP, height: LIST.control, display: 'flex', alignItems: 'center', gap: 12 }}>
      <div data-cx-search="" style={{ flex: '1 1 0', minWidth: 220, maxWidth: 560, position: 'relative' }}>
        <Focusable data-nd-field="" flow-children="row" onGamepadDirection={(e: any) => Number(e?.detail?.button) === up} {...cxLegend({ ok: tr('Écrire', 'Type'), menu: tr('Options du magasin', 'Store options') })}>
          <style>{FIELD_CSS}</style>
          <TextField label="" value={q}
            {...({ placeholder: tr('Rechercher un jeu', 'Search for a game'), spellCheck: false, autoCorrect: 'off', autoCapitalize: 'off', ...enterProps(() => typed.current, entered, tr('Rechercher', 'Search')) } as any)}
            onChange={(e: any) => { const v = String(e?.target?.value ?? ''); typed.current = v; setQ(v); }}
            onFocus={() => { nav.last = 'field'; }} onBlur={() => run(typed.current)} /></Focusable>
        <FaSearch aria-hidden="true" style={{ position: 'absolute', left: 20, top: '50%', width: 18, height: 18, marginTop: -9, color: cx.dim, pointerEvents: 'none' }} />
      </div>
      {buttons.where.length ? <Focusable data-nd-bar="" flow-children="row" onGamepadDirection={barSteps} style={{ flex: '0 0 auto' }}>{barButtons(wKey, choice, buttons, true)}</Focusable> : null}
      <div data-nd-found="" style={{ marginLeft: 'auto', maxWidth: 420, textAlign: 'right', fontSize: cxFont('meta'), lineHeight: 1.35, color: cx.dim, fontVariantNumeric: 'tabular-nums' }}>{note?.where === 'page' ? <SaidLine words={m.big ? note.short : note.text} />
        // (two lines at most: at a large text this one takes the count's place)
        : quiet && !allQuiet && m.big ? null : count}{quiet && !allQuiet ? <div data-nd-silent={late.length ? 'late' : ''}>{quiet}</div> : null}</div>
    </Focusable>;
    body = <div style={{ position: 'relative', paddingTop: LIST.top - TOP, minHeight: m.h - m.top - m.legend, boxSizing: 'border-box' }}>
      {bar}{doorEl()}
      {!found.q && recents.list().length > 0 && <CxSection title={tr('Recherches récentes', 'Recent searches')} style={{ marginTop: 0, maxWidth: 720 }}>
        {recents.list().slice(0, ask.recents).map((r) => <CxRow key={r} label={r} legend={{ ok: tr('Rechercher', 'Search') }} props={{ 'data-nd-recent': '' }}
          onActivate={() => { typed.current = r; setQ(r); run(r); giveFocus(() => page.current?.querySelector('[data-nd-tile]') as HTMLElement | null, [300, 700, 1200]); }} />)}
      </CxSection>}
      {results.length || named ? <Results list={results} page={pageNow} pages={pages} onPage={onPage} rubric={open} version={dv} lead={named ? <GenreCell key="genre" apart cell={{ ...cellOf(named), said: named.genre ? tr(`Genre : ${named.fr}`, `Genre: ${named.en}`) : undefined, note: genreLists.get(named.id) ? countWords(genreData(named.id).tiles.length) : '' }} lead={named.genre ? tr('Genre', 'Genre') : undefined}
          w={m.list.tile.w} h={m.list.tile.h} row={0} onPress={() => acts.all(GENRE + named.id, 0)} /> : undefined}
        last={files ? <PlainTile key="files" w={m.list.tile.w} icon="files" data="data-nd-files" words={tr(`Voir aussi ${files} fichier${files > 1 ? 's' : ''}`, `See ${files} more file${files > 1 ? 's' : ''}`)} note={tr('Jeux non reconnus', 'Unrecognized games')}
          ok={tr('Afficher', 'Show')} onPress={() => { const n = results.length + before; setOpened(found.q); onPage(Math.floor(n / m.list.size), Math.floor((n % m.list.size) / m.list.columns), n % m.list.columns); }} /> : undefined} />
        : closed ? <div style={{ marginTop: -80 }}>{noPlace()}</div> : !found.q ? (recents.list().length ? null : <div style={{ marginTop: -80 }}>{empty(tr('Cherchez dans tous les magasins à la fois', 'Search every store at once'), tr('Un titre, une série ou un genre : vos jeux, le Catalogue, le Magasin Steam et les consoles répondent ensemble.', 'A title, a series or a genre: your games, the Catalog, the Steam Store and the consoles answer together.'))}</div>) : coming ? gridFrames
          : filtered(choice) && every.length ? <div style={{ marginTop: -80 }}>{noMatch(wKey)}</div>
          : <div style={{ marginTop: -80 }}>{allQuiet ? offlineView() : data.away ? empty(tr(`Aucun autre jeu pour « ${found.q} »`, `No other game for “${found.q}”`), data.away > 1 ? tr(`${data.away} jeux masqués portent ce nom. Ils se réaffichent dans les options du magasin.`, `${data.away} hidden games go by that name. They can be shown again in the store options.`)
            : tr('Un jeu masqué porte ce nom. Il se réaffiche dans les options du magasin.', 'A hidden game goes by that name. It can be shown again in the store options.'), openOptions) : empty(tr(`Aucun jeu trouvé pour « ${found.q} »`, `No game found for “${found.q}”`), tr('Essayez un autre titre, ou moins de mots.', 'Try another title, or fewer words.'))}</div>}
      {proposed.length ? <CxSection title={tr('Genres', 'Genres')} style={{ marginTop: recents.list().length ? 24 : 44 }}><GenreRows cells={proposed} columns={proposed.length} w={(m.w - RAIL - 2 * PAGE - (proposed.length - 1) * GENRE_GAP) / proposed.length} h={ask.cell} onOpen={(id) => acts.all(id, 0)} /></CxSection> : null}
    </div>;
  } else if (open === 'list') {
    // a category's page: its title and how many games, its three buttons, its games by pages of two rows
    scene = false;
    const l = kept.list!, cat = categoryOf(l), genre = l.id.startsWith(GENRE) ? l.id.slice(GENRE.length) : '', coming = genre ? genreLists.waiting(genre) : waiting, silentNow = genre ? !coming && !genreLists.get(genre) : offline, key = `${l.from}\n${l.id}`, choice = choices.of(key);
    const { list: games, buttons } = browsedList(key, cat?.tiles || [], choice, cat?.place), oKey = [key, choice.sort, choice.where, choice.price].join('\n');
    if (order.current.q !== oKey) order.current = { q: oKey, keys: [] };
    const results = heldOrder(games, nav.last === 'tile' ? order.current.keys : []);
    order.current.keys = results.map((x) => x.key);
    const pages = Math.max(1, Math.ceil(results.length / m.list.size)), at = turned.q === oKey ? turned.page : Math.max(0, Math.floor(results.findIndex((x) => x.key === kept.tile) / m.list.size));
    const pageNow = Math.min(at, pages - 1), total = cat?.tiles.length || 0;
    if (l.id === WATCHING) eyes.current = total;
    const counted = [total ? countSaid(results.length, total, french) : '', pages > 1 ? tr(`Page ${pageNow + 1} sur ${pages}`, `Page ${pageNow + 1} of ${pages}`) : cat?.note || ''].filter(Boolean).join(' · ');
    // the buttons say their name (« Trier : Prix ») while the title keeps its line beside them, else their value alone
    const said = (short: boolean) => (['sort', 'where', 'price'] as const).reduce((w, id) => { const list = buttons[id] as { id: string; label: string }[], now = list.find((x) => x.id === choice[id]) || list[0];
      return now ? w + 12 + 62 + lineWidth(short ? now.label : buttonWords(id === 'sort' ? tr('Trier', 'Sort') : id === 'where' ? tr('Où', 'Where') : tr('Prix', 'Price'), now.label, french), 500, m) : w; }, 0);
    const room = m.w - RAIL - 2 * PAGE, title = cat?.title || '', titleW = Math.max(lineWidth(title, 500, m) * 1.375, lineWidth(counted, 400, m)) + 24;
    const told = note?.where === 'page' ? <SaidLine words={lineWidth(note.text, 500, m) + 24 + said(titleW + said(false) > room) < room ? note.text : note.short} /> : null;
    const short = titleW + said(false) > room, tight = short && titleW + said(true) + 60 > room;
    const head = <Focusable data-nd-bar="" flow-children="row" onGamepadDirection={barSteps} style={{ position: 'absolute', left: 0, right: 0, top: LIST.bar - TOP, height: LIST.control, display: 'flex', alignItems: 'center', gap: 12 }}>
      <div data-nd-list-title="" style={{ flex: '1 1 0', minWidth: 0, marginRight: 12 }}>
        {tight ? <h2 style={{ margin: 0, fontSize: cxFont('meta'), fontWeight: 500, lineHeight: 1.12, color: cx.text, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' } as CSSProperties}>{title}<span data-nd-count="" style={{ fontWeight: 400, color: cx.dim, fontVariantNumeric: 'tabular-nums' }}> · {told || counted}</span></h2>
          : <><h2 style={{ margin: 0, fontSize: cxFont('title'), fontWeight: 500, lineHeight: 1.2, color: cx.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{title}</h2>
            <div data-nd-count="" style={{ fontSize: cxFont('meta'), lineHeight: 1.25, color: cx.dim, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{told || counted}</div></>}
      </div>
      {barButtons(key, choice, buttons, short)}
    </Focusable>;
    body = <div style={{ position: 'relative', paddingTop: LIST.top - TOP, minHeight: m.h - m.top - m.legend, boxSizing: 'border-box' }}>
      {head}{doorEl()}
      {results.length ? <Results list={results} page={pageNow} pages={pages} onPage={turnTo(oKey)} rubric={open} version={dv} ranked={!!cat?.ranked && isPlain(choice)} rules={{ place: cat?.place, mixed: !!cat?.mixed, quiet: quietOf(cat?.tiles || []) }}
        onTop={(at) => { const to = nearest([...(page.current?.querySelectorAll('[data-nd-choice]') || [])] as HTMLElement[], at || page.current!); if (to) cxTakeFocus(to, ''); }} />
        : <div style={{ marginTop: -80 }}>{total ? noMatch(key) : coming ? null : gaming && genre ? afterGame() : silentNow ? offlineView() : nothingNew()}</div>}
      {!results.length && !total && coming ? gridFrames : null}
    </div>;
  } else if (open === 'genres') {
    // the genres, whole on the screen: a cell each; before them the games close to the one played lately (after them when they come once
    // the page is drawn: no cell moves under the focus)
    scene = false;
    const b = becauseOf(), near: Cell[] = b ? [{ id: BECAUSE, name: b.title, covers: fanOf(b.title, b.list.map((t) => coverOf(t)).filter(Boolean)) }] : [];
    ahead.current ??= !!b;
    const cells: Cell[] = ahead.current ? [...near, ...GENRES.map(cellOf)] : [...GENRES.map(cellOf), ...near];
    const g = genreGrid(m, cells.length, { width: m.w - RAIL - 2 * PAGE, head: GENRE_HEAD + GENRE_FOOT });
    body = <div style={{ position: 'relative', paddingTop: GENRE_HEAD, minHeight: m.h - m.top - m.legend, boxSizing: 'border-box' }}>{doorEl()}<GenreRows cells={cells} columns={g.columns} w={g.w} h={g.h} onOpen={(id) => acts.all(id, 0)} /></div>;
  } else if (open === 'elsewhere') {
    const { shops, watch: eye, lists } = dataOf('elsewhere') as OwnedData;
    first = spread(shops[0]?.[1] || eye, hasPicture)[0];
    jump.current = [...shops.map(([shop]) => shop), ...(eye.length ? [watchTitle()] : [])];
    eyes.current = eye.length;
    const of = jump.current.length;
    body = of ? <>{cap<[string, Merged[]] | null>([...shops, ...(eye.length ? [null] : [])]).map((x, n) => (!x ? watchShelf(eye, lists, n, of, false)
      : <Shelf version={dv} key={x[0]} title={x[0]} list={x[1]} count={lists.get(x[0])?.tiles.length} row={n} all={whole(lists, x[0])} of={of} rubric={open} mixed={false} said={saidAt(n)} />))}</>
      : empty(tr('Tous vos jeux possédés sont installés', 'Every game you own is installed'));
  } else {
    const { sh, mixed, retroRows, lists, because: near, watch: eye } = dataOf(open) as ShelvesData;
    eyes.current = eye.length;
    first = spread(eye, hasPicture)[0] || spread(mixed, hasPicture)[0] || spread(open === 'retro' ? retroRows[0]?.tiles || [] : sh[0]?.t || [], hasPicture)[0];
    if (open !== 'retro' && !eye.length && !mixed.length && sh[0]?.s.id === RANKED) first = sh[0].t[0];
    const base = eye.length || mixed.length ? 1 : 0;   // the head row, always drawn; the others come frame by frame
    // the shelves' names in their order (≡ « Aller à une rangée », LT / RT, « 2 / 9 »)
    const picked = tr('Sélection du moment', 'Picked for now');
    jump.current = [...(eye.length ? [watchTitle()] : []), ...(mixed.length ? [picked] : []), ...(open === 'retro' ? retroRows.map((r) => familyTitle(r.family, r.tiles)) : sh.map((x) => x.s.title)), ...(near ? [near.title] : [])];
    const of = jump.current.length;
    const some = open === 'retro' ? retroRows.length : sh.length || mixed.length || eye.length;
    const pickedShelf = (row: number) => <Shelf version={dv} key={PICKED} title={picked} list={mixed} row={row} all={whole(lists, PICKED)} of={of} rubric={open} mixed large said={saidAt(row)} />;
    body = some ? <>
      {eye.length ? watchShelf(eye, lists, 0, of, true) : mixed.length ? pickedShelf(0) : null}
      {open === 'retro' ? cap(retroRows, base).map((r, n) => <Shelf version={dv} key={r.family} title={familyTitle(r.family, r.tiles)} list={r.tiles} row={base + n} all={whole(lists, r.family)} of={of} rubric={open} mixed={r.family === OTHER || r.family === MULTI} said={saidAt(base + n)} />)
        : cap([...(eye.length && mixed.length ? [PICKED] : []), ...sh, ...(near ? [near] : [])], base).map((x, n) => typeof x === 'string' ? pickedShelf(base + n) : !('s' in x) ? <Shelf version={dv} key={BECAUSE} title={x.title} list={x.list} row={base + n} all={whole(lists, BECAUSE)} of={of} rubric={open} mixed said={saidAt(base + n)} />
          : <Shelf version={dv} key={x.s.source.id + x.s.title} title={x.s.title} list={x.t} row={base + n} all={whole(lists, shelfId(x.s))} of={of} rubric={open} place={x.s.source.id}
          ranked={x.s.id === RANKED} noSpread={x.s.id === RANKED} mixed={false} large={open === 'featured' && !base && !n} note={x.s.source.id === 'steam' ? tr('sur Steam', 'on Steam') : undefined} said={saidAt(base + n)} />)}
    </> : closed ? noPlace() : gaming && !shelves.length ? afterGame() : offline ? offlineView() : waiting && cold ? skeleton : waiting ? offlineView() : nothingNew();
  }
  // …the year of its games of Consoles and of those GameDeck installed, asked once each (their shelf is drawn before it is known whose they are)
  useEffect(() => { if (open === 'tonight' && !gaming) { wantRomYears(tonightList.current); acts.want(tonightList.current.map(adoptedId)); } });
  // At rest, the scene shows the first tile of the first shelf (where ▶ goes); the focus on a tile takes over
  useEffect(() => { if (first) stage.rest(first.key, first); }, [first?.key, open]);
  // a category's page asks Steam once for what sorts its games (their price, their date, their reviews), then their sources for those
  // Steam does not sell, once a sort or a price is chosen — never during a game, nothing asked twice (the caches' own rule)
  const wanted = open === 'list' && !sheet ? kept.list : null, asked = wanted ? categoryOf(wanted)?.tiles : undefined;
  const chosen = wanted ? choices.of(`${wanted.from}\n${wanted.id}`) : PLAIN, sorts = chosen.sort !== 'relevance' || chosen.price !== 'all';
  useEffect(() => {
    if (!asked?.length || gaming) return;
    acts.want(asked.map((t) => t.steam));
    if (sorts) for (let n = 0; n < asked.length; n += 24) acts.wantSources(asked.slice(n, n + 24));
  }, [asked, sorts, gaming]);
  // the lists of the genres on screen, two calls at a time, never during a game: the page's grid, the search's six, the genre its words name
  const genresShown = sheet || gaming ? '' : open === 'genres' ? GENRES.map((g) => g.id).join() : open === 'list' && kept.list?.id.startsWith(GENRE) ? kept.list.id.slice(GENRE.length) : open === 'search' ? (found.q ? listAsked(found.q)?.id || '' : FIRST_GENRES.join()) : '';
  useEffect(() => { if (genresShown) wantGenres(genresShown.split(',')); }, [genresShown, list, tried]);
  // the look of the stores' place (accent.ts), handed down by a box of no size
  const style: CSSProperties = { display: 'contents', ...storeLook };
  // the column scrolls by whole shelves (discoverTiles.keepRow), never by the kit's own room above and under a line
  useLayoutEffect(() => {
    const col = page.current?.querySelector('[data-cx-main]') as HTMLElement | null;
    if (col) { const own = !scene && !paged; col.style.scrollPaddingTop = own ? `${CX_SCROLL_TOP}px` : '0px'; col.style.scrollPaddingBottom = own ? '96px' : '0px'; }   // (Options: the kit's own room, a line never comes in under the legend)
  }, [open, sheet]);
  // While the sheet is open the page under it is not drawn — nothing under it takes the focus, nor ▼ / ▶
  if (sheet) return <div ref={page} style={style}><SheetOf key={sheet.key} t={sheet} all={all} prefer={prefer} onClose={closeSheet} onOffer={onOffer} onOptions={() => gameMenu(page.current?.querySelector('[data-cx-sheet] .gpfocus'), sheet)} focusOffer={focusOffer}
    onMore={sheetDoors.sheet} doors={sheetDoors} note={note && note.where !== 'page' ? note as Note & { where: 'sheet' | 'more' } : null} onAll={() => { under.current = []; kept.sheet = ''; kept.fromHome = false; setSheet(null); pick('retro'); giveFocus(() => page.current?.querySelector('[data-nd-tile]') as HTMLElement | null, [100, 300, 600]); }} /></div>;
  // the content starts under Steam's bar (the kit's own room is taken back) and at the store's one left edge, whatever the density;
  // its foot leaves the last shelf drawn the room to take the first one's place, even in the first moments, when the page still
  // covers the room of Steam's bar and its column is that much taller (it stopped 22 px short, the next title under the legend)
  const wide = scene || paged, after = Math.max(0, Math.ceil(m.h - m.shelf.foot + m.top - 128));
  return <div ref={page} style={style}>
    <style>{RING_CSS}</style>
    <CxRailPage title={tr('Découvrir', 'Discover')} rubrics={rubrics} open={over} onPick={onPick} onBack={open === 'list' ? closeList : undefined}>
      <Focusable data-nd-rubric={open} flow-children="column" navEntryPreferPosition={NavEntryPositionPreferences.FIRST} onMenuButton={open === 'options' ? undefined : toOptions} onGamepadDirection={upEdge}
        onButtonDown={scene ? ends : open === 'list' ? noBumpers : undefined} {...(open === 'list' ? { onCancelButton: (e: any) => { try { e?.stopPropagation?.(); } catch { /* a plain event */ } closeList(); }, ...cxLegend({ cancel: tr('Retour', 'Back'), lb: '', rb: '' }) } : {})} {...(scene && jump.current.length > 1 ? { actionDescriptionMap: { [LT]: tr('Haut', 'Top'), [RT]: tr('Bas', 'Bottom') } } : {})}
        {...(open === 'options' && fromSheet.current ? { onCancelButton: (e: any) => { if (backToSheet()) { try { e?.stopPropagation?.(); } catch { /* a plain event */ } } }, ...cxLegend({ cancel: fromSheet.current.key ? tr('Revenir au jeu', 'Back to the game') : tr('Retour', 'Back') }) } : {})}
        style={{ position: 'relative', display: 'flex', flexDirection: 'column', ...(wide ? { margin: `calc(-1 * ${cxSpace('xl')}) calc(${PAGE}px - ${cxSpace('page')}) ${paged ? '-128px' : 0}`, paddingBottom: paged ? 0 : after } : { gap: cxSpace('xxl') }) }}>
        {paged ? null : doorEl()}
        {/* sticky at the page's top: the scene's own height, the column's edge to the screen's */}
        {scene && first && <div data-nd-stage-wrap="" style={{ position: 'sticky', top: `calc(-1 * ${cxSpace('xl')})`, zIndex: 3, marginInline: -RING, paddingInline: RING, marginBottom: SHELF.above - SHELF.toNext, background: cx.ink }}>
          <DiscoverStage stage={stage} lookOf={lookOf} told={stageTold} onX={go} measure={m} />
        </div>}
        {scene ? <div style={{ display: 'flex', flexDirection: 'column', gap: SHELF.toNext, ...(first ? { paddingTop: SHELF.toNext } : {}) }}>{body}</div> : body}
      </Focusable>
    </CxRailPage>
  </div>;
}
/** The search's empty field, whole on the screen: how many recent searches it shows, how tall the genres' cells under them are (none past
 *  Steam's legend). */
export function emptyField(m: { h: number; s: number; legend: number }, recents: number, genres: boolean): { recents: number; cell: number } {
  if (!genres) return { recents, cell: 0 };
  const title = 30 * m.s + 12, line = 26 * m.s + 30, room = m.h - m.legend - LIST.top - 20 - (24 + title), least = 146 * m.s;
  const n = recents ? Math.max(1, Math.min(recents, Math.floor((room - title - least) / line))) : 0;
  return { recents: n, cell: Math.floor(Math.min(200 * Math.min(m.s, 1.15), room - (n ? title + n * line : 250 * m.s))) };
}
const GENRE_HEAD = 20, GENRE_FOOT = 24;
const NOTE_MS = 6000, MENU_MS = 60;
/** Where a tile stands: its shelf, its column, the games beside it (the next one first), for the focus once it is hidden. */
type Beside = { row: number; col: number; keys: string[] };
const beside: { at: Beside | null } = { at: null };
export function besideOf(el: HTMLElement | null): Beside | null {
  const box = el?.closest('[data-nd-shelf]') || el?.closest('[data-nd-more]');
  if (!el || !box) return null;
  const row = [...box.querySelectorAll('[data-nd-tile]')], n = row.indexOf(el);
  return { row: Number(box.getAttribute('data-nd-shelf')) || 0, col: Math.max(0, n), keys: [row[n + 1], row[n - 1]].map((e) => e?.getAttribute('data-nd-tile') || '').filter(Boolean) };
}
/** The store's one focus: a button wears the ring its tiles and its offers wear (the kit gives it to a main button only). */
const RING_CSS = `[data-nd-rubric] .${CX_BUTTON_CLASS}.${CX_BUTTON_FOCUS_CLASS}{box-shadow:${cx.ringArt} !important;}`;
/** Steam's own field in the store's shape: a pill on the raised ground, its magnifier inside; in focus, the store's one ring (a caret
 *  alone is not seen from a couch). */
const FIELD_CSS = `[data-nd-field] input{height:${LIST.control}px !important;box-sizing:border-box !important;padding:0 20px 0 50px !important;border-radius:24px !important;border:1px solid ${cxMix(cx.text, 24)} !important;background:${cx.raised} !important;color:${cx.text} !important;font-size:${cxFont('body')} !important;}
[data-nd-field] input::placeholder{font-style:normal;color:${cx.dim};opacity:1}
[data-nd-field] input:focus,[data-nd-field] .gpfocus input{border-color:transparent !important;box-shadow:${cx.ringArt} !important;}`;

// ---- the home's row --------------------------------------------------------------------------------------------------------

/** The tiles of the home's row: 10 at most, taken in turn from each source, without what is installed, owned (in any store) or hidden; read while
 *  the home is shown and no game runs, at most every 6 hours per source. */
export function useDiscoverRow(live: boolean): Merged[] {
  const [, redraw] = useState(0);
  const { list, news } = useStores(live, false, () => redraw((n) => n + 1));
  useEffect(() => { if (live) void refreshHere(() => redraw((n) => n + 1)); }, [live, list, news]);
  useState(() => { forgetBroken(); return 0; });
  const index = here();
  const p = prefs();
  const all = useMemo(() => preferred(row(list.map((s) => featured.get(keyOfSource(s)).flatMap((sh) => sh.items)), list, hidesOf(p), 20, index, p.adult, ownedElsewhere()).filter((t) => !mine(t) || beingInstalled(t)).slice(0, 10), p.discoverPrefer),
    [featured.version(), list, index, hidesOf(p), p.adult, p.discoverPrefer, ownedElsewhere()]);
  // A tile whose every picture failed leaves the row (never a fallback card at a place of honour)
  useEffect(() => { const f = () => redraw((n) => n + 1); brokenTold.cbs.add(f); return () => { brokenTold.cbs.delete(f); }; }, []);
  // the same list while nothing of it changed: the row is not drawn again at each step of the focus
  // (the row proposes: a game the player owns on Steam, whatever the source that puts it forward, is in « Possédés »)
  return useMemo(() => remember(all.filter((t) => hasPicture(t) && !(t.steam && steamState(t.steam) !== 'available'))), [all, brokenVersion()]);
}

/** A tile's name in the home's row, as in Découvrir, and what tells apart two games of one name (sameNames.ts), by tile. */
export const rowName = (t: Merged, note: string | undefined) => nameWith(acts.name(t), note);
export const rowNames = (list: Merged[]) => namesApart(list, acts.year, french, acts.name);
/** The row's caption of a tile: its best offer's place (« Magasin Steam », « Catalogue »). Short —
 *  « Baldur's Gate 3 · Catalogue », never five pieces (« · GameDeck · Disponible · 2 offres »); the sheet says the rest. */
export const rowPlace = (t: Merged | undefined) => (t?.pc ? captionOf(t) : placeOf(t?.offers[0]));
/** The tile of the home's row whose sheet or source was opened, and when the player came back from it (B): the home then opens on that
 *  very tile; any other way back to the home (Steam's button, a shortcut, the wake) opens it on its games. */
export const rowBack = { key: '', at: 0 };
const ROW_BACK_MS = 5 * 60000;
export const takeRowBack = (now = Date.now()): string => { const k = rowBack.key && now - rowBack.at < ROW_BACK_MS ? rowBack.key : ''; rowBack.key = ''; rowBack.at = 0; return k; };
/** A on the home's row: the game's sheet, in Découvrir. */
export function openFromRow(t: Merged) { remember([t]); openDiscover(t.key); rowBack.key = t.key; rowBack.at = 0; }
/** X on the home's row: the main offer's verb, straight away. */
export function doFromRow(t: Merged) { rowBack.key = t.key; rowBack.at = Date.now(); const now = offered(t); void act(now.offers[0], [...sources(), LIBRARY], now); }
const sayHidden = (name: string) => novaToast({ title: tr('Jeu masqué', 'Game hidden'), body: tr(`${name} n’est plus dans Découvrir. Pour le réafficher : Découvrir › Options › Jeux masqués.`, `${name} is no longer in Discover. To show it again: Discover › Options › Hidden games.`) });
/** ≡ on a game of the home's row: that game's own menu, as in Découvrir. `gone`: the row lost it, the focus is to be given to its neighbour. */
export function rowMenu(t: Merged, at?: EventTarget | null, gone?: () => void) {
  const whole = tiles.get(t.key) || t, name = acts.name(t), on = !!watched(prefs().watch, whole), may = on || !(mine(whole) || !canWatch(whole) || addOnTile(whole));
  const watch = () => {
    const was = prefs().watch, next = on ? removeWatch(was, whole) : addWatch(was, whole, name, knownNow(offered(whole)));
    if (next !== was) savePrefs({ watch: next });
    novaToast(next === was ? { title: tr('Liste À suivre pleine', 'Watching list full'), body: tr(`${WATCH_MOST} jeux au plus.`, `${WATCH_MOST} games at most.`) }
      : { title: on ? tr('Retiré d’À suivre', 'Removed from Watching') : tr('Ajouté à À suivre', 'Added to Watching'), body: name });
  };
  const hide = () => { savePrefs({ hiddenStore: hideGame(prefs().hiddenStore, whole, name) }); sayHidden(name); gone?.(); };
  showContextMenu(<Menu label={name}>{may ? <MenuItem onSelected={watch}>{on ? tr('Retirer d’À suivre', 'Remove from Watching') : tr('Ajouter à À suivre', 'Add to Watching')}</MenuItem> : null}
    <MenuItem onSelected={hide}>{tr('Masquer ce jeu', 'Hide this game')}</MenuItem><MenuSeparator />
    <MenuItem onSelected={() => openDiscover()}>{tr('Ouvrir Découvrir', 'Open Discover')}</MenuItem><MenuItem onSelected={openDiscoverOptions}>{tr('Options du magasin', 'Store options')}</MenuItem></Menu>, (at as any) || undefined);
}
/** The facts of the row's games (prices, sizes) asked once the row is there; how many answers came since. */
export function useRowFacts(list: Merged[], live: boolean): number {
  const [n, setN] = useState(0);
  useEffect(() => { if (!live || !list.length) return; acts.want(list.map((t) => t.steam)); acts.wantSources(list); }, [list, live]);
  useEffect(() => {
    if (!live) return undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const off = stageTold(() => { timer ??= setTimeout(() => { timer = undefined; setN((x) => x + 1); }, 120); });
    return () => { off(); clearTimeout(timer); };
  }, [live]);
  return n;
}
