// What Découvrir's scene says of the game in focus — real facts, each from a source that knows it, in the language of Steam,
// or nothing. `lines()` is pure: it takes the tile (storeMerge.ts), what a source told of it (`Details`: Steam's store for
// a game with a Steam app id, read by NovaHome's backend in batches; a source's own `details()` later), what Steam keeps of a
// game owned (`Local`: time played, achievements, controller, read in memory by gameinfo.ts), and gives the name, one line of
// facts in pieces and the description: a field missing is never drawn — never « undefined », « NaN », « null », nor « 0 h de
// jeu ». A text in another language than Steam's is left out. A promotion over is no promotion. Prices are written by Intl from
// the cents and the ISO currency (never Steam's own string). The offers, their prices and their sizes: storeOffers.ts.
// Nothing here imports Steam, Decky or React: this file also runs as it is under Node.
// the store's rule of facts and texts: one module, the same file in GameDeck's Catalogue
import { aboutShown, genresByRule, nameTypo, pressWords, releaseOf, reviewScore, reviewsShort, scrub } from './shared/storeText';
import { cxFrenchSpaces } from './ui/charter';
import { type Merged, family, workOf, yearNamed } from './storeMerge';
import type { StoreItem } from './ui/novaStores';

export type Price = { final: number; initial?: number; currency: string; pct?: number; ends?: number; free?: true };
export type Details = {
  id?: string; lang?: 'fr' | 'en';
  about?: string; /** its English text, when Steam has no French one (French console) */ about_en?: string; genres?: string[];
  /** the name Steam gives it: an old game sold again names its year there (« Resident Evil 2 (1998) ») */ name?: string;
  /** `steam`: the day it came to Steam, when later than its original release (0.35.0); `original`: `date` is the original
   *  release, as Steam knows it — else only the day it came to Steam */
  released?: { date?: string; year?: number; soon?: true; steam?: string; original?: true };
  publisher?: string; developer?: string;
  price?: Price;
  rating?: { kind: 'players' | 'press'; pct: number; count?: number; score?: number };
  runs?: { linux?: true; proton?: true; console?: string };
  players?: { min: number; max: number };
  deck?: 1 | 2 | 3;
  /** its cover on Steam when it is not at the fixed address */ cover?: string;
  logo?: string; shots?: string[]; video?: string;
  /** 0.35.0: Steam's categories (modes, controller) and age rating, as the contract's revision 4 says them */
  modes?: string[]; pad?: 'full' | 'partial'; age?: { board: 'pegi' | 'esrb' | 'usk' | 'cero'; value: string };
  /** 0.41.0: every developer and publisher Steam names, in its order */ developers?: string[]; publishers?: string[];
  /** 0.41.0: the game is on Steam (its genres are its store's: shared/storeText.ts), and what its store page said once asked */
  onSteam?: true; store?: { genres?: string[]; press?: number };
};
/** What Steam keeps in memory of a game owned (gameinfo.ts). */
export type Local = { /** « 6 h jouées, environ 12 h pour finir », its length known (hltb.ts) */ sofar?: string; minutes?: number; unlocked?: number; total?: number; deck?: 1 | 2 | 3 };
export type Seg = { text: string; tone?: 'accent' | 'strike' };
/** What a scene says of a game under its name: one or two lines of facts, already in pieces (« Avis très positifs (92 %) », « RPG »,
 *  « 2023 »: a line too long loses a whole piece, never a letter), then its description. */
export type StageLines = { title: string; facts: string[][]; about?: string };
export type LineOptions = { /** its year as its tiles say it (makeYearBook) */ year?: number; prices?: boolean; now?: number; locale?: string; why?: string };

const MONTHS = { fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
const SEP = ' · ';
const text = (v: unknown, max = 400): string => (typeof v === 'string' ? v.replace(/[ \t\r\n\f\v]+/g, ' ').trim().slice(0, max) : '');
export { scrub };
const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
const fx = (s: string, fr: boolean) => (fr ? cxFrenchSpaces(s) : s);
/** Pieces joined by « · », the empty ones left out ('' for none). */
export const join = (parts: unknown[]) => parts.map((p) => text(p)).filter((p) => !!p && !/^(undefined|null|nan)$/i.test(p)).join(SEP);

/** A price in the reader's money words: « 34,99 € », « €34.99 », « ¥1,980 » (no decimals where the currency has none). */
export function money(cents: number, currency: string, fr: boolean, locale?: string): string {
  if (!Number.isFinite(cents) || cents < 0 || !/^[A-Z]{3}$/.test(String(currency || ''))) return '';
  try { return new Intl.NumberFormat(locale || (fr ? 'fr-FR' : 'en-US'), { style: 'currency', currency }).format(cents / 100); } catch { return ''; }
}
/** « −50 % » (French: a narrow no-break space) / « −50% », with the true minus sign. */
export const off = (pct: number, fr: boolean) => (fr ? `−${Math.round(pct)}\u202f%` : `−${Math.round(pct)}%`);
/** « 2 janvier » / « January 2 », the year only when it is not the current one; '' for a date that cannot be read. */
export function dayWords(when: Date | number, fr: boolean, now: number = Date.now()): string {
  const d = typeof when === 'number' ? new Date(when) : when;
  if (!(d instanceof Date) || !Number.isFinite(d.getTime())) return '';
  const y = d.getFullYear(), year = y !== new Date(now).getFullYear() ? ` ${y}` : '';
  return fr ? `${d.getDate() === 1 ? '1er' : d.getDate()} ${MONTHS.fr[d.getMonth()]}${year}` : `${MONTHS.en[d.getMonth()]} ${d.getDate()}${year ? `,${year}` : ''}`;
}
const SHORT = { fr: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] };
/** The same day, short enough for a tile's pill: « 23 févr. 2027 » / « Feb 23, 2027 ». */
export function dayShort(d: Date | null, fr: boolean, now: number = Date.now()): string {
  if (!d) return '';
  const y = d.getFullYear(), year = y !== new Date(now).getFullYear();
  return fr ? `${d.getDate() === 1 ? '1er' : d.getDate()} ${SHORT.fr[d.getMonth()]}${year ? ` ${y}` : ''}` : `${SHORT.en[d.getMonth()]} ${d.getDate()}${year ? `, ${y}` : ''}`;
}
export const isoDay = (s: unknown): Date | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text(s));
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isFinite(d.getTime()) && d.getMonth() === Number(m[2]) - 1 ? d : null;
};

/** A promotion still on: a discount, and its end (unix seconds) not passed — an end gone by is no promotion. */
export const promoOn = (p: Price | undefined, now = Date.now()) => !!p && (num(p.pct) || 0) > 0 && (num(p.ends) === undefined || (p.ends as number) * 1000 > now);

/** Steam's score of a share of positive reviews (its own thresholds: shared/storeText.ts). */
export const scoreOf = reviewScore;
/** « Avis très positifs (92 %) » (the rule's label, ten reviews at least); « Presse 85/100 » — 3 critics at least. */
export function ratingWords(r: Details['rating'], fr: boolean): string {
  if (!r) return '';
  const pct = num(r.pct), count = num(r.count);
  if (pct === undefined || pct < 0 || pct > 100) return '';
  if (r.kind === 'press') return count === undefined || count >= 3 ? pressWords(Math.round(pct), fr) : '';
  return reviewsShort(r, fr);
}
/** « 42 h de jeu » / « 45 min de jeu »; '' when never played (never « 0 h »). */
export function hoursWords(minutes: unknown, fr: boolean): string {
  const m = num(minutes);
  if (!m || m < 1) return '';
  if (m < 60) return fr ? `${Math.floor(m)} min de jeu` : `${Math.floor(m)} ${Math.floor(m) === 1 ? 'minute' : 'minutes'} played`;
  const h = Math.floor(m / 60);
  // English in words, as a player says it (« 5 hours played », never the French « 5 h » under English words)
  return fr ? `${h} h de jeu` : `${h} ${h === 1 ? 'hour' : 'hours'} played`;
}
/** « 42 h » / « 45 min », the same figure where the line has no room for more; '' when never played. */
export function hoursShort(minutes: unknown, fr: boolean): string {
  const m = num(minutes);
  return !m || m < 1 ? '' : m < 60 ? `${Math.floor(m)} min` : fr ? `${Math.floor(m / 60)} h` : `${Math.floor(m / 60)}h`;
}
/** « 31 succès sur 50 » / « 31 of 50 achievements ». */
export function trophyWords(unlocked: unknown, total: unknown, fr: boolean): string {
  const t = num(total), u = num(unlocked);
  if (!t || t < 1 || u === undefined || u < 0) return '';
  const n = Math.min(Math.floor(u), Math.floor(t));
  return fr ? `${n} succès sur ${Math.floor(t)}` : `${n} of ${Math.floor(t)} achievements`;
}
/** Pieces joined while the line stays short enough for one line of the scene (`room` characters); a piece that would make it
 *  too long is left out, never cut. */
export function fitLine(parts: string[], room = 76): string {
  const out: string[] = [];
  for (const p of parts) { if (!p) continue; if (join([...out, p]).length <= room || !out.length) out.push(p); }
  return join(out);
}

// one word per genre: Steam's store and the table of the other sources' genres (shared/storeText.ts) name some of them twice
// (« RPG » beside « Jeu de rôle » on one shelf) — Steam's word stays when most games say it, else the table's
const ONE_WORD: Record<string, string> = { 'jeu de rôle': 'RPG', 'role-playing': 'RPG', 'course automobile': 'Course', 'plateforme': 'Plateformes', 'plates-formes': 'Plateformes', 'sports': 'Sport',
  'hack and slash / beat’em up': 'Beat them all', "hack and slash / beat'em up": 'Beat them all' };
/** A game's genres as every place says them: the store's rule (three at most), one word per genre. */
export const genresSaid = (onSteam: boolean, steam: unknown, sources: unknown, fr: boolean): string[] =>
  // « Free-to-play » is a price, said by the offer, never a kind of game
  [...new Set(genresByRule(onSteam, steam, sources, fr, 3).filter((g) => !/^free[- ]to[- ]play$/i.test(g)).map((g) => (!fr && /^sports$/i.test(g) ? g : ONE_WORD[g.toLowerCase()] || g)))];

/** A game's year by the rule, the same under a cover, in the scene and on the sheet: Steam's original date, a title's own year (« Resident Evil 4 (2005) »), a source's; undefined for a
 *  game to come or a year nobody tells. */
export function yearOf(t: Merged, d: Details | undefined, first = firstYear(t, d)): number | undefined {
  const when = releaseOf(releaseAsk(t, d, undefined, first));
  return when.soon ? undefined : when.year;
}
/** What the rule of dates (shared/storeText.ts) is asked of a tile's game: Steam's dates when it sells the game, its sources'
 *  otherwise, and the year of its first release beside its name — so that an old game sold again says that year, and Steam's
 *  day as « Sur Steam ». */
export function releaseAsk(t: Merged, d: Details | undefined, source?: string, first = firstYear(t, d)): Parameters<typeof releaseOf>[0] {
  const rel = d?.released, onSteam = !!(d?.onSteam || rel?.steam);
  return { ...(onSteam ? { original: rel?.date, steam: rel?.steam, source } : { source: source || rel?.date }), soon: !!rel?.soon,
    title: first ? `${shownName(t, d).replace(/\s*\(\d{4}\)\s*$/, '')} (${first})` : t.title, sourceYear: num(rel?.year) ?? num(t.year) };
}
/** A game's name as every door says it, whatever words were searched: Steam's own when it sells the game (« Resident Evil 2
 *  (1998) » where the Catalogue's line says « Resident Evil 2 », as the Catalogue's own tiles do), else its title — with the year
 *  another of its sources' titles names. */
export function shownName(t: Merged, d: Pick<Details, 'name'> | undefined): string {
  const name = (d?.name && family(t.platform) === 'pc' && !t.form && d.name.trim()) || t.title;
  const y = yearNamed(name) ?? nameYear(t);
  return y && !yearNamed(name) ? `${name} (${y})` : name;
}
const nameYear = (t: Merged): number | undefined => yearNamed(t.title) ?? t.offers.map((o) => yearNamed(o.item.title)).find((y) => !!y);
/** The year of a game's FIRST release, or undefined when nobody is sure of it — what may stand beside its name to tell it from
 *  another of the same name: the year its name carries; Steam's original date; else the year its sources know (the Catalogue's
 *  identity, a console's list), when they agree within one year and Steam did not sell it before (an early access: nobody says
 *  which year it is). Never the day a shop put it on sale (Steam's, Epic's): an old game sold again would take the year of that
 *  sale. */
export function firstYear(t: Merged, d: Details | undefined): number | undefined {
  const named = yearNamed(shownName(t, d));
  if (named) return named;
  const rel = d?.released, day = num(rel?.year) ?? isoDay(rel?.date)?.getFullYear();
  if (rel?.soon) return undefined;
  if (rel?.original && day) return day;
  const items = t.offers.map((o) => o.item).filter((i) => i.source !== 'steam' && i.source !== 'skullkey' && i.source !== 'library');
  const told = items.map((i) => i.year).filter((y): y is number => !!y);
  // (the date a source's facts give may be one of its versions': it can only contradict)
  const every = [...told, ...(told.length && !d?.onSteam && day ? [day] : [])];
  if (!told.length || Math.max(...every) - Math.min(...every) > 1) return undefined;
  return d?.onSteam && day && told[0] > day + 1 ? undefined : told[0];
}
/** One year a game, whatever the tile that shows it: a shelf of Steam's holds its offer alone (« 2014 », the day an old game came there), the
 *  page of a genre the Catalogue's too, which knows its first release (« 2005 »). The first sure year told of a game is kept for all its tiles while
 *  Steam runs (Steam's original date before a source's), a tile that said another one is told. Known by its Steam number, else by its console and
 *  its number in the base of games. */
export function makeYearBook(told: () => void = () => undefined, most = 3000) {
  const sure = new Map<string, { y: number; rank: number }>(), guessed = new Map<string, number>();
  let n = 0;
  const keys = (t: Merged): string[] => ((t.consoles?.length || 0) > 1 ? [] : family(t.platform) === 'pc' && t.steam ? [`steam:${t.steam}`] : (t.igdb || []).map((x) => `${family(t.platform)}:${x}`));
  return {
    /** The year of its first release: `own`, what this tile's offers and facts tell for sure. */
    sure(t: Merged, own: number | undefined, d?: Details): number | undefined {
      if (yearNamed(shownName(t, d))) return own;   // its own name says it
      const of = keys(t), was = of.map((k) => sure.get(k)).filter((x): x is { y: number; rank: number } => !!x).sort((a, b) => b.rank - a.rank)[0], rank = d?.released?.original ? 2 : 1;
      if (own === undefined || (was && was.rank >= rank)) return was?.y ?? own;
      let other = !!was && was.y !== own;
      for (const k of of) { sure.set(k, { y: own, rank }); const g = guessed.get(k); if (g !== undefined && g !== own) other = true; guessed.delete(k); }
      while (sure.size > most) sure.delete(sure.keys().next().value as string);
      if (other) { n++; told(); }
      return own;
    },
    /** What is said until a sure one is known. */
    guess(t: Merged, year: number | undefined): number | undefined {
      if (year !== undefined) for (const k of keys(t)) guessed.set(k, year);
      while (guessed.size > most) guessed.delete(guessed.keys().next().value as string);
      return year;
    },
    /** How many times a year said was put right: what is drawn is drawn again. */
    version: () => n,
  };
}

/** The console a console game was FIRST released on, as far as the lines known tell it: that of the oldest line of its work (one IGDB
 *  number); '' when nobody can say — it bears no date and a game of its name is dated on another console (Super Mario Galaxy, a
 *  Switch file without a date beside the Wii's of 2007); undefined: its own. */
export function bornOn(t: Merged, lines: readonly StoreItem[]): string | undefined {
  const own = family(t.platform);
  if (own === 'pc') return undefined;
  const all = [...t.offers.map((o) => o.item), ...(t.linked || []).flatMap((l) => l.offers).map((o) => o.item), ...lines].filter((i) => family(i.platform) !== 'pc' && !!i.year);
  const mine = all.filter((i) => !!i.keys?.igdb && !!t.igdb?.includes(i.keys.igdb)), old = Math.min(...mine.map((i) => i.year!), t.year ?? Infinity);
  if (Number.isFinite(old)) return t.year === old || mine.some((i) => i.year === old && family(i.platform) === own) ? undefined : family(mine.find((i) => i.year === old)!.platform);
  return all.some((i) => family(i.platform) !== own && workOf(i.title) === workOf(t.title)) ? '' : undefined;
}
/** The scene's words of a tile: its name, then one line — why it is proposed tonight, the time played, the reviews, the genres, the
 *  year —, then its description. */
export function lines(t: Merged, d: Details | undefined, local: Local | undefined, fr: boolean, o: LineOptions = {}): StageLines {
  const want = fr ? 'fr' : 'en';
  const det = d && (!d.lang || d.lang === want) ? d : d ? { ...d, about: undefined, genres: undefined } : undefined;
  // the store's rule of facts (shared/storeText.ts): a game on Steam says its store's genres (none until they came), else its sources'
  const genres = genresSaid(!!det?.onSteam, det?.store?.genres, det?.genres?.length ? det.genres : t.offers.flatMap((x) => x.item.genres || []), fr);
  const year = String((det?.released?.soon ? undefined : o.year) || yearOf(t, det) || '');
  // « Ce soir »'s reason says the time played already (« Laissé en route après 5 h »): never twice
  const mine = o.why ? [text(o.why)] : [local?.sofar || hoursWords(local?.minutes, fr), trophyWords(local?.unlocked, local?.total, fr)];
  const reviews = det?.rating?.kind === 'players' ? reviewsShort(det.rating, fr) : ratingWords(det?.rating, fr);
  const facts = [...mine, reviews, ...genres.slice(0, 2), year].map((x) => fx(x || '', fr)).filter(Boolean);
  const about = det?.about ? aboutShown({ steam: det.about, steamLang: d?.lang, title: t.title }, fr) : '';
  return { title: nameTypo(text(shownName(t, d), 160), fr), facts: facts.length ? [facts] : [], ...(about ? { about } : {}) };
}

// ---- the facts asked in batches (0.34.0) ------------------------------------------------------------------------------------

/** What a batch of ids answers: each id's facts, or null when the call failed. `partial(items)`: a part of it failed — the ids
 *  left out were not answered (asked again soon), not unknown. */
export type AskDetails = (ids: string[]) => Promise<Record<string, Details> | null | undefined>;
const PARTIAL = Symbol('partial');
export const partial = (items: Record<string, Details>): Record<string, Details> => ({ ...items, [PARTIAL]: true });
/** How long after a call that failed its ids are asked again, by the cache itself; past the last one, at the next `want`. */
export const DETAILS_AGAIN = [15_000, 60_000, 300_000] as const;
export type DetailsCache = {
  /** Ids to know: grouped `wait` ms, then asked `batch` at a time; an id known, being asked, or unknown to Steam less than
   *  `retry` ago is not asked again; one whose call failed is, by itself (DETAILS_AGAIN). Never called by a press: by a shelf drawn (discoverTiles.tsx). */
  want(ids: Iterable<string | number | undefined>): void;
  /** What is known of an id (fresh: less than `ttl` old), else undefined. */
  get(id: string | number | undefined): Details | undefined;
  /** Told after each batch answered (its generation still current). */
  listen(f: () => void): () => void;
  /** A new generation (the language or the country changed): what was known is forgotten, a late answer dropped. */
  reset(): void;
  /** What failed may be asked at once (the network is back); `all`: what is known too — still given until its answer comes. */
  renew(all?: boolean): void;
  /** How many answers came, the generation's: a shelf's memo key. */
  version(): number;
  size(): number;
};

export function makeDetailsCache(ask: AskDetails, o: { clock?: () => number; later?: (f: () => void, ms: number) => unknown; most?: number;
  ttl?: number; retry?: number; wait?: number; batch?: number; may?: () => boolean } = {}): DetailsCache {
  const clock = o.clock || (() => Date.now());
  const later = o.later || ((f: () => void, ms: number) => setTimeout(f, ms));
  const most = o.most ?? 600, ttl = o.ttl ?? 6 * 3600e3, retry = o.retry ?? 30 * 60e3, wait = o.wait ?? 50, batch = o.batch ?? 24;
  const kept = new Map<string, { at: number; d: Details; old?: boolean }>();   // its order is the LRU's: the oldest used first
  const failed = new Map<string, number>();   // until when an id is left alone
  const tries = new Map<string, number>();    // the calls failed in a row for an id
  const pending = new Set<string>(), asking = new Set<string>(), cbs = new Set<() => void>();
  let timer = false, gen = 0, answers = 0;
  const idOf = (v: unknown) => { const s = String(v ?? '').trim(); return /^[A-Za-z0-9:_.-]{1,64}$/.test(s) ? s : ''; };
  const fresh = (id: string) => { const k = kept.get(id); return !!k && !k.old && clock() - k.at < ttl; };
  const flush = async () => {
    timer = false;
    if (o.may && !o.may()) { pending.forEach((i) => failed.delete(i)); pending.clear(); return; }   // a game started: nothing asked
    const ids = [...pending]; pending.clear();
    const mine = gen;
    for (let n = 0; n < ids.length; n += batch) {
      const part = ids.slice(n, n + batch);
      part.forEach((i) => asking.add(i));
      let got: Record<string, Details> | null | undefined = null;
      try { got = await ask(part); } catch { got = null; }
      if (mine !== gen) return;   // an answer of an older generation (another language, another country): dropped
      part.forEach((i) => asking.delete(i));
      const now = clock(), down = !got || typeof got !== 'object' || !!(got as any)[PARTIAL];
      const soon = new Map<number, string[]>();
      for (const i of part) {
        const d = got && typeof got === 'object' ? got[i] : undefined;
        if (d && typeof d === 'object') { kept.delete(i); kept.set(i, { at: now, d }); failed.delete(i); tries.delete(i); continue; }
        const n = down ? tries.get(i) || 0 : DETAILS_AGAIN.length;
        const ms = n < DETAILS_AGAIN.length ? DETAILS_AGAIN[n] : retry;
        failed.set(i, now + ms);
        if (down) tries.set(i, n + 1); else tries.delete(i);
        if (n < DETAILS_AGAIN.length) soon.set(ms, [...(soon.get(ms) || []), i]);
      }
      while (failed.size > 4 * most) { const i = failed.keys().next().value as string; failed.delete(i); tries.delete(i); }
      // its own tries again, one timer per batch: dropped with the generation, and while a game runs (flush)
      for (const [ms, ids2] of soon) later(() => { if (mine === gen) api.want(ids2.filter((i) => failed.has(i))); }, ms);
      while (kept.size > most) kept.delete(kept.keys().next().value as string);
      answers++;
      cbs.forEach((f) => { try { f(); } catch { /* a reader's error stays its own */ } });
    }
  };
  const api: DetailsCache = {
    want(ids) {
      for (const v of ids) {
        const id = idOf(v);
        if (!id || fresh(id) || asking.has(id) || pending.has(id)) continue;
        const f = failed.get(id);
        if (f !== undefined && clock() < f) continue;
        pending.add(id);
      }
      if (pending.size && !timer) { timer = true; later(() => { void flush(); }, wait); }
    },
    get(v) {
      const id = idOf(v);
      const k = id ? kept.get(id) : undefined;
      if (!k) return undefined;
      if (clock() - k.at >= ttl) { kept.delete(id); return undefined; }
      kept.delete(id); kept.set(id, k);
      return k.d;
    },
    listen(f) { cbs.add(f); return () => { cbs.delete(f); }; },
    renew(all = false) { failed.clear(); tries.clear(); if (all) for (const k of kept.values()) k.old = true; },
    reset() { gen++; kept.clear(); failed.clear(); tries.clear(); pending.clear(); asking.clear(); answers = 0; },
    version: () => gen * 1e6 + answers,
    size: () => kept.size,
  };
  return api;
}
