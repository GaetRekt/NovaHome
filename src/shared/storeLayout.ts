// The store's one layout: the same file in NovaHome (Discover) and GameDeck (the Catalog), byte for byte.
// Every measure of a store page, of a game's sheet and of the home's lower page, and the one line said under a cover.
// Sizes are CSS px at text size 1; `s` is the console's text size (--cx-text-scale: 1, 1.15, 1.3).
// The rule everything follows: the scene takes what the first shelf leaves. The shelf never gives way.
// Nothing here imports Steam, Decky or React: this file also runs as it is under Node.

export const TOP = 40, LEGEND = 48, RAIL = 264, PAGE = 48;
/** The words of a tile: 12 px under the cover (the ring takes 5), one line of decision, 4 px, two lines of title. */
export const TILE = { ratio: 1.5, gap: 24, under: 12, line: 22, between: 4, title: 44, radius: 12, grow: 1.04, ring: 5 } as const;
export const SHELF = { above: 20, title: 28, toCovers: 18, toNext: 26, air: 8 } as const;
export const LIST = { bar: 56, top: 128, gap: 20, rows: 2, control: 48 } as const;
export const SHEET = { gap: 16, toScene: 16, toShots: 24, toNext: 24, offerPad: 34, offerLines: 74, shotRatio: 9 / 16 } as const;
export const SCENE = { words: 500, wordsNarrow: 470, art: 452, artNarrow: 400, veil: 260, foot: 64, min: 200 } as const;
export const NARROW = 1400;
/** Two sizes made from the kit's own (cxFont): a price beside its place, and a sheet's title. */
export const FONT = { price: 1.18, title: 1.25 } as const;

export const columnsOf = (width: number) => (width >= NARROW ? { shelf: 6, list: 7, home: 7 } : { shelf: 5, list: 6, home: 6 });
const tile = (room: number, n: number, gap: number) => { const w = (room - (n - 1) * gap) / n; return { w, h: w * TILE.ratio }; };
export const wordsHeight = (s = 1) => TILE.under + TILE.line * s + TILE.between + TILE.title * s;

/** A shelf page (a rubric of Discover, the Catalog's Selection): every edge from the top of the window. */
export function shelfPage(width: number, height: number, s = 1, legend: number = LEGEND, top: number = TOP) {
  const n = columnsOf(width).shelf, t = tile(width - RAIL - 2 * PAGE, n, TILE.gap), title = SHELF.title * s;
  const taken = SHELF.above + title + SHELF.toCovers + t.h + wordsHeight(s) + SHELF.toNext + title + SHELF.air;
  const scene = height - top - legend - taken;
  const shelf = top + scene + SHELF.above, covers = shelf + title + SHELF.toCovers, foot = covers + t.h + wordsHeight(s);
  return { columns: n, tile: t, scene, sceneFoot: top + scene, shelf, covers, coversFoot: covers + t.h, foot,
    next: foot + SHELF.toNext, nextFoot: foot + SHELF.toNext + title, limit: height - legend };
}
/** « All games » and every page of results: one bar, two whole rows, no scroll. */
export function listPage(width: number, height: number, s = 1, legend: number = LEGEND) {
  const n = columnsOf(width).list, t = tile(width - RAIL - 2 * PAGE, n, LIST.gap), row = (height - legend - LIST.top) / LIST.rows;
  return { columns: n, size: n * LIST.rows, tile: t, row, foot: LIST.top + row + t.h + wordsHeight(s), limit: height - legend };
}
/** A game's sheet: the scene, four cells (ways to get it, then facts), four captures, the next section's title. */
export function sheetPage(width: number, height: number, s = 1, legend: number = LEGEND, top: number = TOP) {
  const cell = (width - 2 * PAGE - 3 * SHEET.gap) / 4, shot = cell * SHEET.shotRatio, offers = SHEET.offerPad + SHEET.offerLines * s;
  const scene = height - top - legend - SHEET.toScene - offers - SHEET.toShots - shot - SHEET.toNext - SHELF.title * s - SHELF.air;
  const at = top + scene + SHEET.toScene, shots = at + offers + SHEET.toShots, next = shots + shot + SHEET.toNext;
  return { cell, shot, scene, offers: at, offersFoot: at + offers, shots, shotsFoot: shots + shot, next, nextFoot: next + SHELF.title * s, limit: height - legend };
}
/** What the scene still says when it has `room` px: the title and the offers always, the facts, then the description. */
export function sceneLines(room: number, s: number, titleLines: 1 | 2, aboutLines: 0 | 1 | 2): ('facts' | 'about')[] {
  const need = 32 * 1.15 * s * titleLines + 16 + Math.max(52, 50 * s), facts = 8 + 22 * s, about = 8 + 22 * s * aboutLines;
  const out: ('facts' | 'about')[] = [];
  if (need + facts <= room) out.push('facts');
  if (aboutLines && need + facts + about <= room) out.push('about');
  return out;
}

export type Line = { text: string; tone: 'plain' | 'dim' | 'accent'; tag?: string; check?: boolean };
export type Said = { installing?: number; installed?: boolean; update?: boolean; owned?: boolean; soon?: string; percent?: string; price?: string; free?: boolean;
  size?: string; console?: string; year?: string; genre?: string };
/** The one line under a cover, the first that is true. `mixed`: its shelf mixes places (« Catalogue · 127 Go »). Never
 *  « Available »: it teaches nothing. null: nothing sure is known, the line keeps its height empty. */
export function tileLine(t: Said, french: boolean, mixed = false): Line | null {
  const say = (fr: string, en: string) => (french ? fr : en);
  if (t.installing !== undefined) return { text: say(`Installation ${t.installing}\u202f%`, `Installing ${t.installing}%`), tone: 'accent' };
  if (t.update) return { text: say('Mise à jour', 'Update'), tone: 'accent' };
  if (t.installed) return { text: say('Installé', 'Installed'), tone: 'plain', check: true };
  if (t.owned) return { text: say('Possédé', 'Owned'), tone: 'plain', check: true };
  if (t.soon) return { text: t.soon, tone: 'dim' };
  if (t.size) return { text: mixed ? say(`Catalogue · ${t.size}`, `Catalog · ${t.size}`) : t.size, tone: 'dim' };
  if (t.percent && t.price) return { text: t.price, tone: 'plain', tag: t.percent };
  if (t.price) return { text: t.price, tone: 'plain' };
  if (t.free) return { text: say('Gratuit', 'Free to play'), tone: 'plain' };
  if (t.console && mixed) return { text: t.console, tone: 'dim' };
  const last = t.year || t.genre;
  return last ? { text: last, tone: 'dim' } : null;
}
