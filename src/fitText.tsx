// A title that never cuts a word between two letters — smaller when its longest word is wider than
// its box, down to its floor, then broken at a syllable with a hyphen (wordFit.ts). The box is measured when it is drawn and
// whenever its width changes (an opening card grows), in its own font, weight and letter spacing (a theme may change them).
// `overflow-wrap: break-word` stays as the last resort only; `lang` says the language of Steam (fr, else en).
import { CSSProperties, createElement, useLayoutEffect, useRef, useState } from 'react';
import { Fit, fitWords } from './wordFit';
import { lineWhole } from './cardFit';
import { french } from './i18n';

export const LANG = french ? 'fr' : 'en';

let pad: CanvasRenderingContext2D | null | undefined;
const padOf = (doc: Document) => {
  if (pad === undefined) { try { pad = doc.createElement('canvas').getContext('2d'); } catch { pad = null; } }
  return pad;
};

// What each title gave, kept for the session by (weight, size, floor, text): a title drawn again (B from a sheet, a rubric
// opened again) starts fitted and is not fitted twice — no second drawing of the page; the width it was fitted for is kept
// with it and checked when the box is measured (another width: fitted again).
const fitted = new Map<string, { w: number; fit: Fit | null; base: number }>();
/** The fit kept for a title (tests and the page's own reading). */
export const keptFit = (text: string, font: number | string, weight = 700, floor?: number) => fitted.get(`${weight}|${font}|${floor ?? ''}|${text}`);

/** `font`: px, or a CSS size (cxFont: its px read on the page); `floor`: the smallest size it may take — none: the same size,
 *  the words only broken at a syllable. `data`: the box's data-* attributes. */
export function FitText({ text, font, floor, weight = 700, as = 'div', className, style, data }: { text: string; font: number | string; floor?: number;
  weight?: number; as?: 'div' | 'span'; className?: string; style?: CSSProperties; data?: Record<string, string> }) {
  const ref = useRef<HTMLElement>(null);
  const key = `${weight}|${font}|${floor ?? ''}|${text}`;
  const [fit, setFit] = useState<Fit | null>(() => fitted.get(key)?.fit ?? null);
  const shown = useRef<Fit | null>(null);
  shown.current = fit;
  const base = useRef(typeof font === 'number' ? font : fitted.get(key)?.base || 0);
  useLayoutEffect(() => {
    const el = ref.current, view = el?.ownerDocument?.defaultView;
    if (!el || !view) return;
    let width = -1;
    const run = () => {
      const w = el.clientWidth;
      if (!w || w === width) return;
      width = w;
      const known = fitted.get(key);
      if (known && known.w === w) { setFit((was) => (known.fit === was || (was && known.fit && was.font === known.fit.font && was.text === known.fit.text) ? was : known.fit)); return; }
      let family = '', em = 0;
      try {
        const st = view.getComputedStyle(el), px = parseFloat(st.fontSize) || 16;
        // a CSS size: its px as drawn while nothing is fitted (the fitted size is ours)
        if (typeof font === 'number') base.current = font; else if (!shown.current) base.current = px;
        family = st.fontFamily; em = (parseFloat(st.letterSpacing) || 0) / px;
      } catch { /* the page's defaults */ }
      const size = base.current || 16;
      const c = padOf(el.ownerDocument);
      const measure = (t: string, f: number) => {
        if (!c) return Math.ceil(t.length * f * (0.6 + em));
        c.font = `${weight} ${f}px ${family || 'sans-serif'}`;
        return Math.ceil(c.measureText(t).width + em * f * t.length);
      };
      // a pixel of room: the canvas and the page round the letters' advances apart
      const r = fitWords({ text, width: w - 1, font: size, floor: floor ?? size, measure });
      const plain = r.font === size && r.text === text;
      fitted.set(key, { w, fit: plain ? null : r, base: size });
      if (fitted.size > 3000) fitted.delete(fitted.keys().next().value as string);
      setFit((was) => (plain ? null : was && was.font === r.font && was.text === r.text ? was : r));
    };
    // measured by the ResizeObserver's first reading (it comes once the frame's layout is done, every FitText of the frame in
    // one batch: one layout read by all), never right here in the commit — each box read here forced a layout of the page
    // just mounted, and each fitted size written made the next read lay it out again: B from a sheet back to Découvrir was
    // a task of 73 ms with the theme (24/12/2026, a CPU profile: FitText's run, 124 ms of self time over two B). Known boxes
    // start fitted already (`fitted`, the useState above). Without a ResizeObserver, measured here as before.
    let watch: ResizeObserver | null = null;
    try { watch = new (view as any).ResizeObserver(run); watch!.observe(el); } catch { watch = null; }
    if (!watch) run();
    return () => { try { watch?.disconnect(); } catch { /* gone */ } };
  }, [text, font, floor, weight]);
  return createElement(as, { ref, lang: LANG, className, ...(data || {}),
    style: { ...style, fontSize: fit?.font ?? font, hyphens: 'manual', WebkitHyphens: 'manual', overflowWrap: 'break-word' } }, fit?.text ?? text);
}

/** One line that never ends inside a word: the whole text when it fits its box, else as many whole words as fit and « … »
 *  (cardFit.lineWhole), never a word cut between two letters. The box is measured with the whole text in it, once per text
 *  and size: the shortened line may shrink a box that fits its content, and must not be measured again from there. A first
 *  word wider than the box is left to the box's own ellipsis. */
export function LineWords({ text, className, style }: { text: string; className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [cut, setCut] = useState<string | null>(null);
  const size = style?.fontSize;
  useLayoutEffect(() => { setCut(null); }, [text, size]);
  useLayoutEffect(() => {
    const el = ref.current, view = el?.ownerDocument?.defaultView;
    if (cut !== null || !el || !view) return;
    const w = el.clientWidth;
    // the whole text already fits as the browser draws it (a pill sized by its own text): nothing to shorten, whatever a
    // measure of the canvas says at the last pixel
    if (!w || el.scrollWidth <= w) return;
    let family = '', px = 16, weight = '700', em = 0;
    try { const st = view.getComputedStyle(el); px = parseFloat(st.fontSize) || 16; family = st.fontFamily; weight = st.fontWeight || '700'; em = (parseFloat(st.letterSpacing) || 0) / px; } catch { /* the page's defaults */ }
    const c = padOf(el.ownerDocument);
    const measure = (t: string) => {
      if (!c) return Math.ceil(t.length * px * (0.6 + em));
      c.font = `${weight} ${px}px ${family || 'sans-serif'}`;
      return Math.ceil(c.measureText(t).width + em * px * t.length);
    };
    const line = lineWhole(text, w - 1, measure);
    if (line && line !== text) setCut(line);
  }, [text, size, cut]);
  return createElement('span', { ref, lang: LANG, className,
    style: { ...style, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, cut ?? text);
}
