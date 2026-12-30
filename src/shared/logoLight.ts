// Whether a logo is read on a dark page: the same file in NovaHome and GameDeck, byte for byte. A logo drawn for a light page (the
// dark blue « COUNTER STRIKE » beside its white « 2 », the grey « PORTAL » beside its ring) loses its name there: the title is written
// instead, in the text's colour. An average hides it, a bright part making up for the rest; an outline or a shadow is dark too and
// takes nothing from the letters. So the picture is read by small blocks: one is LIT when something in it stands out of the page
// (3 : 1, WCAG's for a graphic); the name is lost when most of the blocks that hold something are not.
// Nothing here imports Steam, Decky or React: this file also runs as it is under Node.

/** The sample a logo is read on (drawn over the whole canvas), and the side of a block. */
export const LOGO_SAMPLE = { w: 64, h: 36, block: 4 } as const;
/** From this share of blocks that nothing lights, the title is written instead (Portal 0.62, Counter-Strike 2 0.67; Final Fantasy VII
 *  Rebirth, its letters thin on a dark drawing, 0.51). */
export const LOGO_LOST = 0.55;

const lin = (c: number) => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const light = (r: number, g: number, b: number) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
/** The share (0 to 1) of a logo's blocks that nothing lights on the page's colour `ink`; `px`: RGBA bytes, `w` × `h`. 0 when nothing is drawn. */
export function logoUnlit(px: ArrayLike<number>, w: number, h: number, ink: readonly [number, number, number], block: number = LOGO_SAMPLE.block): number {
  const page = light(ink[0], ink[1], ink[2]);
  let held = 0, lit = 0;
  for (let by = 0; by < h; by += block) for (let bx = 0; bx < w; bx += block) {
    let cover = 0, best = 0, n = 0;
    for (let y = by; y < Math.min(h, by + block); y++) for (let x = bx; x < Math.min(w, bx + block); x++) {
      const i = (y * w + x) * 4, a = px[i + 3] / 255;
      n++; cover += a;
      if (a > 0.1) best = Math.max(best, light(px[i] * a + ink[0] * (1 - a), px[i + 1] * a + ink[1] * (1 - a), px[i + 2] * a + ink[2] * (1 - a)));
    }
    if (cover < n * 0.2) continue;
    held++;
    if ((Math.max(best, page) + 0.05) / (Math.min(best, page) + 0.05) >= 3 && best > page) lit++;
  }
  return held ? 1 - lit / held : 0;
}
