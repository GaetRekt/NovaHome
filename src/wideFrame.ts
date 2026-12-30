// The home's backdrop was a portrait cover of 300 × 450 (A Short Hike: the picture a
// plugin wrote as the game's « hero » in Steam's custom images) stretched over the whole screen, twice (the blurred layer and
// the sharp one), its logo blurred and huge. A picture stands in a wide frame (the backdrop, the open card) only when it is
// wide itself: at least 3 : 2 (Steam's hero is 3.1 : 1, its header 2.14 : 1, a 16 : 9 picture 1.78 : 1) and at least 400 px
// wide (Steam's header is 460). A cover (2 : 3), a square or a title screen (4 : 3, 8 : 7) is refused there: the next picture
// is taken, then the frame's own fallback (the cover sharp and whole, the ink and a halo of the game's colour).
// The size of a picture is kept per address once it has loaded: a refused picture is never shown again, not even for a frame.
// (widePicture.ts judges the band at the top of a Découvrir sheet by its width in px; this one judges a frame's shape.)
// Nothing here imports Steam, Decky or React: this file also runs as it is under Node.

import { HERO_MIN_PX, HERO_RATIO } from './widePicture';

export const WIDE_RATIO = 1.5;
export const WIDE_MIN_PX = 400;

const sizes = new Map<string, readonly [number, number]>();

/** Whether a picture of `w` × `h` px may fill a wide frame. */
export const wideShape = (w: number, h: number) => Number.isFinite(w) && Number.isFinite(h) && h > 0 && w >= WIDE_MIN_PX && w / h >= WIDE_RATIO;

/** The natural size of a picture, told when it has loaded. */
export function noteSize(url: string, w: number, h: number) {
  if (!url || !(w > 0) || !(h > 0)) return;
  if (sizes.size > 1500) sizes.clear();
  sizes.set(url, [w, h]);
}

/** true: refused for a wide frame; false: fit for one; undefined: not loaded yet. */
export function knownNarrow(url: string): boolean | undefined {
  const s = sizes.get(url);
  return s ? !wideShape(s[0], s[1]) : undefined;
}

/** Whether a picture is a banner drawn for the top of a page (Steam's hero, 3.1 : 1), as the store's scene asks: true, false, or
 *  undefined while it was never loaded. A 16 : 9 picture of a console game is most often a capture. */
export function knownBanner(url: string): boolean | undefined {
  const s = sizes.get(url);
  return s ? s[0] / s[1] >= HERO_RATIO && s[0] >= HERO_MIN_PX : undefined;
}

/** A picture just loaded in a wide frame: its size kept, and whether it may stay (false: the frame takes the next one). */
export function judgeLoaded(url: string, w: number, h: number): boolean {
  noteSize(url, w, h);
  return knownNarrow(url) === false;
}
