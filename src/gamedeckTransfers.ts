// GameDeck's own downloads (torrents, direct links, the installs that follow) on the home's ring, beside Steam's.
// GameDeck already pushes its transfer feed to every page as the window event `gamedeck-transfer-changed`
// (detail.feed.items: id, status, progress, install_progress…, src/core/transferPush.ts in GameDeck): NovaHome only
// listens, asks GameDeck nothing and costs nothing when GameDeck is absent. No import here: it runs as it is under Node.
export const EVENT = 'gamedeck-transfer-changed';
export const LIVE = ['queued', 'downloading', 'verifying', 'installing', 'extracting'];   // GameDeck's _LIVE_TORRENT
const STALE_MS = 20 * 60 * 1000;   // a feed nobody renewed for so long (GameDeck unloaded) is no longer believed
type Item = { status?: string; progress?: number; install_progress?: number };
let items: Item[] = [], at = 0;

/** Keeps the latest feed GameDeck pushed. Returns the function that stops listening. */
export function startGameDeckTransfers(target: any = globalThis): () => void {
  const on = (e: any) => {
    const feed = e?.detail?.feed;
    if (feed && Array.isArray(feed.items)) { items = feed.items; at = Date.now(); }
  };
  try { target.addEventListener?.(EVENT, on); } catch { /* no window */ }
  return () => { try { target.removeEventListener?.(EVENT, on); } catch { /* gone */ } items = []; at = 0; };
}

const live = (now = Date.now()) => (at && now - at < STALE_MS ? items.filter((x) => LIVE.includes(String(x?.status || ''))) : []);
const pctOf = (x: Item) => Number(String(x.status) === 'installing' || String(x.status) === 'extracting' ? x.install_progress : x.progress);

/** Whether GameDeck is downloading or installing something now. */
export function busy(now?: number): boolean { return live(now).length > 0; }

/** How far GameDeck's transfers are, from 0 to 1 (their mean), undefined when none says how far it is. */
export function progress(now?: number): number | undefined {
  const known = live(now).map(pctOf).filter((p) => Number.isFinite(p) && p >= 0);
  return known.length ? Math.min(1, known.reduce((a, b) => a + b, 0) / known.length / 100) : undefined;
}

/** The whole latest feed (every status, paused ones too), for the tiles of the games it names; [] when stale. */
export function current(now = Date.now()): any[] { return at && now - at < STALE_MS ? items : []; }

// ---- by game: what Découvrir says of a game of the Catalogue being installed (its pill, its line, its sheet) ----------------
const ENDED = ['installed', 'cancelled', 'canceled', 'complete', 'completed', 'error', 'failed', 'removed'];
/** How far a job is, 0 to 100, as GameDeck counts it (its extraction, its install, else its download); undefined unsaid. */
const share = (x: any): number | undefined => {
  const installing = x?.status === 'installing' || x?.status === 'extracting';
  const v = installing ? (x.install_stage === 'extract' && x.install_stage_progress !== undefined ? x.install_stage_progress : x.install_progress) : x?.progress;
  const n = v === null || v === undefined || v === '' ? NaN : Number(v);
  return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : undefined;
};
let jobsOf: any[] | null = null, jobsKept = new Map<string, number | undefined>();
/** The Catalogue's games with a job on the way (paused ones too), by their catalogue id, with how far each is. */
export function jobs(now = Date.now()): ReadonlyMap<string, number | undefined> {
  const list = current(now);
  if (list !== jobsOf) {
    jobsOf = list; jobsKept = new Map();
    for (const x of list) {
      const id = typeof x?.catalog_id === 'string' ? x.catalog_id : '';
      if (id && !ENDED.includes(String(x.status || '').toLowerCase()) && !jobsKept.has(id)) jobsKept.set(id, share(x));
    }
  }
  return jobsKept;
}
type JobsHeard = (came: boolean) => void;
const jobsHeard = new Set<JobsHeard>();
let stopJobs: (() => void) | null = null;
function listenJobs(target: any): () => void {
  const ids = () => [...jobs().keys()].sort().join('\n');
  const steps = () => [...jobs().values()].map((p) => (p === undefined ? '-' : Math.floor(p / 5))).join('|');
  let was = ids(), step = steps();
  // after this module's own listener, whatever the order they were added in
  const on = () => { void Promise.resolve().then(() => {
    const n = ids(), s = steps();
    if (n === was && s === step) return;
    const came = n !== was;
    was = n; step = s;
    for (const f of [...jobsHeard]) { try { f(came); } catch { /* a tile gone */ } }
  }); };
  try { target.addEventListener?.(EVENT, on); } catch { return () => undefined; }
  return () => { try { target.removeEventListener?.(EVENT, on); } catch { /* gone */ } };
}
/** `cb` each time a job comes, goes, or passes a step of 5 % (`came`: a job came or went); returns its stop. One listener of
 *  the window for every tile that asks, taken away with the last one. */
export function onJobs(cb: JobsHeard, target: any = globalThis): () => void {
  jobsHeard.add(cb);
  stopJobs ||= listenJobs(target);
  return () => { jobsHeard.delete(cb); if (!jobsHeard.size) { stopJobs?.(); stopJobs = null; } };
}
