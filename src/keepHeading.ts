// A sheet's column keeps the title of a section in view with its first stop (24/12/2026: ▲ back onto « À propos du jeu »
// left the title under Steam's top bar — « …ropos du jeu »): the kit's cxKeepInView brings the focused stop alone into view,
// its top at the column's top. Here, once the kit has asked its scroll, the column goes a little higher when the stop is the
// first of its section (or of a group of « Autres sources »), so that the title above it shows too — never so high that the
// stop's own bottom leaves the view.
// Done beside the kit, not in it (ui/console.tsx is shared, byte for byte, by four plugins): the kit's own cxKeepInView
// could take the heading the same way one day, and this file would go.
// `scrollTarget` is pure (numbers in the column's own coordinates); `keepHeadings` wires it to a sheet's box.

/** The room kept above a heading and under a stop (the kit's CX_SHEET.roomUnder). */
export const HEADING_ROOM = 24;

/** Where the column's top must stand (its scrollTop) so that the stop [top, bottom] shows with `room` around it — the kit's
 *  own rule from `from` (the scrollTop when the focus moved): the least move — then, when `heading` (the top of the title
 *  above the stop) is given, higher still to show it, as long as the stop's bottom stays in the view. All in the column's
 *  content coordinates; `view` its visible height. */
export function scrollTarget(from: number, view: number, stop: { top: number; bottom: number }, heading?: number, room = HEADING_ROOM): number {
  let at = from;
  if (stop.bottom > at + view - room) at = stop.bottom - (view - room);
  if (stop.top < at + room) at = stop.top - room;
  if (heading !== undefined && heading < at + room) {
    const high = Math.max(heading - room, stop.bottom - (view - room));
    if (high < at) at = high;
  }
  return Math.max(0, Math.round(at));
}

/** The title above a stop when the stop is the first of its block: its section's title (h2), or its group's title in
 *  « Autres sources » (`[data-nd-group-title]`); null otherwise. */
export function headingOf(stop: Element): HTMLElement | null {
  const firstIn = (scope: Element | null) => {
    if (!scope) return false;
    const first = scope.querySelector('.Focusable, [data-cx-offer], [data-cx-stop]');
    return !!first && (first === stop || first.contains(stop) || stop.contains(first));
  };
  const group = stop.closest('[data-nd-group]');
  if (group && firstIn(group)) {
    const g = group.querySelector('[data-nd-group-title]') as HTMLElement | null;
    // the group's own title, or (the first group of its section) the section's
    const section = group.closest('[data-cx-sheet-section]');
    if (section && firstIn(section)) return (section.querySelector('h2') as HTMLElement | null) || g;
    if (g) return g;
  }
  const section = stop.closest('[data-cx-sheet-section]');
  return section && firstIn(section) ? (section.querySelector('h2') as HTMLElement | null) : null;
}

/** Wires the rule to a sheet's scrolling box: the scrollTop is read as the focus moves (before any smooth scroll starts),
 *  the target set once every handler of the move has run. Gives back what undoes it. */
export function keepHeadings(box: HTMLElement, calm = false): () => void {
  let from = 0, timer: ReturnType<typeof setTimeout> | null = null;
  const fix = (el: Element) => {
    timer = null;
    try {
      const heading = headingOf(el);
      if (!heading) return;
      const b = box.getBoundingClientRect(), r = el.getBoundingClientRect(), h = heading.getBoundingClientRect();
      const now = box.scrollTop, y = (v: number) => v - b.top + now;   // in the column's content coordinates
      const kit = scrollTarget(from, box.clientHeight, { top: y(r.top), bottom: y(r.bottom) });
      const want = scrollTarget(from, box.clientHeight, { top: y(r.top), bottom: y(r.bottom) }, y(h.top));
      if (want < kit - 1) box.scrollTo({ top: want, behavior: calm ? 'auto' : 'smooth' });
    } catch { /* stays as the kit left it */ }
  };
  const on = (e: Event) => {
    const el = e.target as Element | null;
    if (!el || !box.contains(el) || el === box) return;
    if (!timer) from = box.scrollTop;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fix(el), 0);
  };
  box.addEventListener('vgp_onfocus', on, true);
  box.addEventListener('focusin', on, true);
  return () => { box.removeEventListener('vgp_onfocus', on, true); box.removeEventListener('focusin', on, true); if (timer) clearTimeout(timer); };
}
