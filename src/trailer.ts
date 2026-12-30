// The trailer in the background (an option, off by default). When a Steam game keeps the focus for 4 s, its
// trailer plays muted in place of its art, small (Steam's « microtrailer » first, else its 480p trailer), and stops as
// soon as the focus moves, the home is left or hidden, or a game starts. Nothing for a game without one, nothing with
// « Reduced animations », nothing for a GameDeck shortcut.
//
// Where it comes from — no request of NovaHome's own:
// - the trailer's address is only READ in Steam's store-item cache of its interface (`CStoreItemCache`: the store data
// Steam already loaded for its own pages — store, library details, What's New), by `GetApp(appid)`, which reads its
// map. NovaHome never asks the cache to load anything (`QueueAppRequest` is never called) and never asks the store's
// API: an app the cache does not hold, or holds without its trailers, has no trailer here;
// - the video itself is the file Steam's own player loads for that trailer, on Steam's video servers
// (`*.steamstatic.com`), the address taken as Steam gave it. Any other host is refused. Only progressive files (webm,
// mp4) are played: a trailer Steam only has in DASH / HLS (`adaptive_trailers`) is not played — no player is added.
// Nothing here imports Steam or Decky: this file also runs as it is under Node.

export const DELAY = 4000;

const get = (o: any, k: string): any => { try { return o?.[k]; } catch { return undefined; } };
const call = (o: any, k: string): any => { try { const f = get(o, k); return typeof f === 'function' ? f.call(o) : undefined; } catch { return undefined; } };
const arr = (v: any): any[] => { try { return v && typeof v !== 'string' && typeof v.length === 'number' ? Array.from(v as ArrayLike<any>) : []; } catch { return []; } };

/** Whether an export of Steam's code is its store-item cache: the instance, or the class with its static `Get()`. */
export function cacheOf(e: any): any {
  try {
    if (e && typeof e === 'object' && typeof get(e, 'GetApp') === 'function' && typeof get(e, 'QueueAppRequest') === 'function') return e;
    if (typeof e === 'function' && typeof get(e, 'Get') === 'function' && typeof get(get(e, 'prototype'), 'GetApp') === 'function'
      && typeof get(get(e, 'prototype'), 'QueueAppRequest') === 'function') return e.Get();
  } catch { /* not it */ }
  return null;
}

const HOST = /^https:\/\/([a-z0-9-]+\.)*steamstatic\.com\//i;
const PROGRESSIVE = /\.(webm|mp4)(\?|$)/i;

/** A source as Steam gives it (a string, or { filename, type }), made an address — only on Steam's video servers. */
function address(src: any, format: string): string {
  const f = typeof src === 'string' ? src : String(get(src, 'filename') ?? get(src, 'url') ?? '');
  if (!f) return '';
  const url = /^https:\/\//i.test(f) ? f : format && format.includes('${FILENAME}') ? format.split('${FILENAME}').join(f) : '';
  return HOST.test(url) && PROGRESSIVE.test(url) ? url : '';
}

/** The trailers of a store item, however Steam's version holds them. */
function trailers(item: any): any[] {
  const t = call(item, 'GetAllTrailers') ?? call(item, 'GetTrailers') ?? get(item, 'm_Trailers') ?? get(item, 'trailers');
  if (!t) return [];
  const list = arr(t);
  if (list.length) return list;
  return [...arr(call(t, 'GetHighlightTrailers') ?? get(t, 'highlights')), ...arr(call(t, 'GetOtherTrailers') ?? get(t, 'other_trailers'))];
}

/** The smallest playable trailer of a store item: a microtrailer, else a 480p one; '' when none. */
export function pick(item: any): string {
  const all = trailers(item);
  for (const kind of [['GetMicroTrailer', 'microtrailer'], ['GetTrailer480p', 'trailer_480p']]) {
    for (const t of all) {
      const format = String(get(t, 'trailer_url_format') ?? '');
      const srcs = call(t, kind[0]) ?? get(t, kind[1]);
      const list = typeof srcs === 'string' ? [srcs] : arr(srcs);
      // webm first (Steam's own first choice), then mp4
      const ordered = [...list.filter((s) => /webm/i.test(String(get(s, 'type') ?? s))), ...list.filter((s) => !/webm/i.test(String(get(s, 'type') ?? s)))];
      for (const s of ordered) { const u = address(s, format); if (u) return u; }
    }
  }
  return '';
}

/** The trailer of `appid` that Steam's cache already holds; '' when none (never loaded by NovaHome). */
export function lookup(cache: any, appid: number): string {
  if (!cache || !(appid > 0 && appid < 0x80000000)) return '';
  try { return pick(cache.GetApp(appid)); } catch { return ''; }
}

/** Whether a trailer may play now: the option on, motion not reduced, the home seen, no game. */
export const allowed = (s: { on: boolean; less: boolean; seen: boolean; idle: boolean }) => s.on && !s.less && s.seen && !s.idle;
