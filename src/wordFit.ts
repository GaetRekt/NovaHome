// A word is never cut between any two letters. A title whose longest word is wider than its box is first set smaller (down to
// its floor: 16 px times « Taille du texte » on the console's cards), then the words still too wide get soft hyphens (U+00AD)
// at their syllables, so the page breaks them « Tourma-/line » with a hyphen; `overflow-wrap: break-word` stays as the last
// resort only. Steam's browser has no hyphenation dictionary (`hyphens: auto` with lang="fr" changes nothing: 93.75 px
// in both cases), but it honours a soft hyphen (37.5 px, two lines).
// The syllables are the console's one rule, shared with the other plugins (ui/charter.ts, cxSyllableBreaks).
// Nothing here imports Steam, Decky or React: this file also runs as it is under Node.

import { CX_SHY, cxSyllableBreaks } from './ui/charter';

export const SHY = CX_SHY;
/** A measure of `text` set at `font` px (the box's own family, weight and letter spacing). */
export type Measure = (text: string, font: number) => number;
export type Fit = { font: number; text: string };

/** Where `word` may break (a position i: `word.slice(0, i) + '-'` then `word.slice(i)`), from left to right. */
export const breaks = cxSyllableBreaks;

/** `word` with a soft hyphen at each of its breaks, whatever its length: fitWords gives it only to a word already wider
 *  than its box (a short word in a narrow card too), where the kit's cxSoftHyphens leaves words under CX_SHY_FROM letters. */
export function softHyphens(word: string): string {
  const at = breaks(word);
  if (!at.length) return word;
  let out = '', from = 0;
  for (const i of at) { out += word.slice(from, i) + SHY; from = i; }
  return out + word.slice(from);
}

/** What a title shows in a box `width` px wide: its size (`font`, else smaller down to `floor` when its longest word is
 *  wider than the box), and its words, with soft hyphens in those still wider than the box at that size. */
export function fitWords(o: { text: string; width: number; font: number; floor: number; measure: Measure }): Fit {
  const text = String(o.text || ''), font = o.font, floor = Math.min(o.floor, font);
  const words = text.split(/\s+/).filter(Boolean);
  if (!words.length || !(o.width > 0)) return { font, text };
  const widest = (f: number) => Math.max(...words.map((w) => o.measure(w, f)));
  const was = widest(font);
  if (was <= o.width) return { font, text };
  let f = Math.max(floor, Math.floor(font * o.width / was));
  while (f > floor && widest(f) > o.width) f--;
  if (widest(f) <= o.width) return { font: f, text };
  // a word that has its own hyphen breaks there (« Thousand-/Year »): only a part still too wide breaks at a syllable
  return { font: f, text: text.replace(/[^\s-]+-*|-+/g, (w) => (o.measure(w, f) > o.width ? softHyphens(w) : w)) };
}
