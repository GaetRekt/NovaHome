// A game's sheet in Découvrir, as data: what each block says, decided once from the tile (storeMerge.ts), what the sources
// told of it (Steam's store facts, the sheet's own Steam facts, a source's `details()` of nova.stores revision 4) and what
// Steam keeps of a game owned. Pure: discoverSheet.tsx draws it.
// The first screen: the scene (logo or title, « Possédé sur Steam, pas encore installé », two lines of facts, the description);
// four cells — the ways to get the game first, the recommended one at the head, each with its place, its verb, its figure and a
// short line, then sure facts in the places left (storeOffers.factsFor); four captures. Under it, each block drawn only when it
// has something to say:
//  1. « À propos du jeu » — the whole description (in the language of Steam, or nothing) and a table of facts, each from the
//     first source that knows it;
//  2. « Autres sources » — only past four ways: the ones the cells do not hold, a line each (its place, its own state and facts,
//     its key figure), grouped when the sheet gathers a PC game and its console version (« Sur PC », « Sur console »);
//  3. « Votre partie » — time played, last played, achievements, installed and its size, its version (a game owned only);
//  4. « Contenus additionnels » — each with its price.
// The floor (a ROM nobody told anything of): the name, its way, and the table's line « Sur cette console ».
// Never « undefined », « NaN », « null », « 0 h », a « · » at a line's edge, a label without value, a plugin's name.
// Nothing here imports Steam, Decky or React: this file also runs as it is under Node.
import { cxFrenchSpaces } from './ui/charter';
// the store's rule of facts and texts: one module, the same file in GameDeck's Catalogue
import { aboutShown, aboutText, companyRows, controllerRow, languagesRow, modesWords, nameTypo, playersWords, pressScore, releaseOf, sourceModes, versionWords,
  releaseRows, reviewsRow, reviewsShort, companies, splitNames, titleYear, wholeSentences } from './shared/storeText';
export { aboutText, titleYear, wholeSentences, modesWords };
import type { Details as SourceDetails } from './ui/novaStores';
import type { Told as SourceTold } from './storeFacts';
import { norm, type Merged, type Offer, type Prefer, consoleLabel, consoleName, consoleSaid, runsSaid, family, freeOnSteam, installed, isAddOn, offerLabel, offerLine, offerVerb, orderOffers, PREFERS } from './storeMerge';
import { type Face, type Fact, SIZE_SPREAD, keptOffers, faceOf, factsFor, sizeRange, sizeWords } from './storeOffers';
export { SIZE_SPREAD, sizeRange, sizeWords };
import { type Details, type Local, type Seg, dayWords, genresSaid, hoursWords, join, money, off, promoOn, releaseAsk, shownName, trophyWords } from './storeDetails';

/** What only the sheet asks of Steam (steamstore.sheet): the player's language, the long description, the add-ons. */
export type SheetExtra = { languages?: { ui?: boolean; subtitles?: boolean; audio?: boolean; none?: boolean }; about?: string; /** its English text, when Steam has no French one */ about_en?: string;
  dlc?: { id: number; name: string; price?: NonNullable<Details['price']> }[];
  /** 0.41.0: Steam's store genres and Metacritic's score, read by the same call (shared/storeText.ts) */ store?: { genres?: string[]; press?: number };
  /** Steam said only part of it (its page of the game or the add-ons' call failed): shown, asked again a minute later */ partial?: boolean };
/** What Steam keeps of a game owned, beyond `Local`: the last time played (unix seconds), its size on the disk. */
export type Yours = Local & { last?: number; bytes?: number; owned?: boolean };
export type Row = { label: string; value: string; /** the cell that says the same in other words */ id?: Fact['id'] };
export type OfferRow = { key: string; offer: Offer; label: string; line: string; figure: Seg[]; verb: string; off: boolean };
export type Group = { title?: string; rows: OfferRow[] };
export type Block = 'stage' | 'about' | 'others' | 'play' | 'addons';
/** One of the sheet's four cells that gets the game: its line, and its face (place, figure, what goes with it). */
export type Way = { row: OfferRow; face: Face };
/** The cells at the top of a sheet. */
export const CELLS = 4;
export type SheetModel = { title: string; logo?: string; main?: OfferRow; /** « Possédé sur Steam, pas encore installé » */ state?: string; /** the scene's two lines, in pieces */ lines: string[][];
  /** the ways in the cells, the recommended first; `more`: how many others « Autres sources » lists (the fourth cell says it) */ ways: Way[]; more: number;
  /** the facts of the cells left free, then those beside the captures when there are fewer than four */ cells: Fact[]; aside: Fact[]; others: Group[]; about: string;
  /** … which is in English, for want of a French one (the sheet says so: inEnglish) */ abroad?: true;
  /** the long description, when it says more than `about` */ long?: string;
  table: Row[]; play: string[]; shots: string[]; addons: OfferRow[]; blocks: Block[]; steam?: number };
export type SheetOptions = { prices?: boolean; now?: number; locale?: string; prefer?: Prefer; /** the sheet has been open long enough: what Steam did not say yet is no longer waited for */ settled?: boolean };
/** Said beside a description in English on a French console (the Catalogue says the same). */
export const IN_ENGLISH = ['En anglais', 'In English'] as const;
/** The facts told: Steam's for the tile's Steam id, the sheet's own, each source's by `source:id`. */
export type Told = { steam?: Details; extra?: SheetExtra; sources?: Record<string, SourceDetails | undefined>; steamOf?: (appid: number) => Details | undefined;
  /** the console a console game was first released on, when it is not its own ('': nobody can say): storeDetails.bornOn */ born?: string };

const SEP = ' · ';
// spaces folded, the no-break spaces of French kept (« 844 858 » with the module's narrow space, as the Catalogue shows it)
const clean = (v: unknown, max = 600) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/[ \t\r\n\f\v]+/g, ' ').trim().slice(0, max) : '');
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
const fx = (s: string, fr: boolean) => (fr ? cxFrenchSpaces(s) : s);
const fullDay = (d: Date, fr: boolean) => dayWords(d, fr, new Date(d.getFullYear() + 1, 0, 1).getTime());   // always with its year

/** The choices of Options › Source préférée, in their order (the label and what it means). */
export function preferChoices(fr: boolean): { id: Prefer; label: string; description?: string }[] {
  const L: Record<Prefer, [string, string]> = { auto: ['Automatique', 'Automatic'], steam: ['Magasin Steam', 'Steam Store'], gamedeck: ['Catalogue', 'Catalog'],
    romdeck: ['Consoles', 'Consoles'], skullkey: ['Boutiques', 'Stores'] };
  return PREFERS.map((id) => ({ id, label: fr ? L[id][0] : L[id][1],
    ...(id === 'auto' ? { description: fx(fr ? 'Dans l’ordre : déjà installé, déjà possédé, gratuit sur Steam, Catalogue, Magasin Steam, Consoles.' : 'In this order: already installed, already owned, free on Steam, Catalog, Steam Store, Consoles.', fr) } : {}) }));
}

/** The players' reviews of a source's details (Steam's), as the rule reads them. */
const players = (r: Details['rating'] | undefined) => (r?.kind === 'players' ? r : undefined);
/** A key figure in the text's colour (a line of « Autres sources », an add-on): the accent is the scene's figure alone. */
const plainFigure = (f: Seg[]) => f.map((x) => (x.tone === 'accent' ? { text: x.text } : x));
/** What an add-on is beside its game, the extras last: a soundtrack, an artbook, a tool, a wallpaper. */
const ADDON_EXTRA = /soundtrack|bande[- ]son|bande[- ]originale|\bost\b|art ?book|toolkit|\btools?\b|\boutils?\b|editor|éditeur|\bsdk\b|wallpapers?|fonds? d.écran/i;
/** An add-on's name without its game's (« Baldur's Gate 3 - Digital Deluxe Edition DLC » → « Digital Deluxe Edition »), nor a
 *  last « DLC »; the whole name when nothing would be left. */
export function addonName(name: string, game: string): string {
  const n = clean(name, 160);
  // the game's name as its add-ons write it: without the year a title carries (« Resident Evil 4 (2005) »)
  const full = clean(game, 160), bare = full.replace(/\s*\(\d{4}\)\s*$/, '');
  const g = n.toLowerCase().startsWith(full.toLowerCase()) ? full : bare;
  let out = n;
  if (g && n.toLowerCase().startsWith(g.toLowerCase())) {
    const rest = n.slice(g.length).replace(/^\s*(?:[-–—:|·]\s*)?/, '');
    if (rest.length >= 3 && rest !== n) out = rest;
  }
  out = out.replace(/\s*[-–—:]?\s*\bDLC\b\s*$/i, '').trim();
  return out.length >= 2 ? out.charAt(0).toUpperCase() + out.slice(1) : n;
}
/** The one name of an add-on that is a plain word, in the language of the page: « Démo ». */
const plainName = (name: string, fr: boolean) => (/^d[eé]mo$/i.test(name) ? (fr ? 'Démo' : 'Demo') : name);
/** A Steam offer the tile lacks: a PC tile with a Steam id but no offer of Steam — owned (Steam says so): « Installer
 *  avec Steam »; else only when Steam gives a price or says it is free (no price: the game is no longer sold, no offer). */
export function withSteamOffer(t: Merged, state: Offer['item']['state'], d: Details | undefined, fr: boolean): Merged {
  if (family(t.platform) !== 'pc' || !t.steam || t.form) return t;
  const sold = t.offers.find((o) => o.item.source === 'steam');
  const verb: Offer['verb'] = state === 'installed' ? 'play' : state === 'installing' ? 'progress' : state === 'owned' ? 'install' : d?.price?.free ? 'claim' : 'buy';
  const say = (item: Partial<Offer['item']>) => ({ ...t, offers: orderOffers(t.offers.map((o) => (o === sold ? { ...o, verb, item: { ...o.item, ...item } } : o))) });
  // what Steam says now of a game its shelf gave a while ago (got since, on its way)
  if (sold && state !== 'available' && sold.item.state !== state) return say({ state });
  // its shelf did not say it is free, Steam's facts do: said on the offer, which then goes before the Catalog's copy
  if (sold && state === 'available' && sold.item.state === 'available' && d?.price?.free && !freeOnSteam(sold.item)) return say({ facts: [...(sold.item.facts || []), fr ? 'Gratuit' : 'Free to play'] });
  if (sold) return t;
  if (state === 'available' && !d?.price) return t;
  const free = state === 'available' && d?.price?.free;
  const item = { source: 'steam', id: String(t.steam), title: t.title, platform: 'pc', state, keys: { steam: t.steam },
    ...(free ? { facts: [fr ? 'Gratuit' : 'Free to play'] } : {}) } as Offer['item'];
  const o: Offer = { item, place: { fr: 'Magasin Steam', en: 'Steam Store' }, verb };
  return { ...t, offers: orderOffers([...t.offers, o]) };
}

/** What an offer's line says on its right — its key figure: Steam's price (the final one in the accent, never the old one),
 *  « Gratuit », a catalogue's size, the share of an install. */
function figureOf(o: Offer, told: Told, fr: boolean, opts: SheetOptions): Seg[] {
  const i = o.item;
  if (i.state === 'installing' && typeof i.progress === 'number') return [{ text: fr ? `${i.progress}\u202f%` : `${i.progress}%` }];
  if (i.source === 'steam' && i.state === 'available') {
    const p = opts.prices !== false ? told.steam?.price : undefined;
    if (p?.free || (!p && freeOnSteam(i))) return [{ text: fr ? 'Gratuit' : 'Free to play', tone: 'accent' }];
    const final = p ? money(p.final, p.currency, fr, opts.locale) : '';
    if (final) return [{ text: final, tone: 'accent' }];
    return [];
  }
  if (i.state === 'available' || i.state === 'owned') {
    const s = sizeRange(told.sources?.[`${i.source}:${i.id}`]?.size, fr);
    if (s) return [{ text: s }];
  }
  return [];
}
/** An offer's line on the sheet: its own state and facts (storeMerge.offerLine), with what only this source says — a
 *  promotion and its end for Steam, how many versions a catalogue has, how a PC game runs when the offers differ. */
function lineOf(o: Offer, t: Merged, told: Told, fr: boolean, opts: SheetOptions, runsHere: boolean): string {
  const i = o.item;
  const parts: string[] = [];
  if (i.source === 'steam' && !runsHere) { const r = runsWords(told.steam, fr); if (r) parts.push(r); }
  let base = offerLine(o, t, fr);
  if (i.source === 'steam' && i.state === 'available') {
    const p = opts.prices !== false ? told.steam?.price : undefined;
    const now = opts.now ?? Date.now();
    // the price is the figure: the line says the promotion and its end, else nothing more than « À acheter » when no price
    if (p && !p.free && money(p.final, p.currency, fr, opts.locale)) {
      base = promoOn(p, now) ? `${off(p.pct!, fr)}${p.ends ? (fr ? ` jusqu’au ${dayWords(p.ends * 1000, fr, now)}` : ` until ${dayWords(p.ends * 1000, fr, now)}`) : ''}` : '';
    } else if (p?.free || freeOnSteam(i)) base = '';
  }
  const d = told.sources?.[`${i.source}:${i.id}`];
  if (base) parts.push(base);
  // how many versions a catalogue has tells a choice to come: never for a game installed already (« Installé · 51 versions »)
  if (d?.versions && d.versions > 1 && i.source !== 'steam' && i.state !== 'installed' && i.state !== 'update') parts.push(fr ? `${d.versions} versions` : `${d.versions} versions`);
  // a version only as a player reads one, never a build's raw number (« Version 85615 »)
  const version = versionWords(d?.version);
  if (version && (i.state === 'installed' || i.state === 'update')) parts.push(version);
  return fx(join(parts), fr);
}
const runsWords = (d: Details | undefined, fr: boolean) => (d?.runs?.linux ? (fr ? 'Linux natif' : 'Native Linux') : d?.runs?.proton ? 'Windows · Proton' : '');

function rowOf(o: Offer, t: Merged, told: Told, fr: boolean, opts: SheetOptions, runsHere: boolean): OfferRow {
  return { key: `${o.item.source}\n${o.item.id}`, offer: o, label: offerLabel(o, fr), line: lineOf(o, t, told, fr, opts, runsHere),
    figure: figureOf(o, told, fr, opts), verb: offerVerb(o, fr), off: o.item.state === 'unavailable' };
}

/** The lines of « À propos du jeu » the screen does not say already: a fact stands once on a sheet, in its cell or beside its captures (`cells`), in
 *  the lines under its name (`lines`: the pieces that are really shown), else here. */
export function saidOnce(table: readonly Row[], cells: readonly Fact[], lines: readonly string[]): Row[] {
  const parts = (v: string) => String(v || '').split(/ · |, /).map(norm).filter(Boolean);
  const there = new Set([...cells.flatMap((c) => [c.value, c.detail || '']), ...lines].flatMap((v) => [norm(v), ...parts(v)])), ids = new Set(cells.map((c) => c.id));
  return table.filter((r) => !(r.id && ids.has(r.id)) && !there.has(norm(r.value)) && !parts(r.value).every((x) => there.has(x)));
}

/** The sheet of a tile. `linked`: the tiles of the same work in another family (linkWorks), listed in their own group. */
export function sheetModel(t: Merged, told: Told, local: Yours | undefined, fr: boolean, opts: SheetOptions = {}): SheetModel {
  const prefer = opts.prefer || 'auto';
  const pc = family(t.platform) === 'pc';
  // a game the console has already (installed by any way: « Sur la console » plays it) offers no install again — never the same
  // game twice on the disk (Cyberpunk installed by a shortcut kept « Installer avec le Catalogue »); buying it stays a way
  // Steam's own line « Installé » under the library's « Jouer » says the main button again (Metro 2033): left out (keptOffers)
  const own = keptOffers({ ...t, offers: t.offers.filter((o) => !isAddOn(o.item) || t.offers.every((x) => isAddOn(x.item))) }, prefer);
  const linked = (t.linked || []).flatMap((l) => orderOffers(l.offers, prefer).map((o) => ({ o, l })));
  const sd = Object.values(told.sources || {}).filter((x): x is SourceDetails => !!x);
  const steam = told.steam && (!told.steam.lang || told.steam.lang === (fr ? 'fr' : 'en')) ? told.steam : told.steam ? { ...told.steam, about: undefined, genres: undefined } : undefined;
  // How a PC game runs: said in the table when every PC offer is Steam's (or the library's), else on Steam's own line
  const runsHere = pc && own.every((o) => o.item.source === 'steam' || o.item.source === 'library');
  const main = own[0] ? rowOf(own[0], t, { ...told, steam }, fr, opts, runsHere) : undefined;
  // the cells: the ways to get the game, the recommended first; four at most, or three and « N autres sources »
  const face = (o: Offer, d: Details | undefined) => faceOf(o, d, fr, opts, told.sources?.[`${o.item.source}:${o.item.id}`]);
  const every: Way[] = [...own.map((o) => ({ row: rowOf(o, t, { ...told, steam }, fr, opts, runsHere), face: face(o, steam) })),
    ...linked.map(({ o, l }) => ({ row: rowOf(o, l, told, fr, opts, false), face: face(o, o.item.source === 'steam' && l.steam ? told.steamOf?.(l.steam) : undefined) }))]
    .filter((w, n) => !n || !w.row.off);
  const ways = every.length > CELLS ? every.slice(0, CELLS - 1) : every, held = new Set(ways.map((w) => w.row.key));
  // « Autres sources »: what the cells do not hold — the other offers of this family, then the linked family's
  const others: Group[] = [];
  const rest = own.slice(1).map((o) => rowOf(o, t, { ...told, steam }, fr, opts, runsHere)).filter((r) => !held.has(r.key)).map((r) => ({ ...r, figure: plainFigure(r.figure) }));
  // the linked tiles' offers, grouped by what each is (« Sur PC », « Sur console », a port of this console, its own game with an
  // emulator); a port's « Portage PC » said by its group's title, not again on its line
  const far = linked.map(({ o, l }) => ({ title: kindOf(l, t, fr), r: rowOf(o, l, told, fr, opts, false) }))
    .filter(({ r }) => !held.has(r.key)).map(({ title, r }) => ({ title, r: { ...r, figure: plainFigure(r.figure), line: dropForm(r.line) } }));
  if (far.length) {
    const near = { title: kindOf(t, t, fr, true), rows: rest };
    if (near.rows.length) others.push(near);
    for (const f of far) { const g = others.find((x) => x.title === f.title); if (g) g.rows.push(f.r); else others.push({ title: f.title, rows: [f.r] }); }
  } else if (rest.length) others.push({ rows: rest });
  // facts of the scene and the table: the store's rule (shared/storeText.ts), the same at every door
  const genres = genresSaid(!!steam?.onSteam, steam?.store?.genres ?? told.extra?.store?.genres,
    [...sd.flatMap((d) => d.genres || []), ...t.offers.filter((o) => o.item.source !== 'skullkey').flatMap((o) => o.item.genres || []),
      ...t.offers.filter((o) => o.item.source === 'skullkey').flatMap((o) => o.item.genres || [])], fr);
  // Steam's dates for a game on Steam; a source's earliest only when Steam says none; the year of its first release (releaseAsk)
  const sourceDays = sd.map((d) => (d.released?.soon ? '' : clean(d.released?.date, 10))).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x)).sort();
  const rel = releaseOf({ ...releaseAsk(t, steam ? { ...steam, onSteam: true } : undefined, sourceDays[0]), sourceYear: num(sd.find((d) => d.released?.year)?.released?.year) ?? num(t.year) });
  // Steam's developers and publishers (every one it names), else the first source's that names them
  const devs = steam?.developers?.length ? steam.developers : steam?.developer ? [steam.developer] : splitNames(sd.map((d) => d.developer).find((x) => clean(x)));
  const pubs = steam?.publishers?.length ? steam.publishers.flatMap((x) => splitNames(x)) : steam?.publisher ? splitNames(steam.publisher) : splitNames(sd.map((d) => d.publisher).find((x) => clean(x)));
  // Steam's categories, else the first source's modes (IGDB's) by the module's one table — the scene's facts take the same
  const modes = steam?.modes?.length ? steam.modes : sourceModes(sd.map((d) => d.modes).find((m) => Array.isArray(m) && m.length));
  const pad = steam?.pad || sd.find((d) => d.pad)?.pad, deck = local?.deck ?? steam?.deck;
  // the table (§ 4.3): a line only with its value
  const table: Row[] = [];
  const add = (label: string, value: string, id?: Fact['id']) => { const v = fx(clean(value, 200), fr); if (v && !/^(undefined|null|nan)$/i.test(v)) table.push({ label, value: v, ...(id ? { id } : {}) }); };
  for (const r of releaseRows(rel, fr)) add(r.label, r.value);
  for (const r of companyRows(devs, pubs, fr)) add(r.label, r.value);
  add(fr ? 'Genres' : 'Genres', genres.join(', '));
  add(fr ? 'Avis des joueurs' : 'Player reviews', reviewsRow(players(steam?.rating), fr, opts.locale), 'reviews');
  // « Presse »: Steam's Metacritic, else IGDB's critics — one of them, never both
  const store = steam?.store ?? told.extra?.store;
  const critics = sd.map((d) => d.rating).find((r) => r?.kind === 'press');
  const press = pressScore({ onSteam: !!steam?.onSteam, steamKnown: !!store, steam: store?.press, igdb: critics?.pct, igdbCount: critics?.count });
  if (press !== undefined) add(fr ? 'Presse' : 'Critics', `${press}/100`);
  const words = modesWords(modes, fr);
  add(fr ? 'Modes de jeu' : 'Game modes', words.length ? words.join(SEP) : playersWords(sd.map((d) => d.players).find(Boolean), fr));
  add(fr ? 'Manette' : 'Controller', controllerRow(pad, deck, fr), pad || deck === 3 ? 'runs' : undefined);
  if (pc) { if (runsHere) add(fr ? 'Sur cette console' : 'Runs here', runsWords(steam, fr)); }
  // a port runs as a PC game made from the console's (« Portage PC de la version Wii »: never « Wii · portage PC », which read
  // as a Wii game for PC); a console's own game with an emulator
  else add(fr ? 'Sur cette console' : 'Runs here', t.form === 'port' ? (fr ? `Portage PC de la version ${consoleOf(t)}` : `PC port of the ${consoleOf(t)} version`)
    : clean(runsSaid(sd.map((d) => d.runs?.console).find(Boolean), t.platform, consoleLabel(t)), 60)
    || `${(t.consoles?.length || 0) > 1 ? t.consoles!.map(consoleName).join(', ') : consoleOf(t)}${fr ? ', avec un émulateur' : ', with an emulator'}`);
  const age = steam?.age || sd.map((d) => d.age).find(Boolean);
  if (age && /^(pegi|esrb|usk|cero)$/.test(age.board)) add(fr ? 'Âge' : 'Age rating', `${age.board.toUpperCase()} ${clean(age.value, 8)}`);
  add(fr ? 'Langues' : 'Languages', languagesRow(told.extra?.languages, fr));
  if (!(local?.owned || t.offers.some((o) => o.item.state === 'installed' || o.item.state === 'update'))) {
    const sizes = t.offers.map((o) => sizeRange(told.sources?.[`${o.item.source}:${o.item.id}`]?.size, fr)).filter(Boolean);
    // a single offer's size is on its line already (the figure): the table says it only for a sheet of several offers
    if (sizes.length && own.length > 1 && !main?.figure.some((f) => f.text === sizes[0])) add(fr ? 'Taille' : 'Size', sizes[0]);
  }
  // the description, by the rule: Steam's short one, else its long one, else a source's in the language of Steam
  const native = aboutShown({ steam: told.steam?.about, steamLong: told.extra?.about, steamLang: told.steam?.lang,
    sources: sd.map((d) => ({ text: d.about, lang: d.lang })), title: t.title }, fr);
  // … none in French: the English one, said to be in English — never before Steam gave both of its texts (an English sentence that a
  // French one replaces a moment later)
  const waits = !!(t.steam || told.steam) && !told.extra && !opts.settled;
  const foreign = fr && !native && !waits ? aboutShown({ steam: told.steam?.about_en ?? told.steam?.about, steamLong: told.extra?.about_en ?? told.extra?.about, sources: sd.map((d: SourceTold) => ({ text: d.about_en, lang: 'en' })), title: t.title }, false) : '';
  const aboutWords = native || foreign, said1 = foreign ? { steamLong: told.extra?.about_en ?? told.extra?.about } : { steamLong: told.extra?.about, steamLang: told.steam?.lang };
  // the section « À propos du jeu »: the long description when it says more than the short one the scene writes
  const longer = aboutShown({ ...said1, title: t.title, max: 1200 }, fr && !foreign);
  const same = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const told2 = longer.split('\n').filter((p) => same(p) !== same(aboutWords)).join('\n');
  const long = same(longer) !== same(aboutWords) && told2.length > aboutWords.length ? told2 : '';
  // « Votre partie »
  const play: string[] = [];
  const installedHere = t.here !== undefined || t.offers.some((o) => o.item.state === 'installed' || o.item.state === 'update');
  if (local && (local.owned || installedHere)) {
    const first = fx(join([local.sofar || hoursWords(local.minutes, fr), local.last ? (fr ? `Dernière partie le ${fullDay(new Date(local.last * 1000), true)}` : `Last played ${fullDay(new Date(local.last * 1000), false)}`) : '',
      trophyWords(local.unlocked, local.total, fr)]), fr);
    if (first) play.push(first);
    const version = versionWords(sd.map((d) => d.version).find(Boolean));
    const second = fx(join([installedHere ? (fr ? 'Installé' : 'Installed') : '', sizeWords(local.bytes, fr), version]), fr);
    if (second) play.push(second);
  }
  // the facts of the free cells, then two lines under the name: what the game is, then what the cells do not say already
  const machine = pc ? runsWords(steam, fr) : '';
  const session = local && (local.owned || installedHere) ? [local.sofar || hoursWords(local.minutes, fr), trophyWords(local.unlocked, local.total, fr)].filter(Boolean) : [];
  const known = factsFor({ play: session, reviews: players(steam?.rating), pad, deck: pad ? undefined : deck, runs: machine, modes, players: sd.map((d) => d.players).find(Boolean),
    press: { onSteam: !!steam?.onSteam, steamKnown: !!store, steam: store?.press, igdb: critics?.pct, count: critics?.count }, released: releaseRows(rel, fr)[0]?.value, genres, developer: devs,
    console: pc ? '' : told.born === undefined ? consoleOf(t) : told.born && consoleSaid(told.born), locale: opts.locale }, fr);
  const cells = known.slice(0, Math.max(0, CELLS - ways.length - (every.length > CELLS ? 1 : 0))), said = new Set(cells.map((c) => c.id));
  let aside = [...['studio', 'genres', 'origin', 'released', 'press', 'modes'].flatMap((id) => known.filter((f) => f.id === id && !said.has(f.id)))].slice(0, 3);
  const studio = companies(devs)[0] || companies(pubs)[0] || '';
  const about1 = [...(said.has('genres') ? [] : genres.slice(0, 2)), said.has('released') ? '' : releaseRows(rel, fr)[0]?.value || '', studio];
  const about2 = [said.has('reviews') ? '' : reviewsShort(players(steam?.rating), fr), languagesRow(told.extra?.languages, fr), ...(said.has('modes') ? [] : modesWords(modes, fr).slice(0, 2))];
  const lines = [about1, about2].map((l) => l.map((x) => fx(x || '', fr)).filter(Boolean)).filter((l) => l.length);
  // a console game's sheet is short: what its cells or the lines under its name say already (its year, its genres, « Solo ») is no line of
  // the table, and its year or its modes are not said beside its captures too
  if (!pc) {
    const there = new Set([...cells.map((c) => c.value), ...lines.flat()].flatMap((v) => String(v).split(/ · |, /)).map(norm));
    const again = (v: string) => v.split(/ · |, /).every((x) => there.has(norm(x)));
    for (let n = table.length - 1; n >= 0; n--) if (again(table[n].value)) table.splice(n, 1);
    aside = aside.filter((f) => (f.id !== 'released' && f.id !== 'modes') || !again(f.value));
  }
  // the modes said whole under the name are not said again in the table (« Solo · Coopération locale » twice on a sheet)
  if (!pc && !said.has('modes') && words.length && words.length <= 2) { const n = table.findIndex((r) => r.label === (fr ? 'Modes de jeu' : 'Game modes')); if (n >= 0) table.splice(n, 1); }
  // what the player has already, said once under the name
  const have = own.find((o) => o.item.state === 'owned');
  const state = installed(t) ? (fr ? 'Installé' : 'Installed') : have ? (have.item.source === 'steam' ? (fr ? 'Possédé sur Steam, pas encore installé' : 'Owned on Steam, not installed yet')
    : fr ? `Possédé sur ${offerLabel(have, fr)}, pas encore installé` : `Owned on ${offerLabel(have, fr)}, not installed yet`) : '';
  const shots = [...new Set([...(steam?.shots || []), ...sd.flatMap((d) => d.shots || [])])].filter((u) => typeof u === 'string' && /^https:\/\//.test(u)).slice(0, 5);
  // add-ons, one form for all (those found with the game, then Steam's own list): the name without the game's (« Une autre
  // voie », never « Resident Evil 4 - Une autre voie »), a promotion and its end, the price in the text's colour (the key
  // figure of the screen is the scene's alone); the soundtracks, artbooks and tools last
  const now = opts.now ?? Date.now();
  const addonRow = (key: string, o: Offer, name: string, price: Details['price'] | undefined, free: boolean): OfferRow => {
    const p = opts.prices !== false ? price : undefined;
    const figure = p?.free || (free && !p) ? (fr ? 'Gratuit' : 'Free') : p ? money(p.final, p.currency, fr, opts.locale) : '';
    const line = p && !p.free && promoOn(p, now) ? `${off(p.pct!, fr)}${p.ends ? (fr ? ` jusqu’au ${dayWords(p.ends * 1000, fr, now)}` : ` until ${dayWords(p.ends * 1000, fr, now)}`) : ''}` : '';
    return { key, offer: o, label: fx(nameTypo(plainName(addonName(name, t.title), fr), fr), fr), line: fx(line, fr), figure: figure ? [{ text: figure }] : [], verb: offerVerb(o, fr), off: false };
  };
  const addons: OfferRow[] = [];
  for (const a of t.addons || []) {
    const o = a.offers[0];
    if (!o) continue;
    // an add-on found with the game says ITS OWN price (its Steam facts), never the game's
    if (o.item.source === 'steam') addons.push(addonRow(`steam\n${o.item.id}`, o, a.title, a.steam && told.steamOf ? told.steamOf(a.steam)?.price : undefined, freeOnSteam(o.item)));
    else { const r = rowOf(o, a, { sources: told.sources }, fr, opts, true); addons.push({ ...r, label: fx(nameTypo(plainName(addonName(a.title, t.title), fr), fr), fr), figure: plainFigure(r.figure) }); }
  }
  for (const x of told.extra?.dlc || []) {
    if (addons.some((r) => r.offer.item.source === 'steam' && r.offer.item.id === String(x.id))) continue;
    const name = clean(x.name, 120);
    if (!name) continue;
    const item = { source: 'steam', id: String(x.id), title: name, platform: 'pc', state: 'available', keys: { steam: x.id }, facts: [fr ? 'Contenu additionnel' : 'Add-on'] } as Offer['item'];
    addons.push(addonRow(`steam\n${x.id}`, { item, place: { fr: 'Magasin Steam', en: 'Steam Store' }, verb: 'buy' }, name, x.price, false));
  }
  const extras = (r: OfferRow) => (ADDON_EXTRA.test(r.offer.item.title) ? 1 : 0);
  addons.sort((a, b) => extras(a) - extras(b));
  const blocks: Block[] = ['stage'];
  // (one line that a cell says already is no section; for a console game, nor is a table whose every line is in a cell or on the way)
  const written = new Set([...cells.map((c) => c.value), ...lines.flat(), consoleOf(t), `${consoleOf(t)}${fr ? ', avec un émulateur' : ', with an emulator'}`].map((v) => norm(String(v || ''))));
  const news = pc ? table.length > 1 || table.length > cells.length : table.some((r) => !written.has(norm(r.value)));
  if (aboutWords || news) blocks.push('about');
  if (others.some((g) => g.rows.length)) blocks.push('others');
  if (play.length) blocks.push('play');
  if (addons.length) blocks.push('addons');
  const logo = steam?.logo || sd.map((d) => d.logo).find(Boolean);
  // the title with its typographic apostrophe (« DEMON’S TILT »), its letters as the source wrote them
  return { title: nameTypo(clean(shownName(t, told.steam), 160), fr), ...(logo ? { logo } : {}), ...(main ? { main } : {}), ...(state ? { state } : {}), lines, ways, more: every.length - ways.length, cells, aside, others, about: aboutWords, ...(foreign ? { abroad: true as const } : {}), ...(long ? { long } : {}), table,
    play, shots, addons, blocks, ...(t.steam ? { steam: t.steam } : {}) };
}
/** What a tile is beside the sheet's own (`t`), the title of its group in « Autres sources »: a PC game, a console's (its
 *  own game seen from a PC game), a port of the console made to run here, the console's own game with an emulator (seen from
 *  its port). `self`: the group of the sheet's own other offers. */
function kindOf(l: Merged, t: Merged, fr: boolean, self = false): string {
  if (family(l.platform) === 'pc') return fr ? 'Sur PC' : 'On PC';
  if (l.form === 'port') return fr ? 'Portage PC' : 'PC port';
  if (l.form === 'emulator') return fr ? 'Avec émulateur' : 'With an emulator';
  if (!self && t.form && family(t.platform) === family(l.platform)) return fr ? 'Avec un émulateur' : 'With an emulator';
  return fr ? 'Sur console' : 'On console';
}
/** A line without the form its group's title says already (« Disponible · Portage PC » under « Portage PC »). */
const dropForm = (line: string) => line.split(SEP).filter((p) => !/^(Portage PC|PC port|Avec émulateur|With an emulator)$/.test(p)).join(SEP) || line;
const consoleOf = (t: Merged) => consoleSaid(t.platform, consoleLabel(t));
