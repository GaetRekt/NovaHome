// « What's new » on the home (an option, off by default; one of the few parts of NovaHome that contact the network).
// The backend (py_modules/novahome/news.py) reads Steam's public news of the games played last (ISteamNews/GetNewsForApp,
// api.steampowered.com, no key) and the RSS or Atom feeds added by hand in the Settings page, keeps them 6 hours, and
// gives the page a list of summaries; the text of one item is asked when it is opened in the reader. The page asks only
// while the home is shown and no game runs (home.tsx), every 15 minutes at most. What was opened is remembered in Steam's
// browser, for the « unread » dot of the tab.
// Nothing here imports Steam or Decky: this file also runs as it is under Node.

export type Item = { id: string; title: string; source: string; label: string; date: number; url: string; excerpt: string; appid: number };
export type Full = Item & { text: string[] };
export type Wanted = { appid: number; name: string };

export const GAMES = 10;   // the games played last whose news are read
export const FEEDS = 10;   // feeds added by hand, at most
export const ASK_EVERY = 15 * 60 * 1000;   // the page asks the backend at most this often (the backend keeps 6 h)
export const READ_KEY = 'nova-home-news-read', MAX_READ = 600;
const GAME = 1;

const text = (v: any, size: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, size) : '');
const link = (v: any) => (typeof v === 'string' && /^https?:\/\/[^\s]{1,490}$/i.test(v) ? v : '');

/** An item of the backend, checked; null when it is not one. */
export function item(r: any): Item | null {
  if (!r || typeof r !== 'object') return null;
  const id = typeof r.id === 'string' && /^[A-Za-z0-9:_-]{1,64}$/.test(r.id) ? r.id : '';
  const title = text(r.title, 200);
  if (!id || !title) return null;
  const date = Number(r.date), appid = Number(r.appid);
  return { id, title, source: text(r.source, 80), label: text(r.label, 80), date: Number.isFinite(date) && date > 0 ? date : 0, url: link(r.url),
    excerpt: text(r.excerpt, 240), appid: Number.isInteger(appid) && appid > 0 ? appid : 0 };
}

/** The list of the backend, checked: once each, the latest first. */
export function items(list: any): Item[] {
  const out: Item[] = [], seen = new Set<string>();
  for (const r of Array.isArray(list) ? list : []) { const i = item(r); if (i && !seen.has(i.id)) { seen.add(i.id); out.push(i); } }
  return out.sort((a, b) => b.date - a.date || a.title.localeCompare(b.title));
}

/** An item read in full, checked: its paragraphs as plain text (the backend already took the HTML and the images out). */
export function full(r: any): Full | null {
  const i = item(r);
  if (!i) return null;
  const paras = (Array.isArray(r.text) ? r.text : []).filter((p: any) => typeof p === 'string' && p.trim()).map((p: string) => p.slice(0, 4000)).slice(0, 300);
  return { ...i, text: paras };
}

/** The Steam games whose news are read: owned games (no shortcut, no software), not hidden from the home, the ones played
 *  most recently first, `n` of them. */
export function pickApps(pool: any[] | null | undefined, hidden: number[], n = GAMES): Wanted[] {
  const out = new Set((Array.isArray(hidden) ? hidden : []).map((x) => Number(x) >>> 0));
  const when = (a: any) => Number(a?.rt_last_time_played) || 0;
  return (Array.isArray(pool) ? pool : [])
    .filter((a) => a && a.app_type === GAME && Number.isInteger(a.appid) && a.appid > 0 && a.appid < 0x80000000 && when(a) > 0 && !out.has(a.appid >>> 0))
    .sort((a, b) => when(b) - when(a) || a.appid - b.appid)
    .slice(0, Math.max(0, n))
    .map((a) => ({ appid: a.appid, name: text(a.display_name, 80) }));
}

/** A feed's address as typed: HTTPS only, no name or password in it, no space; '' when it cannot be one. */
export function feedUrl(s: any): string {
  const v = typeof s === 'string' ? s.trim() : '';
  if (!v || v.length > 500 || /\s/.test(v)) return '';
  try {
    const u = new URL(v);
    return u.protocol === 'https:' && !!u.hostname && !u.username && !u.password ? v : '';
  } catch { return ''; }
}

/** The feeds with one more (checked, once each, `FEEDS` at most): unchanged when it cannot be added. */
export function addFeed(list: string[], url: string): string[] {
  const u = feedUrl(url), l = Array.isArray(list) ? list : [];
  return u && !l.includes(u) && l.length < FEEDS ? [...l, u] : l;
}

/** The host of a feed, to name it in the settings. */
export const host = (url: string) => { try { return new URL(url).host; } catch { return url; } };

/** What was opened already, kept in Steam's browser. */
export function loadRead(storage: any = (globalThis as any).localStorage): Set<string> {
  try { const l = JSON.parse(storage?.getItem(READ_KEY) || '[]'); return new Set(Array.isArray(l) ? l.filter((x: any) => typeof x === 'string').slice(-MAX_READ) : []); } catch { return new Set(); }
}
export function markRead(read: Set<string>, ids: string[], storage: any = (globalThis as any).localStorage): Set<string> {
  const next = new Set(read);
  for (const i of ids) { next.delete(i); next.add(i); }   // the latest last: the oldest go first when the list is full
  const keep = [...next].slice(-MAX_READ);
  try { storage?.setItem(READ_KEY, JSON.stringify(keep)); } catch { /* lasts until Steam restarts */ }
  return new Set(keep);
}

/** How many items were never opened. */
export const unread = (list: Item[], read: Set<string>) => list.reduce((n, i) => n + (read.has(i.id) ? 0 : 1), 0);

/** Whether the page asks the backend again: the list it wants changed, or `ASK_EVERY` went by. */
export const due = (asked: number, now: number, key: string, was: string) => key !== was || now - asked >= ASK_EVERY || now < asked;

/** The key of what is asked: the games and the feeds. */
export const keyOf = (apps: Wanted[], feeds: string[]) => [...apps.map((a) => a.appid), '|', ...feeds].join(',');
