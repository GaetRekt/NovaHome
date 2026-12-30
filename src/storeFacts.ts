// What Découvrir knows of a game, gathered once: Steam's store facts (the tile's Steam id: steamstore.py, in batches) first,
// then what each source of the game tells of it (`details()` of nova.stores revision 4: the Catalogue's index, ROMDeck's
// sheets), each field from the first that knows it. So the scene of a game of the Catalogue without a Steam id says its
// genres, its year, its studio and the critics' mark as a Steam game says them, and the sheet reads the same facts.
// A text (description, genres) only in the language of Steam; Steam's date of release when it gives one (its ORIGINAL date
// when it knows it), else the earliest a source tells; a game on Steam says its store's genres only (the common rule of facts:
// shared/storeText.ts); a players' mark (Steam, 10 reviews at least) before the critics' (3 at least).
// Pure: nothing here imports Steam, Decky or React — Node runs it as it is.
import type { Details as SourceDetails } from './ui/novaStores';
import type { Details } from './storeDetails';

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
const day = (s: unknown) => (typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '');
const yearOf = (r: Details['released'] | undefined) => num(r?.year) || (day(r?.date) ? Number(day(r?.date).slice(0, 4)) : undefined);
const playersMark = (r: Details['rating'] | undefined) => !!r && r.kind === 'players' && (num(r.count) || 0) >= 10;
const pressMark = (r: Details['rating'] | undefined) => !!r && r.kind === 'press' && (r.count === undefined || (num(r.count) || 0) >= 3);

/** A source's facts, with its English text when it says apart that it has no French one (`about_en`: the contract's own reading, novaStores.ts,
 *  drops a field it does not know). `raw`: what the source answered. */
export type Told = SourceDetails & { about_en?: string };
export function withEnglish(facts: SourceDetails[], raw: unknown): Told[] {
  const list: any[] = Array.isArray(raw) ? raw : [];
  return facts.map((d) => {
    const en = d.lang === 'fr' && !d.about ? list.find((x) => x && String(x.id) === d.id && x.lang === 'fr')?.about_en : undefined;
    return typeof en === 'string' && en.trim() ? { ...d, about_en: en.replace(/\s+/g, ' ').trim().slice(0, 600) } : d;
  });
}

/** The facts of a game: Steam's (`steam`, may be undefined), completed by its sources' (`told`, in the order of its offers).
 *  undefined when nobody told anything. */
export function factsOf(steam: Details | undefined, told: readonly (SourceDetails | undefined | null)[], fr: boolean): Details | undefined {
  const want = fr ? 'fr' : 'en';
  const src = told.filter((d): d is SourceDetails => !!d && typeof d === 'object');
  // Steam's own texts only in the language asked (its answer may be of another language)
  const base: Details | undefined = steam ? (!steam.lang || steam.lang === want ? { ...steam } : { ...steam, about: undefined, genres: undefined }) : undefined;
  if (!src.length) return base;
  const out: Details = { ...(base || {}), lang: want };
  const first = <K extends keyof SourceDetails>(k: K) => src.map((d) => d[k]).find((v) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length));
  const mine = src.filter((d) => d.lang === want);
  if (!out.about) { const a = mine.map((d) => d.about).find((x) => typeof x === 'string' && x.trim()); if (a) out.about = a; }
  // a game on Steam says its store's genres only (shared/storeText.ts): a source's never stand in for them
  if (!out.genres?.length && !out.onSteam) { const g = mine.map((d) => d.genres).find((x) => Array.isArray(x) && x.length); if (g) out.genres = [...g]; }
  // Steam's date of release when it gives one (the common rule of facts), else the earliest among those the sources told;
  // Steam's « soon » only alone
  const dated = (r: Details["released"] | undefined): r is NonNullable<Details["released"]> => !!r && !r.soon && !!(day(r.date) || yearOf(r));
  const dates = dated(base?.released) ? [base!.released!] : src.map((d) => d.released).filter(dated);
  if (dates.length) {
    const best = dates.reduce((a, b) => {
      const ka = day(a.date) || `${yearOf(a)}-99-99`, kb = day(b.date) || `${yearOf(b)}-99-99`;
      return kb < ka ? b : a;
    });
    const was = base?.released;
    out.released = { ...(day(best.date) ? { date: day(best.date) } : {}), ...(yearOf(best) ? { year: yearOf(best) } : {}),
      // the day it came to Steam, when the original is older
      ...(best === was && was?.original ? { original: true as const } : {}),
      ...(was?.steam ? { steam: was.steam } : was && best !== was && day(was.date) && day(was.date) !== day(best.date) ? { steam: day(was.date) } : {}) };
  }
  if (!out.publisher) { const v = first('publisher'); if (v) out.publisher = v as string; }
  if (!out.developer) { const v = first('developer'); if (v) out.developer = v as string; }
  if (!playersMark(out.rating)) { const r = src.map((d) => d.rating).find((x) => playersMark(x) || pressMark(x)); if (r) out.rating = { ...r }; }
  if (!out.players) { const v = first('players'); if (v) out.players = { ...(v as NonNullable<Details['players']>) }; }
  if (!out.modes?.length) { const v = first('modes'); if (v) out.modes = [...(v as string[])]; }
  if (!out.pad) { const v = first('pad'); if (v) out.pad = v as Details['pad']; }
  if (!out.age) { const v = first('age'); if (v) out.age = { ...(v as NonNullable<Details['age']>) }; }
  if (!out.logo) { const v = first('logo'); if (v) out.logo = v as string; }
  const runs = { ...(out.runs || {}) };
  if (!runs.console) { const c = src.map((d) => d.runs?.console).find(Boolean); if (c) runs.console = c; }
  if (Object.keys(runs).length) out.runs = runs;
  const shots = [...new Set([...(out.shots || []), ...src.flatMap((d) => d.shots || [])])].slice(0, 4);
  if (shots.length) out.shots = shots;
  return out;
}

/** The ids a shelf drawn asks its sources' facts for: its first `most` tiles: those without a Steam id (Steam's facts
 *  answer for the others) and every offer of the Catalogue (the size said under its cover), each offer of a source that has `details`, grouped by source — never the library's nor Steam's. */
export function sourceAsks<T extends { steam?: number; offers: { item: { source: string; id: string } }[] }>(tiles: readonly T[], has: (source: string) => boolean, most = 24): Map<string, { source: string; id: string }[]> {
  const out = new Map<string, { source: string; id: string }[]>();
  for (const t of tiles.slice(0, most)) {
    for (const o of t.offers) {
      const s = o.item.source;
      if (s === 'steam' || s === 'library' || !has(s) || (t.steam && s !== 'gamedeck')) continue;
      const l = out.get(s) || [];
      if (!l.some((x) => x.id === o.item.id)) l.push(o.item);
      out.set(s, l);
    }
  }
  return out;
}
