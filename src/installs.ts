// A game of the strip being installed or updated wears a bar and a percentage on its tile.
// - Steam: the download in progress (downloadsStore.DownloadOverview, the one the ring of the Downloads button already
// reads) for its own game, and for the others the state Steam keeps in each game's overview (its local client data:
// display status and percentage, what the library shows on its own capsules).
// - GameDeck: the feed it already pushes to every page (gamedeckTransfers.ts); one of its games is found by the
// launcher its shortcut starts (GameDeck names it « catalog-<id>.sh »). A title can identify an older feed only
// when the visible shortcut is known to belong to GameDeck and has no competing match.
// Read by the home at most every 2 s, and only while something installs (home.tsx, useInstalls).
// Nothing here imports Steam or Decky: this file also runs as it is under Node.
export type Phase = 'download' | 'install' | 'update' | 'verify' | 'queued' | 'paused';
export type Progress = { phase: Phase; pct?: number; from: 'steam' | 'gamedeck' };

// Steam's EDisplayStatus (@decky/ui, globals/steam-client/App): the states that are an install or an update on the way.
const STEAM_PHASES: Record<number, Phase> = { 3: 'install', 5: 'verify', 6: 'update', 7: 'download', 18: 'paused', 19: 'queued', 22: 'paused', 23: 'queued' };

const num = (v: any) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const share = (done: number, total: number) => (total > 0 ? Math.max(0, Math.min(1, done / total)) : undefined);

function local(o: any): any {
  if (!o) return undefined;
  try {
    const list = Array.isArray(o.per_client_data) ? o.per_client_data : [];
    return o.local_per_client_data || list.find((c: any) => String(c?.clientid) === '0') || o.selected_per_client_data || undefined;
  } catch { return undefined; }
}

/** The installs and updates Steam has on the way among these games (their app ids). */
export function steamProgress(ids: number[], scope: any = globalThis): Map<number, Progress> {
  const out = new Map<number, Progress>();
  let o: any;
  try { o = scope.downloadsStore?.DownloadOverview; } catch { o = undefined; }
  const active = num(o?.update_appid);
  for (const id of ids) {
    if (!id) continue;
    if (active && id === active) {
      const pct = share(num(o.update_bytes_downloaded), num(o.update_bytes_to_download)) ?? share(num(o.update_bytes_processed), num(o.update_bytes_to_process));
      out.set(id, { phase: o.paused ? 'paused' : o.update_is_install ? 'install' : 'update', pct, from: 'steam' });
      continue;
    }
    let over: any;
    try { over = scope.appStore?.GetAppOverviewByAppID?.(id); } catch { over = undefined; }
    const c = local(over);
    const status = num(c?.display_status ?? over?.display_status);
    const phase = STEAM_PHASES[status];
    if (!phase) continue;
    const bytes = share(num(c?.bytes_downloaded), num(c?.bytes_total));
    const told = num(c?.status_percentage ?? over?.status_percentage);
    out.set(id, { phase, pct: bytes ?? (told > 0 ? Math.min(1, told / 100) : undefined), from: 'steam' });
  }
  return out;
}

/** GameDeck's file name for a launcher: its `_safe` (gamedeck/core/steam.py), « catalog-<id> ». */
export function launcherName(catalogId: string): string {
  const s = Array.from('catalog-' + String(catalogId)).map((c) => (/[\p{L}\p{N}]/u.test(c) ? c : '-')).join('');
  return s.replace(/^-+|-+$/g, '').toLowerCase().slice(0, 60) || 'game';
}

const GD_PHASES: Record<string, Phase> = { downloading: 'download', installing: 'install', extracting: 'install', verifying: 'verify', queued: 'queued', paused: 'paused' };
const fold = (s: any) => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const launcher = /\/gamedeck\/launchers\/([^/"]+)\.sh"?$/i;

function uniqueMatch(index: Map<string, number | null>, key: string, appid: number) {
  if (!key) return;
  const previous = index.get(key);
  if (previous === undefined) index.set(key, appid);
  else if (previous !== appid) index.set(key, null);
}

/** GameDeck's transfers among these games: its shortcuts, with the launcher each one starts when Steam told it. */
export function gameDeckProgress(apps: { appid: number; display_name: string; exe?: string }[], items: any[]): Map<number, Progress> {
  const out = new Map<number, Progress>();
  if (!Array.isArray(items) || !items.length) return out;
  const byId = new Map(apps.map((a) => [a.appid >>> 0, a.appid]));
  const byLauncher = new Map<string, number | null>(), byTitle = new Map<string, number | null>();
  for (const a of apps) {
    const file = launcher.exec(a.exe ?? '')?.[1];
    if (!file) continue;
    uniqueMatch(byLauncher, file.toLowerCase(), a.appid);
    uniqueMatch(byTitle, fold(a.display_name), a.appid);
  }
  for (const x of items) {
    const phase = GD_PHASES[String(x?.status || '')];
    if (!phase) continue;
    const rawId = Number(x?.shortcut_appid ?? x?.steam_appid);
    const shortcutId = Number.isInteger(rawId) && rawId >= -0x80000000 && rawId <= 0xffffffff && (rawId >>> 0) >= 0x80000000 ? rawId >>> 0 : 0;
    const catalogId = typeof x?.catalog_id === 'string' ? x.catalog_id.trim() : '';
    const title = byTitle.get(fold(x?.title)), payload = byTitle.get(fold(x?.payload_title));
    const sameTitle = title === null || payload === null || (title && payload && title !== payload) ? undefined : title ?? payload;
    const id = shortcutId ? byId.get(shortcutId) : catalogId ? byLauncher.get(launcherName(catalogId)) : sameTitle;
    if (!id || out.has(id)) continue;
    const raw = phase === 'install' ? x.install_progress : x.progress, n = Number(raw);
    const pct = raw !== undefined && raw !== null && raw !== '' && Number.isFinite(n) && n >= 0 ? Math.min(1, n / 100) : undefined;
    out.set(id, { phase, pct, from: 'gamedeck' });
  }
  return out;
}

/** Whether one of these is on the way (not waiting nor paused): only then does the home read again. */
export const moving = (m: Map<number, Progress>) => Array.from(m.values()).some((p) => p.phase !== 'queued' && p.phase !== 'paused');

/** The same on screen: the same games, phases and whole percentages. */
export function same(a: Map<number, Progress>, b: Map<number, Progress>): boolean {
  if (a.size !== b.size) return false;
  const whole = (p?: number) => (p === undefined ? -1 : Math.floor(p * 100));
  for (const [id, p] of Array.from(a.entries())) {
    const q = b.get(id);
    if (!q || q.phase !== p.phase || whole(q.pct) !== whole(p.pct)) return false;
  }
  return true;
}

/** What the tile says: « Mise à jour · 42 % » / « Update · 42% »; the phase alone when Steam does not say how far. */
export function label(p: Progress, french: boolean): string {
  const words: Record<Phase, [string, string]> = {
    download: ['Téléchargement', 'Downloading'], install: ['Installation', 'Installing'], update: ['Mise à jour', 'Updating'],
    verify: ['Vérification', 'Verifying'], queued: ['En attente', 'Queued'], paused: ['En pause', 'Paused'],
  };
  const name = words[p.phase][french ? 0 : 1];
  if (p.pct === undefined) return name;
  const n = Math.floor(p.pct * 100);
  return `${name} · ${french ? `${n}\u202f%` : `${n}%`}`;
}

/** The few words a narrow tile has room for: the percentage, or the phase when Steam does not say how far. */
export function short(p: Progress, french: boolean): string {
  if (p.pct === undefined || p.phase === 'queued' || p.phase === 'paused') return label({ ...p, pct: undefined }, french);
  const n = Math.floor(p.pct * 100);
  return french ? `${n}\u202f%` : `${n}%`;
}

/** `fn` at once, then at most once every `ms`, however often it is asked for; `stop` drops what waits. */
export function throttle(fn: () => void, ms: number): { told: () => void; stop: () => void } {
  let last = -Infinity, soon: any = null, over = false;
  const run = () => { soon = null; if (over) return; last = Date.now(); try { fn(); } catch { /* the home goes on */ } };
  return {
    told: () => {
      if (over || soon) return;
      const wait = last + ms - Date.now();
      if (wait <= 0) run(); else soon = setTimeout(run, wait);
    },
    stop: () => { over = true; if (soon) clearTimeout(soon); soon = null; },
  };
}
