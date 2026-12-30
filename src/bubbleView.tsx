// The call bubble drawn over the game (bubble.ts decides, bubblePage.ts is its page). A global component of Decky
// (it stays mounted during a game) that holds, for the length of a call in a game, a BrowserView of Steam's main window:
// `SteamUIStore.WindowStore.GamepadUIMainWindowInstance.CreateBrowserView`, placed with `SetBounds` in the CSS pixels of
// that window (1500 × 844 on a 1080p screen), never focused (the game keeps the controller).
// While the bubble shows, Steam is asked to keep its main window composed over the game (UI composition
// « Notification », the hook Steam's own notifications use, found as MediaDeck and decky-pip find it); hidden, the
// request is withdrawn and gamescope shows the game alone. Nothing is drawn in Steam's pages here.
import { useEffect, useRef, useState } from 'react';
import { Router } from '@decky/ui';
import { useComposition, mainWindow as steamMainWindow } from './ui/steamInternals';
import * as bubble from './bubble';
import * as page from './bubblePage';
import { LOOK_ID, bubbleTokens } from './accent';
import { cxLookOf } from './ui/console';

const NOTIFICATION = 1;   // EUIComposition.Notification
// Steam's composition asked by steamInternals (src/ui/steamInternals.ts): the main window's CompositionStateStore,
// the same methods on both of Steam's clients, one name per view; the old hook is only its fallback.
// Mounted only while the bubble shows: Steam composes its window over the game for that time only.
function Compose() { useComposition(NOTIFICATION, 'NovaHome.bubble'); return null; }

function mainWindow(): any {
  try { return steamMainWindow() || (Router as any)?.WindowStore?.GamepadUIMainWindowInstance || null; } catch { return null; }
}
// The look's colours of Friends and Chats (the console's palette, or NovaHome's own: accent.ts bubbleTokens).
function tokens() {
  try { return bubbleTokens(cxLookOf(LOOK_ID)); } catch { return page.DEFAULT_TOKENS; }
}

export function CallBubble() {
  const [st, setSt] = useState(bubble.state());
  useEffect(() => bubble.subscribe(setSt), []);
  const view = useRef<{ v: any; b: any; url: string; at: string } | null>(null);
  // the view lives as long as the call in a game (or « Try »)
  useEffect(() => {
    if (!st.view) return;
    const win = mainWindow();
    if (typeof win?.CreateBrowserView !== 'function') return;
    let v: any;
    try { v = win.CreateBrowserView('novahome-bubble'); } catch { return; }
    const b = v?.GetBrowser?.() || v;
    view.current = { v, b, url: '', at: '' };
    try { b.SetFocus?.(false); } catch { /* the game keeps the controller */ }
    try { b.SetVisible?.(false); } catch { /* shown below */ }
    return () => {
      try { b.SetVisible?.(false); } catch { /* going */ }
      try { v.Destroy?.(); } catch { /* gone with Steam */ }
      view.current = null;
    };
  }, [st.view]);
  // its page (the fragment changes, not the page), its place, shown or hidden
  useEffect(() => {
    const c = view.current;
    if (!c || !st.view) return;
    const url = page.url({ name: st.name, network: st.network, speaking: st.speaking, muted: st.muted, lang: st.lang, tokens: tokens(), calm: st.calm });
    if (url !== c.url) { try { (c.v?.LoadURL ? c.v : c.b).LoadURL(url); c.url = url; } catch { /* left as it was */ } }
    const win = mainWindow(), bw = win?.BrowserWindow || win?.m_BrowserWindow || null;
    const r = page.rect(st.corner, { width: bw?.innerWidth || 1280, height: bw?.innerHeight || 800 });
    const at = `${r.x},${r.y},${r.width},${r.height}`;
    if (at !== c.at) { try { c.b.SetBounds(r.x, r.y, r.width, r.height); c.at = at; } catch { /* keeps its place */ } }
    try { c.b.SetVisible?.(st.show); } catch { /* as it was */ }
  });
  return st.view && st.show ? <Compose /> : null;
}
