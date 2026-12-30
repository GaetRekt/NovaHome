// « Découvrir », the merged store: the items of every source (nova.stores) made into ONE tile per game, each with its
// offers — one per CHANNEL (a source and its shop: Epic and GOG of one game are two ways to it). The golden rule: a false
// merge is worse than a duplicate (it could make the player get the wrong game).
// 1. A game is a work in a FAMILY: 'pc', or a console (its aliases made one: gamecube, ngc and gc are 'gc'; FAMILY_ALIAS). A
// PC game and a console's game never make one tile (a PC tile and a console tile of the same work share a SHEET: linkWorks).
// 2. A console game MADE TO RUN HERE (a PC port, a recompilation, the game packed with its emulator: the contract's `form`,
// or GameDeck's console platform) is always a tile of its own.
// 3. Keys, strongest first: Steam's app id — SURE when it comes from Steam itself, DECLARED from another source, and only in
// the 'pc' family (a ROM's steam_appid never makes it the PC game); IGDB's id and SteamGridDB's within one family; a source's
// own `group` within that source. A join by a DECLARED key is refused when the two titles do not carry the same edition words
// (« Definitive », « Remastered », « GOTY »…: EDITION) — a sure key never is. A tile never holds two keys of one kind.
// 4. Then a title alone joins two tiles only when both titles name the same work (workOf: the normalised title without the
// year nor the collection it ends with) within one family, no key disagrees, the years allow it (yearsAllow), both are add-ons
// or neither, and the title points to one tile only (two contrary tiles of the same title: it stays apart). Two tiles whose
// strong keys are of different kinds (IGDB's id on one, Steam's on the other) need the same original year on top (sameRelease):
// Metro 2033 Redux of the Catalogue and Steam's are one game. An old game and its remake (« Resident Evil 2 », 1998 and 2019)
// never join: in doubt, two tiles.
// 5. The partition never depends on the order the items came in (union-find over the items in a fixed order).
// 6. The tile's key: `steam:<id>` for a PC game with a Steam id, else `igdb:<family>:<id>`, else its best item's
// `<source>:<id>` (a port: always its own item's).
// 7. Offers, in the store's one order (shared/storeOffers.ts): what is being installed, what plays, what is owned (Steam, then the
// stores), the Catalogue and the Steam Store, Consoles, the offers of the moment, then what cannot be had; a preferred source
// (Options) comes first among those to get, never before what the player has. Each offer says ITS OWN state (stateOf never says « Installé » for
// Steam because a shortcut of the same game is installed).
// 8. A console game's title without its dump's marks (romTitle); what is for adults left out unless chosen; places are LIEUX
// and NATURES, never a plugin's name (« Consoles », « Catalogue », « Magasin Steam »).
// Nothing here imports Steam, Decky or React: this file also runs as it is under Node.
import type { Form, StoreItem, StoreSource, Words } from './ui/novaStores';
import { inferGet } from './ui/novaStores';
import { shortSystem } from './systemName';
import { largeCandidates } from './widePicture';
import { captureFree } from './screenArt';
import { type PreferPlace, type Way, orderWays } from './shared/storeOffers';

/** What A does on an offer: play it, install it (the source's own question), buy or claim it on its store's page, follow its
 *  install, or open its source's page. */
export type Verb = 'play' | 'install' | 'buy' | 'claim' | 'open' | 'progress';
/** Who installed a game the library plays (the line « Sur la console »): Steam itself, a source, or a shortcut of the library
 *  nobody claims (a game added by hand). Unknown: nothing is said. */
export type Origin = 'steam' | 'gamedeck' | 'romdeck' | 'skullkey' | 'shortcut';
export type Offer = { item: StoreItem; place: Words; product?: string; verb: Verb; origin?: Origin };
// `here`: installed on the console under another name than its sources' — the library's app id, 0 when unknown
// `pc`: a console game the player owns on PC (Steam's library, a PC shortcut); `addons`: its add-ons found
// in the same results, shown on its sheet rather than as tiles of their own (withAddOns); `igdb`: its IGDB id (one at most);
// `linked`: the tiles of the same work in another family (a PC game and its console version: one sheet, linkWorks)
export type Merged = { key: string; title: string; platform: string; year?: number; steam?: number; form?: Form; art: StoreItem['art']; offers: Offer[]; here?: number;
  pc?: true; addons?: Merged[]; consoles?: string[]; igdb?: string[]; linked?: Merged[] };

const GREEK: Record<string, string> = Object.fromEntries('α alpha β beta γ gamma δ delta ε epsilon ζ zeta η eta θ theta ι iota κ kappa λ lambda μ mu ν nu ξ xi ο omicron π pi ρ rho σ sigma ς sigma τ tau υ upsilon φ phi χ chi ψ psi ω omega'
  .split(' ').reduce<[string, string][]>((l, x, n, all) => (n % 2 ? l : [...l, [x, all[n + 1]]]), []));
/** NFKD, no diacritics, lower case, without ™ ® ©, punctuation as a space, a leading « the » taken away (GameDeck's
 *  compared_form). Edition words stay. */
export function norm(title: string): string {
  // the marks go before NFKD, which would make « ™ » into « TM »
  let t = String(title || '').replace(/[™®©]/g, '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  t = t.replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/g, ' ');
  // a lone Greek letter is its word (« NINJA GAIDEN Σ2 » is « Ninja Gaiden Sigma 2 »), never a letter of a word
  t = t.replace(/(^| )([α-ω])(\d*)(?= |$)/g, (all, a, c, n) => (GREEK[c] ? `${a}${GREEK[c]}${n ? ` ${n}` : ''}` : all));
  return t.startsWith('the ') ? t.slice(4) : t;
}
/** The collection a title says it is sold in, in brackets at its end (« NINJA GAIDEN Σ [NINJA GAIDEN: Master Collection] »): the
 *  game itself, older than that sale. */
const IN_COLLECTION = /\s*\[[^\]]*\b(?:collection|trilogy|anthology|compilation)\b[^\]]*\]\s*$/i;
const YEAR_END = /\s*\(((?:19|20)\d{2})\)\s*$/;
/** The year a title names at its end (« Resident Evil 2 (1998) »): its source says so to tell it from a remake. */
export const yearNamed = (title: string): number | undefined => { const m = YEAR_END.exec(String(title || '')); return m ? Number(m[1]) : undefined; };
// one edition written three ways (« GOTY », « Game of the Year », « GAME OF THE YEAR EDITION »): Epic's name and Steam's
const ONE_GOTY = / (?:goty|game of the year)(?: edition)?$/;
// a game and its sequel sold as one, said by their numbers (« Super Mario Galaxy 1+2 ») is the pack named in full
// (« Super Mario Galaxy + Super Mario Galaxy 2 »): one work under both names; only at the end of a title, « 1 » then « 2 »
const ONE_AND_TWO = /^(.*\S)\s+1\s*[+&]\s*2\s*$/u;
const packNamed = (t: string) => t.replace(ONE_AND_TWO, (_all, base: string) => `${base} + ${base} 2`);
/** The work a title names: normalised, without the year nor the collection it ends with. */
export const workOf = (title: string) => { const t = packNamed(String(title || '')); return (norm(t.replace(IN_COLLECTION, '').replace(YEAR_END, '')) || norm(t)).replace(ONE_GOTY, ' game of the year'); };

/** The aliases of one console made one family (the table of CONSOLES' keys): a GameDeck tile `gamecube` and a ROM `gc` of
 *  the same game find each other. */
export const FAMILY_ALIAS: Readonly<Record<string, string>> = { gamecube: 'gc', ngc: 'gc', genesis: 'megadrive', md: 'megadrive', ps1: 'psx', ds: 'nds',
  n3ds: '3ds', psvita: 'vita', sms: 'mastersystem', gg: 'gamegear', dc: 'dreamcast', tg16: 'pcengine', pce: 'pcengine', xboxseriesx: 'xboxseries', mame: 'arcade' };
export const family = (platform: string) => { const p = String(platform || '').toLowerCase(); return !p || p === 'pc' ? 'pc' : FAMILY_ALIAS[p] || p; };

/** The words that make another product of the same game (a remaster, an edition, a collection): two titles that do not carry
 *  the same set of them are two products. Read on the normalised title (« Director's Cut » is « director s cut »); « + » and a
 *  word (« RE4 + HD Project »). Synonyms said once (« remaster » is « remastered », « GOTY » is « game of the year »). */
const EDITION_WORDS: readonly [string, string][] = [['game of the year', 'goty'], ['goty', 'goty'], ['director s cut', 'directors cut'], ['directors cut', 'directors cut'],
  ['special edition', 'special edition'], ['next gen', 'next gen'], ['remastered', 'remastered'], ['remaster', 'remastered'], ['remake', 'remake'],
  ['definitive', 'definitive'], ['anniversary', 'anniversary'], ['complete', 'complete'], ['deluxe', 'deluxe'], ['ultimate', 'ultimate'], ['enhanced', 'enhanced'],
  ['redux', 'redux'], ['hd', 'hd'], ['reloaded', 'reloaded'], ['collection', 'collection'], ['trilogy', 'trilogy'], ['royal', 'royal'], ['classic', 'classic'],
  ['legacy', 'legacy'], ['engine', 'engine'], ['re3', 're3'], ['revc', 'revc']];
export function editionOf(title: string): string {
  const n = ` ${norm(String(title || '').replace(IN_COLLECTION, ''))} `;   // the collection a game is sold in is not its own edition
  const out = new Set<string>();
  for (const [w, k] of EDITION_WORDS) if (n.includes(` ${w} `)) out.add(k);
  if (/\+\s*[\p{L}\p{N}]/u.test(String(title || ''))) out.add('+');
  return [...out].sort().join(',');
}

/** A console game's title as a player says it — a dump's marks taken away: what stands in square
 *  brackets (« [Add by Jordiway73 v1.1] », « [!] », « [T+Fre] »), in parentheses (« (Wii and Wii U Virtual Console) »,
 *  « (USA, Europe) », « (Rev 1) »), a version at the end (« v1.1 »), and No-Intro's « Legend of Zelda, The » put back in
 *  order; a collection's sorting marks before the name (« ZZZ_UNK_ »). A title that would be left empty stays as it was.
 *  Never used for a PC game (its source names it). */
export function romTitle(title: string): string {
  const raw = String(title || '').replace(/\s+/g, ' ').trim();
  // a collection's sorting marks before the name (« ZZZ_UNK_Super Mario Bros 3 - Lost Levels »: an unknown dump put last by
  // its manager): never shown
  let t = raw.replace(/^(?:z{2,3}[_-]+)?(?:unk|unl|unknown)[_-]+(?=\S)/i, '').replace(/^z{2,3}[_-]+(?=\S)/i, '');
  t = t.replace(/\[[^\]]*\]/g, ' ').replace(/\([^()]*\)/g, ' ').replace(/[\[\]()]/g, ' ');
  t = t.replace(/\s+[-–—]?\s*v\d+(?:\.\d+)*[a-z]?\s*$/i, '').replace(/\s+/g, ' ').trim().replace(/[\s,:;–—-]+$/, '').trim();
  const m = /^(.+?),\s*(The|A|An|Le|La|Les|L')\b\s*(.*)$/i.exec(t);
  if (m) t = `${m[2]} ${m[1]}${m[3] ? ` ${m[3]}` : ''}`.replace(/\s+/g, ' ').trim();
  return t.length >= 2 ? t : raw;
}
/** The title an item is shown and grouped by: a console game's without its dump's marks (romTitle), a PC game's as given. */
export const shownTitle = (i: StoreItem) => (family(i.platform) === 'pc' ? i.title : romTitle(i.title));

/** What is for adults is left out of Découvrir by default.
 *  An item is for adults when its source says so (the contract's `adult`, revision 3: Steam's content descriptors 3 and 4,
 *  IGDB's erotic theme, the Catalogue's own mark), when one of its genres or facts is such a theme, or — last resort, when
 *  no source could say — when its title holds an evident word (« SPACE HENTAI TETRIS », « Cyberpunk Brothel »). Never a
 *  word that a whole game may carry (« The Sexy Brutale » stays). */
const ADULT_THEMES = /^(?:erotic|erotica|érotique|erotique|adult|adulte|adults only|adult only|pour adultes|nsfw|hentai|sexual content|contenu sexuel|nudity|nudité|porn|pornographie|pornography)$/i;
const ADULT_WORDS = /(?:^|[^\p{L}\p{N}])(?:hentai|porn|porno|pornographic|nsfw|xxx|erotic|erotica|érotique|brothel|bordel|ecchi|nude|nudes|nudity|lewd|uncensored|sex|sexy prey|strip poker|r-?18|molester)(?=$|[^\p{L}\p{N}])/iu;
export function isAdult(i: StoreItem | undefined): boolean {
  if (!i) return false;
  if ((i as any).adult === true) return true;
  if ([...(i.genres || []), ...(i.facts || [])].some((g) => typeof g === 'string' && ADULT_THEMES.test(g.trim()))) return true;
  return ADULT_WORDS.test(String(i.title || ''));
}
/** A tile is for adults when one of its offers is. */
export const adultTile = (t: Merged) => t.offers.some((o) => isAdult(o.item)) || isAdult({ source: '', id: '', title: t.title, platform: t.platform, state: 'available' });
/** The tiles a player sees: all of them when they chose to see adult content, else without it. */
export const forPlayer = (tiles: Merged[], adult = false) => (adult ? tiles : tiles.filter((t) => !adultTile(t)));
/** The items a player sees (the home's row picks from them). */
export const itemsForPlayer = (items: StoreItem[], adult = false) => (adult ? items : items.filter((i) => !isAdult(i)));

const SOURCE_RANK: Record<string, number> = { steam: 0, skullkey: 1, gamedeck: 2, romdeck: 3, freeloader: 5 };
const srcRank = (s: string) => (s in SOURCE_RANK ? SOURCE_RANK[s] : 4);

/** The fact a source gives an item it knows to be a downloadable content, in the reader's words (stores.steamItem sets it
 *  from Steam's own kind, type 4; another source may give it from a field of its own catalogue). */
export const ADDON_FACTS: readonly string[] = ['Contenu additionnel', 'Add-on'];
/** Whether an item is a downloadable content — ONLY on a reliable signal of its source, never on a word of the title alone
 *  (« Inscryption Soundtrack Edition », « Costume Quest 2 » are whole games). Never a console's game made to run here. */
export const isAddOn = (i: StoreItem) => !i.form && !!i.facts?.some((f) => ADDON_FACTS.includes(f));
/** A tile that is an add-on (Rechercher puts them on a row of their own, and its line says so). */
export const addOnTile = (t: Merged) => !t.form && t.offers.some((o) => isAddOn(o.item));

/** The fact Steam's source gives a game free to play (stores.steamItem, from Steam's own `is_free`), in the reader's words. */
export const FREE_FACTS: readonly string[] = ['Gratuit', 'Free to play'];
/** Whether Steam says the game is free to play. */
export const freeOnSteam = (i: StoreItem) => i.source === 'steam' && !!i.facts?.some((f) => FREE_FACTS.includes(f));

const playedState = (i: StoreItem) => i.state === 'installed' || i.state === 'update';
const owned = (i: StoreItem) => i.state === 'owned' || i.state === 'installed' || i.state === 'update' || i.state === 'installing';

/** What A does on an item: play what is installed (`canPlay`: its source launches it, else the library does — the reader
 *  decides), follow an install, install what is owned or what its source installs (its own question), buy or claim a game of
 *  the Steam Store on its page, open the source otherwise. */
export function verbOf(i: StoreItem, canInstall: boolean, canPlay = true): Verb {
  if (playedState(i)) return canPlay ? 'play' : 'open';
  if (i.state === 'installing') return 'progress';
  if (i.state === 'unavailable') return 'open';
  if (i.state === 'owned') return canInstall && i.source !== 'skullkey' ? 'install' : 'open';
  const g = inferGet(i, canInstall, freeOnSteam(i));
  return g === 'install' && !canInstall ? 'open' : g;
}

/** The words of a generic verb (an offer's own words are offerVerb). */
export function verbWords(v: Verb, fr: boolean): string {
  switch (v) {
    case 'play': return fr ? 'Jouer' : 'Play';
    case 'install': return fr ? 'Installer' : 'Install';
    case 'buy': return fr ? 'Voir sur Steam' : 'View on Steam';   // never « Acheter »: nothing is paid in one press
    case 'claim': return fr ? 'Obtenir' : 'Get';
    case 'progress': return fr ? 'Voir le téléchargement' : 'See the download';
    default: return fr ? 'Ouvrir' : 'Open';
  }
}

/** What a button does on an offer, in one or two words: its place is said beside it (the scene, the cell of a sheet, the line of
 *  « Autres sources »), so « Installer », « Obtenir », « Voir sur Steam »; an offer whose source only opens its page says where
 *  (« Voir dans le Catalogue »). An offer that cannot be had has no verb (''). */
export function offerVerb(o: Offer | undefined, fr: boolean): string {
  if (!o) return fr ? 'Ouvrir' : 'Open';
  if (o.item.state === 'unavailable') return '';
  const s = o.item.source;
  switch (o.verb) {
    case 'play': return fr ? 'Jouer' : 'Play';
    // Steam's own download is seen on the game's page (shared/storeOffers.ts wayVerb)
    case 'progress': return s === 'steam' ? (fr ? 'Voir dans la bibliothèque' : 'View in library') : fr ? 'Voir le téléchargement' : 'See the download';
    case 'buy': case 'claim': return verbWords(o.verb, fr);
    case 'install':
      if (s === 'romdeck') return fr ? 'Obtenir' : 'Get';
      // a Steam game owned installs from its own page in the library, where Steam asks for the storage
      if (s === 'steam') return fr ? 'Voir dans la bibliothèque' : 'View in library';
      return fr ? 'Installer' : 'Install';
    default:
      switch (s) {
        case 'gamedeck': return fr ? 'Voir dans le Catalogue' : 'View in the Catalog';
        case 'romdeck': return fr ? 'Obtenir' : 'Get';
        case 'skullkey': return fr ? 'Ouvrir dans Boutiques' : 'Open in Stores';
        case 'freeloader': return fr ? 'Voir l’offre' : 'See the offer';
        case 'steam': case 'library': return fr ? 'Voir la page du jeu' : 'See the game page';   // Steam's page of a game owned: a « page » (charter § 9, 4.1)
        default: return fr ? 'Voir le jeu' : 'View the game';
      }
  }
}

/** The form of an item: the contract's (revision 2), else GameDeck's console platform (revision 1: a port when its facts say
 *  so, else packed with its emulator); undefined for a PC game or a console's own game (a ROM). */
export function formOf(i: StoreItem): Form | undefined {
  if (family(i.platform) === 'pc') return undefined;
  if (i.form === 'port' || i.form === 'emulator') return i.form;
  if (i.source !== 'gamedeck') return undefined;
  return (i.facts || []).some((f) => /portage|\bport\b|recomp/i.test(f)) ? 'port' : 'emulator';
}
/** « Portage PC » / « Avec émulateur » (GameDeck's own words for them). */
export const formWords = (f: Form | undefined, fr: boolean) => (f === 'port' ? (fr ? 'Portage PC' : 'PC port') : f === 'emulator' ? (fr ? 'Avec émulateur' : 'With an emulator') : '');

const STORES: Record<string, string> = { epic: 'Epic', gog: 'GOG', amazon: 'Amazon', ea: 'EA' };
/** The shop of an item within its source: the contract's `store` (revision 4), else SkullKey's id (`<store>:<id>`). */
export const shopOf = (i: StoreItem) => i.store || (i.source === 'skullkey' ? String(i.id).split(':')[0] : '');
/** An offer's channel: its source and its shop (one offer per channel). */
export const channelOf = (i: StoreItem) => `${i.source}\n${shopOf(i)}`;

/** The place of an offer in words, the source's pill (« Magasin Steam », « Catalogue »); a Steam game owned is « Dans votre
 *  bibliothèque ». A LIEU or a NATURE, never a plugin's name; a console game's place is « Consoles ». */
export const placeWords = (o: Offer | undefined, fr: boolean) => {
  if (!o) return '';
  if (o.item.source === 'steam') return owned(o.item) ? (fr ? 'Dans votre bibliothèque' : 'In your library') : (fr ? 'Magasin Steam' : 'Steam Store');
  if (o.item.source === 'romdeck') return 'Consoles';
  if (o.item.source === 'library') return fr ? 'Sur la console' : 'On this console';
  // a source's game that is the library's (a shortcut it adopted): the place the facts say
  if (inLibrary(o.item)) return fr ? 'Bibliothèque' : 'Library';
  // SkullKey's games: their store's name (« Epic », « GOG », « Amazon », « EA »)
  if (o.item.source === 'skullkey') { const shop = STORES[shopOf(o.item)]; if (shop) return shop; }
  return fr ? o.place.fr : o.place.en;
};
/** The label of an offer's line on a sheet: its place (« Magasin Steam » even for a game owned — its state says the rest),
 *  a console game's console (« PlayStation 4 »), « Sur la console » for the library. */
export function offerLabel(o: Offer, fr: boolean): string {
  const i = o.item;
  if (i.source === 'steam') return fr ? 'Magasin Steam' : 'Steam Store';
  if (i.source === 'library') return fr ? 'Sur la console' : 'On this console';
  // a console game made to run here (a port, a game packed with its emulator) is had from its source's place (« Catalogue »),
  // its console said by the sheet's table: « Wii » as a place made the Catalogue's port look like the console's own game
  if (family(i.platform) !== 'pc' && !formOf(i)) return consoleSaid(i.platform, i.source === 'romdeck' ? i.facts?.[0] : '');
  return placeWords(o, fr);
}
/** Whether a tile is the player's already (installed, owned, being installed): never in « À la une », which proposes. */
export const mine = (m: Merged) => installed(m) || m.offers.some((o) => owned(o.item));

/** The shelf of Steam's chart of the week: its tiles wear their rank, whole and in order (never spread, never shared with another shelf). */
export const RANKED = 'steam-weekly';
/** The shelf of Steam's new add-ons: the only one that holds any. */
export const ADDON_SHELF = 'steam-dlc';
/** The shelf of Steam's free games (stores.steamShelves). */
export const FREE_SHELF = 'steam-free';
/** The shelf of Steam's games to come: never poured into the selection, which proposes what can be had now. */
export const SOON_SHELF = 'steam-soon';
/** How many games a shelf needs to stand by itself: `least`, or three when what gathers them is worth knowing (Steam's games on sale, free, to
 *  come: in the selection « En promotion » would be said by no title). */
export const THIN_LEAST = 3;
const TELLING: readonly string[] = ['steam-deals', FREE_SHELF, SOON_SHELF];
export const leastOf = (source: string, id: string | undefined, least = 4) => (source === 'steam' && TELLING.includes(id || '') ? Math.min(THIN_LEAST, least) : least);
/** « À la une »'s shelves after its selection, in an order that never depends on the order the sources registered: Steam's games
 *  on sale, its top sellers of the week, its free games, its new releases, its games to come, then each source by its rank
 *  (storeMerge's SOURCE_RANK, then its id: the Catalogue, then the consoles), each source's shelves in its own order; Steam's
 *  add-ons last. `most` shelves at most; a shelf of less than `least` tiles is poured into the selection (`spill`) rather than
 *  standing as a thin row — but never a game to come, and a shelf whose title says what its games would lose there stands from three (leastOf). */
export function featuredOrder<S extends { source: string; id?: string; tiles: Merged[] }>(shelves: S[], most = 8, least = 4): { shelves: S[]; spill: Merged[] } {
  const FIXED: Record<string, number> = { 'steam:steam-deals': 0, 'steam:steam-top': 1, [`steam:${RANKED}`]: 1, [`steam:${FREE_SHELF}`]: 2, 'steam:steam-new': 3, [`steam:${SOON_SHELF}`]: 4, [`steam:${ADDON_SHELF}`]: 900 };
  const rank = (x: S) => FIXED[`${x.source}:${x.id || ''}`] ?? (10 + (SOURCE_RANK[x.source] ?? 8) * 10);
  const sorted = shelves.map((x, n) => ({ x, n })).sort((a, b) => rank(a.x) - rank(b.x) || (a.x.source < b.x.source ? -1 : a.x.source > b.x.source ? 1 : 0) || a.n - b.n).map((o) => o.x);
  const spill: Merged[] = [];
  const kept: S[] = [];
  for (const x of sorted) {
    if (x.tiles.length < leastOf(x.source, x.id, least)) { if (!(x.source === 'steam' && x.id === SOON_SHELF)) spill.push(...x.tiles); continue; }
    if (kept.length < most) kept.push(x);
  }
  return { shelves: kept, spill };
}
/** « À la une » keeps one shelf per source that is not Steam (the Catalogue's, the consoles'): its shelves become one, their games
 *  taken in turn (a console after another, never one console drawn by chance), under the place's name. `title(source)` names it;
 *  a source it names not keeps its shelves. */
export function onePerSource<T extends { source: string; id?: string; title: string; tiles: Merged[] }>(shelves: T[], title: (source: string) => string, max = 24): T[] {
  const out: T[] = [], done = new Set<string>();
  for (const x of shelves) {
    const name = x.source === 'steam' ? '' : title(x.source);
    if (!name) { out.push(x); continue; }
    if (done.has(x.source)) continue;
    done.add(x.source);
    const same = shelves.filter((y) => y.source === x.source), seen = new Set<string>(), tiles: Merged[] = [];
    for (const t of inTurn(same.map((y) => y.tiles), max * 4)) { if (seen.has(t.key)) continue; seen.add(t.key); tiles.push(t); if (tiles.length >= max) break; }
    out.push({ ...x, id: `${x.source}-all`, title: name, tiles });
  }
  return out;
}
/** The state of an item in words, its own (never borrowed from another offer of the tile): « Installé », « Mise à jour
 *  disponible », « En cours d’installation · 42 % », « Pas installé » (owned), « À acheter » or « Gratuit » for the Steam
 *  Store, « Offert », « Indisponible », else « Disponible ». The third argument is kept for older callers and means nothing. */
export function stateOf(i: StoreItem | undefined, fr: boolean, _unused = false): string {
  if (!i) return '';
  const s = i.state;
  if (s === 'installed') return fr ? 'Installé' : 'Installed';
  if (s === 'update') return fr ? 'Mise à jour disponible' : 'Update available';
  if (s === 'installing') {
    const p = typeof i.progress === 'number' ? (fr ? ` · ${i.progress}\u202f%` : ` · ${i.progress}%`) : '';
    return (fr ? 'En cours d’installation' : 'Installing') + p;
  }
  if (s === 'unavailable') return fr ? 'Indisponible' : 'Unavailable';
  if (s === 'owned') return fr ? 'Pas installé' : 'Not installed';
  if (i.source === 'steam') return freeOnSteam(i) ? (fr ? 'Gratuit' : 'Free to play') : (fr ? 'À acheter' : 'For purchase');
  if (i.source === 'freeloader') return fr ? 'Offert' : 'Free';
  return fr ? 'Disponible' : 'Available';
}
/** The line under a tile's pill — a free offer's end (« Offert jusqu’au 26 décembre »), a port's form (« Portage PC »), a
 *  console game's console, else the best offer's state; never the count of its offers (the sheet lists them); a console game
 *  the player has on PC says « Vous l’avez sur PC » first. */
export function captionWords(t: Merged | undefined, fr: boolean): string {
  if (!t || !t.offers.length) return '';
  const best = t.offers[0];
  const free = t.offers.find((o) => o.item.source === 'freeloader' && o.item.facts?.[0]);
  if (t.pc && t.here === undefined) return fr ? 'Vous l’avez sur PC' : 'You have it on PC';
  // An add-on says so first (« Contenu additionnel · À acheter »), never as if it were a game
  return free ? free.item.facts![0] : t.form ? formWords(t.form, fr)
    : addOnTile(t) ? `${fr ? 'Contenu additionnel' : 'Add-on'} · ${stateOf(best.item, fr)}`
    : best.item.source === 'romdeck' && best.item.facts?.[0] ? consoleSaid(best.item.platform, best.item.facts[0]) : installed(t) ? (fr ? 'Installé' : 'Installed') : stateOf(best.item, fr);
}
/** Who installed a game the library plays, in words (the line « Sur la console »). Only what the console's index knows for
 *  sure: a game of Steam's own library « Installé par Steam », a source's game by its place, a shortcut nobody claims
 *  « Raccourci de la bibliothèque »; nothing known, nothing said (never a place made up by default: Metro 2033, installed by
 *  Steam, was said to be a shortcut). */
export function originWords(o: Origin | undefined, fr: boolean): string {
  switch (o) {
    case 'steam': return fr ? 'Installé par Steam' : 'Installed by Steam';
    case 'gamedeck': return fr ? 'Installé par le Catalogue' : 'Installed by the Catalog';
    case 'romdeck': return fr ? 'Installé par Consoles' : 'Installed by Consoles';
    case 'skullkey': return fr ? 'Installé par Boutiques' : 'Installed by Stores';
    case 'shortcut': return fr ? 'Raccourci de la bibliothèque' : 'Library shortcut';
    default: return '';
  }
}
/** The facts by which a source says a game is the library's (GameDeck: a shortcut it adopted, installed by another way):
 *  its place is then « Bibliothèque », never the source's own (« Catalogue · Installé · Dans la bibliothèque » said two
 *  places at once). */
const LIBRARY_FACTS = ['Dans la bibliothèque', 'In your library', 'In the library'];
export const inLibrary = (i: StoreItem) => i.source !== 'steam' && i.source !== 'library' && (i.facts || []).some((f) => LIBRARY_FACTS.includes(f));
/** The line of an offer on a sheet (without its price: the sheet's figure says it): its OWN state, then its source's facts,
 *  without what its label or state already says (« Gratuit » once, « Epic » not again, a console's name not again). A Steam
 *  game owned: « Dans votre bibliothèque · Pas installé »; SkullKey's: « Dans vos jeux · Pas installé »; a console game:
 *  « Dans Consoles · Disponible »; the library: who installed it. */
export function offerLine(o: Offer, _t: Merged | undefined, fr: boolean): string {
  const i = o.item;
  if (i.source === 'library') return originWords(o.origin, fr);
  const state = stateOf(i, fr);
  const label = offerLabel(o, fr);
  const lead = i.source === 'steam' && owned(i) && !playedState(i) && i.state !== 'installing' ? [fr ? 'Dans votre bibliothèque' : 'In your library']
    : i.source === 'skullkey' && i.state === 'owned' ? [fr ? 'Dans vos jeux' : 'In your games']
    : i.source === 'romdeck' ? [fr ? 'Dans Consoles' : 'In Consoles'] : [];
  // « Gratuit » says nothing more of a game the player has already
  const facts = (i.facts || []).filter((f, n) => f !== state && f !== label && !(n === 0 && i.source === 'romdeck' && family(i.platform) !== 'pc') && !(FREE_FACTS.includes(f) && (FREE_FACTS.includes(state) || owned(i)))
    && !(i.source === 'gamedeck' && /^(install[ée]|installed|mise à jour|update)/i.test(f)) && !LIBRARY_FACTS.includes(f));
  return [...lead, state, ...facts].filter(Boolean).join(' · ');
}

/** Steam's capsule of a game by its app id (its CDN, the old fixed paths): only a last try for a tile without any picture. */
export const steamCapsule = (appid: number, kind: 'portrait' | 'landscape' | 'hero' = 'portrait') =>
  `https://cdn.akamai.steamstatic.com/steam/apps/${appid}/${kind === 'portrait' ? 'library_600x900.jpg' : kind === 'hero' ? 'library_hero.jpg' : 'header.jpg'}`;

// ---- the merge: union-find over the items, by keys then by titles -------------------------------------------

type Facts = { fam: string; alone?: string; steam?: number; sure: boolean; igdb?: string; sgdb?: string; group?: string; edition: string; title: string; addon: boolean };
// `named`: the years its titles name; `years`: what its sources know of its first release; `sold`: the days shops put it on sale
// (Steam's, SkullKey's stores'), which say nothing of its age when they are later; `again`: sold in a collection of older games
type Part = { fam: string; alone?: string; steam: Set<number>; igdb: Set<string>; sgdb: Set<string>; titles: Set<string>; named: number[]; years: number[]; sold: number[]; again: boolean;
  edition: string; addon: boolean; first: number };

/** Whether two parts may be one tile: the same family and form, never two keys of one kind. */
function agree(a: Part, b: Part): boolean {
  if (a.fam !== b.fam || a.alone !== b.alone) return false;
  for (const k of ['steam', 'igdb', 'sgdb'] as const) {
    const x = a[k] as Set<unknown>, y = b[k] as Set<unknown>;
    if (x.size && y.size && [...y].some((v) => !x.has(v))) return false;
  }
  return true;
}
const strongKinds = (p: Part) => (['steam', 'igdb', 'sgdb'] as const).filter((k) => (p[k] as Set<unknown>).size > 0);
/** A part with a strong key of a kind the other cannot confirm (it has strong keys, none of that kind) never joins it by
 *  its title. */
const unconfirmed = (a: Part, b: Part) => { const kb = strongKinds(b); return kb.length > 0 && strongKinds(a).some((k) => !kb.includes(k)); };
const near = (l: readonly number[], most: number) => !l.length || Math.max(...l) - Math.min(...l) <= most;
/** The years of a part's first release: those its titles name, else those its sources know. */
const first = (p: Part) => (p.named.length ? p.named : p.years);
/** Whether the years let two parts of one title be one game: a year a title names is that game's alone (the other must know the
 *  same one); two first releases within one year; a first release and a day on sale within one year too, unless both titles
 *  say the same edition (« GTA IV: The Complete Edition », 2008 and on sale in 2020) or a collection of older games. */
function yearsAllow(a: Part, b: Part): boolean {
  if (a.named.length || b.named.length) { const x = first(a), y = first(b); return x.length > 0 && y.length > 0 && near([...x, ...y], 1); }
  if (a.years.length && b.years.length) return near([...a.years, ...b.years], 1);
  const [known, shop] = a.years.length ? [a, b] : [b, a];
  if (!known.years.length || !shop.sold.length || near([...known.years, ...shop.sold], 1)) return true;
  return (shop.again || !!known.edition) && Math.max(...known.years) <= Math.min(...shop.sold);
}
/** Whether two parts of one title came out at the same time: what their strong keys, of different kinds, cannot say. The years
 *  known on both sides within one year; or a game sold again in a collection, known on the other side to be older. */
function sameRelease(a: Part, b: Part): boolean {
  const x = first(a).length ? first(a) : a.sold, y = first(b).length ? first(b) : b.sold;
  if (!x.length || !y.length) return false;
  if (near([...x, ...y], 1)) return true;
  const older = (p: Part, c: Part) => c.again && !first(c).length && first(p).length > 0 && Math.max(...first(p)) <= Math.min(...c.sold);
  return older(a, b) || older(b, a);
}

/** The player's games of the other stores (`owned`) that carry the name of a game among `items` and are not there yet: merged
 *  with them, a game proposed to buy says that it is owned already (Metro 2033 Redux on sale on Steam, owned on Epic). */
export function ownedAmong(items: readonly StoreItem[], owned: readonly StoreItem[]): StoreItem[] {
  if (!owned.length) return [];
  const names = new Set(items.filter((i) => i && family(i.platform) === 'pc').map((i) => workOf(i.title))), there = new Set(items.map((i) => `${i?.source}\n${i?.id}`));
  return owned.filter((o) => names.has(workOf(o.title)) && !there.has(`${o.source}\n${o.id}`));
}
/** Every item made into tiles. `sources` gives each offer its place and product, whether its source can open an install
 *  question (`install`) and launch what it installed (`play`; Steam and the stores' bridge do). The partition does not
 *  depend on the order of `items`. */
export function merge(items: StoreItem[], sources: Pick<StoreSource, 'id' | 'place' | 'product' | 'install' | 'play'>[]): Merged[] {
  // one item per source and id (the same game in « featured » and in a search is one offer), in a fixed order
  const byId = new Map<string, StoreItem>();
  for (const given of items) {
    if (!given || typeof given !== 'object') continue;
    const raw = captureFree(given);   // a capture of the game is no wide art (screenArt.ts)
    const t = shownTitle(raw), i = t === raw.title ? raw : { ...raw, title: t };
    const k = `${i.source}\n${i.id}`;
    if (!byId.has(k)) byId.set(k, i);
  }
  const list = [...byId.values()].sort((a, b) => srcRank(a.source) - srcRank(b.source) || (a.source < b.source ? -1 : a.source > b.source ? 1 : 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const facts: Facts[] = list.map((i) => {
    const fam = family(i.platform);
    const alone = formOf(i) ? `${i.source}\n${i.id}` : undefined;
    const k = i.keys || {};
    return { fam, alone, steam: fam === 'pc' && !alone && k.steam ? k.steam : undefined, sure: i.source === 'steam', igdb: k.igdb, sgdb: k.sgdb,
      group: k.group ? `${i.source}\n${k.group}` : undefined, edition: editionOf(i.title), title: workOf(i.title), addon: isAddOn(i) };
  });
  const parent = list.map((_, n) => n);
  const shop = (i: StoreItem) => i.source === 'steam' || i.source === 'skullkey';
  const parts: Part[] = facts.map((f, n) => ({ fam: f.fam, alone: f.alone, steam: new Set(f.steam ? [f.steam] : []), igdb: new Set(f.igdb ? [f.igdb] : []),
    sgdb: new Set(f.sgdb ? [f.sgdb] : []), titles: new Set(f.title ? [f.title] : []), named: yearNamed(list[n].title) ? [yearNamed(list[n].title)!] : [],
    years: list[n].year && !shop(list[n]) ? [list[n].year!] : [], sold: list[n].year && shop(list[n]) ? [list[n].year!] : [], again: IN_COLLECTION.test(list[n].title),
    edition: f.edition, addon: f.addon, first: n }));
  const years = (x: Part, y: Part) => { x.named.push(...y.named); x.years.push(...y.years); x.sold.push(...y.sold); x.again = x.again || y.again; };
  const root = (n: number): number => { while (parent[n] !== n) { parent[n] = parent[parent[n]]; n = parent[n]; } return n; };
  const join = (a: number, b: number, check: (x: Part, y: Part) => boolean = agree): boolean => {
    let ra = root(a), rb = root(b);
    if (ra === rb) return true;
    if (!check(parts[ra], parts[rb])) return false;
    if (parts[rb].first < parts[ra].first) [ra, rb] = [rb, ra];
    const x = parts[ra], y = parts[rb];
    y.steam.forEach((v) => x.steam.add(v)); y.igdb.forEach((v) => x.igdb.add(v)); y.sgdb.forEach((v) => x.sgdb.add(v));
    y.titles.forEach((v) => x.titles.add(v)); years(x, y); x.addon = x.addon || y.addon;
    parent[rb] = ra;
    return true;
  };
  // First pass — keys. Sure: every item declaring a Steam id joins Steam's own item of that id (never refused by edition)
  const anchor = new Map<number, number>();
  facts.forEach((f, n) => { if (f.steam && f.sure && !anchor.has(f.steam)) anchor.set(f.steam, n); });
  facts.forEach((f, n) => { if (f.steam && anchor.has(f.steam)) join(anchor.get(f.steam)!, n); });
  // The keys declared (the same edition words), each within its family
  const buckets = (key: (f: Facts) => string | undefined) => {
    const first = new Map<string, number>();
    facts.forEach((f, n) => { const k = key(f); if (!k) return; if (!first.has(k)) first.set(k, n); else join(first.get(k)!, n); });
  };
  buckets((f) => (f.steam && !anchor.has(f.steam) ? `s\n${f.steam}\n${f.edition}` : undefined));
  buckets((f) => (f.igdb && !f.alone ? `i\n${f.fam}\n${f.igdb}\n${f.edition}` : undefined));
  buckets((f) => (f.sgdb && !f.alone ? `g\n${f.fam}\n${f.sgdb}\n${f.edition}` : undefined));
  // A source's own group, within that source
  buckets((f) => (f.group && !f.alone ? `k\n${f.fam}\n${f.group}` : undefined));
  // Second pass — the same title between parts, in a fixed order; a title that meets two contrary parts joins none.
  // Two Steam numbers of one work (Black Ops 6: a source's 2933620, no longer sold, and Steam's own 4384550): a part whose
  // Steam number no item of Steam's carries joins, by its title, the part of Steam's own item of the same title and years
  // (its other keys never contrary) — one tile, Steam's number, the one on sale
  const sold = (p: Part) => p.steam.size === 1 && anchor.has([...p.steam][0]);
  const stale = (p: Part) => p.steam.size === 1 && !anchor.has([...p.steam][0]);
  const renumbered = (a: Part, b: Part) => ((stale(a) && sold(b)) || (stale(b) && sold(a)))
    && agree({ ...a, steam: new Set() }, { ...b, steam: new Set() });
  const titled = (a: Part, b: Part) => !a.alone && yearsAllow(a, b) && a.addon === b.addon
    && ((agree(a, b) && ((!unconfirmed(a, b) && !unconfirmed(b, a)) || (a.edition === b.edition && sameRelease(a, b)))) || renumbered(a, b));
  const index = new Map<string, Set<number>>();
  facts.forEach((f, n) => { if (f.title) { const k = `${f.fam}\n${f.title}`; if (!index.has(k)) index.set(k, new Set()); index.get(k)!.add(n); } });
  const namesakes = (n: number) => {
    const me = parts[n], others = new Set<number>();
    for (const t of me.titles) for (const m of index.get(`${me.fam}\n${t}`) || []) { const r = root(m); if (r !== n && !parts[r].alone && parts[r].addon === me.addon) others.add(r); }
    return [...others].sort((a, b) => parts[a].first - parts[b].first);
  };
  const neighbours = (n: number) => namesakes(n).filter((r) => titled(parts[n], parts[r]));
  const undated = (p: Part) => !first(p).length && !p.sold.length;
  // a part whose title meets two parts that cannot be one (« Resident Evil 4 » between the remake and the 2005 game) is
  // ambiguous: it joins nothing and nothing joins it — decided before any title join, so the order never counts. A part nobody
  // dates looks at every game of its name, those whose years refuse it too (« Resident Evil 4 (2005) »),
  // first of all: left apart, it then makes nobody else ambiguous
  const ambiguous = new Set<number>();
  for (const dated of [false, true]) {
    const found: number[] = [];
    for (let n = 0; n < list.length; n++) {
      if (root(n) !== n || parts[n].alone || undated(parts[n]) === dated) continue;
      const all = dated ? neighbours(n).filter((r) => !ambiguous.has(r)) : namesakes(n);
      if (all.some((a, x) => all.slice(x + 1).some((b) => !titled(parts[a], parts[b])))) found.push(n);
    }
    found.forEach((n) => ambiguous.add(n));
  }
  for (let n = 0; n < list.length; n++) {
    if (root(n) !== n || ambiguous.has(n)) continue;
    const me = parts[n];
    if (me.alone) continue;
    const cand = neighbours(n).filter((r) => !ambiguous.has(r));
    if (!cand.length) continue;
    // all of them must fit together, else the title is ambiguous: nothing joined
    const acc: Part = { ...me, steam: new Set(me.steam), igdb: new Set(me.igdb), sgdb: new Set(me.sgdb), titles: new Set(me.titles), named: [...me.named], years: [...me.years], sold: [...me.sold] };
    let fits = true;
    for (const r of cand) {
      if (!titled(acc, parts[r])) { fits = false; break; }
      parts[r].steam.forEach((v) => acc.steam.add(v)); parts[r].igdb.forEach((v) => acc.igdb.add(v)); parts[r].sgdb.forEach((v) => acc.sgdb.add(v)); years(acc, parts[r]);
    }
    if (fits) for (const r of cand) join(n, r, titled);
  }
  // the tiles, in the order of their first item as given (the shelves keep the sources' own order)
  const at = new Map<string, number>();
  items.forEach((i, n) => { if (i && typeof i === 'object') { const k = `${i.source}\n${i.id}`; if (!at.has(k)) at.set(k, n); } });
  const groups = new Map<number, number[]>();
  list.forEach((_, n) => { const r = root(n); if (!groups.has(r)) groups.set(r, []); groups.get(r)!.push(n); });
  const by = new Map(sources.map((s) => [s.id, s]));
  const out: { pos: number; t: Merged }[] = [];
  for (const [r, members] of groups) {
    const part = parts[r];
    // one Steam number, else the one of Steam's own item (a work Steam renumbered: the number on sale)
    const sale = [...part.steam].filter((v) => anchor.has(v));
    const steamId = part.steam.size === 1 ? [...part.steam][0] : sale.length === 1 ? sale[0] : undefined;
    const igdb = part.igdb.size === 1 ? [...part.igdb][0] : undefined;
    const its = members.map((n) => list[n]);
    // One offer per channel — a member joined by a key first, then its state (installed, owned), then its rank
    const keyed = (i: StoreItem) => (i.keys?.steam && i.keys.steam === steamId) || (i.keys?.igdb && i.keys.igdb === igdb) ? 0 : 1;
    const stateRank = (i: StoreItem) => (playedState(i) ? 0 : i.state === 'installing' ? 1 : i.state === 'owned' ? 2 : i.state === 'unavailable' ? 4 : 3);
    // (two of one source for one game: the one with a picture, then the one of the shortest name, without « (Rev 1) » nor « - Disk Version »; never the order they came in)
    const pic = (i: StoreItem) => (i.art?.portrait || i.art?.landscape || i.art?.hero ? 0 : 1);
    const perChannel = new Map<string, StoreItem>();
    // (among members joined by keys: the one that shares MORE of the tile's keys — the game itself, not an update or a pack of
    // it that only carries its Steam id)
    const matched = (i: StoreItem) => (i.keys?.steam && i.keys.steam === steamId ? 1 : 0) + (i.keys?.igdb && i.keys.igdb === igdb ? 1 : 0);
    for (const i of [...its].sort((a, b) => keyed(a) - keyed(b) || matched(b) - matched(a) || stateRank(a) - stateRank(b) || pic(a) - pic(b) || a.title.length - b.title.length || (a.id < b.id ? -1 : 1))) if (!perChannel.has(channelOf(i))) perChannel.set(channelOf(i), i);
    const offers: Offer[] = [...perChannel.values()].map((i) => {
      const s: any = by.get(i.source);
      return { item: i, place: s?.place || { fr: i.source, en: i.source }, product: s?.product,
        verb: verbOf(i, typeof s?.install === 'function', i.source === 'steam' || i.source === 'library' || typeof s?.play === 'function') };
    });
    const ordered = orderOffers(offers);
    const lead = its.find((i) => i.source === 'steam') || ordered[0].item;
    const art = { ...(ordered.map((o) => o.item.art).find((a) => a && (a.portrait || a.landscape)) || {}), ...(lead.art || {}) };
    // The sources' own pictures first; paths made up from the app id only when no source gave any picture at all
    if (steamId && !art.portrait && !art.landscape && !art.hero) { art.portrait = steamCapsule(steamId, 'portrait'); art.landscape = steamCapsule(steamId, 'landscape'); }
    // its year: the one a title names, else its source's, else the day it went on sale
    const year = part.named[0] ?? its.find((i) => !!i.year && !shop(i))?.year ?? its.find((i) => !!i.year)?.year;
    const form = part.alone ? formOf(lead) : undefined;
    const key = part.alone ? `${lead.source}:${lead.id}` : steamId ? `steam:${steamId}` : igdb ? `igdb:${part.fam}:${igdb}` : `${ordered[0].item.source}:${ordered[0].item.id}`;
    const pos = Math.min(...its.map((i) => at.get(`${i.source}\n${i.id}`) ?? Infinity));
    out.push({ pos, t: { key, title: lead.title, platform: part.fam, ...(year ? { year } : {}), ...(steamId ? { steam: steamId } : {}), ...(form ? { form } : {}),
      ...(igdb ? { igdb: [igdb] } : {}), art, offers: ordered } });
  }
  return out.sort((a, b) => a.pos - b.pos).map((x) => x.t);
}

/** An offer as the store's rule of offers reads it (shared/storeOffers.ts, the same in the Catalogue). `priced`: its price is known. */
export function wayOf(o: Offer, priced = false): Way {
  const i = o.item, free = freeOnSteam(i);
  const place: Way['place'] = i.source === 'library' ? 'library' : i.source === 'steam' ? 'steam' : i.source === 'gamedeck' ? 'catalog' : i.source === 'romdeck' ? 'consoles'
    : i.source === 'skullkey' ? 'shop' : i.source === 'freeloader' ? 'offer' : 'other';
  return { place, state: i.state, ...(priced || free ? { priced: true } : {}), ...(free ? { free: true } : {}), ...(playedState(i) && o.verb !== 'play' ? { still: true } : {}) };
}
/** The sources a player may prefer (Options › Source préférée): automatic, or one of them first. */
export type Prefer = 'auto' | 'steam' | 'gamedeck' | 'romdeck' | 'skullkey';
export const PREFERS: readonly Prefer[] = ['auto', 'steam', 'gamedeck', 'romdeck', 'skullkey'];
const PREFER_PLACE: Record<Prefer, PreferPlace> = { auto: 'auto', steam: 'steam', gamedeck: 'catalog', romdeck: 'consoles', skullkey: 'shop' };
/** The offers in the store's one order: the tile, the scene, X and the sheet take the first. */
export const orderOffers = (offers: Offer[], prefer: Prefer = 'auto'): Offer[] => orderWays(offers, (o) => wayOf(o), PREFER_PLACE[prefer] || 'auto');
/** What A and X do on a tile, the same in both stores: A opens the game's sheet, X does the main offer's verb (said by the scene and
 *  by Steam's legend); « A = Jouer » chosen, a game installed plays with A and X opens its sheet. An offer without a verb: nothing
 *  on X. */
export function tilePress(t: Merged, aPlays = false): { a: 'sheet' | 'play'; x: 'do' | 'sheet' | 'none' } {
  const main = t.offers[0];
  if (aPlays && main?.verb === 'play') return { a: 'play', x: 'sheet' };
  return { a: 'sheet', x: main && main.item.state !== 'unavailable' ? 'do' : 'none' };
}
/** The tiles with the player's preferred source put first among their offers (after what plays). */
export const preferred = (tiles: Merged[], prefer: Prefer = 'auto') => (prefer === 'auto' ? tiles : tiles.map((t) => ({ ...t, offers: orderOffers(t.offers, prefer) })));

// ---- what the console has installed, whatever its source calls it (rule 6) -------------------------------------

/** The console's index of what is installed: Steam app ids (Steam's own, and a game GameDeck installed with its store's
 *  id), each with the library's app to play it when known; titles per family (`hereKey`), each with its shortcut. */
// `pc`: the titles of the PC games the player has — Steam's games owned (installed or not) and the PC shortcuts
// installed — folded as hereKey does, without the family: a console game of the same title is « Vous l’avez sur PC »
// `origin`: who installed each game (Steam's own: 'steam'; GameDeck's games, ROMDeck's ROMs; another shortcut: 'shortcut')
export type Here = { steam: Map<number, number>; titles: Map<string, number>; pc?: Set<string>; origin?: Map<number, Origin> };
export const NOWHERE: Here = { steam: new Map(), titles: new Map(), pc: new Set(), origin: new Map() };
// letters of another alphabet drawn like Latin ones (« Split Fictiоn » with a Cyrillic « о »): read as the Latin ones
const LOOKALIKE: Record<string, string> = { 'а': 'a', 'с': 'c', 'е': 'e', 'і': 'i', 'ј': 'j', 'о': 'o', 'р': 'p', 'ѕ': 's', 'х': 'x', 'у': 'y', 'ο': 'o', 'α': 'a', 'ε': 'e', 'ι': 'i', 'κ': 'k', 'ν': 'v', 'τ': 't' };
const LOOKALIKES = new RegExp(`[${Object.keys(LOOKALIKE).join('')}]`, 'gu');
const fold = (t: string) => t.replace(LOOKALIKES, (c) => LOOKALIKE[c] || c);
/** The key of a title in its family (« nes\nnova the squirrel »). */
export const hereKey = (platform: string, title: string) => `${family(platform)}\n${fold(norm(title))}`;
/** The key of a title among the PC games the player has (edition words kept: « Remastered » is another game). */
export const pcKey = (title: string) => fold(norm(title));
/** The titles a shortcut answers to: its name, its name before « · » (« Call of Duty 2 · CB Launcher »), and for a console's
 *  game its name without the console in brackets (« Mario Kart 8 Deluxe (Switch) »). */
export function shortcutTitles(name: string, system = ''): string[] {
  const out = new Set<string>();
  const n = String(name || '').trim();
  if (!n) return [];
  out.add(n);
  const before = n.split(/\s+·\s+/)[0].trim(); if (before) out.add(before);
  if (system) for (const t of [...out]) { const bare = t.replace(/\s*\([^()]*\)\s*$/, '').trim(); if (bare) out.add(bare); }
  return [...out];
}
export type HereApp = { appid: number; display_name: string; app_type: number; installed?: boolean };
/** The index from Steam's library: its installed games (by app id) and its shortcuts (by title, in the family ROMDeck gives
 *  them, else PC), without the shortcuts known not to be installed (`gone`: GameDeck's waiting launchers, missing programs);
 *  `storeIds`: the Steam app ids of the games GameDeck installed, each with its shortcut. */
export function hereOf(apps: HereApp[], systemOf: (appid: number) => string | undefined = () => undefined, gone: Set<number> = new Set(),
  storeIds: Map<number, number> = new Map(), stores: Set<number> = new Set()): Here {
  const here: Here = { steam: new Map(), titles: new Map(), pc: new Set(), origin: new Map() };
  for (const a of Array.isArray(apps) ? apps : []) {
    const id = Number(a?.appid) >>> 0;
    if (!id || typeof a?.display_name !== 'string') continue;
    if (a.app_type === SHORTCUT_TYPE) {
      if (gone.has(id)) continue;
      const system = systemOf(id) || '';
      here.origin!.set(id, system ? 'romdeck' : stores.has(id) ? 'skullkey' : 'shortcut');
      for (const t of shortcutTitles(a.display_name, system)) { const k = hereKey(system || 'pc', t); if (!here.titles.has(k)) here.titles.set(k, id); if (!system) here.pc!.add(pcKey(t)); }
    } else if (id < 0x80000000) {
      if (a.installed === true) { here.steam.set(id, id); here.origin!.set(id, 'steam'); }
      here.pc!.add(pcKey(a.display_name));   // owned on Steam, installed or not
    }
  }
  for (const [store, shortcut] of storeIds) {
    if (!(store > 0 && store < 0x80000000) || gone.has(shortcut >>> 0)) continue;
    if (shortcut >>> 0) here.origin!.set(shortcut >>> 0, 'gamedeck');
    if (!here.steam.has(store)) here.steam.set(store, shortcut >>> 0);
  }
  return here;
}
const SHORTCUT_TYPE = 1073741824;
/** An item on its way; `plays`: its game is installed already (its update is being downloaded). */
export type Going = StoreItem & { plays?: true };
/** Whether an item is installed on the console, by its source's word or by the index; the library's app id when known. */
export function installedAs(i: StoreItem, here: Here = NOWHERE, alone = false): number | true | undefined {
  const k = family(i.platform) === 'pc' ? i.keys?.steam : undefined;   // a ROM's steam_appid is not the PC game's
  if (k && here.steam.has(k)) return here.steam.get(k)!;   // 0: installed, its app not known
  if (!alone && !formOf(i)) { const t = here.titles.get(hereKey(i.platform, i.title)); if (t) return t; }
  if (i.state === 'installed' || i.state === 'update') return true;
  return undefined;
}
/** The tiles with what the console has installed marked: the library's offer first (« Jouer », « Sur la console », who
 *  installed it), the tile then counts as installed (rule 6) — unless an offer installed by a source that launches it itself
 *  (`players`: Steam, the stores' bridge, a source of revision 4 with `play`) is there already: ONE « Jouer » per sheet. The
 *  source installed that cannot launch keeps its line (« Installé »), its A opens its page. The tiles given are not changed. */
export function markHere(tiles: Merged[], here: Here = NOWHERE, players: Set<string> = new Set(['steam', 'skullkey'])): Merged[] {
  if (!here.steam.size && !here.titles.size && !here.pc?.size && !tiles.some((t) => t.offers.some((o) => (o.item as Going).plays))) return tiles;
  return tiles.map((t) => {
    // A console game the player has on PC (Cyberpunk 2077 for PS4, installed on PC by GameDeck)
    if (family(t.platform) !== 'pc' && !t.form && here.pc?.has(pcKey(t.title))) t = { ...t, pc: true };
    if (t.here !== undefined || t.offers.some((o) => o.item.source === 'library' || (playedState(o.item) && players.has(o.item.source)))) return t;
    let app: number | undefined;
    if (t.steam && here.steam.has(t.steam)) app = here.steam.get(t.steam);
    for (const o of t.offers) { if (app !== undefined) break; const a = installedAs(o.item, here, !!t.form); if (typeof a === 'number') app = a; }
    // a game being updated plays all the same: when no shortcut of the library does it, its source's own « Jouer » stays, second
    const kept = t.offers.find((o) => (o.item as Going).plays);
    if (!app && kept) return { ...t, here: 0, offers: orderOffers([...t.offers, { ...kept, item: { ...kept.item, state: 'installed', progress: undefined }, verb: players.has(kept.item.source) ? 'play' : 'open' }]) };
    if (app === undefined) return t;
    // installed, but no app of the library known to play it (GameDeck's game without its shortcut): installed all the same
    if (!app) return { ...t, here: 0 };
    const lib: Offer = { item: { source: 'library', id: String(app), title: t.title, platform: t.platform, state: 'installed' }, place: { fr: 'Sur la console', en: 'On this console' },
      verb: 'play', ...(here.origin?.get(app) ? { origin: here.origin.get(app) } : {}) };
    // the sources' own offers say their own state; one that says « installed » without launching it opens its page
    const rest = t.offers.map((o) => (playedState(o.item) && o.verb === 'play' && !players.has(o.item.source) ? { ...o, verb: 'open' as Verb } : o));
    return { ...t, here: app, offers: orderOffers([lib, ...rest]) };   // what is on its way stays first, « Jouer » second
  });
}

/** Whether a tile is installed already (one of its offers) or hidden from the home (its Steam app id). */
export const installed = (m: Merged) => m.here !== undefined || m.offers.some((o) => o.item.state === 'installed' || o.item.state === 'update');
/** The games left out: the home's (Steam app ids), and Découvrir's own by every name the page knows them by (storeHidden.ts). */
export type Hides = readonly number[] | { apps: readonly number[]; keys: ReadonlySet<string> };
export const hiddenIn = (m: Merged, hidden: Hides): boolean => {
  // (`apps` tells the two forms apart: an array has a `keys` of its own)
  const apps = 'apps' in hidden ? hidden.apps : hidden, keys = 'apps' in hidden ? hidden.keys : undefined;
  return (!!m.steam && apps.includes(m.steam)) || (!!keys?.size && (keys.has(m.key) || m.offers.some((o) => keys.has(`${o.item.source}:${o.item.id}`))));
};
/** Whether a tile is only to be had in places the player turned off (Options › « Lieux montrés »); a game they own never is. */
export const placeOff = (m: Merged, off: readonly string[]) => off.length > 0 && m.offers.length > 0 && m.offers.every((o) => off.includes(o.item.source) && o.item.state === 'available');

/** One after the other from each list (the first of each, then the second…), at most `max`: no list takes the whole. */
export function inTurn<T>(lists: T[][], max: number): T[] {
  const out: T[] = [];
  const left = lists.map((l) => [...(Array.isArray(l) ? l : [])]);
  for (let n = 0; out.length < max && left.some((l) => l.length); n++) { const x = left[n % left.length].shift(); if (x !== undefined) out.push(x); }
  return out;
}

/** The home's row: at most `limit` tiles taken in turn from each source's shelves (no source takes the whole row), merged,
 *  without what is installed or hidden. */
export function row(bySource: StoreItem[][], sources: Parameters<typeof merge>[1], hidden: Hides, limit = 10, here: Here = NOWHERE, adult = false, owned: readonly StoreItem[] = []): Merged[] {
  // Without adult content unless chosen; a game the player has on PC is no discovery for the home; the
  // cards without a picture never in a series nor first (spread)
  const items = bySource.map((l) => itemsForPlayer(Array.isArray(l) ? l : [], adult));
  // A place of honour — never a card without picture nor a test tool; one title on several
  // consoles one tile
  // The row opens on a tile with wide art (leadWithArt)
  // An add-on is no game to put forward; a game owned in another store says so (`owned`), which is no tile of the row by itself
  const given = inTurn(items, limit * 4), more = ownedAmong(given, owned), extra = new Set(more.map((i) => `${i.source}\n${i.id}`));
  const tiles = merge([...given, ...more], sources).filter((t) => !addOnTile(t) && t.offers.some((o) => !extra.has(`${o.item.source}\n${o.item.id}`)));
  return leadWithArt(editorial(linkWorks(acrossConsoles(forPlayer(markHere(tiles, here), adult).filter((m) => !installed(m) && !hiddenIn(m, hidden) && !m.pc)), true))).slice(0, limit);
}

/** Whether a tile has a wide picture of its own (a hero or a landscape capsule; a capture of the game never is one). */
export const wideArt = (t: Merged) => !!(t.art?.hero || t.art?.landscape);
/** The first tile of a row has wide art — the first tile
 *  that has some comes first, the others keep their order. None has any: the order stays. */
export function leadWithArt(tiles: Merged[]): Merged[] {
  if (!tiles.length || wideArt(tiles[0])) return tiles;
  const i = tiles.findIndex(wideArt);
  return i < 0 ? tiles : [tiles[i], ...tiles.slice(0, i), ...tiles.slice(i + 1)];
}
/** Steam's wide picture stands at a place made from the game's id alone for the older games; a newer one's is known only when its source tells it. */
const FIXED_PLACE = 3_000_000;
const hasLarge = (t: Merged) => largeCandidates((t.steam || 0) < FIXED_PLACE ? t : { art: t.art }).length > 0;
/** The selection with enough of the Catalogue's games that fill a large tile (`catalogue`: its shelf): the few the
 *  mix drew may have a cover only. `n` tiles in the window, one of them left to the others. */
export function withWindow(tiles: Merged[], catalogue: Merged[], n: number): Merged[] {
  const there = new Set(tiles.map((t) => t.key)), had = tiles.filter((t) => hasLarge(t) && t.offers.some((o) => o.item.source === 'gamedeck')).length;
  return [...tiles, ...catalogue.filter((t) => !there.has(t.key) && hasLarge(t)).slice(0, Math.max(0, n - 1 - had))];
}
/** The games lent to the selection's window while the Catalogue is late or gives too few of its own: Steam's games on sale (`deals`, those it sells
 *  the most first), so that the store never opens on the newest unknown ones. Nothing once `n` of its games are worth it. */
export function lentToWindow(tiles: Merged[], deals: readonly Merged[], n: number): Merged[] {
  const there = new Set(tiles.map((t) => t.key)), had = tiles.filter((t) => hasLarge(t) && (isFamed(t) || t.offers.some((o) => o.item.source === 'gamedeck'))).length, may = deals.filter((t) => !there.has(t.key) && hasLarge(t));
  return [...may.filter(isFamed), ...may.filter((t) => !isFamed(t))].slice(0, Math.max(0, n - had));
}
/** « À la une »'s selection as its window shows it: its first `n` tiles are games whose wide picture fills a large tile, the Catalogue's
 *  first and one of the others last, of `known` (Steam's deals of the day) before the newest of Steam's, seldom known: they do not
 *  make the window; the rest keeps its order. */
export function windowOrder(tiles: Merged[], n: number, known: ReadonlySet<string> = new Set()): Merged[] {
  const large = tiles.filter(hasLarge), rated = (t: Merged) => t.offers.some((o) => o.item.source === 'gamedeck');
  const best = large.filter(rated), rest = large.filter((t) => !rated(t)), others = [...rest.filter((t) => known.has(t.key)), ...rest.filter((t) => !known.has(t.key))], first = [...best.slice(0, Math.max(1, n - 1)), ...others, ...best.slice(Math.max(1, n - 1))].slice(0, n);
  return [...first, ...tiles.filter((t) => !first.includes(t))];
}

/** A tool made to test a screen, a pad or a console — a
 *  calibration ROM, a test suite or cartridge, a diagnostic, a benchmark — is no game to put forward. Found by its title
 *  only (« 240p Test Suite », « MDFourier », « Controller Test », « SNES Test Program »); a game that only holds the word
 *  « test » (« Test Drive », « The Test ») stays. */
const TEST_TOOL = /(?:^|[^\p{L}\p{N}])(?:240p|144p|mdfourier|calibration|calibrage|diagnostics?|burn[- ]?in|benchmark)(?=$|[^\p{L}\p{N}])|(?:^|[^\p{L}\p{N}])test[- ]?(?:suite|roms?|cart(?:ridge)?s?|programs?|tools?|patterns?|cards?|kit)(?=$|[^\p{L}\p{N}])|(?:^|[^\p{L}\p{N}])(?:sound|controller|input|lag|video|audio|memory|pad|joypad|button)[- ]test(?:er)?(?=$|[^\p{L}\p{N}])/iu;
export const testTool = (title: string) => TEST_TOOL.test(String(title || ''));
/** The tiles of a place of honour (« À la une », the home's row): only those with a picture of their own
 *  (`has`: a picture that failed counts as none) and no test tool; the others stay in the sections that list (search,
 *  a console's rubric), spread there. */
export const editorial = (tiles: Merged[], has: (t: Merged) => boolean = pictured) => tiles.filter((t) => has(t) && !testTool(t.title));

/** One work on several consoles is ONE tile, its offers one per console (its sheet lists them, each with its console) —
 *  only console games that share an IGDB id (a title alone never gathers two consoles: God of War on PS2 and on PS4 are
 *  two works) and whose known years agree (within 2 years), or the same title under the very same cover, whatever the year
 *  (Superstar Saga on Game Boy Advance, sold again on Wii U); never a port (its own tile) nor a PC game. The first one places
 *  the tile, its picture the first one that has any (`has`). The same work twice on ONE console (another release, a translation, a
 *  collection of codes filed under the game) is that game once: its first one, which the source gave as the best known.
 *  A release that says NOTHING of its date joins the one work of its very name and edition the other consoles date (namedWork):
 *  Super Mario Galaxy on Switch, a number of its own and no year, is the Wii's game of 2007; never the tile that leads it. */
export function acrossConsoles(tiles: Merged[], has: (t: Merged) => boolean = pictured): Merged[] {
  const out: (Merged | null)[] = [];
  const at = new Map<string, number>();
  const named = namedWork(tiles), later: [number, Merged, string][] = [];
  for (const t of tiles) {
    const fam = family(t.platform);
    // the works it says it is: its IGDB ids, and its title with its very cover (one file for a game and its new release on another console)
    const ids = [...(t.igdb || []), ...(t.art?.portrait ? [`${norm(t.title)}\n${t.art.portrait}`] : [])];
    if (fam === 'pc' || t.form || !ids.length) { out.push(t); continue; }
    // a release without a date waits for the work it is of: it never places nor pictures that work's tile
    const lend = named.get(t);
    if (lend) { later.push([out.length, t, lend]); out.push(null); continue; }
    const i = ids.map((x) => at.get(x)).find((n) => n !== undefined);
    if (i === undefined) { ids.forEach((x) => at.set(x, out.length)); out.push(t); continue; }
    const g = out[i]!;
    const was = g.consoles || [family(g.platform)], same = !!t.art?.portrait && g.art?.portrait === t.art.portrait && norm(g.title) === norm(t.title);
    // years too far apart: two tiles
    if (!same && g.year && t.year && Math.abs(g.year - t.year) > 2) { out.push(t); continue; }
    ids.forEach((x) => { if (!at.has(x)) at.set(x, i); });
    if (was.includes(fam)) {
      // the same console again: the game once — the one installed here, else the one with a picture, else the first
      const others = g.offers.filter((o) => family(o.item.platform) !== fam);
      if (installed(t) && installed(g)) out.push(t);
      else if (installed(t)) out[i] = { ...g, ...(has(g) ? {} : { art: t.art }), ...(t.here !== undefined ? { here: t.here } : {}), offers: [...t.offers, ...others] };
      else if (!others.length && !installed(g) && !has(g) && has(t)) out[i] = t;
      continue;
    }
    const art = has(g) ? g.art : has(t) ? t.art : g.art;
    out[i] = { ...g, art, consoles: [...was, fam], offers: [...g.offers, ...t.offers], ...(g.igdb || !t.igdb ? {} : { igdb: t.igdb }),
      ...(!t.year || (g.year && g.year <= t.year) ? {} : same || !g.year ? { year: t.year } : {}) };
  }
  for (const [pos, t, lend] of later) {
    const i = at.get(lend), g = i === undefined ? null : out[i], fam = family(t.platform);
    // its work's tile, on a console of its own: one more console of that tile, which keeps its name, year and picture
    if (g && !(g.consoles || [family(g.platform)]).includes(fam)) {
      out[i!] = { ...g, art: has(g) ? g.art : t.art, consoles: [...(g.consoles || [family(g.platform)]), fam], offers: [...g.offers, ...t.offers] };
      continue;
    }
    out[pos] = t;
  }
  return later.length ? out.filter((t): t is Merged => !!t) : out as Merged[];
}
/** The releases that say nothing of their date and the IGDB id of the one work they are (acrossConsoles): a console game without a
 *  year, whose name and edition words are those of console games dated and numbered that are ONE work (an IGDB id they all hold).
 *  A name that two works bear (Ninja Gaiden of 1988 and of 2004), or a release that has a date, joins nothing by its name. */
export function namedWork(tiles: Merged[]): Map<Merged, string> {
  const out = new Map<Merged, string>();
  const plain = (t: Merged) => family(t.platform) !== 'pc' && !t.form;
  const bare = tiles.filter((t) => plain(t) && !t.year && workOf(t.title));
  if (!bare.length) return out;
  const nameOf = (t: Merged) => `${workOf(t.title)}\n${editionOf(t.title)}`;
  const dated = new Map<string, Merged[]>();
  for (const t of tiles) if (plain(t) && t.year && t.igdb?.length) dated.set(nameOf(t), [...(dated.get(nameOf(t)) || []), t]);
  for (const t of bare) {
    const works = dated.get(nameOf(t));
    const id = works?.[0].igdb!.find((x) => works.every((w) => w.igdb!.includes(x)));
    if (id && !t.igdb?.includes(id)) out.set(t, id);
  }
  return out;
}
/** A console game without a cover takes the one another source has of the same work (the same IGDB id, the same edition words): the
 *  Catalogue gives Breath of the Wild a banner alone, Consoles its box. A game that has its cover keeps it. */
export function lendCovers(tiles: Merged[]): Merged[] {
  const covers = new Map<string, string>();
  for (const t of tiles) if (t.art?.portrait) for (const k of coverKeys(t)) if (!covers.has(k)) covers.set(k, t.art.portrait);
  if (!covers.size && !lent.size) return tiles;
  return tiles.map((t) => { const u = t.art?.portrait ? '' : coverKeys(t).map((k) => covers.get(k)).find(Boolean) || coverLent(t); return u ? { ...t, art: { ...t.art, portrait: u } } : t; });
}
/** What makes two console games one work for their covers: an IGDB id and the same edition words. */
export const coverKeys = (t: Pick<Merged, 'title' | 'platform' | 'igdb'>) => (family(t.platform) === 'pc' ? [] : (t.igdb || []).map((x) => `${x}\n${editionOf(t.title)}`));
/** The covers found by asking for them (coverSearch.ts), kept while the plugin lives. */
const lent = new Map<string, string>();
export const coverLent = (t: Pick<Merged, 'title' | 'platform' | 'igdb'>) => (lent.size ? coverKeys(t).map((k) => lent.get(k)).find(Boolean) || '' : '');
export function noteCover(t: Merged, url: string) { if (lent.size > 800) lent.clear(); for (const k of coverKeys(t)) lent.set(k, url); lentN++; }
let lentN = 0;
export const coversVersion = () => lentN;
/** Whether a console's version may be the game of a PC tile, its IGDB id shared: out from two years before the game's first release
 *  to ten after (Resident Evil 4 of 2005 came to PlayStation 3 in 2011, Metro 2033 Redux of 2014 to Switch in 2020). */
const versionOf = (pc?: number, on?: number) => !pc || !on || (on >= pc - 2 && on <= pc + 10);
/** A PC tile and console tiles of the same work (§ 1.5: an IGDB id shared, the same edition words, the years allowed by versionOf) share
 *  one sheet: each gets the others as `linked`. With `fold` (the lists that mix families: « À la une », « Rechercher », the
 *  home's row) the console tile goes INTO the PC tile and leaves the list; a family's own rubric keeps its tile. Never by a
 *  title alone.
 *  The same holds within ONE console's family for a game made to run here (a port of the Catalogue, Super Mario Galaxy
 *  « Portage PC ») and that console's own game (the Wii ROM of Consoles): one work, so one sheet that offers both — linked
 *  both ways, and folded wherever both stand in one list (foldPorts), never two tiles side by side. */
export function linkWorks(tiles: Merged[], fold = false): Merged[] {
  const work = (a: Merged, b: Merged) => !!a.igdb?.some((x) => b.igdb?.includes(x)) && editionOf(a.title) === editionOf(b.title);
  const fits = (a: Merged, b: Merged) => work(a, b) && !(a.year && b.year && Math.abs(a.year - b.year) > 2);
  const pcs = tiles.filter((t) => family(t.platform) === 'pc' && !t.form && t.igdb?.length);
  const into = new Map<string, Merged[]>();
  const twin = new Map<string, Merged>();
  if (pcs.length) for (const t of tiles) {
    if (family(t.platform) === 'pc' || t.form || !t.igdb?.length) continue;
    const pc = pcs.find((p) => work(p, t) && versionOf(p.year, t.year));
    if (!pc) continue;
    into.set(pc.key, [...(into.get(pc.key) || []), t]);
    twin.set(t.key, pc);
  }
  let out: Merged[] = tiles;
  if (twin.size) {
    out = [];
    for (const t of tiles) {
      if (twin.has(t.key)) { if (!fold) out.push({ ...t, linked: [twin.get(t.key)!] }); continue; }
      out.push(into.has(t.key) ? { ...t, linked: into.get(t.key) } : t);
    }
  }
  return linkPorts(out, fits, fold);
}
/** Whether a tile is a console's own game of the family `fam` (a ROM, one console or several gathered). */
const ownGameOf = (t: Merged, fam: string) => !t.form && family(t.platform) !== 'pc' && (family(t.platform) === fam || (t.consoles || []).includes(fam));
/** Of a port and its console's own game, the tile that leads: the one that plays already, else the port (it runs here without
 *  an emulator; the automatic order puts the Catalogue before Consoles). */
const portLeads = (port: Merged, rom: Merged) => { const on = (t: Merged) => !!t.offers[0] && playedState(t.offers[0].item); return !(on(rom) && !on(port)); };
function linkPorts(tiles: Merged[], fits: (a: Merged, b: Merged) => boolean, fold: boolean): Merged[] {
  const ports = tiles.filter((t) => !!t.form && family(t.platform) !== 'pc' && t.igdb?.length);
  if (!ports.length) return tiles;
  const pair = new Map<string, Merged>();   // key → its twin of the other form
  for (const p of ports) {
    const r = tiles.find((t) => t !== p && ownGameOf(t, family(p.platform)) && !pair.has(t.key) && fits(p, t));
    if (r) { pair.set(p.key, r); pair.set(r.key, p); }
  }
  if (!pair.size) return tiles;
  const withTwin = (t: Merged, x: Merged) => ({ ...t, linked: [...(t.linked || []).filter((l) => l.key !== x.key), x] });
  if (!fold) return tiles.map((t) => (pair.has(t.key) ? withTwin(t, pair.get(t.key)!) : t));
  return foldPorts(tiles.map((t) => (pair.has(t.key) ? withTwin(t, pair.get(t.key)!) : t)));
}
/** A port and its console's own game standing in one list, already linked (linkWorks): the one that leads stays, in the place
 *  of the first of the two, the other leaves the list (its offers are on the sheet). Other tiles unchanged. */
export function foldPorts(tiles: Merged[]): Merged[] {
  const keys = new Set(tiles.map((t) => t.key));
  const gone = new Set<string>();
  const lead = new Map<string, Merged>();
  for (const t of tiles) {
    if (gone.has(t.key)) continue;
    const x = (t.linked || []).find((l) => keys.has(l.key) && family(l.platform) === family(t.platform) && family(t.platform) !== 'pc' && !!l.form !== !!t.form);
    if (!x) continue;
    const port = t.form ? t : x, rom = t.form ? x : t;
    const keep = portLeads(port, rom) ? port : rom, other = keep === port ? rom : port;
    const full = tiles.find((y) => y.key === keep.key) || keep;
    lead.set(t.key, { ...full, linked: [...(full.linked || []).filter((l) => l.key !== other.key), tiles.find((y) => y.key === other.key) || other] });
    gone.add(x.key);
  }
  if (!gone.size) return tiles;
  return tiles.filter((t) => !gone.has(t.key)).map((t) => lead.get(t.key) || t);
}
/** The same work on ANOTHER console (24/12/2026: a ROM without a PC twin had a sheet of three lines): the tiles of `known`
 *  of another console family sharing an IGDB id with `t`, the same edition words — a port, a re-release, the same game on a
 *  second machine. Never by a title alone, never a PC game (linkWorks), never the tile itself; three at most. */
export function consoleTwins(t: Merged, known: Iterable<Merged>): Merged[] {
  const fam = family(t.platform);
  if (fam === 'pc' || !t.igdb?.length) return [];
  const ed = editionOf(t.title), out: Merged[] = [];
  for (const k of known) {
    if (!k || k.key === t.key || out.some((o) => o.key === k.key)) continue;
    const kf = family(k.platform);
    if (kf === 'pc' || kf === fam || (t.consoles || []).includes(kf) || !k.igdb?.some((x) => t.igdb!.includes(x)) || editionOf(k.title) !== ed) continue;
    out.push(k);
    if (out.length >= 3) break;
  }
  return out;
}
/** The console of an offer, as its source names it (ROMDeck's label first: « Game Boy »), for a tile that
 *  gathers several consoles. */
export const offerConsole = (o: Offer) => (family(o.item.platform) === 'pc' ? 'PC' : consoleSaid(o.item.platform, o.item.source === 'romdeck' ? o.item.facts?.[0] : ''));

/** Whether a tile has a picture of its own (else the console's fallback card draws it). */
export const pictured = (t: Merged) => !!(t.art?.portrait || t.art?.landscape || t.art?.hero);
const famed = new Set<string>();
/** A game its source holds in several releases, from FAMED up: a known one, even when nobody gave it its number (Super Mario Bros. 3, 24
 *  releases, no IGDB id). Told by the source's bridge with its answer (stores.ts), kept while the plugin lives. */
export const FAMED = 4;
export function noteFamed(source: string, id: string, releases: unknown) {
  if (typeof releases !== 'number' || !(releases >= FAMED)) return;
  if (famed.size > 4000) famed.clear();
  famed.add(`${source}:${id}`);
}
/** A game Steam sells the most of now: what may stand in the store's window beside the Catalogue's. */
export function noteSold(source: string, id: string) { noteFamed(source, id, Infinity); }
export const isFamed = (t: Merged) => t.offers.some((o) => famed.has(`${o.item.source}:${o.item.id}`));
/** What a search's order asks of a tile (searchWords.byAnswer); `has`: a picture that failed counts as none. */
export const answers = (has: (t: Merged) => boolean = pictured) => ({ pc: (t: Merged) => t.platform === 'pc', sold: (t: Merged) => !!t.steam || mine(t),
  here: (t: Merged) => !!t.form || t.offers.some((o) => o.item.source === 'gamedeck'), known: (t: Merged) => !!t.steam || !!t.igdb?.length || !!t.year || mine(t) || isFamed(t), named: (t: Merged) => !!t.steam || !!t.igdb?.length || mine(t), bare: (t: Merged) => !has(t) });
/** The tiles in their order, but a card without picture never first when a tile with one is
 *  there, and never right after another card without picture while a pictured tile is left to put between them; what
 *  cannot be spread (more cards than pictures) goes at the end. A console game the player has on PC goes after the others. */
export function spread(tiles: Merged[], has: (t: Merged) => boolean = pictured): Merged[] {
  const list = [...tiles.filter((t) => !t.pc), ...tiles.filter((t) => !!t.pc)];
  const out: Merged[] = [], wait: Merged[] = [];
  // the first six places (what the screen shows) go to tiles with a picture while there are some; then a card without a
  // picture never follows another one
  const FRONT = 6;
  const pictures = list.filter(has).length;
  let drawn = 0;
  for (const t of list) {
    if (has(t)) { out.push(t); drawn++; if (wait.length && (out.length >= FRONT || drawn >= pictures)) out.push(wait.shift()!); continue; }
    if (out.length < FRONT && drawn < pictures) { wait.push(t); continue; }
    if (out.length && has(out[out.length - 1]) && !wait.length) out.push(t);
    else wait.push(t);
  }
  return [...out, ...wait];
}

/** An add-on whose game is among the same tiles goes
 *  into that game's tile (`addons`, listed on its sheet) instead of a tile of its own — its game is the PC tile whose whole
 *  title starts its own (« Tetris Effect: Connected » for « Tetris® Effect: Connected Digital Deluxe DLC »), the longest
 *  when several do; a title of fewer than 4 letters never takes one. The other add-ons stay as they are. */
export function withAddOns(tiles: Merged[]): Merged[] {
  const games = tiles.filter((t) => family(t.platform) === 'pc' && !addOnTile(t)).map((t) => ({ t, n: norm(t.title) })).filter((g) => g.n.length >= 4);
  const into = new Map<string, Merged[]>();
  const left: Merged[] = [];
  for (const t of tiles) {
    if (family(t.platform) !== 'pc' || !addOnTile(t)) { left.push(t); continue; }
    const n = norm(t.title);
    const game = games.filter((g) => n.startsWith(g.n + ' ')).sort((a, b) => b.n.length - a.n.length)[0];
    if (!game) { left.push(t); continue; }
    into.set(game.t.key, [...(into.get(game.t.key) || []), t]);
  }
  return left.map((t) => (into.has(t.key) ? { ...t, addons: [...(t.addons || []), ...into.get(t.key)!] } : t));
}
/** The tiles a section of Découvrir may show — neither installed (by any name) nor hidden from the home. */
export const discoverable = (tiles: Merged[], hidden: Hides, here: Here = NOWHERE, adult = false) => forPlayer(markHere(tiles, here), adult).filter((m) => !installed(m) && !hiddenIn(m, hidden));

/** « À la une » mixes the sources — the tiles of each source in turn (the source of a tile: its best
 *  offer's), each tile once, at most `limit`. */
export function featuredMix(tilesBySource: Merged[][], limit = 12): Merged[] {
  const seen = new Set<string>();
  const lists = tilesBySource.map((l) => l.filter((t) => !seen.has(t.key)));
  const out: Merged[] = [];
  for (const t of inTurn(lists, limit * 4)) { if (seen.has(t.key)) continue; seen.add(t.key); out.push(t); if (out.length >= limit) break; }
  return out;
}

/** A console's name for a family's row when no source names it (GameDeck gives `switch`, `ps4`…: never a raw id
 *  on screen); an unknown id keeps its own letters, its first one in capital. */
const CONSOLES: Record<string, string> = {
  switch: 'Nintendo Switch', switch2: 'Nintendo Switch 2', wiiu: 'Wii U', wii: 'Wii', gc: 'GameCube', gamecube: 'GameCube', ngc: 'GameCube',
  n64: 'Nintendo 64', snes: 'Super Nintendo', nes: 'NES', gb: 'Game Boy', gbc: 'Game Boy Color', gba: 'Game Boy Advance',
  nds: 'Nintendo DS', ds: 'Nintendo DS', '3ds': 'Nintendo 3DS', n3ds: 'Nintendo 3DS', virtualboy: 'Virtual Boy',
  psx: 'PlayStation', ps1: 'PlayStation', ps2: 'PlayStation 2', ps3: 'PlayStation 3', ps4: 'PlayStation 4', ps5: 'PlayStation 5',
  psp: 'PlayStation Portable', psvita: 'PlayStation Vita', vita: 'PlayStation Vita',
  xbox: 'Xbox', xbox360: 'Xbox 360', xboxone: 'Xbox One', xboxseries: 'Xbox Series',
  genesis: 'Mega Drive', megadrive: 'Mega Drive', md: 'Mega Drive', mastersystem: 'Master System', sms: 'Master System', gamegear: 'Game Gear', gg: 'Game Gear',
  saturn: 'Saturn', dreamcast: 'Dreamcast', dc: 'Dreamcast', segacd: 'Mega-CD', sega32x: '32X',
  arcade: 'Arcade', mame: 'Arcade', neogeo: 'Neo Geo', pcengine: 'PC Engine', pce: 'PC Engine', tg16: 'PC Engine', cdi: 'Philips CD-i', atari2600: 'Atari 2600', dos: 'DOS',
};
/** A console's name wherever it is written: the store's own, else its source's label (« NES » on a sheet, under a cover and on the home;
 *  ROMDeck writes « Nintendo Entertainment System », « Microsoft Xbox 360 »). */
export const consoleSaid = (system: string, label?: string) => CONSOLES[family(system)] || String(label || '').trim() || consoleName(family(system));
/** What a source tells of how a console game runs (« Nintendo Entertainment System · avec émulateur »), its console named as elsewhere. */
export const runsSaid = (told: string | undefined, system: string, label?: string) => { const t = String(told || '').trim(), l = String(label || '').trim();
  return l && t.startsWith(l) ? consoleSaid(system, l) + t.slice(l.length) : t; };
export const consoleName = (family: string) => CONSOLES[family] || (family ? family.charAt(0).toUpperCase() + family.slice(1) : family);
/** A console's short name, for a card too narrow for its full one (the home's « Découvrir » row: « NES », never
 *  « Nintendo Entertainm »): the strip's own short names (systemName.ts), by the family's id, else the label without its
 *  maker. '' for a PC game. */
export const cardShort = (t: Merged, fr = true) => ((t.consoles?.length || 0) > 1 ? cardTag(t, fr) : family(t.platform) === 'pc' ? '' : shortSystem({ system: family(t.platform), label: cardTag(t) }));
/** The name a fallback card shows at its top — its console's (ROMDeck's label first: « Nintendo Entertainment
 *  System »), « PC » for a PC game; the title is not in it (it stands under the tile). */
/** ROMDeck's label of a tile's console (of a game of the library too: « Ce soir »). */
export const consoleLabel = (t: Pick<Merged, 'offers'>) => t.offers.find((o) => (o.item.source === 'romdeck' || o.item.source === 'library') && o.item.facts?.[0])?.item.facts?.[0];
// A title gathered from several consoles (acrossConsoles) names none of them on its card — « Plusieurs
// consoles »; its sheet lists each one
export const MULTI_WORDS = { fr: 'Plusieurs consoles', en: 'Several consoles' } as const;
export const cardTag = (t: Merged, fr = true) => ((t.consoles?.length || 0) > 1 ? (fr ? MULTI_WORDS.fr : MULTI_WORDS.en) : family(t.platform) === 'pc' ? 'PC'
  : consoleSaid(t.platform, consoleLabel(t)));

/** The family of the consoles gathered in one row (`byFamily` with `gather`). */
export const OTHER = 'other';
/** The row of Steam's add-ons in Rechercher (`byFamily` with `gather`), after the PC games. */
export const ADDONS = 'addons';
/** The row of the titles found on several consoles (acrossConsoles), with `byFamily`. */
export const MULTI = 'multi';
/** Results by family: PC first (its add-ons on a row of their own after it), then each console in the order it came.
 *  With `gather`, no console's row of a single tile beside other rows — the consoles of one tile are
 *  gathered in one last row (OTHER, « Autres consoles », each tile's line names its console); a console of one tile alone
 *  joins the smallest other console's row in it. A console's single tile stays alone only when it is the only console's. */
export function byFamily(tiles: Merged[], gather = false): { family: string; tiles: Merged[] }[] {
  const out = new Map<string, Merged[]>();
  // A title gathered from several consoles is in no single console's row (MULTI, « Sur plusieurs consoles »)
  for (const t of tiles) { const f = gather && family(t.platform) === 'pc' && addOnTile(t) ? ADDONS : (t.consoles?.length || 0) > 1 ? MULTI : family(t.platform); if (!out.has(f)) out.set(f, []); out.get(f)!.push(t); }
  const order = (f: string) => (f === 'pc' ? 0 : f === ADDONS ? 1 : 2);
  let rows = [...out.entries()].sort((a, b) => order(a[0]) - order(b[0])).map(([f, t]) => ({ family: f, tiles: t }));
  if (!gather) return rows;
  const consoles = rows.filter((r) => r.family !== 'pc' && r.family !== ADDONS);
  let single = consoles.filter((r) => r.tiles.length === 1);
  if (single.length === 1 && consoles.length > 1) {
    // the lone one joins the smallest of the other consoles' rows (the first of them when two are as small)
    const others = consoles.filter((r) => !single.includes(r));
    const least = others.reduce((a, b) => (b.tiles.length < a.tiles.length ? b : a));
    single = [least, ...single];
  }
  if (single.length >= 2) rows = [...rows.filter((r) => !single.includes(r)), { family: OTHER, tiles: single.flatMap((r) => r.tiles) }];
  return rows;
}

/** Whether a tile of a search's chain is a sheet's game: the same key, the same Steam id, or an offer in common. */
export function sameSheet(m: Merged, t: Merged): boolean {
  if (m.key === t.key) return true;
  if (t.steam && m.steam === t.steam) return true;
  const mine = new Set(t.offers.filter((o) => o.item.source !== 'library').map((o) => `${o.item.source}\n${o.item.id}`));
  return m.offers.some((o) => mine.has(`${o.item.source}\n${o.item.id}`));
}
/** A sheet's tile completed by what every source found under its title (`found`), through the search's own chain (`chain`:
 *  merge → add-ons → consoles → works): one sheet whatever the door opened it — a shelf's tile gains the Catalogue's other
 *  offers, a console's version, Steam's offer, as the search's tile has them. The tile itself when nothing is found. */
export function completeTile(t: Merged, found: StoreItem[], chain: (items: StoreItem[]) => Merged[]): Merged {
  if (!found.length) return t;
  // what a source found just now of an item the tile holds already is its newer word (its state: a game removed since)
  const now = new Map(found.map((i) => [`${i.source}\n${i.id}`, i]));
  const own = [...t.offers, ...(t.linked || []).flatMap((l) => l.offers), ...(t.addons || []).flatMap((a) => a.offers)].map((o) => o.item).filter((i) => i.source !== 'library')
    .map((i) => { const n = now.get(`${i.source}\n${i.id}`); return n && n.state !== i.state ? { ...i, state: n.state, progress: n.progress } : i; });
  const all = chain([...own, ...found]);
  // a release gathered into its work's tile on another console, itself folded into a port (Super Mario Galaxy of the Switch shelf:
  // the Wii's game, with the Catalogue's port): that tile, as the search shows it
  const gathered = (x: Merged) => x.key !== t.key && family(x.platform) !== family(t.platform) && sameSheet(x, t);
  return all.find((x) => x.key === t.key) || all.find((x) => sameSheet(x, t)) || all.flatMap((x) => x.linked || []).find(gathered) || t;
}
/** The words a sheet asks every source for its game: its title without its brackets nor its marks (« Resident Evil 4 »). */
export const sheetQuery = (title: string) => String(title || '').replace(/\s*[([][^()[\]]*[)\]]\s*$/, '').replace(/[™®©]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);
