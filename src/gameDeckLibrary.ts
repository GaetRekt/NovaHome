// Installed GameDeck shortcuts, keyed by their Steam shortcut ID. Read the local library as a batch.
import { callLocal, pluginBackend } from './deckyLocal';

export const LIBRARY_CHANGED = 'gamedeck-catalog-changed';
export type Entry = { state: 'present' | 'offline' | 'missing' | 'degraded' | 'unknown'; gameId?: string };

export function project(rows: unknown): Map<number, Entry> {
  const result = new Map<number, Entry>();
  if (!Array.isArray(rows)) return result;
  for (const row of rows) {
    const raw = Number(row?.steam_appid), id = raw >>> 0;
    if (!Number.isInteger(raw) || raw < -0x80000000 || raw > 0xffffffff || id < 0x80000000) continue;
    const state = row?.installation_state;
    const gameId = typeof row?.id === 'string' && row.id.trim() ? row.id : undefined;
    if (state === 'offline' || state === 'missing' || state === 'degraded') result.set(id, { state, gameId });
    else if (row?.install_present === false) result.set(id, { state: 'missing', gameId });
    else result.set(id, { state: state === 'present' || row?.install_present === true ? 'present' : 'unknown', gameId });
  }
  return result;
}

export function unavailable(entry?: Entry): boolean {
  return entry?.state === 'offline' || entry?.state === 'missing' || entry?.state === 'degraded';
}

/** The Steam app id in the store of each game GameDeck has installed (`store_appid`),
 *  with its shortcut's id: a game of the Steam Store installed by GameDeck is never offered « À acheter ». A row whose
 *  game is offline, missing or degraded is left out. */
export function storeIdsOf(rows: unknown): Map<number, number> {
  const out = new Map<number, number>();
  if (!Array.isArray(rows)) return out;
  for (const row of rows) {
    const store = Number(row?.store_appid), raw = Number(row?.steam_appid);
    if (!Number.isInteger(store) || store <= 0 || store >= 0x80000000) continue;
    const state = row?.installation_state;
    if (state === 'offline' || state === 'missing' || state === 'degraded' || row?.install_present === false) continue;
    const id = Number.isInteger(raw) ? raw >>> 0 : 0;
    if (!out.has(store)) out.set(store, id >= 0x80000000 ? id : 0);
  }
  return out;
}

let snapshot = new Map<number, Entry>(), loadedAt = 0;
let storeIds = new Map<number, number>();
export const currentStoreIds = () => storeIds;
/** The number in Steam's store of a game GameDeck installed, by its shortcut's. */
export const storeIdOf = (shortcut: number): number | undefined => { for (const [store, id] of storeIds) if (id && id === shortcut >>> 0) return store; return undefined; };
let pending: Promise<Map<number, Entry>> | undefined;

export const currentLibrary = () => snapshot;

export async function readLibrary(force = false, scope: any = globalThis): Promise<Map<number, Entry>> {
  const backend = pluginBackend('GameDeck', scope);
  if (!backend) {
    snapshot = new Map(); storeIds = new Map(); loadedAt = 0;
    return snapshot;
  }
  if (pending) return pending;
  if (!force && Date.now() - loadedAt < 30_000) return snapshot;
  pending = callLocal(backend, 'GameDeck', 'get_library')
    .then((rows) => {
      if (Array.isArray(rows)) { snapshot = project(rows); storeIds = storeIdsOf(rows); loadedAt = Date.now(); }
      return snapshot;
    }).catch(() => snapshot).finally(() => { pending = undefined; });
  return pending;
}

// Resolve the same launcher that GameDeck's native Play button uses, only after an explicit play action.
export async function playTarget(entry?: Entry, scope: any = globalThis): Promise<'shortcut' | 'details' | number> {
  if (unavailable(entry)) return 'details';
  if (!entry?.gameId) return 'shortcut';
  const rawAccount = String(scope?.App?.m_CurrentUser?.strSteamID ?? '');
  const account = /^\d{17}$/.test(rawAccount) ? Number(BigInt(rawAccount) & 0xffffffffn) : 0;
  const backend = scope?.DeckyBackend;
  if (!account || typeof backend?.call !== 'function') return 'details';

  try {
    const reply = await callLocal(backend, 'GameDeck', 'get_community_launcher_plays', entry.gameId, account);
    if (!reply?.ok) return 'details';
    if (reply.through !== true) return 'shortcut';
    for (const row of Array.isArray(reply.items) ? reply.items : []) {
      const id = Number(row?.app_id) >>> 0;
      if (!Number.isInteger(row?.app_id) || id < 0x80000000 || !/^community-[0-9a-f]{24}$/.test(String(row?.pair_id || '')) || !String(row?.name ?? '').trim()) continue;
      const store = scope?.appStore;
      if (store?.GetAppOverviewByAppID?.(id) || store?.m_mapApps?.get?.(id)) return id;
    }
    return 'details';
  } catch { return 'details'; }
}
