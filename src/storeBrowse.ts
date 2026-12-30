// The page of a category (« Tout voir » at the end of a shelf): its games sorted and filtered, and the words of its three buttons.
// What a game is sorted by is what its tile says: a price held back under a cover (the Catalogue installs the game first) is no price
// here either, a game the player has costs nothing more. A game that does not say what the sort asks goes last, in the order it came:
// it never disappears. Nothing is asked here: the facts are those Steam and the sources told already.
// Nothing here imports Steam, Decky or React: this file also runs as it is under Node.
import { type Details, isoDay, money, promoOn } from './storeDetails';
import { type LineAsk, saidOf } from './storeOffers';
import { type Merged, family, mine } from './storeMerge';

export type Sort = 'relevance' | 'price' | 'discount' | 'date' | 'reviews';
/** `mine`: installed or owned; `now`: those, and what the Catalogue installs. */
export type Where = 'all' | 'pc' | 'consoles' | 'mine' | 'now';
export type Cut = 'all' | 'free' | 'under' | 'sale';
export type Choice = { sort: Sort; where: Where; price: Cut };
export const PLAIN: Readonly<Choice> = { sort: 'relevance', where: 'all', price: 'all' };
export const isPlain = (c: Choice) => c.sort === 'relevance' && c.where === 'all' && c.price === 'all';
export const filtered = (c: Choice) => c.where !== 'all' || c.price !== 'all';

/** What a game is sorted and filtered by. */
export type Facts = { /** cents, 0 when free */ price?: number; currency?: string; free?: true; /** its discount of the moment */ pct?: number;
  /** « 2019-05-14 », « 2019 » */ day?: string; /** not out yet */ soon?: true; /** 0 to 100, a few reviews counting less than many */ liked?: number };

/** `d`: what is known of the game (Steam's facts, else its sources'); `o.year`: the year its tile says. */
export function browseFacts(t: Merged, d: Details | undefined, fr: boolean, o: LineAsk = {}): Facts {
  const said = saidOf(t, d, fr, o), p = d?.price, out: Facts = {};
  // (a game to come says its day, not its price)
  if (said.soon && !said.free) { /* no price */ }
  else if (said.free || (p?.free && o.prices !== false)) { out.price = 0; out.free = true; }
  else if (said.price && p) {
    out.price = p.final; out.currency = p.currency;
    if (said.percent && promoOn(p, o.now ?? Date.now())) out.pct = p.pct;
  }
  const day = String(d?.released?.date || '');
  if (d?.released?.soon) { out.soon = true; if (isoDay(day)) out.day = day; }
  else if (o.year) out.day = isoDay(day) && day.startsWith(`${o.year}-`) ? day : String(o.year);
  else if (isoDay(day)) out.day = day;
  const r = d?.rating;
  if (r && Number.isFinite(r.pct)) out.liked = r.kind === 'press' ? r.pct : (r.count || 0) >= 10 ? (r.pct * r.count! + 70 * 200) / (r.count! + 200) : undefined;
  if (out.liked === undefined) delete out.liked;
  return out;
}

// ---- where ----------------------------------------------------------------------------------------------------------------

const onPc = (t: Merged) => family(t.platform) === 'pc' && (t.consoles?.length || 0) < 2;
const inCatalogue = (t: Merged) => t.offers.some((o) => o.item.source === 'gamedeck' && o.item.state !== 'unavailable');
/** A game's tile in a place, or none: a game on PC and on a console is one tile (`linked`), which stands in each place as the version
 *  had there — so that its line says « PlayStation · 1998 » among the consoles. */
export function placedIn(t: Merged, where: Where): Merged | undefined {
  if (where === 'all') return t;
  if (where === 'mine') return mine(t) ? t : undefined;
  if (where === 'now') return mine(t) || inCatalogue(t) ? t : undefined;
  const fits = (x: Merged) => onPc(x) === (where === 'pc');
  return fits(t) ? t : (t.linked || []).find(fits);
}

// ---- the price ------------------------------------------------------------------------------------------------------------

/** « Moins de 10 € » in the money of the store: a round sum worth about as much. */
const SMALL: Readonly<Record<string, number>> = { EUR: 10, USD: 10, GBP: 10, CHF: 10, CAD: 15, AUD: 15, NZD: 15, SGD: 15, PLN: 40, BRL: 50, CNY: 70, HKD: 80, NOK: 100, SEK: 100, DKK: 75, CZK: 250,
  TRY: 400, MXN: 200, INR: 800, THB: 350, RUB: 1000, UAH: 400, JPY: 1500, KRW: 15000, TWD: 300, ILS: 40, ZAR: 200, PHP: 600, IDR: 150000, VND: 250000, CLP: 10000, COP: 40000, PEN: 40, MYR: 45, SAR: 40, AED: 40 };
/** The sum « under » stands for, in cents (Steam counts hundredths in every currency); 0 for a money nobody listed here. */
export const smallSum = (currency: string | undefined) => (SMALL[currency || ''] || 0) * 100;
export function smallWords(currency: string, fr: boolean, locale?: string): string {
  const sum = SMALL[currency];
  if (!sum) return '';
  let said = '';
  try { said = new Intl.NumberFormat(locale || (fr ? 'fr-FR' : 'en-US'), { style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(sum); } catch { said = money(sum * 100, currency, fr, locale); }
  return fr ? `Moins de ${said}` : `Under ${said}`;
}
/** The money most of the games are sold in. */
export function moneyOf(all: readonly Facts[]): string {
  const n = new Map<string, number>();
  for (const f of all) if (f.currency) n.set(f.currency, (n.get(f.currency) || 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '';
}
const costs = (f: Facts, cut: Cut) => cut === 'all' || (cut === 'free' ? !!f.free : cut === 'sale' ? !!f.pct : f.price !== undefined && (!!f.free || f.price < smallSum(f.currency)));

// ---- the list -------------------------------------------------------------------------------------------------------------

/** The order of a sort: under 0, `a` first; a game without what it asks goes last. */
function before(a: Facts, b: Facts, sort: Sort): number {
  const last = (x: unknown, y: unknown) => (x === undefined ? 1 : 0) - (y === undefined ? 1 : 0);
  if (sort === 'price') return last(a.price, b.price) || (a.price ?? 0) - (b.price ?? 0);
  if (sort === 'discount') return last(a.pct, b.pct) || (b.pct ?? 0) - (a.pct ?? 0) || (a.pct ? (a.price ?? 0) - (b.price ?? 0) : 0);
  if (sort === 'reviews') return last(a.liked, b.liked) || (b.liked ?? 0) - (a.liked ?? 0);
  if (sort === 'date') {
    // the newest first; the games to come before them, the next one out first
    return last(a.day, b.day) || Number(!!b.soon) - Number(!!a.soon) || (a.day === b.day ? 0 : (a.day! < b.day!) === !!a.soon ? -1 : 1);
  }
  return 0;
}
/** A category's games as the player asked for them. `list` is in the order of its shelf (« Pertinence »). */
export function browse(list: readonly Merged[], c: Choice, factsOf: (t: Merged) => Facts): Merged[] {
  const seen = new Set<string>(), out: { t: Merged; f: Facts; n: number }[] = [];
  for (const x of list) {
    const t = placedIn(x, c.where);
    if (!t || seen.has(t.key)) continue;
    seen.add(t.key);
    if (c.sort === 'relevance' && c.price === 'all') { out.push({ t, f: {}, n: out.length }); continue; }
    const f = factsOf(t);
    if (costs(f, c.price)) out.push({ t, f, n: out.length });
  }
  if (c.sort !== 'relevance') out.sort((a, b) => before(a.f, b.f, c.sort) || a.n - b.n);
  return out.map((x) => x.t);
}
/** The games kept in the order the player walks in, what came since after them (facts that arrive never move a tile under the focus). */
export function heldOrder(list: readonly Merged[], keys: readonly string[]): Merged[] {
  if (!keys.length) return [...list];
  const by = new Map(list.map((t) => [t.key, t])), held = keys.map((k) => by.get(k)).filter((t): t is Merged => !!t), there = new Set(held.map((t) => t.key));
  return [...held, ...list.filter((t) => !there.has(t.key))];
}

// ---- the buttons ----------------------------------------------------------------------------------------------------------

export type Pick<K extends string> = { id: K; label: string };
export type Buttons = { sort: Pick<Sort>[]; where: Pick<Where>[]; price: Pick<Cut>[] };
/** The choices worth offering for these games, each counted among those the other filter keeps: never one that empties the page nor one
 *  that changes nothing, except the one in place. A button left with « Tout » alone is not drawn; `reduced` (the search): the place alone, with « Jouable maintenant ». */
export function choicesFor(list: readonly Merged[], c: Choice, factsOf: (t: Merged) => Facts, fr: boolean, o: { locale?: string; reduced?: boolean } = {}): Buttons {
  const say = (a: string, b: string) => (fr ? a : b), many = (n: number, of: number) => n > 0 && n < of;
  const priced = o.reduced || c.price === 'all' ? list : browse(list, { ...PLAIN, price: c.price }, factsOf), placed = c.where === 'all' ? list : browse(list, { ...PLAIN, where: c.where }, factsOf);
  const places = (o.reduced ? ['pc', 'consoles', 'now'] : ['pc', 'consoles', 'mine']) as Where[];
  const WHERE: Record<Where, string> = { all: say('Tout', 'All'), pc: 'PC', consoles: 'Consoles', mine: say('Installé ou possédé', 'Installed or owned'), now: say('Jouable maintenant', 'Playable now') };
  const where = places.filter((w) => c.where === w || many(priced.filter((t) => placedIn(t, w)).length, priced.length)).map((id) => ({ id, label: WHERE[id] }));
  const out: Buttons = { sort: [], where: where.length ? [{ id: 'all', label: WHERE.all }, ...where] : [], price: [] };
  if (o.reduced) return out;
  const facts = list.map(factsOf), there = placed.map(factsOf), currency = moneyOf(facts), small = currency ? smallWords(currency, fr, o.locale) : '';
  const PRICE: Record<Cut, string> = { all: say('Tout', 'All'), free: say('Gratuit', 'Free'), under: small, sale: say('En promotion', 'On sale') };
  const price = (['free', 'under', 'sale'] as Cut[]).filter((p) => PRICE[p] && (c.price === p || many(there.filter((f) => costs(f, p)).length, there.length))).map((id) => ({ id, label: PRICE[id] }));
  if (price.length) out.price = [{ id: 'all', label: PRICE.all }, ...price];
  const SORT: Record<Sort, string> = { relevance: say('Pertinence', 'Relevance'), price: say('Prix', 'Price'), discount: say('Réduction', 'Discount'), date: say('Date de sortie', 'Release date'), reviews: say('Avis', 'Reviews') };
  const known = (f: (x: Facts) => unknown) => { const l = facts.map(f).filter((x) => x !== undefined); return new Set(l).size > 1 || (l.length > 0 && l.length < list.length); };
  const sort = (['price', 'discount', 'date', 'reviews'] as Sort[]).filter((s) => c.sort === s || known((f) => (s === 'price' ? f.price : s === 'discount' ? f.pct : s === 'date' ? f.day : f.liked)));
  out.sort = sort.length ? [{ id: 'relevance' as Sort, label: SORT.relevance }, ...sort.map((id) => ({ id, label: SORT[id] }))] : [];
  return out;
}
/** « Trier : Pertinence » / « Sort: Relevance », in the typography of the language. */
export const buttonWords = (name: string, value: string, fr: boolean) => (fr ? `${name}\u00a0: ${value}` : `${name}: ${value}`);
/** « 48 jeux », « 12 jeux sur 48 » once a filter is on. */
export function countSaid(shown: number, of: number, fr: boolean): string {
  const n = fr ? `${shown} ${shown > 1 ? 'jeux' : 'jeu'}` : `${shown} ${shown === 1 ? 'game' : 'games'}`;
  return shown === of ? n : fr ? `${n} sur ${of}` : `${shown} of ${of} games`;
}
