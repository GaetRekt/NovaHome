// Steam's own gamepad focus, given to an element of a NovaHome page (shared by the home and the chat page).
// The navigation node of an element (or of its nearest parent that has one) is found in the navigation trees of Steam's
// focus controller (the active context, the last one, then all of them: at Steam's start none may be active yet), and
// asked to take the focus (« BTakeFocus », as Steam's own buttons do). The page's own focus follows (`focus()`), so that
// the element wears it even where Steam's controller could not be reached.
import { getFocusNavController } from '@decky/ui';

function navTrees(): any[] {
  const out: any[] = [];
  try {
    const ctl: any = getFocusNavController();
    for (const c of [ctl?.m_ActiveContext, ctl?.m_LastActiveContext, ...(Array.isArray(ctl?.m_rgAllContexts) ? ctl.m_rgAllContexts : [])])
      for (const t of c?.m_rgGamepadNavigationTrees || []) if (t && !out.includes(t)) out.push(t);
  } catch { /* no controller */ }
  return out;
}

export function steamFocus(el: HTMLElement): boolean {
  try {
    const nodes = new Map<Element, any>(), seen = new Set<any>();
    const stack = navTrees().map((t) => t?.m_Root || t?.Root).filter(Boolean);
    while (stack.length && seen.size < 20000) {
      const n = stack.pop(); if (!n || seen.has(n)) continue; seen.add(n);
      const e = n.m_element || n.Element; if (e) nodes.set(e, n);
      for (const c of n.m_rgChildren || n.Children || []) stack.push(c);
    }
    for (let t: HTMLElement | null = el, d = 0; t && d < 4; t = t.parentElement, d++) {
      const n = nodes.get(t); if (!n) continue;
      if (typeof n.BTakeFocus === 'function') return n.BTakeFocus(3) !== false;
      if (typeof n.TakeFocus === 'function') { n.TakeFocus(3); return true; }
      return false;
    }
  } catch { /* left to the page */ }
  return false;
}

// Steam's focus, then the page's: the element takes the focus whichever of the two answers.
export function focusOn(el: HTMLElement | null | undefined): boolean {
  if (!el || !el.isConnected) return false;
  const steam = steamFocus(el);
  try { if (el.ownerDocument.activeElement !== el) el.focus({ preventScroll: false }); } catch { /* left as it is */ }
  return steam || el.ownerDocument.activeElement === el;
}

/** Steam's focus left on the home's root instead of one of its buttons. When the button that held
 *  it goes away (a game uninstalled, hidden or moved while the console rested, the strip made again at the wake, « Resume »
 *  gone), Steam hands the focus to the nearest navigation node still there: the home's own page (the Panel that holds the
 *  home's root) or one of its rows. Nothing then wears the focus and A does nothing. True for such a node: one that holds
 *  the home's root, or one inside it that holds other focusable nodes (a row, never a button). A focus anywhere else (a
 *  menu, a dialog, the screensaver, ConsoleDeck's rest, another page) is left alone.
 *  Takes only what the DOM gives (`contains`, `querySelector`): runs as it is under Node. */
export function strayedOnRoot(focused: any, root: any): boolean {
  try {
    if (!focused || !root || focused === root.ownerDocument?.body || focused === root.ownerDocument?.documentElement) return false;
    if (focused !== root && focused.contains?.(root)) return true;
    return !!root.contains?.(focused) && !!focused.querySelector?.('.Focusable');
  } catch { return false; }
}
