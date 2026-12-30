// « Couleurs du jeu » (the look's `game.scene`, Settings › Appearance): the hue of the game in focus, taken from its picture
// (a 24 × 14 sample of its art), tints the home's backdrop. Bounded as the console's own hues are (ui/palettes.ts
// cxGameAccent: a fixed lightness, a capped chroma, mint and violet capped lower): it reads on the ink like a place's hue,
// never as a neon. A grey picture, or none, gives null: the place's own hue then.
import { cxGameAccent } from './ui/palettes';
import { decodedSmall } from './wordmark';

const cache = new Map<string, string | null>();

/** The bounded hue of a picture's sample (RGBA bytes); null when the picture is grey. */
export const sampleHue = (pixels: ArrayLike<number>): string | null => cxGameAccent(pixels);

export function ambient(url: string | undefined): Promise<string | null> {
  if (!url) return Promise.resolve(null);
  if (cache.has(url)) return Promise.resolve(cache.get(url) ?? null);
  return new Promise((done) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    // The art decoded and scaled down to the sample out of Steam's main thread (wordmark.ts decodedSmall), then read
    img.onload = async () => {
      const small = await decodedSmall(img, Math.min(24 / Math.max(1, img.naturalWidth), 14 / Math.max(1, img.naturalHeight)));
      try {
        const c = document.createElement('canvas'); c.width = 24; c.height = 14;
        const g = c.getContext('2d', { willReadFrequently: true })!;
        g.drawImage(small || img, 0, 0, 24, 14);
        const hue = sampleHue(g.getImageData(0, 0, 24, 14).data);
        if (cache.size > 200) cache.delete(cache.keys().next().value as string);
        cache.set(url, hue);
        done(hue);
      } catch { done(null); } finally { try { small?.close(); } catch { /* gone */ } }
    };
    img.onerror = () => done(null);
    img.src = url;
  });
}
