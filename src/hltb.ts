// How long the game in focus takes to beat (HowLongToBeat), off by default. NovaHome asks no server for it: it
// only reads what the plugin HLTB for Deck already keeps on the console. That plugin stores the times it fetched in the
// browser of Steam, which Decky's plugins share: localforage, IndexedDB base « hltb-for-deck », store « keyvaluepairs »,
// one entry per game under its app id ({ mainStat: "12.5", mainPlusStat, completeStat, allStylesStat (hours, or "--"),
// showStats, … }, HLTB for Deck 2.0.12, src/hooks/Cache.ts and useHltb.ts). Without that plugin, or before it has seen a
// game, nothing is shown. Read only: NovaHome never writes there, and never creates the base when it is not there.
// Nothing here imports Steam or Decky: this file also runs as it is under Node.
export const DB = 'hltb-for-deck', STORE = 'keyvaluepairs';
export type Kind = 'main' | 'plus' | 'full' | 'all';
export type Length = { hours: number; kind: Kind };
const KEYS: [string, Kind][] = [['mainStat', 'main'], ['mainPlusStat', 'plus'], ['completeStat', 'full'], ['allStylesStat', 'all']];

/** The time HLTB for Deck kept for a game: the main story first, else the next one it knows; null when none, or when the
 * player hid HLTB's times for that game in HLTB for Deck. */
export function parse(v: any): Length | null {
  if (!v || typeof v !== 'object' || v.showStats === false) return null;
  for (const [key, kind] of KEYS) {
    const h = Number(String(v[key] ?? '').replace(',', '.'));
    if (Number.isFinite(h) && h > 0 && h < 100000) return { hours: h, kind };
  }
  return null;
}

const OF: Record<Kind, [string, string]> = { main: ['', ''], plus: ['histoire + extras', 'main + extras'], full: ['100\u202f%', 'completionist'], all: ['', ''] };
/** A length alone: « ≈ 12 h pour finir » / « ≈ 12 h to beat »; one that is not the main story's says which one it is. */
export function text(l: Length, french: boolean): string {
  const of = OF[l.kind][french ? 0 : 1];
  return `≈ ${hoursText(l.hours, french)}${of ? ` (${of})` : french ? ' pour finir' : ' to beat'}`;
}

/** « 6 h jouées, environ 12 h pour finir » / « 6 h played, about 12 h to beat »: how far a game played `minutes` is in its length; '' when never played or past it (the
 *  time played and the length are then said apart). A length that is not the main story's says which one it is. */
export function sofar(minutes: number, l: Length, french: boolean): string {
  if (!(minutes > 0) || minutes >= l.hours * 60) return '';
  const n = Math.floor(minutes < 60 ? minutes : minutes / 60), played = `${n} ${minutes < 60 ? 'min' : 'h'}`;
  const of = OF[l.kind][french ? 0 : 1], length = hoursText(l.hours, french);
  return french ? `${played} ${n > 1 ? 'jouées' : 'jouée'}, environ ${length} ${of ? `(${of})` : 'pour finir'}` : `${played} played, about ${length} ${of ? `(${of})` : 'to beat'}`;
}
/** Hours as the console says a length: « 45 min », « 2,5 h », « 12 h ». */
export function hoursText(h: number, french: boolean): string {
  return h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : `${(h < 10 ? (Math.round(h * 2) / 2).toFixed(1).replace(/\.0$/, '') : String(Math.round(h))).replace('.', french ? ',' : '.')} h`;
}

/** Reads one game in that base: `idb` is the browser's indexedDB; null after `wait` ms, or on any doubt. */
export function lookupIn(idb: any, appid: number, wait = 1500): Promise<Length | null> {
  return new Promise((done) => {
    let over = false, db: any;
    const end = (v: Length | null) => {
      if (over) return;
      over = true; clearTimeout(late);
      try { db?.close?.(); } catch { /* gone */ }
      done(v);
    };
    const late = setTimeout(() => end(null), wait);
    const keys = Array.from(new Set([String(appid >>> 0), String(appid | 0)]));   // a shortcut's id, unsigned or signed
    const open = () => {
      let req: any;
      try { req = idb.open(DB); } catch { end(null); return; }
      // the base is not there: opening it would create it, which NovaHome never does
      req.onupgradeneeded = () => { try { req.transaction?.abort(); } catch { /* refused all the same */ } };
      req.onerror = () => end(null);
      req.onblocked = () => end(null);
      req.onsuccess = () => {
        db = req.result;
        if (over) { try { db?.close?.(); } catch { /* gone */ } return; }
        try {
          if (!db?.objectStoreNames?.contains?.(STORE)) { end(null); return; }
          const store = db.transaction(STORE, 'readonly').objectStore(STORE);
          const next = (n: number) => {
            if (n >= keys.length) { end(null); return; }
            const get = store.get(keys[n]);
            get.onsuccess = () => { const l = parse(get.result); if (l) end(l); else next(n + 1); };
            get.onerror = () => end(null);
          };
          next(0);
        } catch { end(null); }
      };
    };
    try {
      if (!idb || typeof idb.open !== 'function') { end(null); return; }
      // Steam's browser lists its bases: no HLTB for Deck, nothing opened at all
      if (typeof idb.databases === 'function') Promise.resolve(idb.databases()).then((list: any) => (Array.isArray(list) && !list.some((d: any) => d?.name === DB) ? end(null) : open()), open);
      else open();
    } catch { end(null); }
  });
}

// What this home already read, per game (a missing time included); forgotten when the home opens again and after a game.
const known = new Map<number, Length | null>();
export const seen = (appid: number) => known.get(appid);
export function forget() { known.clear(); }
export async function lookup(appid: number, idb: any = (globalThis as any).indexedDB): Promise<Length | null> {
  if (known.has(appid)) return known.get(appid) ?? null;
  const l = await lookupIn(idb, appid);
  known.set(appid, l);
  return l;
}

// ---- every length the base holds, at once (« Ce soir ») -------------------------------------------------------------------
/** The whole base in one read-only transaction: app id (unsigned) -> its length. Empty when it is not there, after `wait` ms, or on
 *  any doubt; never created (as lookupIn). */
export function readAll(idb: any, wait = 2000): Promise<Map<number, Length>> {
  return new Promise((done) => {
    let over = false, db: any;
    const end = (m: Map<number, Length>) => { if (over) return; over = true; clearTimeout(late); try { db?.close?.(); } catch { /* gone */ } done(m); };
    const none = () => end(new Map());
    const late = setTimeout(none, wait);
    const open = () => {
      let req: any;
      try { req = idb.open(DB); } catch { none(); return; }
      req.onupgradeneeded = () => { try { req.transaction?.abort(); } catch { /* refused all the same */ } };
      req.onerror = none; req.onblocked = none;
      req.onsuccess = () => {
        db = req.result;
        if (over) { try { db?.close?.(); } catch { /* gone */ } return; }
        try {
          if (!db?.objectStoreNames?.contains?.(STORE)) { none(); return; }
          const store = db.transaction(STORE, 'readonly').objectStore(STORE);
          const ks = store.getAllKeys(), vs = store.getAll();
          ks.onerror = none; vs.onerror = none;
          vs.onsuccess = () => {   // asked last: the keys are there
            const out = new Map<number, Length>(), keys = ks.result || [], values = vs.result || [];
            for (let n = 0; n < keys.length && n < values.length; n++) {
              const id = Number(keys[n]), l = Number.isInteger(id) && id !== 0 ? parse(values[n]) : null;
              if (l) out.set(id >>> 0, l);
            }
            end(out);
          };
        } catch { none(); }
      };
    };
    try {
      if (!idb || typeof idb.open !== 'function') { none(); return; }
      if (typeof idb.databases === 'function') Promise.resolve(idb.databases()).then((list: any) => (Array.isArray(list) && !list.some((d: any) => d?.name === DB) ? none() : open()), open);
      else open();
    } catch { none(); }
  });
}
// Kept apart from the home's own readings (`forget` never empties it): read again after a minute, the last one given meanwhile
export const ALL_MS = 60_000;
let every: Map<number, Length> = new Map(), everyAt = -Infinity, reading: Promise<boolean> | null = null;
/** The length of a game as « Ce soir » and Découvrir know it (nothing read). */
export const lengthOf = (appid: number): Length | undefined => every.get(appid >>> 0) ?? known.get(appid) ?? undefined;
/** Every length read again when due; true when something changed. */
export function loadAll(idb: any = (globalThis as any).indexedDB, now = Date.now()): Promise<boolean> {
  if (reading) return reading;
  if (now - everyAt < ALL_MS) return Promise.resolve(false);
  everyAt = now;
  reading = readAll(idb).then((m) => {
    // a reading that failed never takes away what is known
    const changed = m.size > 0 && (m.size !== every.size || [...m].some(([id, l]) => every.get(id)?.hours !== l.hours || every.get(id)?.kind !== l.kind));
    if (changed) every = m;
    return changed;
  }).finally(() => { reading = null; });
  return reading;
}
