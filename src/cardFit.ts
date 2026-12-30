// The fallback card of the home's « Découvrir » row: a game of a source without any picture. Its box is a landscape
// capsule of the row. The console's name stands on ONE line at the top: its full name when it fits the card's width, its
// short name otherwise (« NES »). The title stands at the foot, on the lines left, broken between words. A word is never
// cut between two letters:
// - a single word wider than a line breaks at a syllable, with its hyphen (wordFit.ts);
// - a title longer than its lines ends on a whole word and « … » (the row's caption says it whole for the tile in focus);
// - when no whole word fits that way, the card's text is set smaller, down to its floor (16 px, the console's rules);
// - at the floor, a title that still cannot stand whole words is left out: the caption says it.
// The row is tall enough for the console's line and two lines of title at 16 px times « Taille du texte » (layout.ts,
// cardNeed). Words are measured in the page's own font (canvas measureText), never guessed from a count of letters.
// Nothing here imports Steam, Decky or React: this file also runs as it is under Node.

import { CARD_PAD_INLINE, CARD_PAD_BLOCK, cardLine } from './layout';
import { breaks } from './wordFit';
export { CARD_LINE, CARD_PAD_BLOCK, CARD_PAD_INLINE, cardLine, cardNeed } from './layout';

/** The width of `text` set at `font` px (the card's family, weight and letter spacing). A measure that ignores `font`
 *  measures every size alike. */
export type Measure = (text: string, font: number) => number;
export type CardFit = { tag: string; lines: string[]; font: number; line: number };

const ELLIPSIS = '…';
/** The smallest text of a card: the charter's floor for a full-screen page. */
export const CARD_FLOOR = 16;

const wordsOf = (text: string) => String(text || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);

/** Every word of `words` on `max` lines of `width` at most, broken between words; a word alone wider than a line breaks
 *  at a syllable with its hyphen. null when they do not all fit, or when a word would have to be cut between two letters.
 *  `ending`: the last word carries « … », and is never broken when the word itself fits on a line (« Cap-/tain… »). */
function lay(words: string[], width: number, max: number, measure: (t: string) => number, ending = false): string[] | null {
  const rest = words.slice(), lines: string[] = [];
  let cur = '';
  while (rest.length) {
    const w = rest[0];
    const next = cur ? `${cur} ${w}` : w;
    if (measure(next) <= width) { cur = next; rest.shift(); continue; }
    if (cur) { lines.push(cur); cur = ''; if (lines.length === max) return null; continue; }
    if (ending && rest.length === 1 && measure(w.slice(0, -ELLIPSIS.length)) <= width) return null;
    const at = breaks(w).filter((i) => measure(w.slice(0, i) + '-') <= width);
    if (!at.length) return null;
    const i = at[at.length - 1];
    lines.push(w.slice(0, i) + '-');
    rest[0] = w.slice(i);
  }
  if (cur) lines.push(cur);
  return lines.length <= max ? lines : null;
}

/** `text` on `max` lines of `width` at most, broken between words. When it does not all fit, the last line ends with a
 *  whole word and « … », as many words as fit. A word alone wider than a line breaks at a syllable, with its hyphen.
 *  null when not even the first word fits that way: the caller sets the text smaller. */
export function wrapWhole(text: string, width: number, max: number, measure: (t: string) => number): string[] | null {
  const words = wordsOf(text);
  if (!words.length || max < 1) return [];
  const all = lay(words, width, max, measure);
  if (all) return all;
  for (let n = words.length - 1; n >= 1; n--) {
    const r = lay([...words.slice(0, n - 1), words[n - 1] + ELLIPSIS], width, max, measure, true);
    if (r) return r;
  }
  return null;
}

/** One line of `text` at most `width` wide: the text itself when it fits, else its first whole words and « … »; null when
 *  not even its first word fits that way (the box's own ellipsis is then the last resort). */
export function lineWhole(text: string, width: number, measure: (t: string) => number): string | null {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  if (!t || measure(t) <= width) return t;
  return wrapWhole(t, width, 1, measure)?.[0] ?? null;
}

/** wrapWhole, with nothing when the words cannot stand whole (never a word cut between two letters). */
export function wrap(text: string, width: number, max: number, measure: (t: string) => number): string[] {
  return wrapWhole(text, width, max, measure) || [];
}

/** What a card of `w` × `h` shows: the console's line (`tag`, else `short`), the title's lines, and the size of both.
 *  The size is `font`; smaller, down to `floor`, only while the title cannot stand on whole words. */
export function cardFit(o: { w: number; h: number; font: number; floor?: number; tag: string; short?: string; title: string; measure: Measure }): CardFit {
  const floor = Math.min(o.font, o.floor ?? CARD_FLOOR);
  const inner = Math.max(1, o.w - 2 * CARD_PAD_INLINE);
  const full = String(o.tag || '').trim(), short = String(o.short || '').trim();
  const at = (font: number) => {
    const m = (t: string) => o.measure(t, font), line = cardLine(font);
    const tag = !full ? '' : m(full) <= inner ? full : short && m(short) <= inner ? short : (wrap(short || full, inner, 1, m)[0] || '');
    const room = o.h - 2 * CARD_PAD_BLOCK - (tag ? line : 0);
    const n = Math.max(1, Math.floor(room / line));
    return { tag, lines: wrapWhole(o.title, inner, n, m), font, line };
  };
  for (let f = o.font; f > floor; f--) {
    const r = at(f);
    if (r.lines) return { ...r, lines: r.lines };
  }
  const last = at(floor);
  return { ...last, lines: last.lines || [] };
}

/** A measure of words in the page's `family`, bold (the card's weight), with the page's letter spacing, at the size it is
 *  asked (`font` when none); 0.6 em a letter without a canvas. */
export function measurer(doc: Document | null | undefined, family: string, font: number, weight = 700, spacing = 0): Measure {
  let ctx: CanvasRenderingContext2D | null = null;
  try { ctx = doc?.createElement('canvas').getContext('2d') || null; } catch { ctx = null; }
  if (!ctx) return (t, f = font) => Math.ceil(t.length * (f * 0.6 + spacing));
  const c = ctx;
  return (t, f = font) => { c.font = `${weight} ${f}px ${family || 'sans-serif'}`; return Math.ceil(c.measureText(t).width + spacing * t.length); };
}
