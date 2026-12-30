// Under a row of covers, « The Legend of Zelda: Link’s… » three times: the two lines of a title are spent on the name of the series
// and what tells the game apart is cut. When several tiles shown together begin with the same series and one of them does not fit,
// each of them says its own part alone (« Link’s Awakening (Game Boy) », « Majora’s Mask »): the cover bears the series, the scene,
// the sheet and a screen reader say the whole name. A name alone of its series is left as it is, and so is a part that says nothing
// by itself (« Remastered », « Definitive Edition », « 2 »).
// Pure: nothing here imports Steam, Decky or React.

/** A title's series and its own part: « The Legend of Zelda », « Link’s Awakening ». The separator: « : », or a dash between spaces. */
export function seriesParts(title: string): [string, string] | undefined {
  const m = /^(.{3,60}?)(?:[\s\u00a0\u202f]*:\s+|\s+[–—-]\s+)(\S.*)$/u.exec(String(title || '').trim());
  return m ? [m[1].trim(), m[2].trim()] : undefined;
}
const EDITION = /^(?:the\s+)?(?:(?:game of the year|goty|definitive|complete|deluxe|ultimate|special|enhanced|anniversary|legendary|premium|gold|standard|director[’']s|\d+(?:st|th)|hd|édition|edition|cut|collection|bundle|remaster(?:ed)?|remake|reloaded|redux|demo|démo|dlc|pack|soundtrack|season|pass|part|episode|épisode|chapter|chapitre|volume|vol\.?|[ivx]+|\d+)[\s.,()-]*)+$/iu;
const alone = (own: string) => /\p{L}{3}/u.test(own) && !EDITION.test(own);
const key = (s: string) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** Whether a text stands on two lines of `width` px, its words never cut. */
export function onTwoLines(text: string, width: number, measure: (t: string) => number): boolean {
  let line = '', lines = 1;
  for (const w of text.split(/ +/).filter(Boolean)) {
    const next = line ? `${line} ${w}` : w;
    if (line && measure(next) > width) { if (++lines > 2) return false; line = w; } else line = next;
  }
  return measure(line) <= width || lines === 1;
}
/** What the tiles of one row or page write under their cover, by key, for those that say their own part alone. `name`: as the tile
 *  would write it (its console or year in brackets with it); `fits`: whether it stands whole. */
export function ownParts(list: readonly { key: string; name: string }[], fits: (name: string) => boolean): Map<string, string> {
  const out = new Map<string, string>(), by = new Map<string, { key: string; name: string; own: string }[]>();
  for (const t of list) {
    const p = seriesParts(t.name);
    if (!p || !alone(p[1])) continue;
    const k = key(p[0]);
    by.set(k, [...(by.get(k) || []), { ...t, own: p[1] }]);
  }
  for (const g of by.values()) if (g.length > 1 && g.some((t) => !fits(t.name))) for (const t of g) out.set(t.key, t.own);
  // never two tiles that read alike
  const read = new Map<string, number>();
  for (const t of list) { const k = key(out.get(t.key) || t.name); read.set(k, (read.get(k) || 0) + 1); }
  for (const t of list) if (out.has(t.key) && read.get(key(out.get(t.key)!))! > 1) out.delete(t.key);
  return out;
}
