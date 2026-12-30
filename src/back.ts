// B goes really back. NovaHome's own pages (Friends, a chat, its
// settings) go back where they were opened from — the home, a page of ConsoleDeck, the quick access menu over a game's
// page — by Steam's own history (`NavigateBack`), and to a fixed route only when nothing of this session stands before the
// page (Steam or the plugin just started on it). Steam's own pages opened from the home (the library, the downloads, the search, the
// captures) already come back to it by that history: nothing of ours is needed there.
// Nothing here imports Steam or Decky: this file also runs as it is under Node.

export type Nav = { Navigate: (path: string) => void; NavigateBack: () => void };

// Steam's history of its main window is the browser's (`m_history`: length, action, location, listen — no index):
// its length counts the entries of every session of the window (often hundreds at the home), so « more than one entry »
// said nothing about where the page stands. Where the page stands is followed instead, from the plugin's start: the keys of
// the entries pushed since, and the position in them — a push adds one after it, a replace changes it, a pop (back or
// forward) finds its key again, or starts over from it when it is older than the plugin. B goes back in the history only
// when an entry of this session stands before the page; else to the fixed route.
let keys: string[] = [];
let at = -1;
const keyOf = (loc: any) => { try { return String(loc?.key || `${loc?.pathname ?? ''}${loc?.search ?? ''}`); } catch { return ''; } };
const historyOf = (scope: any) => { try { return scope?.SteamUIStore?.WindowStore?.GamepadUIMainWindowInstance?.m_history; } catch { return undefined; } };

/** One move of the history (history's `listen`: the new location and 'PUSH' | 'REPLACE' | 'POP'). */
export function step(loc: any, action: string) {
  const key = keyOf(loc);
  if (action === 'PUSH') { keys = keys.slice(0, at + 1); keys.push(key); at = keys.length - 1; return; }
  if (action === 'REPLACE') { if (at < 0) { keys = [key]; at = 0; } else keys[at] = key; return; }
  const found = keys.lastIndexOf(key);
  if (found >= 0) at = found;
  else { keys = [key]; at = 0; }   // an entry from before the plugin started: nothing of ours stands before it
}

/** Started with the plugin: follows Steam's history from where it stands; returns what stops it. */
export function track(scope: any = globalThis): () => void {
  keys = []; at = -1;
  const h = historyOf(scope);
  if (!h || typeof h.listen !== 'function') return () => undefined;
  keys = [keyOf(h.location)]; at = 0;
  let off: any;
  // history 4 calls (location, action); history 5 ({ location, action })
  const heard = (a: any, b?: string) => { try { if (typeof b === 'string') step(a, b); else step(a?.location, String(a?.action || '')); } catch { /* not followed */ } };
  try { off = h.listen(heard); } catch { return () => undefined; }
  return () => { try { off?.(); } catch { /* gone */ } keys = []; at = -1; };
}

/** An entry of this session stands before the page shown: Steam's back lands on it. */
export const canGoBack = () => at > 0;

/** B on one of NovaHome's pages: back in Steam's history, else to `fallback`. */
export function goBack(nav: Nav, fallback: string) {
  try { if (canGoBack()) { nav.NavigateBack(); return; } } catch { /* the fixed route below */ }
  try { nav.Navigate(fallback); } catch { /* left here */ }
}

// NovaHome's Friends page opened by the home's round button: B there brings the focus back to that button.
const marks = new Set<string>();
export const markFromHome = (route: string) => { marks.add(route); };
export const unmark = (route: string) => { marks.delete(route); };
export const fromHome = (route: string) => marks.has(route);
