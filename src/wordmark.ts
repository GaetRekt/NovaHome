import { LOGO_LOST, logoUnlit } from './shared/logoLight';
import { INK, contrast } from './pictureTone';
/** A logo that reads but whose colours sink into the page (YAPYAP's thin violet letters; Valheim, Bannerlord): its drawn pixels' mean under
 *  this contrast on the ink, it is drawn brighter, its colours kept. */
export const LOGO_FAINT = 3, LOGO_LIFT = 'brightness(1.5)';
/** `flat`: the colour of a logo drawn in one plain colour, none for a plain block (the home turns a dark one light: pictureTone.logoTurned). */
export type Crop = { x: number; y: number; width: number; height: number; ratio: number; flat?: readonly [number, number, number];
  /** its name is lost on a dark page (shared/logoLight.ts) */ lost?: true; /** it is drawn brighter (LOGO_FAINT) */ faint?: true };
const measurements = new Map<string, Crop | null>();

const SAMPLE = 128;
/** A logo's visible part measured already (null: it could not be read), undefined while never measured. */
export const knownWordmark = (src: string): Crop | null | undefined => (measurements.has(src) ? measurements.get(src) ?? null : undefined);

// Inspect a small sample of the focused logo so padding in custom assets does not shift the visible lettering.
// `source`: what is drawn into the sample — the image itself, or (wordmarkAsync) a copy already decoded and scaled down.
export function wordmark(image: HTMLImageElement, source: CanvasImageSource = image): Crop | null {
  const { naturalWidth, naturalHeight, src } = image;
  if (naturalWidth < 64 || naturalHeight < 20) return null;
  if (measurements.has(src)) return measurements.get(src) ?? null;

  const ratio = naturalWidth / naturalHeight;
  let box: Crop | null = { x: 0, y: 0, width: 1, height: 1, ratio };
  try {
    const canvas = image.ownerDocument.createElement('canvas');
    const scale = SAMPLE / Math.max(naturalWidth, naturalHeight);
    const width = canvas.width = Math.max(1, Math.round(naturalWidth * scale));
    const height = canvas.height = Math.max(1, Math.round(naturalHeight * scale));
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (context) {
      context.drawImage(source, 0, 0, width, height);
      const pixels = context.getImageData(0, 0, width, height).data;
      let left = width, top = height, right = -1, bottom = -1;
      const sum = [0, 0, 0], low = [255, 255, 255], high = [0, 0, 0]; let solid = 0;
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const p = (y * width + x) * 4;
          if (pixels[p + 3] < 32) continue;
          if (pixels[p + 3] >= 250) { solid++; for (let c = 0; c < 3; c++) { const v = pixels[p + c]; sum[c] += v; if (v < low[c]) low[c] = v; if (v > high[c]) high[c] = v; } }
          left = Math.min(left, x); top = Math.min(top, y);
          right = Math.max(right, x); bottom = Math.max(bottom, y);
        }
      }
      if (right < 0) box = null;
      else {
        const x = Math.max(0, left - 2) / width, y = Math.max(0, top - 2) / height;
        const w = Math.min(width, right + 3) / width - x, h = Math.min(height, bottom + 3) / height - y;
        const mean = [sum[0] / solid, sum[1] / solid, sum[2] / solid] as const;
        // a glow of another colour around the letters (its pixels are never solid) makes a logo of two colours
        const plain = () => {
          let other = 0;
          for (let p = 0; p < pixels.length; p += 4) if (pixels[p + 3] >= 32 && pixels[p + 3] < 250 && mean.some((v, c) => Math.abs(pixels[p + c] - v) > 40)) other++;
          return other <= solid * 0.15;
        };
        const unlit = logoUnlit(pixels, width, height, [13, 12, 10], Math.max(2, Math.round(width / 16)));
        box = { x, y, width: w, height: h, ratio: ratio * w / h, ...(solid > 24 && solid < 0.9 * (right - left + 1) * (bottom - top + 1) && high.every((v, c) => v - low[c] <= 28) && plain() ? { flat: mean } : {}),
          ...(unlit >= LOGO_LOST ? { lost: true as const } : solid > 24 && contrast(mean, INK) < LOGO_FAINT ? { faint: true as const } : {}) };
      }
    }
  } catch { /* An image that Steam can display may not allow pixel reads. */ }

  if (measurements.size >= 64) {
    const oldest = measurements.keys().next().value;
    if (oldest !== undefined) measurements.delete(oldest);
  }
  measurements.set(src, box);
  return box;
}

/** Drawing a logo that has just loaded into the canvas decoded the whole picture on Steam's main thread, at the step of the
 *  focus — a frame lost per new game. The picture is now decoded and scaled down to the sample's size out of the main
 *  thread first (createImageBitmap, else the image's own decode()), then measured as before; the same answer. */
export async function wordmarkAsync(image: HTMLImageElement): Promise<Crop | null> {
  const { naturalWidth, naturalHeight, src } = image;
  if (naturalWidth < 64 || naturalHeight < 20) return null;
  if (measurements.has(src)) return measurements.get(src) ?? null;
  const small = await decodedSmall(image, SAMPLE / Math.max(naturalWidth, naturalHeight));
  try { return wordmark(image, small || image); } finally { try { (small as any)?.close?.(); } catch { /* gone */ } }
}

/** A copy of a loaded picture, decoded and scaled by `scale` out of the main thread; null where the browser cannot (the
 *  picture is then at least decoded by its own decode(), asynchronously, before it is drawn). Measured: createImageBitmap of the <img> itself still decoded on Steam's main thread (84 ms over twelve steps of the row);
 *  of the picture's bytes (a Blob, read again from the browser's cache) it decodes on a worker thread. */
export async function decodedSmall(image: HTMLImageElement, scale: number): Promise<ImageBitmap | null> {
  const width = Math.max(1, Math.round(image.naturalWidth * scale)), height = Math.max(1, Math.round(image.naturalHeight * scale));
  const view: any = image.ownerDocument?.defaultView || globalThis;
  const make = view?.createImageBitmap ?? (globalThis as any).createImageBitmap;
  const opts = { resizeWidth: width, resizeHeight: height, resizeQuality: 'low' };
  if (typeof make === 'function') {
    const url = image.currentSrc || image.src, get = view?.fetch ?? (globalThis as any).fetch;
    if (url && typeof get === 'function') {
      try { const r = await get.call(view, url, { cache: 'force-cache' }); if (r?.ok) return await make.call(view, await r.blob(), opts); } catch { /* the element below */ }
    }
    try { return await make.call(view, image, opts); } catch { /* below */ }
  }
  try { if (typeof image.decode === 'function') await image.decode(); } catch { /* drawn as it is */ }
  return null;
}
