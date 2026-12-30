// NovaHome's look: the palette, the text's size, reduced motion and the game's colours of the console's shared look
// (ui/console.tsx: `cx.look.v1`, or NovaHome's own `cx.look.v1.NovaHome`), set in Settings › Appearance of any
// console plugin. The size and the motion are also read from the root of Steam's main window while an older ConsoleDeck
// writes them there (--cx-text-scale, --cx-motion); the look's own, when it sets them, come first. NovaHome's texts grow by
// the size (layout.ts fontOf, sizes), its loops stop with reduced motion (motion.ts).
// A page asks `useConsoleLook()`; it reads again when the look changes, or a style of the window's head (ConsoleDeck).
import { useEffect, useRef, useState } from 'react';
import { findSP } from '@decky/ui';
import { CX_LOOK_KEY, cxLookOf, cxLookSave, useLook, type CxPlace } from './ui/console';
import { densityOf, setTextScale, textScale } from './layout';
import { consoleStill } from './motion';
import { LOOK_ID, lookFromPrefs } from './accent';

export { LOOK_ID } from './accent';

// `scene`: « Couleurs du jeu » — the home's backdrop and Découvrir's scene take the game's hue, bounded.
// `d`: « Densité » as a number (1 « Aérée », 0.85 « Compacte »), for what the home computes itself (layout.ts).
export type Look = { t: number; still: boolean; scene: boolean; d: number };

const rootOf = (): HTMLElement | null => {
  try { return findSP()?.document?.documentElement ?? null; } catch { /* no main window */ }
  try { return document.documentElement; } catch { return null; }
};

// The last look read. Reading it is a computed style, which forces a style pass of the whole window: 17 ms measured in the very
// frame of a return to the home. A page that opens draws with the last one, and reads it again once it is drawn.
let kept: Look | null = null;
/** The look's values now (and the text scale kept for fontOf). */
export function readLook(): Look {
  let t = '', m = '', d = '';
  try {
    const el = rootOf(), view = el?.ownerDocument?.defaultView;
    if (el && view) {
      const cs = view.getComputedStyle(el);
      t = cs.getPropertyValue('--cx-text-scale'); m = cs.getPropertyValue('--cx-motion'); d = cs.getPropertyValue('--cx-density');
    }
  } catch { /* unreadable: the defaults */ }
  const mine = cxLookOf(LOOK_ID);
  setTextScale(mine.text ? mine.text / 100 : t);
  return kept = { t: textScale(), still: mine.calm !== undefined ? mine.calm : consoleStill(m), scene: mine.game?.scene !== false,
    d: densityOf(mine.density ? (mine.density === 'compact' ? 0.85 : 1) : d) };
}

export function useConsoleLook(): Look {
  const late = useRef(!!kept);   // drawn first with the look kept
  const [look, setLook] = useState(() => kept ?? readLook());
  const { look: chosen } = useLook(LOOK_ID, 'home');
  useEffect(() => {
    let head: Element | null = null;
    try { head = rootOf()?.ownerDocument?.head ?? null; } catch { head = null; }
    const again = () => { const n = readLook(); setLook((o) => (o.t === n.t && o.still === n.still && o.scene === n.scene && o.d === n.d ? o : n)); };
    let soon: ReturnType<typeof setTimeout> | undefined;
    if (late.current) { late.current = false; soon = setTimeout(again, 150); } else again();
    if (!head || typeof MutationObserver !== 'function') return () => clearTimeout(soon);
    // once per burst of changes (Steam adds styles in groups), 150 ms after the last one
    const watch = new MutationObserver(() => { clearTimeout(soon); soon = setTimeout(again, 150); });
    try { watch.observe(head, { childList: true, subtree: true, characterData: true }); } catch { /* nothing to watch */ }
    return () => { clearTimeout(soon); watch.disconnect(); };
  }, [chosen]);
  return look;
}

/** The custom properties of a NovaHome root in its place (accent.ts PLACE): spread them on its style. */
export function usePlaceLook(place: CxPlace): Record<string, string> {
  return useLook(LOOK_ID, place).vars as Record<string, string>;
}

/** Once, when NovaHome loads: its former own choices become the console's look, when nothing is set there yet
 *  (accent.ts lookFromPrefs). The mark `cx.look.v1.taken.NovaHome` says it was done. */
export const LOOK_TAKEN_KEY = `${CX_LOOK_KEY}.taken.${LOOK_ID}`;
export function takeOverOldChoices(withConsoleDeck: boolean, store: Storage | null = (globalThis as any).localStorage ?? null): boolean {
  try {
    if (!store || store.getItem(LOOK_TAKEN_KEY)) return false;
    store.setItem(LOOK_TAKEN_KEY, '1');
    let saved: any = null;
    try { saved = JSON.parse(store.getItem('nova-home-prefs') || 'null'); } catch { saved = null; }
    const look = lookFromPrefs(saved, withConsoleDeck, store.getItem(CX_LOOK_KEY) != null);
    if (!look) return false;
    cxLookSave(LOOK_ID, look);
    return true;
  } catch { return false; }
}
