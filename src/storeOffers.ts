// What the store says of a game's offers, as facts (never sentences): the one line under a cover (`lineOf`: shared/storeLayout.ts
// puts it in words, the same in the Catalogue), the scene's line of purchase (`dealOf`: one or two places, each with its figure),
// and the four cells at the top of a game's sheet (`cellsOf`: the ways to get it, then what is known for sure).
// A price is Steam's own, in the player's money; a promotion over is none. A size is the Catalogue's, told by its `details`.
// Nothing is made up: a fact nobody told is not said, and never « Disponible » under a cover (it teaches nothing).
// Nothing here imports Steam, Decky or React: this file also runs as it is under Node.
import { type Line, type Said, tileLine } from './shared/storeLayout';
import { onItsWay, sceneWays, sheetWays, stateFacts, tileFacts, wayMine } from './shared/storeOffers';
import { reviewLabel, reviewsOf, modesWords, playersWords, pressScore, splitNames, companies } from './shared/storeText';
import { cxFrenchSpaces } from './ui/charter';
import type { Details as SourceDetails } from './ui/novaStores';
import { type Merged, type Offer, cardShort, cardTag, family, formWords, freeOnSteam, installed, offerLabel, offerVerb, orderOffers, originWords, placeWords, type Prefer, wayOf } from './storeMerge';
import { type Details, dayShort, dayWords, isoDay, money, off, promoOn } from './storeDetails';

export type SizeOf = (o: Offer) => SourceDetails['size'] | undefined;
export type OfferOptions = { prices?: boolean; now?: number; locale?: string; size?: SizeOf; /** the player's preferred source (Options): the scene's order is the sheet's and X's */ prefer?: Prefer };
const fx = (s: string, fr: boolean) => (fr ? cxFrenchSpaces(s) : s);
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);

/** A size in the reader's words: « 112 Go », « 4,4 Go », « 512 Mo » / « 112 GB », counted as Steam counts them (1 Go = 1024³ bytes:
 *  the same figure under a cover, in an install's window and in the downloads); '' for nothing. */
export function sizeWords(bytes: unknown, fr: boolean): string {
  const b = num(bytes);
  if (!b || b < 1) return '';
  const gb = b / 1024 ** 3;
  const n = (x: number, d: number) => x.toLocaleString(fr ? 'fr-FR' : 'en-US', { maximumFractionDigits: d, minimumFractionDigits: 0 });
  if (gb < 1) { const mb = Math.max(1, Math.round(b / 1024 ** 2)); return fr ? `${n(mb, 0)} Mo` : `${n(mb, 0)} MB`; }
  return `${n(gb, gb < 10 ? 1 : 0)} ${fr ? 'Go' : 'GB'}`;
}
/** The widest spread of sizes a catalogue's versions of ONE game may have (a game with and without its add-ons, a light
 *  repack): beyond, the range mixes other things and is not said. */
export const SIZE_SPREAD = 12;
/** « 112 Go », or « 0,5 à 4,4 Go » for a range (a catalogue's versions). */
export function sizeRange(s: SourceDetails['size'] | undefined, fr: boolean): string {
  const min = num(s?.min), max = num(s?.max);
  if (!min) return '';
  const a = sizeWords(min, fr), b = sizeWords(max, fr);
  if (!max || a === b) return a;
  // versions from 2,4 to 75 Go (RE4 of 2005): what the range holds is not one game's size — nothing said rather than a doubt
  if (max > SIZE_SPREAD * min) return '';
  const unit = (x: string) => x.split(' ').pop();
  // the unit once when the two share it (« 512 Mo à 4,4 Go » otherwise)
  return `${unit(a) === unit(b) ? a.slice(0, a.lastIndexOf(' ')) : a} ${fr ? 'à' : 'to'} ${b}`;
}

/** An offer as a shelf, a scene and a sheet say it: its place, its key figure (a price, a size, a state), what goes with it. */
export type Face = { source: string; place: string; figure: string;
  /** « −35 % » before the figure */ tag?: string; /** the price before the promotion, struck through */ was?: string;
  /** « jusqu’au 4 janvier » */ until?: string; /** its place and that end in fewer letters (« Steam », « jusqu’au 4 janv. »), for a short line */ brief?: { place: string; until: string }; /** the old price said on the place's line, above the price (a short line) */ wasUp?: true; /** the figure is a state the player has (a check before it) */ check?: true;
  /** a short line under it (« 67 versions », « Portage PC ») */ detail?: string };

/** `d`: Steam's facts of the game (its price is Steam's own offer's); `told`: what the offer's source told of it. */
export function faceOf(o: Offer, d: Details | undefined, fr: boolean, opts: OfferOptions = {}, told?: Pick<SourceDetails, 'versions' | 'size'>): Face {
  const i = o.item, say = (a: string, b: string) => (fr ? a : b), now = opts.now ?? Date.now();
  const face: Face = { source: i.source, place: offerLabel(o, fr), figure: '' };
  const have = (figure: string, detail = '') => ({ ...face, figure, check: true as const, ...(detail ? { detail } : {}) });
  if (i.state === 'installing') return { ...face, figure: num(i.progress) !== undefined ? say(`${i.progress}\u202f%`, `${i.progress}%`) : say('Installation', 'Installing') };
  if (i.state === 'update') return { ...face, figure: say('Mise à jour', 'Update') };
  if (i.state === 'installed') return have(say('Installé', 'Installed'), i.source === 'library' ? originWords(o.origin, fr) : '');
  if (i.state === 'unavailable') return { ...face, figure: say('Indisponible', 'Unavailable') };
  if (i.source === 'steam') {
    if (i.state === 'owned') return have(say('Possédé', 'Owned'), say('Rien à payer', 'Nothing to pay'));
    const p = opts.prices !== false ? d?.price : undefined, soon = d?.released?.soon ? isoDay(d.released.date) : null;
    if (p?.free || (!p && freeOnSteam(i))) return { ...face, figure: say('Gratuit', 'Free to play') };
    const final = p ? money(p.final, p.currency, fr, opts.locale) : '';
    if (final && promoOn(p, now)) {
      const was = p!.initial && p!.initial > p!.final ? money(p!.initial, p!.currency, fr, opts.locale) : '', end = p!.ends ? dayWords(p!.ends * 1000, fr, p!.ends * 1000) : '';   // a promotion ends within weeks: never its year
      const day = end ? dayShort(new Date(p!.ends! * 1000), fr, p!.ends! * 1000) : '';
      return { ...face, figure: final, tag: off(p!.pct!, fr), ...(was ? { was } : {}), ...(end ? { until: say(`jusqu’au ${end}`, `until ${end}`), brief: { place: 'Steam', until: say(`jusqu’au ${day}`, `until ${day}`) } } : {}) };
    }
    const day = soon ? dayShort(soon, fr, now) : '';
    if (final) return { ...face, figure: final, ...(day ? { detail: say(`Sortie le ${dayWords(soon!, fr, now)}`, `Coming ${dayWords(soon!, fr, now)}`) } : {}) };
    if (day) return { ...face, figure: day, detail: say('Date de sortie', 'Release date') };
    return { ...face, figure: say('À acheter', 'For purchase') };
  }
  if (i.source === 'freeloader') return { ...face, place: i.facts?.[1] || face.place, figure: say('Offert', 'Free'), ...(i.facts?.[0] && i.facts[0] !== say('Offert', 'Free') ? { detail: i.facts[0] } : {}) };
  const size = sizeRange(opts.size?.(o) ?? told?.size, fr);
  if (i.state === 'owned') return { ...have(say('Possédé', 'Owned'), say('Dans vos jeux', 'In your games')) };
  const versions = num(told?.versions);
  // a console's cell: its head says the console already; what sets it apart from the others (its versions), else nothing
  const detail = i.form && i.source !== 'romdeck' ? formWords(i.form, fr) : versions && versions > 1 ? `${versions} versions` : '';
  return { ...face, figure: size, ...(detail ? { detail } : {}) };
}

/** A console's name as its shelf says it (« Super Nintendo »), its short one only when the full name is too long for a cover's width
 *  (« NES » for « Nintendo Entertainment System »). */
export const consoleWords = (t: Merged, fr: boolean): string => { const full = cardTag(t, fr); return full.length <= 16 ? full : cardShort(t, fr) || full; };

// ---- the line under a cover -----------------------------------------------------------------------------------------------

export type LineAsk = OfferOptions & {
  /** the source of the shelf: the line says that offer's facts (a price on a shelf of Steam's, a size on the Catalogue's) */ place?: string;
  /** the shelf mixes places: « Catalogue · 127 Go », a console game's console */ mixed?: boolean;
  /** the room of the line lets a place stand before a size (never at a large text nor on a narrow cover) */ wide?: boolean;
  /** what every tile of the shelf would say alike is left out (« Possédé » in « Possédés »): the next fact is said */ quiet?: { owned?: boolean; installed?: boolean };
  year?: number };
/** The facts a cover's line is chosen from (shared/storeLayout.tileLine): those of ONE offer, the shelf's own. */
export function saidOf(t: Merged, d: Details | undefined, fr: boolean, o: LineAsk = {}): Said {
  const best = orderOffers(t.offers, o.prefer)[0], first = best && wayOf(best), offer = (o.place ? t.offers.find((x) => x.item.source === o.place && x.item.state !== 'unavailable') : undefined) || best;
  if (!offer) return {};
  // what the player has of it, from its first way alone: the line, X and the sheet's first cell never disagree
  const pct = num(best.item.progress), said: Said & { note?: string } = stateFacts(first, pct === undefined ? undefined : Math.floor(Math.max(0, Math.min(100, pct)) / 5) * 5);
  const going = first!.state === 'installing', mine = going || wayMine(first!) || installed(t);
  if (!going && installed(t)) { said.installed = true; if (t.offers.some((x) => x.item.state === 'update')) said.update = true; }
  if (t.offers.some((x) => x.item.state === 'owned')) said.owned = true;
  if (o.quiet?.installed) delete said.installed;
  if (o.quiet?.owned) delete said.owned;
  if (!mine) {
    const now = o.now ?? Date.now();
    // Steam's price is known whichever place comes first; tileFacts keeps what the first one lets say (its promotion always)
    const sold = t.offers.find((x) => x.item.source === 'steam' && x.item.state === 'available');
    if (sold) {
      const day = d?.released?.soon ? dayShort(isoDay(d.released.date), fr, now) : '';
      if (day) said.soon = day;
      const f = faceOf(sold, d, fr, o), p = o.prices !== false ? d?.price : undefined;
      if (p?.free || freeOnSteam(sold.item)) said.free = true;
      else if (p && f.figure) { said.price = f.figure; if (f.tag) said.percent = f.tag; }
    }
    const sized = offer.item.source === 'steam' && first!.place === 'catalog' ? best : offer;
    if (offer.item.source === 'freeloader') said.free = true;
    else if (sized.item.source !== 'steam') { const s = sizeRange(o.size?.(sized), fr); if (s) said.size = s; }
  }
  if (family(t.platform) !== 'pc') said.console = consoleWords(t, fr);
  if (o.year) said.year = String(o.year);
  return tileFacts(said, first);
}
/** The line under a cover, or null (its room is kept, empty). */
export function lineOf(t: Merged, d: Details | undefined, fr: boolean, o: LineAsk = {}): Line | null {
  const said = saidOf(t, d, fr, o);
  // being installed by a source that does not say how far
  const first = orderOffers(t.offers, o.prefer)[0];
  if (said.installing === undefined && first?.item.state === 'installing') return onItsWay(fr);
  // « Catalogue · 127 Go »: a place before a size only where the line is wide enough, and never before a range; only the Catalogue is
  // named so by the store's layout (another source's size stands alone)
  const place = o.wide !== false && (t.offers[0]?.item.source === 'gamedeck') && !/\s(à|to)\s/.test(said.size || '');
  return tileLine(said, fr, !!o.mixed && (!said.size || place));
}
/** What every tile of a shelf would say alike, left out of its lines. */
export function quietOf(tiles: readonly Merged[]): { owned?: boolean; installed?: boolean } {
  if (tiles.length < 2) return {};
  const own = (t: Merged) => t.offers.some((x) => x.item.state === 'owned');
  return tiles.every((t) => installed(t)) ? { installed: true, owned: true } : tiles.every((t) => own(t) && !installed(t)) ? { owned: true } : {};
}

// ---- the scene ------------------------------------------------------------------------------------------------------------

/** A tile's own offers as every door shows them (shared/storeOffers.ts): in the store's order, without a second copy of a game that
 *  plays here. */
export const keptOffers = (t: Merged, prefer: Prefer = 'auto'): Offer[] => sheetWays(orderOffers(t.offers, prefer), (o) => wayOf(o), t.here !== undefined);
/** The offers a tile's sheet lists: its own, then those of the same work in another family (its console version). */
export const listed = (t: Merged, prefer: Prefer = 'auto'): Offer[] => [...keptOffers(t, prefer), ...(t.linked || []).flatMap((l) => l.offers).filter((o) => o.item.state !== 'unavailable')];
export type Deal = { /** the main offer's verb (X does it), '' when there is none */ verb: string; offers: Face[] };
/** The scene's line of purchase: the main offer's verb, then two places at most, each once, with its figure. */
export function dealOf(t: Merged, d: Details | undefined, fr: boolean, o: OfferOptions = {}): Deal {
  const all = listed(t, o.prefer), seen = new Set<string>(), said: { x: Offer; face: Face }[] = [];
  for (const x of all) {
    const f = faceOf(x, d, fr, o);
    // a console game's place is « Consoles »: its console is the figure while its size is not told
    const console = x.item.source === 'romdeck' && family(x.item.platform) !== 'pc' && !f.check;
    const face = console ? { ...f, place: 'Consoles', figure: f.figure || consoleWords({ ...t, consoles: undefined, platform: x.item.platform, offers: [x] }, fr) }
      // nothing told of it but its place: the place itself, in one phrase (« Disponible dans le · Catalogue »)
      : !f.figure ? (!f.detail && x.item.source === 'gamedeck' ? { ...f, place: fr ? 'Disponible dans le' : 'Available in the', figure: f.place } : { ...f, figure: f.detail || (fr ? 'Disponible' : 'Available'), detail: undefined }) : f;
    if (seen.has(face.place)) continue;
    seen.add(face.place); said.push({ x, face });
  }
  const priced = (x: Offer) => x.item.source === 'steam' && x.item.state === 'available' && o.prices !== false && !!d?.price;
  return { verb: offerVerb(all[0], fr), offers: sceneWays(said, (w) => wayOf(w.x, priced(w.x))).map((w) => w.face) };
}
/** The scene's line of purchase said shorter, step by step, while it does not hold (DealLine measures it as drawn): 0 every
 *  promotion whole (its end beside its place, its old price beside its price), 1 in fewer letters (« Steam · jusqu’au 4 janv. »), 2
 *  without the ends, 3 the old price on the place's line (« Magasin Steam · 59,99 € » struck through, above the price, as Steam's own
 *  block of a promotion), 4 without the old prices — never without a final price nor a place (a second place that does not fit leaves
 *  the line whole). */
export const DEAL_STEPS = 4;
export function dealAt(deal: Deal, step: number): Deal {
  if (step <= 0) return deal;
  if (step === 1) return { ...deal, offers: deal.offers.map((f) => (f.brief ? { ...f, ...f.brief } : f)) };
  return { ...deal, offers: deal.offers.map(({ until: _u, was, wasUp: _w, ...f }) => (step >= 4 || !was ? f : step === 3 ? { ...f, was, wasUp: true as const } : { ...f, was })) };
}
/** The places of a tile's offers, each once (the sheet's words; a screen reader's). */
export const placesOf = (t: Merged, fr: boolean): string[] => [...new Set(listed(t).filter((o) => o.item.source !== 'library').map((o) => placeWords(o, fr)).filter(Boolean))];

// ---- the sheet's cells ----------------------------------------------------------------------------------------------------

export type FactId = 'play' | 'reviews' | 'runs' | 'modes' | 'press' | 'released' | 'genres' | 'studio' | 'origin';
export type Fact = { id: FactId; label: string; value: string; detail?: string };
export type FactsAsk = { play?: string[]; reviews?: Details['rating']; pad?: 'full' | 'partial'; deck?: 1 | 2 | 3; runs?: string; modes?: readonly string[]; players?: { min: number; max: number };
  press?: { steam?: number; igdb?: number; count?: number; onSteam: boolean; steamKnown: boolean }; released?: string; genres?: readonly string[]; developer?: readonly string[]; console?: string; locale?: string };
/** What is known for sure of a game, in the order the sheet's free cells take it: a fact nobody told leaves its place to the next. */
export function factsFor(a: FactsAsk, fr: boolean): Fact[] {
  const say = (x: string, y: string) => (fr ? x : y), out: Fact[] = [];
  const add = (id: FactId, label: string, value: string, detail = '') => { if (value) out.push({ id, label, value: fx(value, fr), ...(detail ? { detail: fx(detail, fr) } : {}) }); };
  const play = (a.play || []).filter(Boolean);
  add('play', say('Votre partie', 'Your progress'), play[0] || '', play[1]);
  const r = a.reviews?.kind === 'players' ? reviewsOf(a.reviews) : null;
  if (r) { const n = r.count.toLocaleString(a.locale || (fr ? 'fr-FR' : 'en-US')); add('reviews', say('Avis des joueurs', 'Player reviews'), reviewLabel(a.reviews, fr), say(`${r.pct}\u202f% sur ${n}`, `${r.pct}% of ${n}`)); }
  const pad = a.pad === 'full' ? say('Manette complète', 'Full controller') : a.pad === 'partial' ? say('Manette en partie', 'Partial controller') : a.deck === 3 ? say('Bien à la manette', 'Great with a controller') : '';
  add('runs', say('Sur cette console', 'On this console'), pad || a.runs || '', pad ? a.runs : '');
  const modes = modesWords(a.modes, fr), players = playersWords(a.players, fr);
  add('modes', say('Modes de jeu', 'Game modes'), players || modes[0] || '', players ? modes.find((m) => !/^(solo|single-player)$/i.test(m)) : modes.slice(1, 3).join(' · '));
  const press = a.press ? pressScore({ onSteam: a.press.onSteam, steamKnown: a.press.steamKnown, steam: a.press.steam, igdb: a.press.igdb, igdbCount: a.press.count }) : undefined;
  if (press) add('press', say('Presse', 'Critics'), `${press}/100`, a.press!.steam ? 'Metacritic' : 'IGDB');
  add('released', say('Sortie', 'Released'), a.released || '');
  add('genres', 'Genres', (a.genres || []).join(', '));
  add('studio', say('Développement', 'Developer'), companies(splitNames((a.developer || []).join(', ')))[0] || '');
  add('origin', say('À l’origine sur', 'First released on'), a.console || '');
  return out;
}

// ---- under a cover: one line of the same kind on every tile, its figure apart -------------------------------------------

/** The figure a tile wears at the end of its line, apart from it: what the player has of it (« ✓ Installé »), else what it costs
 *  (« −35 % 38,99 € », « Gratuit »), its day to come, the time played (« Ce soir »), or in a shelf that mixes places the place of a
 *  game without a price (« Catalogue »). Never a size: the sheet and the choice of a source say it. `sale`: a price on sale whose
 *  discount had no room, drawn ink on chalk (the discount's own look); `place`: a place, said quieter. */
export type Pill = Line & { /** an update waits, a download is on its way: its mark, where its words have no room */ mark?: 'update' | 'coming'; sale?: true; place?: true; /** its words when only its check is drawn */ words?: string; /** its words when the line has no year: a day to come with its own */ whole?: string };
/** What is written under a cover. `platform` (« PC », « Super Nintendo », « Plusieurs consoles ») and `year` make the same line on every
 *  tile, in every shelf, the search and a page of a category: « PC · 2019 », the platform alone without a sure year. */
export type Under = { platform: string; short: string; year: string; pill: Pill | null; /** its pill in fewer letters (a mark alone, a price without its discount, « 72 h ») */ shortPill: Pill | null };
export type UnderAsk = LineAsk & { /** « Ce soir »: the time played, its figure */ played?: string; /** the same in fewer letters (« 72 h », « il y a 6 j ») */ playedShort?: string };
/** The platform of a tile, as its line says it (its short name when the full one does not hold). */
/** The consoles whose short name still leaves no room for the year under a cover of the search: one of them there took the year from
 *  every line of the page (rowForm). */
const TIGHT: Readonly<Record<string, string>> = { 'Game Boy Color': 'GB Color', 'Master System': 'M. System', 'Super Famicom': 'S. Famicom' };
export function platformOf(t: Merged, fr: boolean): { platform: string; short: string } {
  const full = cardTag(t, fr);
  if (family(t.platform) === 'pc' && !((t.consoles?.length || 0) > 1)) return { platform: 'PC', short: 'PC' };
  // (« Consoles · 1998 »: « Plusieurs consoles » leaves no room for its year, and a page says all its lines the same way)
  const said = cardShort(t, fr), short = (t.consoles?.length || 0) > 1 ? 'Consoles' : TIGHT[said] || said || full;
  return { platform: full.length <= 16 ? full : short, short: short.length < full.length ? short : full };
}
export function underOf(t: Merged, d: Details | undefined, fr: boolean, o: UnderAsk = {}): Under {
  const { platform, short } = platformOf(t, fr);
  // a game to come: its year in the line as on every tile, its day apart (« PC · 2027 », « 23 févr. »)
  const coming = d?.released?.soon ? isoDay(d.released.date) : null, y = coming?.getFullYear() ?? o.year;
  const year = y && Number.isInteger(y) && y > 1950 && y < 2100 ? String(y) : '';
  const said = saidOf(t, d, fr, { ...o, mixed: false }), first = orderOffers(t.offers, o.prefer)[0];
  const say = (a: string, b: string) => (fr ? a : b);
  let pill: Pill | null = null, shortPill: Pill | null = null;
  if (said.installing !== undefined) { pill = { text: say(`Installation ${said.installing}\u202f%`, `Installing ${said.installing}%`), tone: 'accent' }; shortPill = { ...pill, text: say(`${said.installing}\u202f%`, `${said.installing}%`) }; }
  else if (first?.item.state === 'installing') { pill = onItsWay(fr); shortPill = { text: '', tone: 'accent', mark: 'coming', words: pill.text }; }
  else if (said.update) { pill = { text: say('Mise à jour', 'Update'), tone: 'accent' }; shortPill = { text: '', tone: 'accent', mark: 'update', words: pill.text }; }
  else if (said.installed) { pill = { text: say('Installé', 'Installed'), tone: 'plain', check: true }; shortPill = { text: '', tone: 'plain', check: true, words: pill.text }; }
  else if (said.owned) { pill = { text: say('Possédé', 'Owned'), tone: 'plain', check: true }; shortPill = { text: '', tone: 'plain', check: true, words: pill.text }; }
  else if (o.played) { pill = { text: o.played, tone: 'dim' }; if (o.playedShort && o.playedShort !== o.played) shortPill = { text: o.playedShort, tone: 'dim', words: o.played }; }
  else if (said.soon) { const day = coming ? dayShort(coming, fr, coming.getTime()) : said.soon; pill = { text: day, tone: 'dim', ...(day !== said.soon ? { whole: said.soon } : {}) }; }
  else if (said.price && said.percent) { pill = { text: said.price, tone: 'plain', tag: said.percent }; shortPill = { text: said.price, tone: 'plain', sale: true }; }
  else if (said.price) pill = { text: said.price, tone: 'plain' };
  else if (said.free) { pill = { text: say('Gratuit', 'Free to play'), tone: 'plain' }; if (!fr) shortPill = { ...pill, text: 'Free' }; }
  // a game without a figure whose first way is another place: that place, in a row that mixes places, or in Steam's rows for the
  // Catalogue (it installs it first, Steam's full price held back) — never in the Catalogue's own row, whose title says it
  else if (first && first.item.source !== 'steam' && first.item.source !== 'romdeck' && first.item.source !== 'library' && (o.mixed || (first.item.source === 'gamedeck' && o.place !== 'gamedeck'))) {
    const place = placeWords(first, fr);
    if (place && place.length <= 14) pill = { text: place, tone: 'dim', place: true };
  } else if (o.mixed && o.prices === false && first?.item.source === 'steam') pill = { text: 'Steam', tone: 'dim', place: true };   // (its price not said, by choice: its place, as its neighbours')
  return { platform, short, year, pill, shortPill };
}
/** How an `Under` is drawn in `w` px: the line (« PC · 2019 »), its pill, the chart's rank. What does not hold goes, in this order:
 *  the rank, the pill's words (its discount, the word beside a check), the platform's long name, a price's own room between its letters
 *  (`tight`), then the pill: a year known is said, unless its whole row goes without (`form`: the shortest form of the line the row needs,
 *  rowForm). `width(text, weight)` measures as drawn. */
export const UNDER_ROOM = { gap: 7, check: 22, tag: 17, chalk: 10, rank: 13 } as const;
type Width = (text: string, weight?: number) => number;
const LINE_FORMS = 4;
const lineAt = (u: Under, form: number) => { const p = form % 2 ? u.short : u.platform; return form < 2 && u.year ? `${p} · ${u.year}` : p; };
const pillWidth = (p: Pill | null, width: Width) => (!p ? 0 : UNDER_ROOM.gap + (p.check || p.mark ? UNDER_ROOM.check : 0) + (p.tag ? width(p.tag) + UNDER_ROOM.tag : 0) + (p.text ? width(p.text, p.place ? 400 : 500) : 0) + (p.sale ? UNDER_ROOM.chalk : 0));
/** Whether a pill is a price: worth a little closer letters (TIGHTER) for its tile's year to stand beside it. */
const priced = (p: Pill | null) => !!p && (!!p.sale || (p.tone === 'plain' && !p.check));
export const TIGHTER = 0.93;
const closerTo = (width: Width): Width => (text, weight) => width(text, weight) * TIGHTER;
/** The form of the line one tile needs for its line and its pill (said short) to hold. */
export function formOf(u: Under, w: number, width: Width): number {
  // a place is said only where it holds: it never shortens the row's lines
  const pill = u.pill?.place && !u.shortPill ? 0 : pillWidth(u.shortPill || u.pill, width);
  for (let f = 0; f < 2; f++) if (width(lineAt(u, f)) + pill <= w) return f;
  // (what the player has of it, the time played, a day: the pill goes rather than the line's year)
  if (!priced(u.pill)) return width(lineAt(u, 1)) <= w ? 1 : width(lineAt(u, 2)) <= w ? 2 : 3;
  if (width(lineAt(u, 1)) * TIGHTER + pillWidth(u.shortPill || u.pill, closerTo(width)) <= w) return 1;
  for (let f = 2; f < LINE_FORMS; f++) if (width(lineAt(u, f)) + pill <= w) return f;
  return 1;
}
/** The form a row's lines take: the shortest that its tiles need, for all to say theirs the same way. Without their year only when prices
 *  leave it no room on more than one tile in four (a very large text): fewer, those tiles leave their price to the scene and the sheet. */
export function rowForm(all: readonly Under[], w: number, width: Width): number {
  const need = all.map((u) => formOf(u, w, width)), bare = need.filter((f) => f > 1);
  return Math.max(0, ...(bare.length > Math.max(1, all.length / 4) ? need : need.map((f) => Math.min(1, f))));
}
/** The size of a page's lines, as a share of the text's own, under which every tile that knows its year says it beside its figure: 1 when
 *  they hold as they are, never under `least` (the floor of the page's texts), which is taken when it makes more of them hold. A row says all
 *  its lines at one size. */
export function rowSize(all: readonly Under[], w: number, width: Width, least = 1): number {
  const short = (k: number) => all.filter((u) => formOf(u, w, (text, weight) => width(text, weight) * k) > 1).length, now = least >= 1 ? 0 : short(1);
  if (!now) return 1;
  for (let k = 0.99; k > least; k -= 0.01) if (!short(k)) return k;
  return short(least) < now ? least : 1;
}
export function fitUnder(u: Under, w: number, width: Width, rank?: number, form = 0): { line: string; pill: Pill | null; rank?: number; /** its letters closer, by that share */ tight?: number } {
  const rankW = (r?: number) => (r ? width(String(r), 400) + UNDER_ROOM.rank : 0);
  const from = Math.max(0, Math.min(LINE_FORMS - 1, form));
  for (let f = from; f < (from > 1 || !u.year ? LINE_FORMS : 2); f++) {
    const line = lineAt(u, f), room = w - width(line);
    const full = f > 1 && u.pill?.whole ? { ...u.pill, text: u.pill.whole } : u.pill;
    const tries: [Pill | null, number | undefined][] = [[full, rank], [full, undefined], [u.shortPill || u.pill, undefined]];
    for (const [pill, r] of tries) if (pillWidth(pill, width) + rankW(r) <= room) return { line, pill, ...(r ? { rank: r } : {}) };
    if (u.pill?.place && f < 2 && u.year) break;   // a place never takes the year from its line: it goes itself
  }
  const least = u.shortPill || u.pill, near = lineAt(u, from | 1);
  if (priced(u.pill) && width(near) * TIGHTER + pillWidth(least, closerTo(width)) <= w) return { line: near, pill: least, tight: TIGHTER };
  const line = lineAt(u, from);
  return { line, pill: null, ...(rank && width(line) + rankW(rank) <= w ? { rank } : {}) };
}
