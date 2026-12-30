// « Phone mic » on the Friends page — a shortcut to Decky Mobile Mic (plugin folder `micyou-decky`), which turns the
// phone into the console's microphone. Read in its public sources (github.com/Cobesz/decky-mobile-mic, src/index.tsx and
// plugin.json): its frontend exposes nothing to other plugins (no route, no global, no event) and its
// backend methods (`start_server`, `get_connection_details`…) are reachable only through its own `callable`s. Calling
// them from NovaHome would mean driving its server (not authenticated, by its author's words) behind its back, and
// drawing its QR again: that is its job. So the shortcut opens its own panel, in Decky's tab of the quick access menu,
// the way Decky's own list of plugins does (`deckyState.setActivePlugin`, then the Decky tab) — the QR is there.
// Shown only when the plugin is loaded. Nothing here imports Steam or Decky: this file also runs as it is under Node.

export const NAME = 'Decky Mobile Mic';
const DECKY_TAB = 999;   // QuickAccessTab.Decky

const norm = (s: unknown) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const KNOWN = new Set([norm(NAME), 'micyoudecky', 'deckymobilemic']);

/** The plugin as Decky loaded it (its exact name, for Decky), or ''. */
export function loadedName(loader: any): string {
  try {
    const list = loader?.plugins;
    if (!list || typeof list.length !== 'number') return '';
    for (const p of Array.from(list as ArrayLike<any>)) if (KNOWN.has(norm(p?.name))) return String(p.name);
  } catch { /* not readable */ }
  return '';
}

/** Opens its panel: Decky's tab of the quick access menu, on the plugin. False when it is not there (nothing opened). */
export function open(loader: any, openQuickAccess: (tab: number) => void): boolean {
  const name = loadedName(loader);
  if (!name) return false;
  try { loader?.deckyState?.setActivePlugin?.(name); } catch { /* Decky's tab opens on its list */ }
  try { openQuickAccess(DECKY_TAB); return true; } catch { return false; }
}
