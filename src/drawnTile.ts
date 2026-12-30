// A game without any real picture may still carry pictures DRAWN by the
// plugin that made its shortcut — ROMDeck draws its own tile when GameSourceHub has no art (a game's console tinted
// bordeaux for the Mega Drive, its words sized for a large card: about 10 px once Steam shows it small on the home). Such a
// picture is not the game's art: the home shows the console's ONE fallback card instead (fallback.ts, mint on the ink, its
// words at 16 px at least), the same as for a game with no picture at all.
//
// Told by the picture itself, never by its source: a drawn tile is a smooth, dark gradient with words only near its top
// and its foot. Sampled on a 16 × 16 grid (decoded off Steam's main thread, wordmark.ts decodedSmall), the middle band
// (rows 3 to 9, where neither the console's name nor the title stands) changes by at most a few levels from one sample to
// the next and stays dark. Measured on 82 shortcuts with a custom cover, only Tourmaline's
// tile answers (step 5, brightest 69); every real cover changes by more than 25 levels somewhere in that band.
// Only pictures Steam keeps as custom images (/customimages/, a shortcut's or a grid chosen by hand) are looked at: Steam's
// own pictures of a Steam game are always the game's. Nothing here imports Steam or Decky: this file also runs as it is under Node.
export const GRID = 16;
// Rows 3 to 9, the economiser's band — one rule for the Sky and the
// economiser. Rows 4 to 11 let OldUnreal's drawn tiles through (their title starts on row 10: step 75, a « real » cover);
// rows 3 to 9 tell them (step 3, brightest 41) and Tourmaline's (step 5), and the smallest step of the 37 real covers of the
// last games played is 91 there.
const BAND = [3, 10] as const;
/** The largest change between two neighbouring samples of the band, and the brightest channel of it, for a drawn tile. */
export const MAX_STEP = 12, MAX_LEVEL = 120;

/** Whether a 16 × 16 RGBA sample (row by row) is a drawn tile: a smooth and dark band between its words. */
export function looksDrawn(d: ArrayLike<number>, n = GRID): boolean {
  if (!d || d.length < n * n * 4) return false;
  let step = 0, level = 0;
  const at = (x: number, y: number) => 4 * (y * n + x);
  for (let y = BAND[0]; y < BAND[1]; y++) {
    for (let x = 0; x < n; x++) {
      const i = at(x, y);
      level = Math.max(level, d[i], d[i + 1], d[i + 2]);
      if (x + 1 < n) { const j = at(x + 1, y); for (let c = 0; c < 3; c++) step = Math.max(step, Math.abs(d[i + c] - d[j + c])); }
      if (y + 1 < BAND[1]) { const j = at(x, y + 1); for (let c = 0; c < 3; c++) step = Math.max(step, Math.abs(d[i + c] - d[j + c])); }
      if (step > MAX_STEP || level > MAX_LEVEL) return false;
    }
  }
  return true;
}

/** Only Steam's custom pictures are looked at. */
export const mayBeDrawn = (url: string) => typeof url === 'string' && url.includes('/customimages/');

const judged = new Map<string, boolean>();
/** The answer already known for this picture (undefined: never looked at). */
export const knownDrawn = (url: string): boolean | undefined => (mayBeDrawn(url) ? judged.get(url) : false);

/** Whether a loaded picture is a drawn tile; once per address, kept while Steam runs. `sample` reads the 16 × 16 grid (the
 *  home's: decoded off the main thread, then drawn small); a picture it cannot read is the game's (shown as before). */
export async function drawnTile(url: string, sample: () => Promise<ArrayLike<number> | null>): Promise<boolean> {
  if (!mayBeDrawn(url)) return false;
  const was = judged.get(url);
  if (was !== undefined) return was;
  let drawn = false;
  try { const d = await sample(); drawn = !!d && looksDrawn(d); } catch { drawn = false; }
  if (judged.size > 600) judged.clear();
  judged.set(url, drawn);
  return drawn;
}
