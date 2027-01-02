// NovaHome's patch of Steam's home stays the last of its route. Decky plays the patches of a route in the order they came,
// each on what the one before gave; a plugin that changes Steam's own home (SteamGridDB: square capsules, the first
// picture as wide as the others) and adds its patch after NovaHome's would then work on NovaHome's page, which is not what
// it was written for — the page did not draw. Back at the end each time another comes after: that plugin's patch is played on
// Steam's home, which NovaHome replaces, and counts again as soon as NovaHome is turned off. Nothing of it is taken away.
// Decky's own list is internal: when it cannot be read, the order stays as it is.

/** Re-adds at most, between two switches of the home: two plugins that both want the last place never turn for ever. */
export const MOST = 20;

type State = { _routePatches?: { get?: (path: string) => Iterable<unknown> | undefined }; eventBus?: EventTarget };

/** True when another patch came after `mine` on this route. */
export function passed(state: State | undefined, path: string, mine: unknown): boolean {
  try {
    const list = Array.from(state?._routePatches?.get?.(path) ?? []);
    const at = list.indexOf(mine);
    return at >= 0 && at < list.length - 1;
  } catch { return false; }
}

/** Looks now, then each time Decky says that its routes changed (told at once, before the page is drawn again). What it gives
 * back stops it. `mine`: the patch in place (undefined when there is none); `again`: takes it away and adds it back. */
export function keepLast(state: State | undefined, path: string, mine: () => unknown, again: () => void): () => void {
  let left = MOST, busy = false;
  const look = () => {
    if (busy || left <= 0) return;             // our own change is told too
    const p = mine();
    if (!p || !passed(state, path, p)) return;
    left--; busy = true;
    try { again(); } catch { /* the order stays */ } finally { busy = false; }
  };
  const bus = state?.eventBus;
  try { bus?.addEventListener?.('update', look); } catch { /* looked at once only */ }
  look();
  return () => { try { bus?.removeEventListener?.('update', look); } catch { /* gone */ } };
}
