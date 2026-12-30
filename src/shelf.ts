// A row of a Steam collection under the strip of games (an option, off by default). The collection is chosen in
// the quick access menu among the player's own collections and Favorites, as Steam's library shows them
// (`collectionStore.userCollections`, the same store steam.ts already reads for the recent games and Favorites); its games
// are read once when the home opens, the hidden ones left out (hidden.ts), sorted by name like Steam's library. Nothing is
// asked of any server, nothing is written to the collection.
// Nothing here imports Steam or Decky: this file also runs as it is under Node.
export type Choice = { id: string; name: string; count: number };
export type Game = { appid: number; display_name: string; app_type: number; sort_as?: string };
export const LIMIT = 24;
const KINDS = new Set([1, 2, 1073741824]);   // games, software, non-Steam shortcuts (steam.ts)

const size = (c: any): number => {
  try { const v = c?.visibleApps; if (Array.isArray(v)) return v.length; const a = c?.apps; return typeof a?.size === 'number' ? a.size : 0; } catch { return 0; }
};

/** The collections that can be chosen: Favorites first, then the player's own, by name; none when Steam does not say. */
export function choices(store: any): Choice[] {
  const out: Choice[] = [];
  const add = (c: any) => {
    try {
      const id = typeof c?.id === 'string' ? c.id : '', name = typeof c?.displayName === 'string' ? c.displayName.trim().slice(0, 80) : '';
      if (id && name && !out.some((o) => o.id === id)) out.push({ id, name, count: size(c) });
    } catch { /* that one unreadable */ }
  };
  try { add(store?.GetCollection?.('favorite')); } catch { /* no Favorites */ }
  let own: any[] = [];
  try { own = [...(store?.userCollections ?? [])]; } catch { own = []; }
  own.filter(Boolean).sort((a, b) => String(a?.displayName ?? '').localeCompare(String(b?.displayName ?? ''), undefined, { sensitivity: 'base' })).forEach(add);
  return out;
}

/** The name of a collection, '' when it is not there any more. */
export function nameOf(store: any, id: string): string {
  if (!id) return '';
  try { const c = store?.GetCollection?.(id); return typeof c?.displayName === 'string' ? c.displayName.trim().slice(0, 80) : ''; } catch { return ''; }
}

/** The games of the row: the collection's visible games that the home can show, not hidden, by name; `limit` at most.
 *  None for '' (no row), or a collection that is not there any more. */
export function games<T extends Game>(store: any, id: string, hidden: number[], limit = LIMIT): T[] {
  if (!id) return [];
  let list: T[] = [];
  try { list = [...(store?.GetCollection?.(id)?.visibleApps ?? [])]; } catch { return []; }
  const key = (a: T) => String(a.sort_as || a.display_name || '');
  const out = new Set((Array.isArray(hidden) ? hidden : []).map((n) => Number(n) >>> 0));   // hidden.ts: ids unsigned
  return list.filter((a) => a && a.appid && KINDS.has(a.app_type) && !out.has(a.appid >>> 0))
    .sort((a, b) => key(a).localeCompare(key(b), undefined, { sensitivity: 'base', numeric: true }) || a.appid - b.appid)
    .slice(0, Math.max(0, limit));
}
