// Steam's top bar over a page of NovaHome: how far down it reaches, so that the Friends and Chat pages begin
// under it instead of passing beneath it. The same as MediaDeck's `cxTopBar` / `useCxTopBar` (MediaDeck/src/ui/console.tsx),
// copied, not shared: Steam's own class for the bar, found by steamInternals (src/ui/steamInternals.ts) on both clients; else
// whatever lies across the top edge of the window, outside the page itself. 0 when the bar is hidden.
import { type RefObject, useEffect, useState } from 'react';
import { steamClass } from './ui/steamInternals';

export function topBar(root: HTMLElement | null): number {
  if (!root) return 0;
  const doc = root.ownerDocument, H = doc.defaultView?.innerHeight || 1080, W = doc.defaultView?.innerWidth || 1920;
  try {
    // By steamInternals on both of Steam's clients (the table of the old one, else the new one's known hashes)
    const headerClass = steamClass('header_Header', doc);
    if (headerClass) {
      const bar = doc.querySelector('.' + headerClass) as HTMLElement | null;
      // A bar found but still hidden (the home hides it; it comes back a moment after the page opens) is looked
      // for again below instead of counting as « no bar »
      if (bar) { const r = bar.getBoundingClientRect(); if (r.height > 0 && r.bottom > 0 && r.bottom < H / 4) return Math.round(r.bottom); }
    }
  } catch { /* looked for below */ }
  let edge = 0;
  try {
    for (const el of doc.elementsFromPoint(W / 2, 2) as HTMLElement[]) {
      if (root.contains(el) || el === doc.body || el === doc.documentElement) continue;
      const r = el.getBoundingClientRect();
      if (r.top <= 2 && r.height > 0 && r.height < H / 4) edge = Math.max(edge, r.bottom);
    }
  } catch { /* nothing measured */ }
  return Math.round(edge);
}

// Kept up to date while the page is shown: measured when it opens, on the next frame, and when the window changes size.
export function useTopBar(root: RefObject<HTMLElement>): number {
  const [top, setTop] = useState(0);
  useEffect(() => {
    const el = root.current; if (!el) return;
    const measure = () => setTop((t) => { const n = topBar(el); return n === t ? t : n; });
    measure();
    const win = el.ownerDocument.defaultView;
    const frame = win?.requestAnimationFrame(measure);
    // The page may open while the home still hid Steam's bar: measured 0, the title would go under the
    // bar once it comes back. Measured again while the bar settles (a handful of one-shot timers, no loop).
    const later = [150, 500, 1200, 3000].map((ms) => win?.setTimeout(measure, ms));
    win?.addEventListener('resize', measure);
    return () => { if (frame !== undefined) win?.cancelAnimationFrame(frame); later.forEach((t) => t !== undefined && win?.clearTimeout(t)); win?.removeEventListener('resize', measure); };
  }, []);
  return top;
}
