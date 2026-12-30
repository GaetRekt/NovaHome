// THE STORE'S RULE OF FACTS AND TEXTS — one file, the same byte for byte in NovaHome (Découvrir) and in GameDeck (the
// Catalogue, and the `details` it gives the console's store through nova.stores), so that a game shows THE SAME facts, in
// the same words, whichever door opened it. Nothing is imported: the file runs as it is under Node, and both plugins'
// tests run it on the same cases (tests/shared/test_storeText_*.py, identical in both repositories).
//
// The rule:
//  - « Presse » / « Critics »: the Metacritic score of Steam's store when Steam gives one, else IGDB's aggregated rating
//    (its critics, three at least when their count is known), rounded — never both; nothing while the store page of a game
//    on Steam is not known yet (never IGDB's then Steam's on the same sheet);
//  - « Avis des joueurs » / « Player reviews »: Steam's own label (its review score 1…9) in the reader's words, agreed with
//    « avis » (« Très positif », « Plutôt positif », « Mitigé »), else the label Steam's thresholds give the share and the
//    count; ten reviews at least: « Très positif, 93 % sur 844 858 », on a scene « Avis très positifs (93 %) »;
//  - genres: the genres of Steam's store in the language of Steam when the game is on Steam (its words, its order, three at
//    most), else IGDB's translated by one table (« Plateformes », « Jeu de rôle »);
//  - developer and publisher: Steam's, each company named once and without its legal form, two at most a line —
//    « Développement et édition : FromSoftware » when they are the same companies, else « Développement : FromSoftware »
//    and « Édition : Bandai Namco Entertainment » (a publisher already named as developer is not named again);
//  - the date: Steam's original release date, else the day the game came to Steam, written « 24 février 2022 » /
//    « February 24, 2022 »; « Sur Steam : depuis le … » when the game came to Steam a month after it came out; a title that
//    names its year (« Resident Evil 4 (2005) ») is that game: a Steam date of another year is said as its day on Steam,
//    the year of the title as its release;
//  - the description: Steam's short description in the language of Steam (its long one when it has no short one), else a
//    source's text in that language; never a text badly written (« Pourtant, La franchise … à recueilli »), nor one that
//    announces a platform (« … est maintenant disponible sur Mac ! »), nor one in another language; its sentences written
//    all in capitals left out wherever they stand (the opening slogan, a shout in the middle: « DEVENEZ 007. »), a text that
//    is nothing but capitals brought down to the sentence's case; its headings, its links, its tags left out; whole
//    paragraphs, then whole sentences, within its length; its typography the reader's (see `steamTypo`);
//  - the qualities: Steam's store's — its modes (its player categories), its controller support and the Steam Deck's
//    verdict, the reader's language with its subtitles (« Français : interface, sous-titres »); a source's when Steam says
//    nothing — a source's modes (IGDB's) said by ONE table (`sourceModes`) in the same words as Steam's (`modesWords`);
//  - a version only as a player reads one (« Version 1.0.12 »), never a build's raw number (« 85615 »);
//  - the game's logo when there is one, else its title (the plugins draw it; a title's letters are never rewritten here,
//    only its straight marks).
//
// Typography (`steamTypo`): apostrophes ’ and the quotation marks of the language (« … » in French, “…” in English); in
// French only, an English title case brought back to the sentence's case, the whole stretch from its first small word with a
// capital (« Le Flipper Super Speed Est De Retour Avec Des Tables Inédites ! » → « … est de retour avec des tables inédites ! »), a
// proper name the table knows kept (« Rome », « Paris »), and a
// run of three words or more in capitals that carries a French small word and no English one brought down
// (« UNE ÉPOPÉE DE L'ÉTÉ » → « Une épopée de l’été »): its abbreviations and names stay in capitals (« RPG », « 4K », « VII »,
// « SNK », « SEGA », « AAA »: a short word in capitals is lowered only when it is a French word), a word the text writes
// elsewhere with its capital takes it back (« Entre-terre »), the game's own name its casing (« resident evil 4 »); a run
// without a French small word (« FINAL FANTASY VII », « GEMS OF WAR ») is a name, kept; a paragraph starts with a capital;
// the spaces of French before « : ; ! ? % » and inside « » (« F.E.A.R. : une expérience »). A text all in capitals is brought
// down whole in both languages (« THE BEST GAME OF THE YEAR » → « The best game of the year », « UNE ÉPOPÉE DE ROME À PARIS » →
// « Une épopée de Rome à Paris »), its abbreviations kept (« AAA », « SNK », « IGDB »). In doubt, nothing is changed.

// ---- small helpers ----------------------------------------------------------------------------------------------------------

const NBSP = '\u00a0', NNBSP = '\u202f';
const SEP = ' · ';
// spaces folded, the no-break spaces of French kept (« 93 % », « Français : »)
const clean = (v: unknown, max = 600): string => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/[ \t\r\n\f\v]+/g, ' ').trim().slice(0, max) : '');
const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
/** Pieces joined by « · », the empty ones left out ('' for none). */
export const joinParts = (parts: unknown[]): string => parts.map((p) => clean(p, 400)).filter((p) => !!p && !/^(undefined|null|nan)$/i.test(p)).join(SEP);
/** Pieces joined while the line stays within `room` characters; a piece that would make it longer is left out, never cut. */
export function fitParts(parts: string[], room = 76): string {
  const out: string[] = [];
  for (const p of parts) { if (!p) continue; if (joinParts([...out, p]).length <= room || !out.length) out.push(p); }
  return joinParts(out);
}
/** The spaces of French: a no-break space before « : » and inside « », a narrow one before « ; ! ? % » (the charter's
 *  cxFrenchSpaces). `glued`: also where the text glued the mark to its word (« F.E.A.R.: une expérience », « iPhone! »,
 *  « 50% ») — never inside a time (« 12:30 ») nor before a capital that opens a subtitle (« Blight: Survival » is a name). */
export function frenchSpaces(s: string, glued = false): string {
  let t = String(s);
  if (glued) {
    t = t.replace(/([\p{L}\p{N}.)\]»”’']):(?=\s+[\p{Ll}\p{N}«“"(]|$)/gu, '$1 :')
      .replace(/([\p{L}\p{N})\]»”’'.…])([;!?]+)(?=\s|$|["»”)])/gu, '$1 $2')
      .replace(/(\p{N})%/gu, '$1 %');
  }
  return t.replace(/ +:(?=\s|$)/g, NBSP + ':')
    .replace(/ +([;!?%])/g, NNBSP + '$1')
    .replace(/« +/g, '«' + NBSP).replace(/«(?=[^\s\u00a0])/g, '«' + NBSP)
    .replace(/ +»/g, NBSP + '»').replace(/([^\s\u00a0])»/g, '$1' + NBSP + '»');
}
const fx = (s: string, fr: boolean) => (fr ? frenchSpaces(s) : s);

// ---- « Presse » -----------------------------------------------------------------------------------------------------------

/** « Presse »: Steam's Metacritic score when Steam gave one, else IGDB's critics (three at least when their count is known),
 *  rounded; undefined for nothing. A game on Steam whose store page is not known yet (`onSteam` without `steamKnown`): nothing
 *  either — never IGDB's then Steam's on the same sheet. */
export function pressScore(o: { onSteam?: boolean; steamKnown?: boolean; steam?: unknown; igdb?: unknown; igdbCount?: unknown }): number | undefined {
  const ok = (v: unknown) => { const n = typeof v === 'string' && v.trim() ? Number(v) : v; return typeof n === 'number' && Number.isFinite(n) && n >= 1 && n <= 100 ? Math.round(n) : undefined; };
  if (o.onSteam && !o.steamKnown) return undefined;
  const steam = ok(o.steam);
  if (steam !== undefined) return steam;
  const c = o.igdbCount == null || o.igdbCount === '' ? undefined : Number(o.igdbCount);
  if (c !== undefined && !(Number.isFinite(c) && c >= 3)) return undefined;
  return ok(o.igdb);
}
/** « Presse 94/100 » / « Critics 94/100 »; '' for nothing. */
export const pressWords = (score: number | undefined, fr: boolean) => (score ? (fr ? `Presse ${score}/100` : `Critics ${score}/100`) : '');

// ---- « Avis des joueurs » -------------------------------------------------------------------------------------------------

/** Steam's labels of a review score (1 Overwhelmingly negative → 9 Overwhelmingly positive), agreed with « avis ». */
export const REVIEW_LABELS = {
  fr: ['', 'Extrêmement négatif', 'Très négatif', 'Négatif', 'Plutôt négatif', 'Mitigé', 'Plutôt positif', 'Positif', 'Très positif', 'Extrêmement positif'],
  en: ['', 'Overwhelmingly negative', 'Very negative', 'Negative', 'Mostly negative', 'Mixed', 'Mostly positive', 'Positive', 'Very positive', 'Overwhelmingly positive'],
} as const;
/** Steam's score of a share of positive reviews by its own thresholds (500 reviews for « Extrêmement », 50 for « Très »). */
export function reviewScore(pct: number, count: number): number {
  if (pct >= 95 && count >= 500) return 9;
  if (pct >= 80 && count >= 50) return 8;
  if (pct >= 80) return 7;
  if (pct >= 70) return 6;
  if (pct >= 40) return 5;
  if (pct >= 20) return 4;
  return count >= 500 ? 1 : count >= 50 ? 2 : 3;
}
export type Reviews = { pct?: number; count?: number; score?: number };
/** The reviews as the rule reads them: Steam's score when it gave one, else its thresholds'; null under ten reviews. */
export function reviewsOf(r: Reviews | null | undefined): { score: number; pct: number; count: number } | null {
  const pct = num(r?.pct), count = num(r?.count) || 0;
  if (pct === undefined || pct < 0 || pct > 100 || count < 10) return null;
  const given = num(r?.score);
  return { score: given !== undefined && given >= 1 && given <= 9 ? Math.round(given) : reviewScore(pct, count), pct: Math.round(pct), count: Math.floor(count) };
}
/** « Très positif » / « Very positive »; '' under ten reviews. */
export const reviewLabel = (r: Reviews | null | undefined, fr: boolean): string => { const x = reviewsOf(r); return x ? REVIEW_LABELS[fr ? 'fr' : 'en'][x.score] : ''; };
/** The table's « Avis des joueurs »: « Très positif, 93 % sur 844 858 » / « Very positive, 93% of 844,858 ». */
export function reviewsRow(r: Reviews | null | undefined, fr: boolean, locale?: string): string {
  const x = reviewsOf(r);
  if (!x) return '';
  const n = x.count.toLocaleString(locale || (fr ? 'fr-FR' : 'en-US'));
  return fr ? `${REVIEW_LABELS.fr[x.score]}, ${x.pct}${NNBSP}% sur ${n}` : `${REVIEW_LABELS.en[x.score]}, ${x.pct}% of ${n}`;
}
/** A scene's line: « Avis très positifs (93 %) » / « Very positive reviews (93%) ». */
export function reviewsShort(r: Reviews | null | undefined, fr: boolean): string {
  const x = reviewsOf(r);
  if (!x) return '';
  return fr ? `Avis ${REVIEW_LABELS.fr[x.score].toLowerCase()}s (${x.pct}${NNBSP}%)` : `${REVIEW_LABELS.en[x.score]} reviews (${x.pct}%)`;
}

// ---- companies ------------------------------------------------------------------------------------------------------------

/** The legal forms a company's name may end with, of every country Steam's and IGDB's names carry (« Inc. », « Co., Ltd. »,
 *  « GmbH », « A/S », « Oyj », « S.p.A. », « plc », « s.r.o. », « sp. z o.o. », « AB (publ) », « K.K. »…). */
const LEGAL = String.raw`(?:Inc\.?|Incorporated|Ltd\.?|Limited|LLC|L\.L\.C\.|LLP|Co\.?,?(?:\s+Ltd\.?)?|Corp\.?|Corporation|GmbH(?:\s*&\s*Co\.?\s*KG)?|KG|AG|SE|S\.?A\.?S?\.?|S\.?A\.?R\.?L\.?|S\.?r\.?l\.?|S\.?p\.?A\.?|S\.?L\.?|S\.?L\.?U\.?|B\.?V\.?|N\.?V\.?|AB(?:\s*\(publ\))?|Oyj?|A\/S|ApS|AS|ASA|K\.?K\.?|Pty\.?(?:\s+Ltd\.?)?|Pte\.?(?:\s+Ltd\.?)?|plc|PLC|s\.?r\.?o\.?|a\.?s\.?|sp\.?\s*z\s*o\.?\s*o\.?|S\.?\s*A\.?\s*de\s*C\.?\s*V\.?|Ltda\.?|Sdn\.?\s+Bhd\.?|Kft\.?|Zrt\.?|OÜ|d\.?o\.?o\.?)`;
const LEGAL_END = new RegExp(String.raw`,?\s+${LEGAL}$`, 'i');
/** A company's name without its legal form (« FromSoftware, Inc. » → « FromSoftware », « Capcom Co., Ltd. » → « Capcom »,
 *  « IO Interactive A/S » → « IO Interactive »). */
export function companyName(v: unknown): string {
  let n = clean(typeof v === 'string' ? v : (v as { name?: unknown } | null)?.name, 80);
  for (let i = 0; i < 3; i++) { const m = n.replace(LEGAL_END, '').trim(); if (!m || m === n) break; n = m; }
  return n;
}
/** Names a source gives in one string (« Bandai Namco Entertainment, FromSoftware »), split — never inside a legal form. */
const LEGAL_ONLY = new RegExp(String.raw`^${LEGAL}$`, 'i');
export function splitNames(v: unknown): string[] {
  const out: string[] = [];
  for (const x of clean(v, 160).split(/,\s+/)) { const t = x.trim(); if (!t) continue; if (out.length && LEGAL_ONLY.test(t)) out[out.length - 1] += `, ${t}`; else out.push(t); }
  return out;
}
/** Companies as one line names them: each once (its legal form aside), two at most. A string is split (splitNames). */
export function companies(list: unknown): string[] {
  const raw = Array.isArray(list) ? list : typeof list === 'string' ? splitNames(list) : [];
  const out: string[] = [];
  for (const v of raw) { const n = companyName(v); if (n && !out.some((o) => o.toLowerCase() === n.toLowerCase())) out.push(n); }
  return out.slice(0, 2);
}
export type Row = { label: string; value: string };
/** The table's lines of who made the game. */
export function companyRows(dev: unknown, pub: unknown, fr: boolean): Row[] {
  const d = companies(dev), p = companies(pub);
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  if (d.length && p.length && d.length === p.length && d.every((x) => p.some((y) => same(x, y)))) return [{ label: fr ? 'Développement et édition' : 'Developer and publisher', value: d.join(', ') }];
  const rows: Row[] = [];
  if (d.length) rows.push({ label: fr ? 'Développement' : 'Developer', value: d.join(', ') });
  const only = p.filter((x) => !d.some((y) => same(x, y)));
  if (only.length) rows.push({ label: fr ? 'Édition' : 'Publisher', value: only.join(', ') });
  return rows;
}
/** The company a scene's line names: the first publisher, else the first developer. */
export const sceneCompany = (dev: unknown, pub: unknown): string => companies(pub)[0] || companies(dev)[0] || '';

// ---- genres ---------------------------------------------------------------------------------------------------------------

/** Steam's store genres as its store writes them (the first three, each once); [] for none. */
export function steamGenres(g: unknown, most = 3): string[] {
  const out: string[] = [];
  for (const v of Array.isArray(g) ? g : []) { const n = clean(typeof v === 'string' ? v : (v as { description?: unknown; name?: unknown } | null)?.description ?? (v as { name?: unknown } | null)?.name, 40); if (n && !out.includes(n)) out.push(n); }
  return out.slice(0, most);
}
type Pair = readonly [fr: string, en: string];
// IGDB's genres and themes (api-docs.igdb.com, « Genre » and « Theme »), with the short names players use: ONE table
const GENRES: Record<string, Pair> = {
  'point-and-click': ['Point & click', 'Point-and-click'], 'fighting': ['Combat', 'Fighting'], 'shooter': ['Tir', 'Shooter'],
  'music': ['Musique', 'Music'], 'platform': ['Plateformes', 'Platformer'], 'platformer': ['Plateformes', 'Platformer'],
  'puzzle': ['Réflexion', 'Puzzle'], 'racing': ['Course', 'Racing'],
  'real time strategy (rts)': ['Stratégie en temps réel', 'Real-time strategy'], 'real time strategy': ['Stratégie en temps réel', 'Real-time strategy'],
  'rts': ['Stratégie en temps réel', 'Real-time strategy'], 'role-playing (rpg)': ['Jeu de rôle', 'Role-playing'],
  'role-playing': ['Jeu de rôle', 'Role-playing'], 'rpg': ['Jeu de rôle', 'Role-playing'], 'simulator': ['Simulation', 'Simulation'],
  'simulation': ['Simulation', 'Simulation'], 'sport': ['Sport', 'Sports'], 'sports': ['Sport', 'Sports'], 'strategy': ['Stratégie', 'Strategy'],
  'turn-based strategy (tbs)': ['Stratégie au tour par tour', 'Turn-based strategy'], 'turn-based strategy': ['Stratégie au tour par tour', 'Turn-based strategy'],
  'tactical': ['Tactique', 'Tactics'], "hack and slash/beat 'em up": ['Beat them all', "Beat 'em up"], "beat 'em up": ['Beat them all', "Beat 'em up"],
  'hack and slash': ['Hack and slash', 'Hack and slash'], 'quiz/trivia': ['Quiz', 'Quiz'], 'pinball': ['Flipper', 'Pinball'],
  'adventure': ['Aventure', 'Adventure'], 'indie': ['Indépendant', 'Indie'], 'arcade': ['Arcade', 'Arcade'], 'visual novel': ['Roman visuel', 'Visual novel'],
  'card & board game': ['Cartes et plateau', 'Card & board'], 'moba': ['MOBA', 'MOBA'], 'action': ['Action', 'Action'], 'fantasy': ['Fantastique', 'Fantasy'],
  'science fiction': ['Science-fiction', 'Science fiction'], 'sci-fi': ['Science-fiction', 'Science fiction'], 'horror': ['Horreur', 'Horror'],
  'thriller': ['Thriller', 'Thriller'], 'survival': ['Survie', 'Survival'], 'historical': ['Historique', 'Historical'], 'stealth': ['Infiltration', 'Stealth'],
  'comedy': ['Comédie', 'Comedy'], 'business': ['Gestion', 'Management'], 'drama': ['Drame', 'Drama'], 'sandbox': ['Bac à sable', 'Sandbox'],
  'educational': ['Éducatif', 'Educational'], 'kids': ['Enfants', 'Kids'], 'open world': ['Monde ouvert', 'Open world'], 'warfare': ['Guerre', 'Warfare'],
  'party': ['Party game', 'Party'], '4x (explore, expand, exploit, and exterminate)': ['4X', '4X'], '4x': ['4X', '4X'], 'mystery': ['Mystère', 'Mystery'],
  'romance': ['Romance', 'Romance'], 'casual': ['Occasionnel', 'Casual'], 'massively multiplayer': ['Massivement multijoueur', 'Massively multiplayer'],
  'strategy rpg': ['RPG tactique', 'Tactical RPG'], 'roguelike': ['Roguelike', 'Roguelike'], 'roguelite': ['Roguelite', 'Roguelite'],
  'metroidvania': ['Metroidvania', 'Metroidvania'],
};
const GENRES_FR = new Map<string, Pair>();
for (const p of Object.values(GENRES)) GENRES_FR.set(p[0].toLowerCase(), p);
// the French words a source already gives (a translated IGDB genre): the same genre, the same words
for (const [w, en] of [['plateforme', 'platform'], ['plates-formes', 'platform'], ['détente', 'casual'], ['pointer-cliquer', 'point-and-click'], ['jeu de cartes', 'card & board game'],
  ['hack and slash / beat’em up', "hack and slash/beat 'em up"], ['rpg', 'rpg']] as const) if (GENRES[en]) GENRES_FR.set(w, GENRES[en]);
/** An erotic or adult theme is never a genre. */
const NOT_A_GENRE = /^(erotic|érotique|adult|nsfw|hentai|non-fiction)$/i;
/** A genre a source gives (IGDB's) in the reader's words, '' when the table does not know it (never an English word in a
 *  French line, never a raw id). */
export function genreWords(g: unknown, fr: boolean): string {
  if (typeof g !== 'string') return '';
  const k = g.replace(/\s+/g, ' ').trim().toLowerCase();
  if (!k || NOT_A_GENRE.test(k)) return '';
  const p = GENRES[k] || GENRES_FR.get(k);
  return p ? (fr ? p[0] : p[1]) : '';
}
/** At most `most` of a source's genres in the reader's words, each once, in the order given. */
export function genresOf(list: unknown, fr: boolean, most = 3): string[] {
  const out: string[] = [];
  for (const g of Array.isArray(list) ? list : []) {
    const w = genreWords(typeof g === 'string' ? g : (g as { name?: unknown } | null)?.name, fr);
    if (w && !out.includes(w)) out.push(w);
    if (out.length >= most) break;
  }
  return out;
}
/** The rule's genres: Steam's store's when the game is on Steam (none until they came), else a source's translated. */
export const genresByRule = (onSteam: boolean, steam: unknown, sources: unknown, fr: boolean, most = 3): string[] =>
  (onSteam ? steamGenres(steam, most) : genresOf(sources, fr, most));

// ---- dates ----------------------------------------------------------------------------------------------------------------

const MONTHS = { fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
/** A day « YYYY-MM-DD » (or unix seconds) read, null when it is no day. */
export function isoDay(v: unknown): { y: number; m: number; d: number } | null {
  if (typeof v === 'number' && Number.isFinite(v) && v > 0 && v < 4102444800) { const t = new Date(v * 1000); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; }
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(clean(v, 40));
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  const t = new Date(Date.UTC(y, mo - 1, d));
  return y >= 1950 && y <= 2100 && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? { y, m: mo, d } : null;
}
/** « 24 février 2022 », « 1er mars 2010 » / « February 24, 2022 »; '' for no day. */
export function dayText(v: unknown, fr: boolean): string {
  const x = isoDay(v);
  if (!x) return '';
  return fr ? `${x.d === 1 ? '1er' : x.d} ${MONTHS.fr[x.m - 1]} ${x.y}` : `${MONTHS.en[x.m - 1]} ${x.d}, ${x.y}`;
}
/** The year a title names in brackets at its end (« Resident Evil 4 (2005) »), undefined otherwise. */
export function titleYear(title: unknown): number | undefined {
  const m = /\((\d{4})\)\s*$/.exec(String(title || ''));
  const y = m ? Number(m[1]) : NaN;
  return y >= 1950 && y <= 2100 ? y : undefined;
}
export type Release = { day?: string; year?: number; steamSince?: string; soon?: true };
/** The rule's date of a game: Steam's original release date, else its day on Steam; a source's (IGDB's) only for a game
 *  Steam does not know. `day` the release written in full, `year` the scene's, `steamSince` the day it came to Steam when a
 *  month later. A title that names its year is that game: a Steam date of another year is said as its day on Steam. */
export function releaseOf(o: { original?: unknown; steam?: unknown; soon?: boolean; title?: unknown; source?: unknown; sourceYear?: unknown }): Release {
  const named = titleYear(o.title);
  const orig = isoDay(o.original), onSteam = isoDay(o.steam);
  const iso = (x: { y: number; m: number; d: number }) => `${x.y}-${String(x.m).padStart(2, '0')}-${String(x.d).padStart(2, '0')}`;
  if (o.soon) { const s = orig || onSteam; return { soon: true, ...(s ? { day: iso(s) } : {}) }; }
  const later = (a: { y: number; m: number; d: number }, b: { y: number; m: number; d: number }) => Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d) > 30 * 86400e3;
  const first = orig || onSteam;
  if (first && (!named || Math.abs(first.y - named) <= 1)) {
    return { day: iso(first), year: first.y, ...(orig && onSteam && later(orig, onSteam) ? { steamSince: iso(onSteam) } : {}) };
  }
  if (first && named) return { year: named, steamSince: iso(onSteam || first) };
  const src = isoDay(o.source);
  if (src && (!named || Math.abs(src.y - named) <= 1)) return { day: iso(src), year: src.y };
  const y = named || (typeof o.sourceYear === 'number' && o.sourceYear >= 1950 && o.sourceYear <= 2100 ? o.sourceYear : undefined);
  return y ? { year: y } : {};
}
/** The table's lines of a release: « Sortie : 24 février 2022 », « Sur Steam : Depuis le 28 février 2014 ». */
export function releaseRows(r: Release, fr: boolean): Row[] {
  const rows: Row[] = [];
  if (r.soon) { if (r.day) rows.push({ label: fr ? 'Sortie' : 'Released', value: fr ? `Sortie le ${dayText(r.day, true)}` : `Coming ${dayText(r.day, false)}` }); return rows; }
  if (r.day) rows.push({ label: fr ? 'Sortie' : 'Released', value: dayText(r.day, fr) });
  else if (r.year) rows.push({ label: fr ? 'Sortie' : 'Released', value: String(r.year) });
  if (r.steamSince) rows.push({ label: fr ? 'Sur Steam' : 'On Steam', value: fr ? `Depuis le ${dayText(r.steamSince, true)}` : `Since ${dayText(r.steamSince, false)}` });
  return rows;
}

// ---- qualities: modes, players, controller, languages ---------------------------------------------------------------------

/** Steam's player categories → the modes (nova.stores revision 4): 2 single-player, 1 multi-player, 9 co-op, 24 shared/split
 *  screen, 36 online PvP, 37 shared/split screen PvP, 38 online co-op, 39 shared/split screen co-op, 47 LAN PvP, 48 LAN co-op,
 *  49 PvP. */
export const MODE_CATEGORIES: Record<number, readonly string[]> = { 2: ['solo'], 1: ['online'], 9: ['coop'], 24: ['split', 'local'], 36: ['online', 'pvp'],
  37: ['split', 'local', 'pvp'], 38: ['online', 'coop'], 39: ['split', 'local', 'coop'], 47: ['lan', 'pvp'], 48: ['lan', 'coop'], 49: ['pvp'] };
/** The modes of Steam's player categories (GetItems' `categories.supported_player_categoryids`). */
export function steamModes(ids: unknown): string[] {
  const out: string[] = [];
  for (const c of Array.isArray(ids) ? ids : []) for (const m of MODE_CATEGORIES[c as number] || []) if (!out.includes(m)) out.push(m);
  return out;
}
/** IGDB's game modes (api-docs.igdb.com « Game Mode ») and its multiplayer details → the same modes as Steam's categories, by ONE
 *  table for every door (a source that already gives the modes' keys, or their French names, says the same). IGDB's
 *  « Multiplayer » says neither online nor local: « multi », said « Multijoueur » only when nothing more precise is known. */
const IGDB_MODES: Record<string, readonly string[]> = {
  'single player': ['solo'], 'singleplayer': ['solo'], 'single-player': ['solo'], 'solo': ['solo'],
  'multiplayer': ['multi'], 'multi-player': ['multi'], 'multijoueur': ['multi'], 'multi': ['multi'],
  'co-operative': ['coop'], 'cooperative': ['coop'], 'co-op': ['coop'], 'coop': ['coop'], 'coopération': ['coop'],
  'split screen': ['split', 'local'], 'splitscreen': ['split', 'local'], 'écran partagé': ['split', 'local'], 'split': ['split', 'local'],
  'massively multiplayer online (mmo)': ['online'], 'mmo': ['online'], 'online': ['online'], 'en ligne': ['online'],
  'battle royale': ['online', 'pvp'], 'pvp': ['pvp'], 'local': ['local'], 'lan': ['lan'],
};
/** IGDB's multiplayer details (`multiplayer_modes`): its flags → the modes. */
const IGDB_FLAGS: Record<string, readonly string[]> = { onlinecoop: ['online', 'coop'], offlinecoop: ['local', 'coop'], lancoop: ['lan', 'coop'],
  splitscreen: ['split', 'local'], splitscreenonline: ['online'], campaigncoop: ['coop'], dropin: ['coop'] };
/** The modes of a source (IGDB's game modes by name, or keys already), with its multiplayer details when it has them; a
 *  mode the table does not know is left out. The same keys as `steamModes`, said by `modesWords`. */
export function sourceModes(list: unknown, details?: unknown): string[] {
  const out: string[] = [];
  const add = (ks: readonly string[] | undefined) => { for (const k of ks || []) if (!out.includes(k)) out.push(k); };
  for (const m of Array.isArray(list) ? list : []) add(IGDB_MODES[clean(typeof m === 'string' ? m : (m as { name?: unknown } | null)?.name, 60).toLowerCase()]);
  for (const d of Array.isArray(details) ? details : details && typeof details === 'object' ? [details] : []) {
    if (d && typeof d === 'object') for (const [k, ks] of Object.entries(IGDB_FLAGS)) if ((d as Record<string, unknown>)[k] === true) add(ks);
  }
  return out;
}
/** Steam's controller categories (`controller_categoryids`): 28 full support, 18 partial. */
export const steamPad = (ids: unknown): 'full' | 'partial' | undefined => (Array.isArray(ids) ? (ids.includes(28) ? 'full' : ids.includes(18) ? 'partial' : undefined) : undefined);
/** A game's modes in words, the most telling first, each once. */
export function modesWords(modes: readonly string[] | undefined, fr: boolean): string[] {
  const m = new Set(modes || []);
  const out: string[] = [];
  const add = (f: string, e: string) => { const w = fr ? f : e; if (!out.includes(w)) out.push(w); };
  if (m.has('solo')) add('Solo', 'Single-player');
  if (m.has('coop') && m.has('online')) add('Coopération en ligne', 'Online co-op');
  if (m.has('coop') && (m.has('local') || m.has('split'))) add('Coopération locale', 'Local co-op');
  if (m.has('split')) add('Écran partagé', 'Split screen');
  if (m.has('pvp')) add('Joueur contre joueur', 'Player versus player');
  if (m.has('lan')) add('Réseau local', 'LAN');
  if (m.has('online') && !m.has('coop')) add('En ligne', 'Online');
  if (m.has('local') && !m.has('split') && !m.has('coop')) add('Local', 'Local');
  if (m.has('coop') && !m.has('online') && !m.has('local') && !m.has('split')) add('Coopération', 'Co-op');
  // IGDB's bare « Multiplayer », when nothing says how
  if (m.has('multi') && !['online', 'coop', 'split', 'local', 'pvp', 'lan'].some((k) => m.has(k))) add('Multijoueur', 'Multiplayer');
  return out;
}
/** « 1 joueur », « 1 à 4 joueurs » / « 1 player », « 1 to 4 players »; '' for nothing. */
export function playersWords(p: { min?: number; max?: number } | undefined, fr: boolean): string {
  const min = num(p?.min), max = num(p?.max);
  if (!max || max < 1) return '';
  if (max === 1) return fr ? '1 joueur' : '1 player';
  const lo = min && min > 1 ? min : 1;
  return fr ? `${lo} à ${max} joueurs` : `${lo} to ${max} players`;
}
/** Steam's controller support in words (the table, and the qualities' line). */
export const padWords = (p: unknown, fr: boolean): string => (p === 'full' ? (fr ? 'Prise en charge complète de la manette' : 'Full controller support')
  : p === 'partial' ? (fr ? 'Prise en charge partielle de la manette' : 'Partial controller support') : '');
/** The Steam Deck's verdict (3 verified, 2 playable, 1 unsupported), as the table says it. */
export const deckNote = (d: unknown, fr: boolean): string => (d === 3 ? (fr ? 'Vérifié sur Steam Deck' : 'Verified on Steam Deck') : d === 2 ? (fr ? 'Jouable sur Steam Deck' : 'Playable on Steam Deck')
  : d === 1 ? (fr ? 'Non pris en charge sur Steam Deck' : 'Unsupported on Steam Deck') : '');
/** The same verdict in a player's words, when Steam says nothing of the controller (the qualities' line). */
export const deckWords = (d: unknown, fr: boolean): string => (d === 3 ? (fr ? 'Bien à la manette' : 'Great with a controller')
  : d === 2 ? (fr ? 'Jouable à la manette' : 'Playable with a controller') : d === 1 ? (fr ? 'Peu jouable à la manette' : 'Hard with a controller') : '');
/** The table's « Manette » line: Steam's support, then the Steam Deck's verdict. */
export const controllerRow = (pad: unknown, deck: unknown, fr: boolean): string => joinParts([padWords(pad, fr), deckNote(deck, fr)]);
export type Languages = { ui?: boolean; subtitles?: boolean; audio?: boolean; none?: boolean };
/** The reader's language among Steam's (GetItems' `supported_languages`: ELanguage 2 French, 0 English). */
export function steamLanguage(list: unknown, fr: boolean): Languages | undefined {
  const all = (Array.isArray(list) ? list : []).filter((x) => x && typeof x === 'object') as { elanguage?: number; supported?: boolean; subtitles?: boolean; full_audio?: boolean }[];
  if (!all.length) return undefined;
  const mine = all.find((x) => x.elanguage === (fr ? 2 : 0) && x.supported === true);
  return mine ? { ui: true, subtitles: mine.subtitles === true, audio: mine.full_audio === true } : { none: true };
}
/** The table's « Langues »: « Français : interface, sous-titres, voix », « Pas de français » / « English: interface, subtitles ». */
export function languagesRow(lg: Languages | undefined, fr: boolean): string {
  if (!lg) return '';
  if (lg.none) return fr ? 'Pas de français' : '';
  if (!lg.ui) return '';
  const what = [fr ? 'interface' : 'interface', lg.subtitles ? (fr ? 'sous-titres' : 'subtitles') : '', lg.audio ? (fr ? 'voix' : 'audio') : ''].filter(Boolean).join(', ');
  return fr ? `Français${NBSP}: ${what}` : `English: ${what}`;
}
/** The qualities' line of a scene and of a sheet, the same at every door: the reviews, the controller (Steam's support, else
 *  the Steam Deck's verdict), the two first modes — on one line (a piece that would wrap it is left out). */
export function qualitiesLine(o: { reviews?: Reviews | null; pad?: unknown; deck?: unknown; modes?: readonly string[] }, fr: boolean, room = 76): string {
  const pad = o.pad === 'full' ? (fr ? 'Manette prise en charge' : 'Controller support') : o.pad === 'partial' ? (fr ? 'Manette en partie prise en charge' : 'Partial controller support') : deckWords(o.deck, fr);
  return fitParts([reviewsShort(o.reviews, fr), pad, ...modesWords(o.modes, fr).slice(0, 2)].map((x) => fx(x, fr)), room);
}

// ---- a version ------------------------------------------------------------------------------------------------------------

/** A version as a player reads one (« 1.0.12 », « v2.3 », « 1.04a »), written « Version 1.0.12 » in both languages; '' for a
 *  build's raw number (« 85615 », « 296.5968.49 », a date, a hash): never shown on a scene or a sheet. */
export function versionWords(v: unknown, _fr?: boolean): string {
  const t = clean(typeof v === 'number' ? String(v) : v, 40).replace(/^(?:version|ver\.?|v)\s*/i, '');
  const m = /^(\d{1,2})((?:\.\d{1,3}){1,3})([a-z]?)$/i.exec(t);
  return m ? `Version ${t}` : '';
}

// ---- the description ------------------------------------------------------------------------------------------------------

/** What never shows in a text a source gives: a tag (BBCode « [h2] », HTML), a {STEAM_…} token, a link. */
export const scrub = (v: unknown): string => (typeof v === 'string' ? v.replace(/\[\/?[a-z0-9*]{1,16}(?:[ =][^\]]{0,2000})?\]/gi, ' ').replace(/<[^<>]{0,400}>/g, ' ')
  .replace(/\{STEAM_[A-Z_]+\}\S*/g, ' ').replace(/\b(?:https?:\/\/|www\.)\S+/gi, ' ') : '');
/** A text badly written by its source, never shown: a capital after a comma that only starts a sentence (« Pourtant, La
 *  franchise »), « à » for « a » before a past participle (« à recueilli », « à été »), a space before a comma or a full stop. */
export function badlyWritten(text: unknown): boolean {
  const t = String(text || '');
  return /,\s+(?:La|Le|Les|Un|Une|Des|Du|Il|Elle|Ils|Elles|Ce|Cette|Ces|Son|Sa|Ses|Leur|Leurs|Mais|Et|Ou|Donc|Car|Vous|Nous|On)\s+\p{Ll}/u.test(t)
    || /(?:^|[\s(«])à\s+(?:été|eu|recueilli|reçu|pris|mis|voulu|connu|obtenu|remporté|conquis|séduit|vendu|gagné|permis|créé|développé|marqué|rencontré|inspiré)(?![\p{L}])/iu.test(t)
    || /\s[,.]\s*\p{L}/u.test(t);
}
/** A text that announces a platform rather than describing the game (« Le classique arrive sur Mac ! », « … est maintenant
 *  disponible sur Mac », « now on Mac »); a text that only names a Mac among its features (RPG Maker MV's « exportation pour
 *  MacOS, Android et iPhone ») describes its game. */
export const announces = (s: string): boolean =>
  /\b(?:disponibles?|available|arrive|arrivent|arrivé|arrives|now|maintenant|désormais|enfin|out|lands?|coming|bientôt|sort)\b[^.!?]{0,40}?\b(?:sur|on|pour|for)\s+(?:le\s+|the\s+)?(?:mac|macos|os x)\b/i.test(s);
/** The language a text is written in, by its small words: 'fr', 'en', or '' when it does not say. */
export function textLanguage(s: unknown): 'fr' | 'en' | '' {
  const t = ` ${String(s || '').slice(0, 1200).toLowerCase()} `;
  const count = (re: RegExp) => (t.match(re) || []).length;
  const fr = count(/[\s(«"'’](?:le|la|les|des|une|du|et|est|pour|dans|avec|vous|votre|vos|sur|qui|que|aux|ses|leur|plus|pas|cette|ce|sont|nous|où|été|très)(?=[\s,.;:!?)»"])/g);
  const en = count(/[\s("'](?:the|and|of|to|you|your|is|in|with|for|on|that|this|are|as|it|from|be|will|their|an|can|into|its|or)(?=[\s,.;:!?)"'])/g);
  if (fr + en < 4) return '';
  return fr > en ? 'fr' : en > fr ? 'en' : '';
}
/** A sentence written all in capitals: five letters at least, none small (« DEVENEZ 007. », « LIGHTNING STRIKES AGAIN!! »). */
export function shoutedSentence(s: string): boolean {
  const l = String(s || '').match(/\p{L}/gu) || [];
  return l.length >= 5 && !/\p{Ll}/u.test(String(s));
}
/** An opening slogan: a sentence in capitals, or one of eight capitals at least, two letters of three in capitals and one word
 *  with small letters at most (« Overwatch®, A FUTURE WORTH FIGHTING FOR! »). */
export function sloganSentence(s: string): boolean {
  if (shoutedSentence(s)) return true;
  const letters = String(s || '').match(/\p{L}/gu) || [];
  const caps = letters.filter((c) => /\p{Lu}/u.test(c)).length;
  const mixed = (String(s).match(/[\p{L}\p{N}]+/gu) || []).filter((w) => /\p{Ll}/u.test(w)).length;
  return caps >= 8 && caps * 3 >= letters.length * 2 && mixed <= 1;
}
/** A text cut at the end of a sentence within `max` characters — never on an initial or a short abbreviation (« F.E.A.R. »,
 *  « Mr. », « Dr. »); '' when no sentence ends in time. */
export function wholeSentences(t: string, max: number): string {
  if (t.length <= max) return t;
  let end = 0;
  const re = /([.!?…])(?=\s+["«“(]?[\p{Lu}\d])/gu;
  for (let m = re.exec(t); m && m.index < max; m = re.exec(t)) {
    if (m[1] === '.' && /(?:^|[\s(«“])(?:(?:\p{L}\.){2,}|(?:Mr|Mrs|Ms|Dr|St|Jr|Sr|vs|No|Vol|Mt|M)\.)$/u.test(t.slice(0, m.index + 1))) continue;
    end = m.index + 1;
  }
  return end ? t.slice(0, end) : '';
}
const SENTENCE = /(?<=[.!?…]["»”)]?)\s+/;
/** A description's words as the rule keeps them, by paragraph (one per line), before its typography: no tag, link or token
 *  (a sentence that gives an address left out whole), no sentence in capitals (the opening slogan, a shout in the middle; a
 *  text that is nothing but capitals keeps its words), no heading in a text of several paragraphs (a line ending with « : »,
 *  or a short line that ends no sentence); whole paragraphs while they fit in `max`, then whole sentences. '' for nothing. */
export function aboutText(raw: unknown, max = 600): string {
  const sentencesOf = (p: string) => p.split(SENTENCE).filter((x) => !/\b(?:https?:\/\/|www\.)/i.test(x));
  const fold = (p: string) => clean(scrub(p), 4000).replace(/\s+([.,])(?=\s|$)/g, '$1');
  let paras = String(raw || '').split(/\r?\n/).map((p) => fold(sentencesOf(p).join(' '))).filter((p) => (p.match(/[\p{L}\p{N}]/gu) || []).length >= 3);
  // nothing but capitals: its words kept (brought down by steamTypo), never an empty description for it
  const allShout = paras.length > 0 && paras.every((p) => sentencesOf(p).every((x) => shoutedSentence(x) || !(x.match(/\p{L}/gu) || []).length));
  if (!allShout) {
    let opening = true;
    paras = paras.map((p) => {
      const kept = sentencesOf(p).filter((x) => { const out = opening ? sloganSentence(x) : shoutedSentence(x); if (!out) opening = false; return !out; });
      return kept.join(' ').trim();
    }).filter((p) => (p.match(/[\p{L}\p{N}]/gu) || []).length >= 3);
  }
  if (paras.length > 1) paras = paras.filter((p) => !(/[:：]$/.test(p) || (!/[.!?…]["»”)]?$/.test(p) && p.length < 90)));
  const out: string[] = [];
  let used = 0;
  for (const p of paras) {
    const sep = out.length ? 1 : 0;
    if (used + sep + p.length <= max) { out.push(p); used += sep + p.length; continue; }
    const part = wholeSentences(p, max - used - sep);
    if (part) out.push(part);
    break;
  }
  return out.join('\n');
}

// ---- typography -----------------------------------------------------------------------------------------------------------

/** The small words of French that a title case capitalises and a sentence never does inside it. */
const SMALL_FR = new Set(['est', 'de', 'du', 'des', 'le', 'la', 'les', 'et', 'un', 'une', 'au', 'aux', 'à', 'en', 'pour', 'avec', 'dans', 'sur', 'par', 'plus', 'ou',
  'son', 'sa', 'ses', 'leur', 'leurs', 'vos', 'votre', 'nos', 'notre', 'ce', 'cette', 'ces', 'qui', 'que', 'sont', 'a', 'ont', 'se', 'ne', 'pas', 'mais', 'd', 'l']);
/** Abbreviations of games and machines, roman numerals: kept in capitals inside a sentence (« Le RPG d’action »). */
export const KEPT_CAPITALS = new Set(['RPG', 'JRPG', 'ARPG', 'CRPG', 'MMO', 'MMORPG', 'FPS', 'TPS', 'RTS', 'MOBA', 'VR', 'RV', 'PC', 'IA', 'AI',
  'DLC', 'HD', 'UHD', 'HDR', 'PNJ', 'NPC', 'PVP', 'PVE', 'JCJ', 'JDR', 'XP', 'OST', 'GOTY', 'USA', 'UK', 'US', 'UE', 'EA', 'CD', 'DVD', 'LAN',
  'GPU', 'CPU', 'TV', 'OVNI', 'PEGI', 'ESRB', 'NBA', 'NFL', 'NHL', 'FIFA', 'UFC', 'WWE', 'WRC', 'MMA', 'GTA', 'PS', 'PSP', 'NES', 'SNES', 'DS',
  'II', 'III', 'IV', 'VI', 'VII', 'VIII', 'IX', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI',
  // names written in capitals, of four letters or more: kept (a short one is kept unless it is a French word, below)
  'NINTENDO', 'CAPCOM', 'KONAMI', 'ATARI', 'ATLUS', 'TAITO', 'NAMCO', 'BANDAI', 'SQUARE', 'ENIX', 'UBISOFT', 'ACTIVISION', 'BLIZZARD', 'BETHESDA',
  'SEGA', 'SONY', 'XBOX', 'HALO', 'DOOM', 'QUAKE', 'TEKKEN', 'METAL', 'SONIC', 'MARIO', 'ZELDA', 'POKÉMON', 'POKEMON', 'STEAM', 'VALVE', 'LEGO', 'NERF',
  'NASA', 'NATO', 'OTAN', 'SWAT', 'DOTA', 'WWI', 'WWII', 'FBI', 'CIA', 'KGB', 'IGN']);
/** Proper names a text in capitals or in title case may hold: written with their capital, never in small letters (« UNE ÉPOPÉE
 *  DE ROME À PARIS » → « Une épopée de Rome à Paris »). Places, peoples, days and months of English. */
const PROPER = new Map<string, string>([
  'Paris', 'Rome', 'Londres', 'London', 'Tokyo', 'Kyoto', 'Osaka', 'Berlin', 'Madrid', 'Moscou', 'Moscow', 'Venise', 'Venice', 'Athènes', 'Athens',
  'Sparte', 'Sparta', 'Troie', 'Troy', 'Babylone', 'Babylon', 'Égypte', 'Egypt', 'France', 'Japon', 'Japan', 'Chine', 'China', 'Corée', 'Korea',
  'Russie', 'Russia', 'Europe', 'Afrique', 'Africa', 'Asie', 'Asia', 'Amérique', 'America', 'Australie', 'Australia', 'Inde', 'India', 'Mexique',
  'Mexico', 'Texas', 'Californie', 'California', 'Chicago', 'Hollywood', 'Vegas', 'Manhattan', 'Brooklyn', 'Detroit', 'Seattle', 'Boston', 'Miami',
  'Gotham', 'Atlantis', 'Atlantide', 'Jupiter', 'Saturne', 'Saturn', 'Vénus', 'Venus', 'Pluton', 'Pluto', 'Noël', 'Christmas', 'Halloween', 'Pâques', 'Easter', 'Satan', 'Lucifer', 'Excalibur', 'Arthur', 'Merlin', 'Napoléon', 'Napoleon',
  'César', 'Caesar', 'Cléopâtre', 'Cleopatra', 'Monday', 'Tuesday',
  'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'January', 'February', 'March', 'April', 'June', 'July', 'August', 'September',
  'October', 'November', 'December', 'English', 'French', 'Japanese', 'American', 'Romans', 'Greeks', 'Spartans', 'Earth', 'Normandie', 'Normandy', 'Bretagne', 'Britain', 'Écosse', 'Scotland', 'Irlande', 'Ireland', 'Italie',
  'Italy', 'Espagne', 'Spain', 'Allemagne', 'Germany', 'Pologne', 'Poland', 'Ukraine', 'Canada', 'Québec', 'Quebec', 'Brésil', 'Brazil',
].map((w) => [w.toLocaleLowerCase('fr'), w]));
/** A word in its own casing when it is a proper name the table knows (« ROME », « Paris »), undefined otherwise. */
const properOf = (w: string): string | undefined => { const p = PROPER.get(w.toLocaleLowerCase('fr')); return p && p.length === w.length ? p : undefined; };
/** The short words of French (four letters at most) a run brings down; another short word in capitals is a name or an
 *  abbreviation (« SNK », « AAA », « SEGA »): kept. */
const FR_SHORT = new Set(['à', 'a', 'ai', 'as', 'au', 'aux', 'ce', 'ces', 'ci', 'de', 'des', 'du', 'en', 'es', 'et', 'eu', 'il', 'ils', 'je', 'la', 'le', 'les', 'leur',
  'lui', 'ma', 'me', 'mes', 'moi', 'mon', 'ne', 'ni', 'nos', 'on', 'ou', 'où', 'par', 'pas', 'peu', 'qu', 'que', 'qui', 'sa', 'se', 'ses', 'si', 'son', 'sur', 'ta',
  'te', 'tes', 'toi', 'ton', 'tu', 'un', 'une', 'vos', 'y', 'nous', 'vous', 'elle', 'eux', 'chez', 'sous', 'sans', 'dans', 'vers', 'avec', 'pour', 'tard', 'tôt',
  'ici', 'là', 'déjà', 'puis', 'donc', 'car', 'mais', 'soit', 'oui', 'non', 'plus', 'très', 'trop', 'bien', 'mal', 'tout', 'tous', 'rien', 'fait', 'font', 'sont',
  'est', 'été', 'ont', 'ait', 'avez', 'va', 'vas', 'vont', 'voit', 'vois', 'voir', 'vu', 'vue', 'vues', 'dit', 'dis', 'dire', 'mis', 'mise', 'pris', 'lire', 'jeu',
  'jeux', 'vie', 'vies', 'mort', 'roi', 'rois', 'fin', 'feu', 'feux', 'eau', 'air', 'sang', 'âme', 'âmes', 'dieu', 'loi', 'lois', 'but', 'cœur', 'œil', 'yeux',
  'nuit', 'jour', 'ciel', 'mer', 'art', 'arts', 'ami', 'amis', 'rêve', 'vent', 'bois', 'fer', 'bon', 'bons', 'beau', 'haut', 'bas', 'long', 'gros', 'noir',
  'dur', 'dure', 'fou', 'fous', 'vrai', 'seul', 'seule', 'pays', 'île', 'îles', 'lieu', 'voie', 'voix', 'cas', 'fois', 'zone', 'coup', 'pied', 'main', 'tête',
  'bras', 'dos', 'face', 'camp', 'clan', 'duel', 'mode', 'rôle', 'type', 'âge', 'ère', 'deux', 'six', 'sept', 'huit', 'neuf', 'dix', 'cent', 'fans', 'fan',
  'tir', 'jeté', 'prêt', 'prêts', 'vert', 'bleu', 'gris', 'rose', 'lune', 'ville', 'aussi', 'enfin', 'quoi', 'faim', 'peur', 'joie', 'paix', 'guerre', 'bête',
  'mon', 'ta', 'aime', 'sois', 'fuis', 'cours', 'tue', 'tuez', 'vis', 'vivez', 'osez', 'ose', 'unis', 'nés', 'né', 'mot', 'mots', 'film', 'rire', 'pire',
  'jamais', 'tant', 'temps', 'ange', 'anges', 'or', 'ors', 'fils', 'père', 'mère', 'sœur', 'frère', 'loup', 'chat', 'rat', 'ours', 'roue', 'mur', 'murs', 'clé']);
/** The short words of English (four letters at most) a text all in capitals brings down; another is a name, kept. */
const EN_SHORT = new Set(['a', 'i', 'the', 'of', 'and', 'for', 'your', 'you', 'with', 'to', 'in', 'on', 'is', 'my', 'it', 'at', 'by', 'from', 'an', 'or', 'be',
  'we', 'are', 'was', 'all', 'new', 'one', 'two', 'get', 'go', 'war', 'age', 'end', 'own', 'our', 'out', 'how', 'who', 'now', 'not', 'but', 'can', 'has', 'its',
  'his', 'her', 'him', 'way', 'day', 'man', 'men', 'run', 'die', 'live', 'time', 'life', 'game', 'fun', 'play', 'more', 'than', 'into', 'over', 'up', 'as',
  'so', 'no', 'yes', 'do', 'if', 'this', 'that', 'what', 'when', 'will', 'just', 'like', 'only', 'ever', 'last', 'best', 'next', 'back', 'here', 'take',
  'make', 'fire', 'dark', 'dead', 'land', 'city', 'king', 'gods', 'god', 'hero', 'fate', 'soul', 'love', 'fear', 'rise', 'fall', 'join', 'save', 'help',
  'meet', 'find', 'kill', 'fly', 'race', 'win', 'lose', 'stop', 'come', 'free', 'full', 'epic', 'big', 'real', 'true', 'very', 'much', 'many', 'each']);
/** The small words a French sentence has and an English one never has: a run of capitals that carries one is French text. */
const FRENCH_ONLY = new Set(['le', 'la', 'les', 'de', 'du', 'des', 'et', 'un', 'une', 'au', 'aux', 'à', 'pour', 'avec', 'dans', 'sur', 'par',
  'plus', 'ce', 'cette', 'ces', 'qui', 'que', 'est', 'sont', 'ne', 'pas', 'vos', 'votre', 'nos', 'notre', 'ses', 'leur', 'leurs', 'd', 'l', 'n', 'qu', 'c', 's', 'j']);
/** The small words of English: a run of capitals that carries one is a name or an English line (« GEMS OF WAR »): kept. */
const ENGLISH_SMALL = new Set(['the', 'of', 'and', 'for', 'your', 'you', 'with', 'to', 'in', 'on', 'is', 'my', 'it', 'at', 'by', 'from', 'an', 'or', 'be', 'we']);
/** A word: letters and figures of any alphabet, an apostrophe or a hyphen inside (« L’ÉTÉ », « ENTRE-TERRE »). */
const WORD = /([\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*)/u;
const capsWord = (w: string) => /\p{Lu}/u.test(w) && !/\p{Ll}/u.test(w);
const pieces = (w: string) => w.toLocaleLowerCase('fr').split(/[’'-]/);

/** Straight marks made typographic: apostrophes inside or before a word, then quotation marks by pairs, then what is left. */
function marks(s: string, fr: boolean): string {
  let t = s.replace(/(\p{L})'(?=\p{L})/gu, '$1’')
    .replace(/(^|[\s(«“])'(?=(?:em|n|tis|til|cause)\b)/giu, '$1’');
  const open = fr ? '« ' : '“', close = fr ? ' »' : '”';
  t = t.replace(/"([^"\n]{1,300})"/g, (_m, x) => `${open}${String(x).trim()}${close}`);
  t = t.replace(/(^|[\s(])'([^'\n]{1,120}?)'(?=[\s.,;:!?)]|$)/g, (_m, b, x) => `${b}${fr ? '« ' : '‘'}${String(x).trim()}${fr ? ' »' : '’'}`);
  if (fr) t = t.replace(/“([^”\n]{1,300})”/g, (_m, x) => `« ${String(x).trim()} »`);
  else t = t.replace(/«\s*([^»\n]{1,300}?)\s*»/g, (_m, x) => `“${String(x).trim()}”`);
  return t.replace(/'/g, '’').replace(/"/g, fr ? '' : '”');
}
/** A short word in capitals that a run may bring down: a French word; a name or an abbreviation is kept. */
function lowerable(w: string, fr: boolean): boolean {
  if (/\p{N}/u.test(w) || KEPT_CAPITALS.has(w)) return false;
  const letters = (w.match(/\p{L}/gu) || []).length;
  if (letters > 4) return true;
  if (fr) return FR_SHORT.has(w.toLocaleLowerCase('fr')) || pieces(w).every((p) => FRENCH_ONLY.has(p) || SMALL_FR.has(p));
  // English: its short words, and a word of four letters that reads as one (a vowel after its first letter: « YEAR », « FANS »,
  // « HELL »), never an abbreviation (« IGDB », « ODST ») nor a name the console keeps (« SEGA », « HALO », « NASA »)
  return EN_SHORT.has(w.toLowerCase()) || (letters === 4 && /^\p{L}\p{L}*[AEIOUY]/u.test(w));
}
/** A word of a run in the sentence's case: an abbreviation or a name kept, a word the text writes elsewhere with its capital
 *  takes it, else in small letters. */
function lowered(w: string, known: Map<string, string>, fr = true): string {
  const el = fr ? /^(\p{L}{1,2}[’'])(.+)$/u.exec(w) : null;
  if (el) return el[1].toLocaleLowerCase('fr') + lowered(el[2], known, fr);
  const proper = KEPT_CAPITALS.has(w) ? undefined : properOf(w);
  if (proper) return proper;
  if (!lowerable(w, fr)) return w;
  const low = w.toLocaleLowerCase('fr');
  return known.get(low) ?? low;
}
/** Whether a run of words in capitals is French text, surely: three words at least, a French small word, no English one, no
 *  single letter that is not French (« X », « Z » are names). */
function frenchRun(words: string[]): boolean {
  if (words.length < 3) return false;
  const ps = words.flatMap(pieces);
  if (ps.some((p) => ENGLISH_SMALL.has(p))) return false;
  if (words.some((w) => w.length === 1 && !/^[aàyÀA]$/iu.test(w))) return false;
  return ps.some((p) => FRENCH_ONLY.has(p));
}
/** The words a text writes with a capital and small letters inside a sentence (« Entre-terre », « Sans-éclat »: names). */
export function knownCasing(text: string): Map<string, string> {
  const out = new Map<string, string>();
  const t = String(text || '');
  for (const m of t.matchAll(new RegExp(WORD.source, 'gu'))) {
    const el = /^\p{L}{1,2}[’'](.+)$/u.exec(m[1]);
    const w = el ? el[1] : m[1], low = w.toLocaleLowerCase('fr');
    const before = t.slice(0, m.index).replace(/[\s«“"(]+$/u, '');
    if (!before || /[.!?…:]$/u.test(before)) continue;
    if (SMALL_FR.has(low) || pieces(w).every((p) => FRENCH_ONLY.has(p))) continue;
    if (/^\p{Lu}[\p{Ll}’'-]*\p{Ll}[\p{Ll}’'-]*$/u.test(w) && !out.has(low)) out.set(low, w);
  }
  return out;
}
/** A French sentence in English title case, or with a run of capitals, back to its own case. */
export function sentenceCase(sentence: string, known: Map<string, string> = new Map()): string {
  const words = sentence.split(/(\s+)/);
  const bare = (w: string) => w.replace(/^[«“"(]+|[»”",.;:!?)]+$/g, '');
  const idx = words.map((w, n) => ({ w, n })).filter((x) => x.n > 0 && x.n % 2 === 0 && /\p{L}/u.test(x.w));
  // a title case is told by its small words of two letters or more (« Est », « De »): a lone « À » between capitals belongs
  // to their run (« ÉCHAPPEZ À LA MORT ET À L’OUBLI »), never to a title case
  const capped = idx.filter((x) => { const b = bare(x.w); return /^\p{Lu}\p{Ll}+$/u.test(b) && SMALL_FR.has(b.toLowerCase()); });
  if (capped.length >= 2) {
    const loneA = idx.filter((x) => { const b = bare(x.w); if (!/^[ÀA]$/u.test(b)) return false;
      const near = [words[x.n - 2], words[x.n + 2]].map((v) => bare(v || '')); return !near.some((v) => v.length > 1 && capsWord(v)); });
    // the stretch in title case, from its first small word with a capital (« Est De Retour Avec Des Tables Inédites »): when
    // two of its words of three take a capital, each one is brought down — a proper name the table knows or a name the
    // console keeps in capitals excepted (the game's own name is put back after); what stands before it may be a name
    // (« Le Flipper Super Speed »), kept
    const from = capped[0].n;
    const stretch = idx.filter((x) => x.n >= from && bare(x.w).length > 1);
    const titled = stretch.filter((x) => /^\p{Lu}/u.test(bare(x.w)));
    const full = stretch.length > 0 && titled.length * 3 >= stretch.length * 2
      ? titled.filter((x) => { const b = bare(x.w); return /^\p{Lu}\p{Ll}+(?:[’'-]\p{Ll}+)*$/u.test(b) && !properOf(b) && !KEPT_CAPITALS.has(b.toLocaleUpperCase('fr')); })
      : [];
    for (const x of [...capped, ...loneA, ...full]) words[x.n] = x.w.replace(bare(x.w), bare(x.w).toLocaleLowerCase('fr'));
  }
  const parts = words.join('').split(WORD);
  for (let i = 1; i < parts.length; i += 2) {
    if (!capsWord(parts[i])) continue;
    let j = i;
    while (j + 2 < parts.length && /^[\s,:™®©]+$/u.test(parts[j + 1]) && capsWord(parts[j + 2])) j += 2;
    const at: number[] = [];
    for (let k = i; k <= j; k += 2) at.push(k);
    if (frenchRun(at.map((k) => parts[k]))) {
      for (const k of at) parts[k] = lowered(parts[k], known);
      if (i === 1 && /^[\s«“"(]*$/u.test(parts[0])) parts[1] = parts[1].replace(/^\p{Ll}/u, (c) => c.toLocaleUpperCase('fr'));
    }
    i = j;
  }
  return parts.join('');
}
/** A text all in capitals (nothing else to read), in the sentence's case: its abbreviations and names kept, a capital at each
 *  sentence's start. */
function allCapsDown(t: string, known: Map<string, string>, fr: boolean): string {
  const letters = t.match(/\p{L}/gu) || [];
  if (letters.length < 5 || /\p{Ll}/u.test(t)) return t;
  const parts = t.split(WORD);
  let start = true;
  for (let i = 0; i < parts.length; i++) {
    if (i % 2) { let w = lowered(parts[i], known, fr); if (start) w = w.replace(/^\p{Ll}/u, (c) => c.toLocaleUpperCase('fr')); parts[i] = w; start = false; }
    else if (/[.!?…]/.test(parts[i])) start = true;
  }
  return parts.join('');
}
/** The game's name, without what stands in brackets (« Resident Evil 4 (2005) » → « Resident Evil 4 »). */
const bareTitle = (title: string) => String(title || '').replace(/\s*[([][^()[\]]*[)\]]\s*$/, '').trim();
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A text of Steam's (or a source's) in the reader's typography: `fr` the language of Steam, `title` the game's name. One
 *  paragraph per line. French spaces included. */
export function steamTypo(text: string, fr: boolean, title = ''): string {
  const name = bareTitle(title);
  // the game's name back in its casing only when it cannot be a common word: two words at least, a figure, a capital inside a
  // word or initials (« Resident Evil 4 », « F.E.A.R. », « RimWorld ») — never a name of one plain word (« Control », « Inside »,
  // « Jeu », « DOOM »): « take control of » stays as it is
  const nameWord = name.length >= 3 && /\p{Lu}/u.test(name) && (/\s/u.test(name) || /\p{N}/u.test(name) || /\p{Ll}\p{Lu}/u.test(name) || /\p{L}\.\p{L}/u.test(name));
  const named = nameWord ? new RegExp(`(^|[^\\p{L}\\p{N}])(${escape(name.toLowerCase())})(?=[^\\p{L}\\p{N}]|$)`, 'gu') : null;
  const known = knownCasing(text);
  const frenchText = fr && textLanguage(text) === 'fr';
  return String(text || '').split('\n').map((p) => {
    let t = marks(p, fr);
    t = allCapsDown(t, known, fr);
    if (fr) t = t.split(/(?<=[.!?…])\s+/).map((x) => sentenceCase(x, known)).join(' ');
    if (named) t = t.replace(named, (m, b, x) => (x === x.toLowerCase() ? `${b}${name}` : m));
    t = t.replace(/^([«“"(\s]*)(\p{Ll})/u, (_m, a, l) => `${a}${l.toLocaleUpperCase(fr ? 'fr' : 'en')}`);
    // the spaces of French; glued marks spaced only in a text surely French (an English text given for French keeps its own)
    return fr ? frenchSpaces(t, frenchText) : t;
  }).join('\n');
}
/** A name of Steam's (a title, an add-on's): its straight marks only, never its letters (« "Munitions" » → « « Munitions » »). */
export const nameTypo = (name: unknown, fr: boolean): string => marks(clean(name, 200), fr);

export type AboutInput = {
  /** Steam's short description, and its long one (plain text, one paragraph per line) */ steam?: unknown; steamLong?: unknown;
  /** the language Steam answered its texts in, when known ('en' for a French console: Steam had no French text) */ steamLang?: 'fr' | 'en' | '';
  /** the sources' texts, in their order: a text, or a text with its language */ sources?: readonly (string | { text?: unknown; lang?: string } | null | undefined)[];
  title?: unknown; max?: number;
};
/** The rule's description, as every door shows it: Steam's short text, else its long one, else the first source's text in the
 *  reader's language — never a text in another language, badly written, or that announces a platform; its sentences in
 *  capitals left out, its typography the reader's. '' for none. */
export function aboutShown(o: AboutInput, fr: boolean): string {
  const want = fr ? 'fr' : 'en', other = fr ? 'en' : 'fr';
  const max = o.max ?? 600;
  const cands: { text: string; lang?: string; steam: boolean }[] = [];
  for (const s of [o.steam, o.steamLong]) if (typeof s === 'string' && s.trim()) cands.push({ text: s, lang: o.steamLang || undefined, steam: true });
  for (const s of o.sources || []) {
    const text = typeof s === 'string' ? s : s && typeof s.text === 'string' ? s.text : '';
    if (text.trim()) cands.push({ text, lang: typeof s === 'object' && s ? s.lang : undefined, steam: false });
  }
  for (const c of cands) {
    if (c.lang && c.lang !== want) continue;
    // a text badly written is read as its source wrote it (its tags taken out without a space)
    if (badlyWritten(c.text.replace(/\[\/?[a-z0-9*]{1,16}(?:[ =][^\]]{0,2000})?\]|<[^<>]{0,400}>/gi, ''))) continue;
    const kept = aboutText(c.text, max);
    if (!kept || announces(kept)) continue;
    // Steam's text in another language (its English one for a French console) is no description; a source's text says its
    // language, or is in the reader's (English when it does not say)
    const lang = textLanguage(kept);
    if (lang === other || (!c.steam && !c.lang && lang !== want && !(lang === '' && !fr))) continue;
    const out = steamTypo(kept, fr, clean(o.title, 200));
    if (out.trim()) return out;
  }
  return '';
}
