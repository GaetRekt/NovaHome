// « À suivre »: the games the player keeps an eye on (≡ on a tile or a sheet). The list lives on the console, with the choices
// (prefs.ts); nothing of it is sent anywhere nor written in the Steam account. Each game is kept with what its places gave of it that day,
// so that its tile stands whatever the stores put forward since, and with what was true when it was added: its price, whether the Catalogue
// had it. What came since is said on the page (« En promotion depuis votre ajout », « Ajouté au Catalogue »), never in a notification.
// Nothing here imports Steam, Decky or React: this file also runs as it is under Node.
import { cleanItem, type StoreItem } from './ui/novaStores';
import { idsOf } from './storeHidden';
import type { Merged } from './storeMerge';
import { type Details, promoOn } from './storeDetails';

export type Price = { final: number; currency: string };
export type Watched = { /** its tile's key when it was added */ key: string; title: string; steam?: number; /** every name its game goes by */ ids: string[]; /** what its places gave of it */ items: StoreItem[];
  /** its price when it was added (or when it was first told) */ addedPrice?: Price; /** whether the Catalogue had it then; unknown until it was asked */ addedCatalogue?: boolean };
/** The most games kept, and the most places of one game. */
export const WATCH_MOST = 200, PLACES_MOST = 3;

const numberOf = (id: string): string => { const m = /^(?:lib|library|steam):(-?\d+)$/.exec(id); return m ? `steam:${m[1]}` : id; };
const share = (a: readonly string[], b: readonly string[]) => { const s = new Set(a.map(numberOf)); return b.some((x) => s.has(numberOf(x))); };
const priceOf = (p: any): Price | undefined => (p && Number.isInteger(p.final) && p.final >= 0 && /^[A-Z]{3}$/.test(p.currency) ? { final: p.final, currency: p.currency } : undefined);
/** An item as it is kept: to be had (what the player has of it is read each time), without what passes (a share of an install). */
const keepItem = (x: unknown): StoreItem | null => {
  const i = cleanItem(x, String((x as any)?.source || ''));
  if (!i || !/^[a-z0-9_-]{1,40}$/i.test(i.source)) return null;
  const { progress: _p, ...rest } = i;
  return { ...rest, state: 'available' };
};
/** A place that lasts: the library is what the player has already, an offer of the moment goes. */
const lasts = (i: Pick<StoreItem, 'source'>) => i.source !== 'library' && i.source !== 'freeloader';

/** The list kept, checked: one entry a game, `WATCH_MOST` at most (the first added stay). */
export function cleanWatch(v: unknown): Watched[] {
  const out: Watched[] = [];
  for (const g of Array.isArray(v) ? v : []) {
    if (out.length >= WATCH_MOST) break;
    if (!g || typeof g !== 'object' || typeof g.key !== 'string' || !g.key || typeof g.title !== 'string') continue;
    const items = (Array.isArray(g.items) ? g.items : []).map(keepItem).filter((x: StoreItem | null): x is StoreItem => !!x && lasts(x)).slice(0, PLACES_MOST);
    const ids = [...new Set([g.key, ...(Array.isArray(g.ids) ? g.ids : [])].filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 200))].slice(0, 24);
    if (!items.length || out.some((w) => share(w.ids, ids))) continue;
    const price = priceOf(g.addedPrice);
    out.push({ key: g.key.slice(0, 200), title: g.title.trim().slice(0, 160), ...(Number.isInteger(g.steam) && g.steam > 0 ? { steam: g.steam } : {}), ids, items, ...(price ? { addedPrice: price } : {}), ...(typeof g.addedCatalogue === 'boolean' ? { addedCatalogue: g.addedCatalogue } : {}) });
  }
  return out;
}

type Tile = Pick<Merged, 'key' | 'steam' | 'offers' | 'linked'>;
/** The list's entry of a tile's game, by any of its names. */
export const watched = (list: readonly Watched[], t: Tile): Watched | undefined => { if (!list.length) return undefined; const ids = idsOf(t); return list.find((w) => share(w.ids, ids)); };
/** Whether a game can be kept: a place that lasts gives it. */
export const canWatch = (t: Pick<Merged, 'offers'>) => t.offers.some((o) => lasts(o.item));
/** What is known of a game now: its price, whether the Catalogue has it (undefined: not asked, or it did not answer). */
export type Known = { price?: Details['price']; catalogue?: boolean };
/** The list with this game added, last; the same list when it is there already, cannot be kept, or the list is full. */
export function addWatch(list: Watched[], t: Tile, title: string, now: Known = {}): Watched[] {
  if (list.length >= WATCH_MOST || !canWatch(t) || watched(list, t)) return list;
  const next = cleanWatch([...list, { key: t.key, title, steam: t.steam, ids: idsOf(t), items: t.offers.map((o) => o.item).filter(lasts), addedPrice: now.price, addedCatalogue: now.catalogue }]);
  return next.length > list.length ? next : list;
}
/** The list without a tile's game; the same list when it is not there. */
export function removeWatch(list: Watched[], t: Tile): Watched[] {
  const ids = idsOf(t), next = list.filter((w) => !share(w.ids, ids));
  return next.length < list.length ? next : list;
}
/** The first price told of a game, the Catalogue's first answer about it: what is compared to later. The same list when nothing is learned. */
export function learnWatch(list: Watched[], known: (w: Watched) => Known): Watched[] {
  let some = false;
  const next = list.map((w) => {
    if (w.addedPrice && w.addedCatalogue !== undefined) return w;
    const k = known(w), price = w.addedPrice ? undefined : priceOf(k.price), catalogue = w.addedCatalogue === undefined ? k.catalogue : undefined;
    if (!price && catalogue === undefined) return w;
    some = true;
    return { ...w, ...(price ? { addedPrice: price } : {}), ...(catalogue !== undefined ? { addedCatalogue: catalogue } : {}) };
  });
  return some ? next : list;
}
export type News = 'sale' | 'catalogue';
/** What came to a game since it was added: a promotion that makes it cheaper than it was then, in the same money; its arrival in the Catalogue. */
export function newsOf(w: Watched | undefined, known: Known, now = Date.now()): News[] {
  if (!w) return [];
  const p = known.price, was = w.addedPrice;
  return [...(p && was && !p.free && p.currency === was.currency && p.final < was.final && promoOn(p, now) ? ['sale' as const] : []), ...(known.catalogue && w.addedCatalogue === false ? ['catalogue' as const] : [])];
}
export const newsWords = (n: News, fr: boolean) => (n === 'sale' ? (fr ? 'En promotion depuis votre ajout' : 'On sale since you added it') : fr ? 'Ajouté au Catalogue' : 'Added to the Catalogue');
/** Beside the row's title: how many games have such news. */
export function newsCount(all: readonly (readonly News[])[], fr: boolean): string {
  const sale = all.filter((n) => n.includes('sale')).length, cat = all.filter((n) => n.includes('catalogue')).length;
  return [sale ? (fr ? `${sale} en promotion depuis votre ajout` : `${sale} on sale since you added ${sale > 1 ? 'them' : 'it'}`) : '', cat ? (fr ? `${cat} ajouté${cat > 1 ? 's' : ''} au Catalogue` : `${cat} added to the Catalogue`) : ''].filter(Boolean).join(' · ');
}
