// « Bibliothèque » on the dock opens the library's « Jouables » tab when there is one: a tab of TabMaster
// (made by the console's guide) that holds everything that can be played now — Steam's installed games, GameDeck's
// installed ones and ROMDeck's. Steam opens a library tab at /library/tab/<id>; TabMaster gives its tabs to Steam with
// their own ids, read from its backend (`get_tabs`, a read only: NovaHome never writes TabMaster's settings).
// No TabMaster, no such tab, a hidden one or no answer within 0.7 s: the library as before (/library).
// Nothing here imports Steam or Decky: this file also runs as it is under Node.
export const LIBRARY = '/library';
// The tab's title in the languages of the console (the guide names it « Jouables »); compared without case or accents.
export const TITLES = ['Jouables', 'Playable', 'Playables'];
const plain = (s: unknown) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

/** The id of the « Jouables » tab among TabMaster's tabs ({ <id>: { title, position, … } }); '' when there is none shown. */
export function playableTab(tabs: unknown): string {
  if (!tabs || typeof tabs !== 'object' || Array.isArray(tabs)) return '';
  const want = new Set(TITLES.map(plain));
  let best = '', at = Infinity;
  try {
    for (const [key, t] of Object.entries(tabs as Record<string, any>)) {
      if (!t || typeof t !== 'object' || !want.has(plain(t.title))) continue;
      const pos = Number(t.position);
      if (Number.isFinite(pos) && pos < 0) continue;   // hidden in TabMaster
      const id = typeof t.id === 'string' && t.id ? t.id : key;
      if (!/^[\w-]{1,80}$/.test(id)) continue;
      const p = Number.isFinite(pos) ? pos : 999;
      if (p < at) { best = id; at = p; }
    }
  } catch { return ''; }
  return best;
}

/** Where « Bibliothèque » leads: the tab when known, else the library. */
export const libraryRoute = (tab: string) => (tab ? `${LIBRARY}/tab/${tab}` : LIBRARY);

/** TabMaster's tabs, asked of its backend through Decky (only when TabMaster is loaded); null without an answer in `ms`. */
export async function readTabs(scope: any = globalThis, ms = 700): Promise<unknown> {
  try {
    const loaded = scope?.DeckyPluginLoader?.plugins;
    const backend = scope?.DeckyBackend;
    if (!Array.isArray(loaded) || !loaded.some((p: any) => p?.name === 'TabMaster') || typeof backend?.call !== 'function') return null;
    let timer: any;
    try {
      return await Promise.race([backend.call('loader/call_plugin_method', 'TabMaster', 'get_tabs'),
        new Promise((resolve) => { timer = setTimeout(() => resolve(null), ms); })]);
    } finally { clearTimeout(timer); }
  } catch { return null; }
}

/** The route of « Bibliothèque » now (read again at each press: the tab may have been made, renamed or hidden). */
export async function libraryTarget(scope: any = globalThis, ms = 700): Promise<string> {
  return libraryRoute(playableTab(await readTabs(scope, ms)));
}
