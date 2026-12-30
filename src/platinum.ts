// « Platinum » on the home: a quiet mark on the tile of a game whose achievements are all unlocked.
// Read in what Steam already keeps for its library, `window.appAchievementProgressCache` (its map
// `m_achievementProgress.mapCache`: per app id { unlocked, total, percentage, all_unlocked, … }). Public uses:
// - Completionist (jparisio/Completionist, src/index.tsx): `BGameHasAchievements(appid)`, `RequestCacheUpdate(appid)`,
// `m_achievementProgress.mapCache.get(appid).all_unlocked`;
// - TabMaster (Tormak9970/TabMaster, src/components/filters/Filters.tsx): `mapCache.get(appid).unlocked`,
// `GetAchievementProgress(appid)`.
// Unlike Completionist, nothing scans the library and nothing listens to achievements during a game: only the games of
// the strip are looked at, when the home is shown (never while a game runs), a lookup in Steam's map. A game Steam has
// not cached yet is asked once (RequestCacheUpdate), one at a time, and not again for 10 minutes. What was seen is kept
// for the session (the tile shows its mark at once when the home comes back).
// Nothing here imports Steam or Decky: this file also runs as it is under Node.

export const cacheOf = (scope: any = globalThis): any => { try { return scope?.appAchievementProgressCache; } catch { return undefined; } };
const steamApp = (id: any): number => { const n = Number(id); return Number.isInteger(n) && n > 0 && n < 0x80000000 ? n : 0; };

// true: all unlocked; false: not all (or no achievements); undefined: Steam has not said yet.
export function allUnlocked(cache: any, appid: any): boolean | undefined {
  const id = steamApp(appid);
  if (!id) return false;
  try {
    const e = cache?.m_achievementProgress?.mapCache?.get?.(id);
    if (!e || typeof e !== 'object') return undefined;
    if (e.all_unlocked === true) return true;
    const total = Number(e.total), unlocked = Number(e.unlocked);
    return Number.isFinite(total) && total > 0 && Number.isFinite(unlocked) && unlocked >= total;
  } catch { return undefined; }
}

const seen = new Map<number, boolean>();     // app id -> all unlocked, as last read (this session)
const asked = new Map<number, number>();     // app id -> when Steam was last asked to cache it (ms)
export const AGAIN = 600000;

// The ones of `ids` known to be all unlocked (from what was last read: no call to Steam).
export function known(ids: number[]): Set<number> {
  return new Set(ids.filter((id) => seen.get(id) === true));
}

// Reads Steam's map for `ids` (the tiles shown); returns those all unlocked, and those Steam should be asked for.
export function read(ids: number[], cache: any = cacheOf(), now = Date.now()): { done: Set<number>; ask: number[] } {
  const done = new Set<number>(), ask: number[] = [];
  for (const raw of ids) {
    const id = steamApp(raw);
    if (!id) continue;
    const all = allUnlocked(cache, id);
    if (all !== undefined) { seen.set(id, all); if (all) done.add(id); continue; }
    if (seen.get(id) === true) done.add(id);
    let has: any;
    try { has = typeof cache?.BGameHasAchievements === 'function' ? cache.BGameHasAchievements(id) : undefined; } catch { has = undefined; }
    if (has === false) { seen.set(id, false); continue; }
    if (has === true && typeof cache?.RequestCacheUpdate === 'function' && now - (asked.get(id) ?? -Infinity) >= AGAIN) ask.push(id);
  }
  return { done, ask };
}

// Asks Steam, one game after the other, to cache the ones it has not; `alive()` false stops at once (the home hidden, a
// game started). `after` is told when one more was asked.
export async function fill(ids: number[], alive: () => boolean, after: () => void, cache: any = cacheOf()): Promise<void> {
  for (const id of ids) {
    if (!alive()) return;
    asked.set(id, Date.now());
    let late: any;
    try { await Promise.race([Promise.resolve().then(() => cache.RequestCacheUpdate(id)), new Promise((r) => { late = setTimeout(r, 3000); })]); } catch { /* left unknown */ }
    clearTimeout(late);
    if (!alive()) return;
    after();
  }
}

// The session forgotten (a fresh start).
export function forget() { seen.clear(); asked.clear(); }
