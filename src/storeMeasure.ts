// The window as the store reads it: its size, the height of Steam's top bar and of its legend, the text's size — and from them
// every measure of a store page (shared/storeLayout.ts, the same file in the Catalogue). Read when a page opens, again when the
// window, the bar or the legend changes; never at a press. The pages and their tiles read `storeMeasure()` as they are drawn.
import { RefObject, useLayoutEffect, useState } from 'react';
import { findSP } from '@decky/ui';
import { LEGEND, NARROW, PAGE, RAIL, TILE, TOP, listPage, sheetPage, shelfPage } from './shared/storeLayout';

export type Measure = { id: string; w: number; h: number; s: number; legend: number; top: number; narrow: boolean; /** how much larger than on the console the texts are drawn because the window is taller (1 on it) */ grow: number; /** the text's size leaves no room for what is only pleasant (1.3) */ big: boolean;
  /** the page's letters (a theme's, else Steam's), to measure a line before it is drawn */ font: string;
  shelf: ReturnType<typeof shelfPage>; /** a tile of the store's window, « À la une »'s first shelf */ large: ReturnType<typeof largeTile>; list: ReturnType<typeof listPage>; sheet: ReturnType<typeof sheetPage> };
/** The kit's texts grow with a window taller than Steam's 844 lines (cxFont): their rows grow with them. */
export const textOf = (scale: number, h: number) => (Number.isFinite(scale) && scale >= 1 ? Math.min(scale, 2) : 1) * (h > 864 ? Math.min(h, 1080) / 844 : 1);
/** Under this height Steam's bar is still coming in (it slides for half a second when the page opens): the scene is drawn for the bar
 *  it will be, never for a moment of its way (the first shelf stood 20 px too low, then jumped to its place). */
const BAR = 30;
/** The large tiles of « À la une »'s first shelf: three across the column, 16 : 9. Never taller than a cover of the shelves under it: that
 *  shelf stands where the others do, and the next one's covers come in at the foot of the page. */
export const LARGE = 3;
export function largeTile(width: number) {
  const w = (width - RAIL - 2 * PAGE - (LARGE - 1) * TILE.gap) / LARGE;
  return { w, h: (w * 9) / 16 };
}
/** `legend`, `top`: as Steam gives them; a value it does not give, or an absurd one, is the usual one. */
export function measureOf(w: number, h: number, scale = 1, legend = 0, top = 0, font = ''): Measure {
  const W = w > 0 ? Math.round(w) : 1500, H = h > 0 ? Math.round(h) : 845, s = textOf(scale, H);
  const L = legend >= 16 && legend <= H / 6 ? Math.round(legend) : LEGEND, T = top >= BAR && top <= H / 6 ? Math.round(top) : TOP;
  return { id: [W, H, s.toFixed(3), L, T, font, drawn].join('/'), font, w: W, h: H, s, legend: L, top: T, narrow: W < NARROW, grow: textOf(1, H), big: scale >= 1.25,
    shelf: shelfPage(W, H, s, L, T), large: largeTile(W), list: listPage(W, H, s, L), sheet: sheetPage(W, H, s, L, T) };
}
/** How many times a file of letters came: the same names, other widths. */
let drawn = 0;
const px = (v: string) => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
/** Where an element stands in the window by its layout alone: Steam slides and grows a page as it opens it, and a reading of the screen
 *  at that moment (56 px for 40) stayed: the scene lost what the page had yet to travel. */
export const placed = (el: HTMLElement | null): number => { let top = 0; for (let e = el; e; e = e.offsetParent as HTMLElement | null) top += e.offsetTop || 0; return top; };
/** Read on `el`'s window (Steam's), its top bar's foot being `top` (0: not known yet). */
export function readMeasure(el: Element | null, top = 0): Measure {
  try {
    const view = el?.ownerDocument?.defaultView || findSP() || window, at = el || view.document.documentElement, st = view.getComputedStyle(at);
    return measureOf(view.innerWidth, view.innerHeight, px(st.getPropertyValue('--cx-text-scale')) || 1, px(st.getPropertyValue('--gamepadui-current-footer-height')), top || px(st.getPropertyValue('--gamepadui-current-header-height')), String(st.fontFamily || ''));
  } catch { return measureOf(0, 0); }
}
let now: Measure | null = null;
export const storeMeasure = (): Measure => (now ??= readMeasure(null));
/** The home's own window, for the store's tiles it shows: its size, its text's size (NovaHome's look may set another one than Steam's
 *  page), the letters of `el`. Its letters are read once per size: a computed style is never asked again at a press. */
let home: { key: string; m: Measure } | null = null;
export const homeMeasure = (el: Element | null, w: number, h: number, scale: number): Measure => {
  const key = `${w}/${h}/${scale}`;
  if (home?.key !== key || (!home.m.font && el)) {
    let font = '';
    try { font = el ? String(el.ownerDocument.defaultView!.getComputedStyle(el).fontFamily || '') : ''; } catch { /* a usual letter */ }
    home = { key, m: measureOf(w, h, scale, 0, 0, font) };
  }
  return (now = home.m);
};
/** The page's measure, followed while it is shown. `ref`: an element inside the page; the page's own box ([data-cx-template] or
 *  [data-cx-sheet], fixed under Steam's bar) tells where the bar ends. A page opened again draws with the last one read (a computed
 *  style asked in the frame that opens it makes the whole window's styles anew: 17 ms) and checks it once it is laid out. */
let page: Measure | null = null;
export function useStoreMeasure(ref: RefObject<HTMLElement>, key: unknown = 0): Measure {
  const [m, setM] = useState(() => (now = page ??= readMeasure(null, now?.top)));
  useLayoutEffect(() => {
    const at = ref.current, view = at?.ownerDocument?.defaultView as any;
    const box = (at?.closest('[data-cx-sheet],[data-cx-template]') || at?.querySelector('[data-cx-sheet],[data-cx-template]')) as HTMLElement | null;
    if (!view || !box) return undefined;
    const look = () => { const n = readMeasure(box, placed(box)); setM((was) => (was.id === n.id ? was : (now = page = n))); };
    // the first reading comes with the observer's own, the page laid out; at once when this page was never measured
    let watch: ResizeObserver | null = null;
    try { watch = new view.ResizeObserver(look); watch!.observe(box); } catch { watch = null; }
    if (!watch || !measured) look();
    measured = true;
    view.addEventListener('resize', look);
    // another theme chosen while the page is shown: other letters in the same box, which tells nobody. A style of the window's head came or
    // went, or a file of letters just came: read again once, after the last one
    let soon: ReturnType<typeof setTimeout> | undefined, styles: MutationObserver | null = null;
    const later = () => { clearTimeout(soon); soon = setTimeout(look, 200); }, fonts = view.document.fonts, came = () => { widths.clear(); drawn++; later(); };
    try { styles = new view.MutationObserver(later); styles!.observe(view.document.head, { childList: true, subtree: true, characterData: true }); } catch { styles = null; }
    try { fonts?.addEventListener?.('loadingdone', came); } catch { /* the letters are there */ }
    return () => { watch?.disconnect(); view.removeEventListener('resize', look); clearTimeout(soon); styles?.disconnect(); try { fonts?.removeEventListener?.('loadingdone', came); } catch { /* gone */ } };
  }, [key]);
  return m;
}
let measured = false;
let pad: CanvasRenderingContext2D | null | undefined;
const widths = new Map<string, number>();
/** How wide `text` is in the page's letters at the size of a line (16 px × the text's size), before it is drawn: never a layout read. */
export function lineWidth(text: string, weight = 500, m: Measure = storeMeasure()): number {
  const px = Math.max(16, 16 * m.s);
  if (pad === undefined) { try { pad = document.createElement('canvas').getContext('2d'); } catch { pad = null; } }
  if (!pad || typeof pad.measureText !== 'function') return Math.ceil(text.length * px * 0.55);
  const font = `${weight} ${px}px ${m.font || 'sans-serif'}`, key = `${font}\n${text}`, known = widths.get(key);
  if (known !== undefined) return known;
  pad.font = font;
  const w = Math.ceil(pad.measureText(text).width) + 1;
  if (widths.size > 1500) widths.clear();
  widths.set(key, w);
  return w;
}
