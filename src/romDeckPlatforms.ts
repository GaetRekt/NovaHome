import { callLocal, pluginBackend } from './deckyLocal';

export type Platform = { system: string; label: string };

export function platformsOf(rows: unknown): Map<number, Platform> {
  const result = new Map<number, Platform>();
  if (!Array.isArray(rows)) return result;
  for (const row of rows) {
    const raw = Number(row?.app_id), id = raw >>> 0;
    if (!Number.isInteger(raw) || raw < -0x80000000 || raw > 0xffffffff || id < 0x80000000) continue;
    const system = typeof row?.system === 'string' ? row.system.trim().toLowerCase() : '';
    const label = typeof row?.label === 'string' ? row.label.replace(/\s+/gu, ' ').trim().slice(0, 60) : '';
    if (/^[a-z0-9_-]{1,32}$/.test(system) && label) result.set(id, { system, label });
  }
  return result;
}

const platformKey = (name: string) => name.normalize('NFKC').toLowerCase().replace(/[\s_-]+/gu, '');

export function gameTitle(title: string, platform?: Platform): string {
  if (!platform) return title;
  const suffix = /\s+\(([^()]+)\)\s*$/u.exec(title);
  if (!suffix) return title;
  const key = platformKey(suffix[1]);
  if (key !== platformKey(platform.system) && key !== platformKey(platform.label)) return title;
  return title.slice(0, suffix.index).trimEnd() || title;
}

let snapshot = new Map<number, Platform>(), loadedAt = 0;
let pending: Promise<Map<number, Platform>> | undefined;

export const currentPlatforms = () => snapshot;

// ROMDeck exposes the platform labels of its present, managed shortcuts without reading artwork or searching a catalog.
export async function readPlatforms(scope: any = globalThis): Promise<Map<number, Platform>> {
  const backend = pluginBackend('ROMDeck', scope);
  if (!backend) {
    snapshot = new Map(); loadedAt = 0;
    return snapshot;
  }
  if (pending) return pending;
  if (Date.now() - loadedAt < 30_000) return snapshot;
  pending = callLocal(backend, 'ROMDeck', 'get_steam_collection_rows')
    .then((rows) => {
      if (Array.isArray(rows)) { snapshot = platformsOf(rows); loadedAt = Date.now(); }
      return snapshot;
    }).catch(() => snapshot).finally(() => { pending = undefined; });
  return pending;
}
