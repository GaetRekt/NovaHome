// Whether a game runs, as Steam itself tells it (ConsoleDeck and MediaDeck read it the same way).
// While a game runs, Steam's interface is not paused: its windows stay « visible » (visibilityState) and
// document.hasFocus() says nothing. Only Steam's own state of its apps tells it:
// - SteamClient.GameSessions.RegisterForAppLifetimeNotifications: Steam calls once when an app starts or stops;
// - SteamUIStore.RunningApps, else Router.MainRunningApp (@decky/ui, handed in by the plugin): read at those moments.
// No polling: one subscription for the whole plugin. Only short, bounded re-reads follow an event: after a stop while
// Steam's list still names the app (it catches up within a second or two), and once after a start that never reached
// Steam's list. Nothing here imports Steam or Decky: this file also runs as it is under Node.
type Listener = (running: boolean) => void;
export type Steam = { client?: any; store?: () => any; router?: any; grace?: number; step?: number; tries?: number };

const listeners = new Set<Listener>();
const startHeard = new Set<(appId: number) => void>();
/** `cb(appId)` each time Steam tells an app started (trialPlays.ts: a launch under a trial mark); returns what stops it. */
export function onAppStart(cb: (appId: number) => void): () => void { startHeard.add(cb); return () => { startHeard.delete(cb); }; }
const stopHeard = new Set<(appId: number) => void>();
/** `cb(appId)` each time Steam tells an app stopped (sessionReturn.ts), before « a game runs » is read again; returns its stop. */
export function onAppStop(cb: (appId: number) => void): () => void { stopHeard.add(cb); return () => { stopHeard.delete(cb); }; }
const starts = new Map<number, number>();   // app id -> when Steam said it started (ms)
let sub: any = null, state = false, timers: any[] = [], round = 0;
const DEFAULTS = { grace: 15000, step: 1000, tries: 30 };
let steam: typeof DEFAULTS & Steam = { ...DEFAULTS };

const store = () => { try { return steam.store ? steam.store() : (globalThis as any).SteamUIStore; } catch { return undefined; } };

// The app ids Steam lists as running; null when no list can be read (then « unknown » is never taken for « no game »).
export function runningIds(): number[] | null {
  const s = store();
  try {
    const list = s?.RunningApps;   // a MobX array may fail Array.isArray: any array-like list
    if (list && typeof list.length === 'number') return Array.from(list as ArrayLike<any>).map((a: any) => Number(a?.appid || 0)).filter((n) => n > 0);
  } catch { /* the main app below */ }
  try {
    const from = steam.router ?? s;
    if (!from) return null;
    const id = Number(from.MainRunningApp?.appid || 0);
    return id > 0 ? [id] : [];
  } catch { return null; }
}

// Read now, from Steam's list; a start just told counts for `grace` ms, while Steam's list catches up.
export function gameRunning(): boolean {
  const ids = runningIds();
  if (ids === null) return starts.size > 0;
  if (ids.length) return true;
  const now = Date.now();
  let recent = false;
  for (const [id, at] of Array.from(starts.entries())) { if (now - at < steam.grace) recent = true; else starts.delete(id); }
  return recent;
}

// The last state told to the listeners (no reading of Steam).
export const playing = () => state;

// Reads Steam's state again and tells the listeners when it flipped. Cheap: call it at any natural moment.
export function refresh(): boolean {
  const now = gameRunning();
  if (now !== state) {
    state = now;
    for (const cb of Array.from(listeners)) { try { cb(now); } catch { /* one listener never stops the others */ } }
  }
  return state;
}

const later = (ms: number, fn: () => void) => { const id = setTimeout(() => { timers = timers.filter((t) => t !== id); fn(); }, ms); timers.push(id); };

// Same path as a notification of Steam.
export function noteApp(appId: number, running: boolean) {
  const id = Number(appId);
  if (!Number.isFinite(id) || id <= 0) return;
  if (running) {
    for (const cb of Array.from(startHeard)) { try { cb(id); } catch { /* one listener never stops the others */ } }
    starts.set(id, Date.now());
    later(steam.grace + 50, refresh);              // an app that never reached Steam's list is not a game for ever
  } else {
    for (const cb of Array.from(stopHeard)) { try { cb(id); } catch { /* one listener never stops the others */ } }
    starts.delete(id);
    let left = steam.tries;                        // Steam's list may still name it for a moment
    const again = () => { if (refresh() && --left > 0) later(steam.step, again); };
    again();
    return;
  }
  refresh();
}

// `cb` gets the new state each time « a game runs » flips; returns what stops it.
export function onGameActivity(cb: Listener): () => void {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

function unsubscribe() {
  try { sub?.unregister?.(); } catch { /* gone */ }
  sub = null; round++;                             // a late call of an old subscription is ignored
  for (const t of timers) clearTimeout(t);
  timers = []; starts.clear();
}

// Once, when the plugin loads: the subscription to Steam, and the state read now (a plugin loaded during a game).
export function startGameWatch(opts: Steam = {}): () => void {
  unsubscribe();
  steam = { ...DEFAULTS, ...opts };
  state = gameRunning();
  const client = opts.client ?? (globalThis as any).SteamClient, mine = round;
  const told = (n: any) => { if (mine === round) noteApp(Number(n?.unAppID), Boolean(n?.bRunning)); };
  try { sub = client?.GameSessions?.RegisterForAppLifetimeNotifications?.(told) || null; } catch { sub = null; }
  return stopGameWatch;
}

// When the plugin goes: nothing of it stays subscribed, nothing waits.
export function stopGameWatch() {
  unsubscribe();
  listeners.clear(); startHeard.clear(); stopHeard.clear(); state = false; steam = { ...DEFAULTS };
}
