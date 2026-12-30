// NovaHome's few choices, kept in the browser of Steam (nothing to sync, nothing secret).
// `extra`: pages of other plugins added to the apps from the panel (their routes).
// `bubble` — the call bubble over a game: never, while someone speaks, or the whole call; `corner` where.
// `calm` — reduced animations (no loop at all on the home; motion.ts); `resume` — « Resume » leads the strip of
// games, with `resumeN` of them (3 to 6; resume.ts); `hltb` — HowLongToBeat from HLTB for Deck's cache (hltb.ts).
// `trailer` — the game's muted trailer, off; `mates` — the Friends count on the home, on;
// `weather`, its place and unit — Open-Meteo, off (weather.ts); `onThisDay`
// — the card « On this day », off (onThisDay.ts).
// `collection` — the id of a Steam collection shown as a row under the strip ('' : none; shelf.ts; 'discover' by default);
// `hidden` — the games hidden from the home by ≡ › « Hide from Home » (their app ids; hidden.ts); `news` — « What's
// new », Steam's news of the games played last and the feeds of `feeds` (RSS or Atom addresses), off: it contacts the
// network (news.ts, py_modules/novahome/news.py).
// `powerSheet` — the round Power button opens NovaHome's sheet (Rest, Turn off, Restart; powerSheet.tsx), on;
// off, Steam's own menu as before. `aPlays` — A on a game's tile plays it, ≡ opens its page and X its options, off.
// `matrixInGame` — Matrix stays connected during a game (calls come in; messages wait for its end), off: paused.
// `idle` — « Ciel des jeux », the home's rest, after that many minutes without a press (0: never; 3 by default;
// idleSky.ts).
// `collection` may also be 'discover' — the row « Découvrir » under the games (discover.tsx); `discoverFree` —
// Free Loader's free games in Découvrir, off.
// The row « Découvrir » is ON by default. `rowV`: the
// version of that default a saved choice has seen — a choice saved before 0.31.0 with no row ('', the old default, never
// the user's pick) takes the row once; a choice made since (« Aucune » in the panel) stays.
// `adult` — « Montrer le contenu pour adultes » in Découvrir, OFF (
// what Steam, IGDB or a catalogue mark for adults, and evident words, are left out by default). `motion` — the slow drift of
// the home's art — OFF by default; `steamMenu` — « Découvrir » in Steam's main menu (on);
// `discoverPrefer` — the source Découvrir offers first when a game is in several places
// ('auto': installed, owned, free on Steam, then the Catalogue, the Steam Store and Consoles; Options › Source préférée); `motionV`: the version of that
// default a saved choice has seen — a choice saved before 0.32.0 had « on » written by the old default (the panel saved every
// field at each change), and takes « off » once; a choice made since stays.
// `hltb` is ON by default (`hltbV`, as the two above: a choice saved before 0.45.0 had « off » written by the old default): it only
// reads what another plugin already keeps on the console. `finished` — the games marked « Terminé » in « Ce soir » (their app
// ids; tonight.ts); `covers` — the size of the strip's covers: normal, or large (layout.ts).
// `rowShow` — the row under the games (Découvrir or a collection): 'down', a second page that comes with ▼ (by default: the home at
// rest is the game in focus and the games played last), or 'always', under the strip at all times. « Aucune » and a collection
// chosen before stay as they are: only the way the row comes is new.
// `ready` — « Prêt à jouer »: a game whose install has just finished leads the strip with that badge until it is first launched,
// on (readyToPlay.ts).
// `hiddenStore` — the games hidden from Découvrir (« Masquer ce jeu »: storeHidden.ts); `hidden` stays the home's own list, which Découvrir
// follows too. `discoverOff` — the places Découvrir does not show (their source's id; none by default); `discoverPrices` — Steam's prices
// and deals in Découvrir, on.
// `watch` — « À suivre », the games to keep an eye on (watchList.ts), none by default.
// `discordStay` — Discord stays open, hidden, when its page is left (a call goes on, during a game too), on: some 570 MB until it is
// closed (discordCall.ts).
import { ids } from './hidden';
import { IDLE_DEFAULT, idleMinutes } from './idleSky';
import { PREFERS, type Prefer } from './storeMerge';
import { cleanHidden, type HiddenGame } from './storeHidden';
import { cleanWatch, type Watched } from './watchList';

export type Prefs = { on: boolean; games: number; plugins: boolean; ambient: boolean; motion: boolean; extra: string[]; bubble: 'never' | 'speaking' | 'always'; corner: 'tl' | 'tr' | 'bl' | 'br'; calm: boolean; resume: boolean; resumeN: number; hltb: boolean; trailer: boolean; mates: boolean;
  weather: boolean; weatherPlace: { name: string; lat: number; lon: number } | null; weatherUnit: 'c' | 'f'; onThisDay: boolean;
  collection: string; hidden: number[]; news: boolean; feeds: string[]; powerSheet: boolean; aPlays: boolean; matrixInGame: boolean; idle: number; discoverFree: boolean; steamMenu: boolean; rowV: number; adult: boolean; motionV: number; discoverPrefer: Prefer;
  hltbV: number; finished: number[]; covers: 'normal' | 'large'; rowShow: 'down' | 'always'; ready: boolean; discordStay: boolean;
  hiddenStore: HiddenGame[]; discoverOff: string[]; discoverPrices: boolean; watch: Watched[] };
export const DISCOVER_ROW = 'discover', ROW_V = 2, MOTION_V = 1, HLTB_V = 1;
const KEY = 'nova-home-prefs', DEFAULTS: Prefs = { on: true, games: 12, plugins: true, ambient: true, motion: false, extra: [], bubble: 'speaking', corner: 'tr', calm: false, resume: true, resumeN: 4, hltb: true, trailer: false, mates: true,
  weather: false, weatherPlace: null, weatherUnit: 'c', onThisDay: false, collection: DISCOVER_ROW, steamMenu: true, hidden: [], news: false, feeds: [], powerSheet: true, aPlays: false, matrixInGame: false, idle: IDLE_DEFAULT, discoverFree: false, rowV: ROW_V, adult: false, motionV: MOTION_V, discoverPrefer: 'auto',
  hltbV: HLTB_V, finished: [], covers: 'normal', rowShow: 'down', ready: true, hiddenStore: [], discoverOff: [], discoverPrices: true, watch: [], discordStay: true };
// Sent on the window when a choice changes, so that the home shown follows without being opened again.
export const CHANGED = 'nova-home-prefs';

// Read and checked once, then kept: this file alone writes them (save), and a page reads them at each drawing.
let kept: Prefs | null = null, from: unknown = null;
export function prefs(): Prefs {
  const store = (globalThis as any).localStorage;
  if (kept && from === store) return kept;
  const next = read();
  kept = next; from = store;
  return next;
}
/** The choices as the browser keeps them (each start of the plugin; a test that writes them itself). */
export function read(): Prefs {
  try {
    const old = localStorage.getItem('nova-home-on');
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    const next: Prefs = { ...DEFAULTS, ...(old === '0' ? { on: false } : {}), ...saved };
    if (!Array.isArray(next.extra)) next.extra = [];
    next.hidden = ids(next.hidden);
    next.feeds = Array.isArray(next.feeds) ? next.feeds.filter((u) => typeof u === 'string' && u.length > 0 && u.length <= 500).slice(0, 10) : [];
    if (typeof next.collection !== 'string') next.collection = '';
    if (saved.rowV !== ROW_V) { if (!next.collection) next.collection = DISCOVER_ROW; next.rowV = ROW_V; }
    if (saved.motionV !== MOTION_V) { next.motion = false; next.motionV = MOTION_V; }
    if (saved.hltbV !== HLTB_V) { next.hltb = true; next.hltbV = HLTB_V; }
    next.finished = ids(next.finished);
    if (next.covers !== 'large') next.covers = 'normal';
    if (next.rowShow !== 'always') next.rowShow = 'down';
    next.adult = next.adult === true;
    next.hiddenStore = cleanHidden(next.hiddenStore);
    next.watch = cleanWatch(next.watch);
    next.discoverOff = Array.isArray(next.discoverOff) ? [...new Set(next.discoverOff.filter((x) => typeof x === 'string' && /^[a-z0-9_-]{1,40}$/i.test(x)))].slice(0, 20) : [];
    next.discoverPrices = next.discoverPrices !== false;
    next.discordStay = next.discordStay !== false;
    next.ready = next.ready !== false;
    next.steamMenu = next.steamMenu !== false;
    if (!PREFERS.includes(next.discoverPrefer)) next.discoverPrefer = 'auto';
    next.idle = idleMinutes(next.idle);
    return next;
  } catch { return DEFAULTS; }
}
export function save(patch: Partial<Prefs>): Prefs {
  const next = { ...prefs(), ...patch };
  kept = next; from = (globalThis as any).localStorage;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* lasts until Steam restarts */ }
  try { window.dispatchEvent(new Event(CHANGED)); } catch { /* nobody listens */ }
  return next;
}
