// A picture loaded and decoded BEFORE it is shown (the scene fades from one game to the next, never through black), its
// natural size given back; and the 16 × 16 sample drawnTile.ts reads to tell a plugin's drawn tile from the game's art,
// decoded off Steam's main thread first (wordmark.ts decodedSmall). Each address is loaded once a session (widePicture.ts
// keeps the sizes and the judgements).
import { GRID, drawnTile, knownDrawn, mayBeDrawn } from './drawnTile';
import { decodedSmall } from './wordmark';

const images = new Map<string, HTMLImageElement>();

/** The picture's natural size once loaded and decoded, null when it fails (or takes more than `ms`). */
export function probe(url: string, doc: Document | null = typeof document !== 'undefined' ? document : null, ms = 8000): Promise<readonly [number, number] | null> {
  if (!url || !doc) return Promise.resolve(null);
  return new Promise((done) => {
    let over = false;
    const img = doc.createElement('img');
    const t = setTimeout(() => { over = true; done(null); }, ms);
    img.decoding = 'async';
    img.onload = async () => {
      try { if (typeof img.decode === 'function') await img.decode(); } catch { /* drawn as it is */ }
      clearTimeout(t);
      if (over) return;
      if (images.size > 60) { const first = images.keys().next().value; if (first) images.delete(first); }
      images.set(url, img);
      done(img.naturalWidth > 0 && img.naturalHeight > 0 ? [img.naturalWidth, img.naturalHeight] as const : null);
    };
    img.onerror = () => { clearTimeout(t); if (!over) done(null); };
    img.src = url;
  });
}

/** The very element a picture was loaded in, ready to be put in the page; null when it is not loaded, or stands somewhere already. An <img>
 *  made anew has not the picture at once: reading its bytes for its colours (wordmark.ts decodedSmall, pictureTone.ts) takes its place in
 *  the browser's memory, and it is loaded again — some frames without it on a busy machine. */
export function loadedPicture(url: string): HTMLImageElement | null {
  const img = images.get(url);
  return img?.complete && img.naturalWidth > 0 && !img.parentNode ? img : null;
}

/** The 16 × 16 sample of a loaded picture. */
async function sample(img: HTMLImageElement): Promise<ArrayLike<number> | null> {
  const n = GRID, small = await decodedSmall(img, n / Math.max(1, img.naturalWidth, img.naturalHeight));
  try {
    const c = img.ownerDocument.createElement('canvas'); c.width = n; c.height = n;
    const g = c.getContext('2d', { willReadFrequently: true } as any) as CanvasRenderingContext2D | null; if (!g) return null;
    g.drawImage(small || img, 0, 0, n, n);
    return g.getImageData(0, 0, n, n).data;
  } catch { return null; } finally { try { small?.close(); } catch { /* gone */ } }
}

/** Loads a picture and, for one of Steam's custom pictures (the only ones a plugin draws), tells whether it is a drawn tile
 *  (then its size is null: never shown). */
export async function probeArt(url: string, doc?: Document | null): Promise<readonly [number, number] | null> {
  const size = await probe(url, doc);
  if (!size || !mayBeDrawn(url)) return size;
  if (knownDrawn(url) === undefined) {
    const img = images.get(url);
    if (img) await drawnTile(url, () => sample(img));
  }
  return knownDrawn(url) === true ? null : size;
}
