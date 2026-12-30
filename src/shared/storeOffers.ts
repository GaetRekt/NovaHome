// The store's one rule of offers: the same file in NovaHome (Discover) and GameDeck (the Catalog), byte for byte.
// A game is had in one or several ways (its place, its state). ONE function orders them, for the tile, the scene, the X button
// and the game's sheet: the first one is what X does, and the first cell of the sheet.
//   1. on its way (being installed);  2. installed (« Jouer »);  3. owned: the library it comes from installs it;
//   4. the player's preferred source, when they chose one; else Steam when the game is free there, the Catalog, the Steam Store;
//   5. Consoles;  6. the rest.
// A game being updated has two ways at the same place: the one on its way (first), and the copy that plays (« Jouer », second).
// A game the player has is never first offered as another copy to install, nor to buy: the other ways stay on its sheet.
// A promotion that is known is always seen, under the cover and in the scene, even when the Catalog comes first; a full price is seen
// in the scene, and under the cover only when the Steam Store comes first (beside « Installer », it would be read as the Catalog's).
// Nothing here imports Steam, Decky or React: this file also runs as it is under Node.
import type { Line, Said } from './storeLayout';

export type WayState = 'installing' | 'update' | 'installed' | 'owned' | 'available' | 'unavailable';
/** Where a game is had: `library` the console's own (a shortcut already there), `shop` another store's account (Epic, GOG…),
 *  `offer` a free offer of the moment. */
export type WayPlace = 'library' | 'steam' | 'shop' | 'catalog' | 'consoles' | 'offer' | 'other';
export type Way = { place: WayPlace; state: WayState; /** its price is known, or it is free (the Steam Store) */ priced?: boolean;
  /** free to play */ free?: boolean; /** installed, but its place cannot start it */ still?: boolean };
/** The player's preferred source; 'auto' when they chose none. */
export type PreferPlace = 'auto' | 'steam' | 'catalog' | 'consoles' | 'shop';

const PLACES: readonly WayPlace[] = ['library', 'steam', 'shop', 'catalog', 'consoles', 'other', 'offer'];
const FOR_SALE: readonly WayPlace[] = ['catalog', 'steam', 'consoles', 'shop', 'other', 'offer'];
const plays = (w: Way) => w.state === 'installed' || w.state === 'update';
/** Whether the player has the game by this way: installed, being installed, or owned. */
export const wayMine = (w: Way) => plays(w) || w.state === 'installing' || w.state === 'owned';
/** The rank of a way: the smaller first. A preferred source comes first among the ways of its own kind only — owned among the
 *  owned, to get among those to get —, so that a preference never offers another copy of a game the player has. */
export function wayRank(w: Way, prefer: PreferPlace = 'auto'): number {
  const liked = prefer !== 'auto' && w.place === prefer, of = (l: readonly WayPlace[]) => (liked ? 0 : (l.indexOf(w.place) + 1) / 10);
  if (w.state === 'installing') return of(PLACES);
  if (plays(w)) return w.still ? 1.9 : 1 + of(PLACES);
  if (w.state === 'owned') return 2 + of(PLACES);
  // free on Steam: got there, in the player's own account, before a copy — unless they prefer the Catalog
  if (w.state === 'available') return w.place === 'steam' && w.free && !liked ? 3.05 : 3 + of(FOR_SALE);
  return 9;
}
/** The ways to have a game, in the store's order (those of one rank as they came). */
export const orderWays = <T>(list: readonly T[], wayOf: (x: T) => Way, prefer: PreferPlace = 'auto'): T[] =>
  list.map((x, n) => ({ x, n, r: wayRank(wayOf(x), prefer) })).sort((a, b) => a.r - b.r || a.n - b.n).map((o) => o.x);
/** The ways the sheet keeps, of those already in order: a game that plays here (`here`: the console has it by a way nobody lists) is
 *  never installed a second time, and Steam's own « installed » says nothing more under the library's. What cannot be had stays
 *  only when it is all there is. */
export function sheetWays<T>(ordered: readonly T[], wayOf: (x: T) => Way, here = false): T[] {
  const has = here || ordered.some((x) => plays(wayOf(x))), lib = ordered.some((x) => wayOf(x).place === 'library');
  const kept = ordered.filter((x, n) => {
    const w = wayOf(x);
    if (!n && !(here && !wayMine(w))) return true;
    if (w.state === 'unavailable') return false;
    if (lib && w.place === 'steam' && plays(w)) return false;
    return !has || plays(w) || w.state === 'installing' || (w.place === 'steam' && w.state === 'available') || w.place === 'offer';
  });
  return kept.length ? kept : ordered.slice(0, 1);
}
/** The ways the scene shows, of those already in order: one for a game that plays or is on its way; else the first and one more — the one
 *  whose price is known when the game is not the player's yet. */
export function sceneWays<T>(ordered: readonly T[], wayOf: (x: T) => Way): T[] {
  const [first, ...rest] = ordered;
  if (first === undefined) return [];
  const w = wayOf(first);
  if (plays(w) || w.state === 'installing') return [first];
  const others = rest.filter((x) => wayOf(x).state !== 'unavailable');
  const second = (!wayMine(w) && !w.priced ? others.find((x) => wayOf(x).priced) : undefined) ?? others[0];
  return second === undefined ? [first] : [first, second];
}
/** What a way's button does, in the store's words (X on a tile, the button of the scene, the first cell of the sheet); '' when it
 *  cannot be had. */
export function wayVerb(w: Way | undefined, french: boolean): string {
  const say = (fr: string, en: string) => (french ? fr : en);
  if (!w || w.state === 'unavailable') return '';
  // Steam's own download is seen on the game's page
  if (w.state === 'installing') return w.place === 'steam' ? say('Voir dans la bibliothèque', 'View in library') : say('Voir le téléchargement', 'See the download');
  if (plays(w)) return say('Jouer', 'Play');
  if (w.place === 'steam') return w.state === 'owned' ? say('Voir dans la bibliothèque', 'View in library') : w.free ? say('Obtenir', 'Get') : say('Voir sur Steam', 'View on Steam');
  return w.place === 'consoles' || w.place === 'offer' ? say('Obtenir', 'Get') : say('Installer', 'Install');
}
/** What the player has of a game, as the facts of the line under its cover: read from its FIRST way alone, so that the line, X and
 *  the first cell never disagree. `progress`: the share of what is on its way, when its place tells it. */
export function stateFacts(first: Way | undefined, progress?: number): Said {
  if (!first) return {};
  if (first.state === 'installing') return progress === undefined || !Number.isFinite(progress) ? {} : { installing: Math.max(0, Math.min(100, Math.round(progress))) };
  if (first.state === 'update') return { update: true, installed: true };
  if (first.state === 'installed') return { installed: true };
  return first.state === 'owned' ? { owned: true } : {};
}
/** The line of a game on its way whose place does not tell how far. */
export const onItsWay = (french: boolean): Line => ({ text: french ? 'Installation' : 'Installing', tone: 'accent' });
/** The facts of the line under a cover (storeLayout.tileLine puts the first one in words): a price that is known goes before a size,
 *  the year stands when there is neither, a genre never does (`note`: what stands for a year, « Extension »). `first`: the game's
 *  first way — the Catalog's: Steam's promotion, else the size, else the year, never the full price alone. */
export function tileFacts(said: Said & { note?: string }, first?: Way): Said {
  const { genre: _genre, note, size, price, ...rest } = said;
  const shown = price && !(first?.place === 'catalog' && !said.percent) ? price : undefined;
  return { ...rest, ...(shown ? { price: shown } : {}), ...(size && !shown && !rest.free ? { size } : {}), ...(note ? { genre: note } : {}) };
}
