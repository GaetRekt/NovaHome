// What NovaHome reads of a picture to set it well on the ink, from a 24 × 14 sample read once per address for the session:
//  - the colour of its bottom edge: a banner composed of a cover stands on that colour, darkened toward the ink — one plain
//    tint, never a blurred copy of the cover (blots of colour);
//  - for a logo, the mean colour of its drawn pixels (alpha weighted) and how much of it nothing lights on the ink
//    (shared/logoLight.ts, the Catalogue's rule too): a logo whose name is lost there is not drawn — the title is, in the text colour.
//    A dark logo of ONE plain colour (Mini Metro's) loses nothing of its drawing in another one: it is drawn light instead.
// The sample is read with `crossOrigin = 'anonymous'` (Steam's servers allow it, as ambient.ts reads the game's hue); a
// picture that cannot be read gives null, and nothing changes (the logo is drawn, the banner stands on the ink).
// The arithmetic is pure and runs under Node; only `toneOf` touches the page.
import { LOGO_LOST, LOGO_SAMPLE, logoUnlit } from './shared/logoLight';
import { LOGO_FAINT, decodedSmall } from './wordmark';

export type RGB = readonly [number, number, number];
/** `flat`: every drawn pixel has (nearly) the mean's colour. */
export type Tone = { edge: RGB | null; mean: RGB | null; opaque: number; flat?: true;
  /** the share of its blocks nothing lights on the page (logoLight.ts), read for a picture with transparency */ unlit?: number;
  /** the share of its blocks nearly white (GLARE_AT) */ glare?: number };

const W = 24, H = 14;
/** The ink a logo stands on (the page's fallback colour: every ink of the store and the home is as dark). */
export const INK: RGB = [13, 12, 10];
const lin = (c: number) => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
/** The relative luminance of an sRGB colour (WCAG). */
export const luminance = (c: RGB) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
/** The contrast ratio of two colours (WCAG), 1 to 21. */
export const contrast = (a: RGB, b: RGB) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

/** How far from its mean a one-colour logo's pixels may be, on average (of 255: its smoothed edges), each by how opaque it is: a
 *  dark name in a pale glow is of two colours, and would be a pale blot once turned light. */
export const FLAT = 14;
/** A picture nearly white over a fifth of its blocks dazzles in a dark room (AION 2's burnt middle, Forza Horizon 6 on its white page):
 *  it is drawn under a veil of ink. A bright colour (Cyberpunk 2077's yellow counts for its palest part only) is judged the same way. */
export const GLARE_AT = 0.8, GLARE_SHARE = 0.2, GLARE_VEIL = 45;
export const dazzles = (t: Tone | null | undefined) => (t?.glare ?? 0) >= GLARE_SHARE && t!.opaque > 0.97;
/** A sample's tones (RGBA bytes, `w` × `h`): the mean of its last two rows' opaque pixels, the alpha-weighted mean of every
 *  opaque pixel, and the share of opaque pixels. */
export function toneOfPixels(px: ArrayLike<number>, w = W, h = H): Tone {
  let er = 0, eg = 0, eb = 0, en = 0, mr = 0, mg = 0, mb = 0, ma = 0, on = 0, white = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, a = px[i + 3] / 255;
    if (a < 0.5) continue;
    on++;
    if (luminance([px[i], px[i + 1], px[i + 2]]) >= GLARE_AT) white++;
    mr += px[i] * a; mg += px[i + 1] * a; mb += px[i + 2] * a; ma += a;
    if (y >= h - 2) { er += px[i]; eg += px[i + 1]; eb += px[i + 2]; en++; }
  }
  let far = 0, all = 0;
  if (ma) for (let i = 0; i < w * h * 4; i += 4) {
    const a = px[i + 3] / 255;
    if (a < 0.06) continue;
    all += a; far += a * Math.max(Math.abs(px[i] - mr / ma), Math.abs(px[i + 1] - mg / ma), Math.abs(px[i + 2] - mb / ma));
  }
  return { edge: en ? [er / en, eg / en, eb / en] as const : null, mean: ma ? [mr / ma, mg / ma, mb / ma] as const : null, opaque: on / (w * h), ...(white ? { glare: white / (w * h) } : {}), ...(on > 0 && far / all <= FLAT ? { flat: true as const } : {}) };
}

/** Whether a logo reads on the ink: most of it lit there (else, not read by blocks, its drawn pixels' mean at 3 : 1 at least).
 *  Unknown (null): it reads. */
export const logoReads = (t: Tone | null | undefined, ink: RGB) => (t?.unlit !== undefined ? t.unlit < LOGO_LOST : !t?.mean || t.opaque < 0.02 || contrast(t.mean, ink) >= 3);
/** Whether a logo too dark for the ink is of one plain colour: it is then drawn light (LOGO_LIGHT) instead of the title; a plain block is no
 *  logo's shape. */
export const logoTurned = (t: Pick<Tone, 'mean' | 'opaque' | 'flat'> | null | undefined, ink: RGB) => !!t?.flat && !!t.mean && t.opaque >= 0.02 && t.opaque < 0.95 && contrast(t.mean, ink) < 3;
/** A one-colour logo in the text's own light: its shape kept, its colour gone. */
export const LOGO_LIGHT = 'brightness(0) invert(0.93)';
/** Whether a logo is dim on the ink (under 7 : 1, the contrast of a light wordmark: Resident Evil 4's grey one of 2005, seen at
 *  about 5 : 1 on the console): it is drawn with a discreet light halo (LOGO_HALO), never brightened itself. */
export const logoDim = (t: Tone | null | undefined, ink: RGB) => !!t?.mean && t.opaque >= 0.02 && contrast(t.mean, ink) < 7;
/** Whether a logo that reads is dark all the same (LOGO_FAINT): it is drawn brighter (LOGO_LIFT). */
export const logoFaint = (t: Tone | null | undefined, ink: RGB) => !!t?.mean && t.opaque >= 0.02 && logoReads(t, ink) && contrast(t.mean, ink) < LOGO_FAINT;
/** The halo of a dim logo: a hairline of light on its edges, as a CSS filter (a soft glow around it read as a white cloud: ELDEN RING). */
export const LOGO_HALO = 'drop-shadow(0 0 0.6px rgba(255, 255, 255, 0.6))';

/** The plain tint a composed banner stands on: the picture's bottom edge mixed into the ink (`k` of the picture), so the
 *  cover sits on its own colour, quiet; the ink itself when the edge is unknown. */
export function edgeTint(t: Tone | null | undefined, ink: RGB, k = 0.38): string {
  const e = t?.edge;
  if (!e) return `rgb(${ink.map((v) => Math.round(v)).join(', ')})`;
  const mix = e.map((v, n) => Math.round(v * k + ink[n] * (1 - k)));
  return `rgb(${mix.join(', ')})`;
}

/** The ground a picture standing whole in a scene is set on: one plain tint of its own, its bottom edge's (the whole picture's mean when
 *  that edge is black, as many a console's screen ends), mixed into the ink between GROUND_MIN and GROUND_MAX — a ground that is seen, never
 *  a second accent. Null when its colours cannot be read, or are all black: the raised ground then. */
export const GROUND_MIN = 0.006, GROUND_MAX = 0.035, GROUND_DARK = 0.02;
export function groundOf(t: Tone | null | undefined, ink: RGB = INK): RGB | null {
  // a dark edge of a frank hue (the sea at the foot of a NES screen, half black) is one too
  const frank = (x: RGB) => Math.max(...x) - Math.min(...x) >= 40;
  let c = [t?.edge, t?.mean].find((x) => !!x && (luminance(x) >= GROUND_DARK || frank(x)));
  if (!c) return null;
  const mix = (k: number) => c!.map((v, n) => Math.round(v * k + ink[n] * (1 - k))) as unknown as RGB;
  let k = 0.42;
  while (luminance(mix(k)) < GROUND_MIN && Math.max(...c) < 235) c = c.map((v) => v * 1.08) as unknown as RGB;
  while (k > 0.05 && luminance(mix(k)) > GROUND_MAX) k -= 0.02;
  return mix(k);
}

/** A colour of the page (`rgb(…)`, `#rrggbb`) as RGB; the ink's fallback when it cannot be read. */
export function rgbOf(css: string | null | undefined, fallback: RGB = [7, 12, 17]): RGB {
  const s = String(css || '').trim();
  let m = /^#([0-9a-f]{6})$/i.exec(s);
  if (m) { const n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  m = /^rgba?\(\s*(\d+(?:\.\d+)?)[ ,]+(\d+(?:\.\d+)?)[ ,]+(\d+(?:\.\d+)?)/i.exec(s);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : fallback;
}

const tones = new Map<string, Tone | null>();
const unread = new Map<string, number>();   // when a picture could not be read: tried again after 10 minutes
const pending = new Map<string, Promise<Tone | null>>();
/** A tone already read (null: it could not be; undefined: not yet, or to be tried again). */
export const knownTone = (url: string) => { const t = tones.get(url); return t === null && Date.now() - (unread.get(url) ?? 0) >= 10 * 60_000 ? undefined : t; };
/** The pictures that could not be read forgotten (the network is back). */
export function forgetUnread() { for (const u of unread.keys()) tones.delete(u); unread.clear(); }
/** The picture's tones, read once per address for the session; null when it cannot be read. */
export function toneOf(url: string, doc: Document | null = typeof document !== 'undefined' ? document : null): Promise<Tone | null> {
  if (!url || !doc) return Promise.resolve(null);
  const known = knownTone(url);
  if (known !== undefined) return Promise.resolve(known);
  const was = pending.get(url);
  if (was) return was;
  const p = new Promise<Tone | null>((done) => {
    const img = doc.createElement('img');
    const t = setTimeout(() => done(null), 6000);
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = async () => {
      clearTimeout(t);
      const small = await decodedSmall(img, Math.max(LOGO_SAMPLE.w / Math.max(1, img.naturalWidth), LOGO_SAMPLE.h / Math.max(1, img.naturalHeight)));
      try {
        const c = doc.createElement('canvas'); c.width = W; c.height = H;
        const g = c.getContext('2d', { willReadFrequently: true } as any) as CanvasRenderingContext2D | null;
        if (!g) { done(null); return; }
        g.drawImage(small || img, 0, 0, W, H);
        const tone = toneOfPixels(g.getImageData(0, 0, W, H).data);
        if (tone.opaque < 0.97) {   // a logo: read again by blocks, finer
          c.width = LOGO_SAMPLE.w; c.height = LOGO_SAMPLE.h;
          g.drawImage(small || img, 0, 0, LOGO_SAMPLE.w, LOGO_SAMPLE.h);
          tone.unlit = logoUnlit(g.getImageData(0, 0, LOGO_SAMPLE.w, LOGO_SAMPLE.h).data, LOGO_SAMPLE.w, LOGO_SAMPLE.h, INK);
        }
        done(tone);
      } catch { done(null); } finally { try { small?.close(); } catch { /* gone */ } }
    };
    img.onerror = () => { clearTimeout(t); done(null); };
    img.src = url;
  }).then((tone) => {
    tones.delete(url); tones.set(url, tone); pending.delete(url);
    if (tone) unread.delete(url); else unread.set(url, Date.now());
    if (tones.size > 300) { const old = tones.keys().next().value as string; tones.delete(old); unread.delete(old); }
    return tone;
  });
  pending.set(url, p);
  return p;
}
