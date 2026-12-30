// What MediaDeck plays, read on the home: MediaDeck 0.13.2 and later put in Steam's JS context, shared by all
// the plugins, `globalThis.MediaDeckNowPlaying` = { version, get(), expand(), stop() } and send the window event
// `mediadeck-now-playing` on each change (described at the top of MediaDeck's src/nowplaying.ts). MediaDeck absent,
// older, or anything unexpected in what it gives: nothing plays, and the home shows nothing more.
// Nothing here needs Steam: this file also runs as it is under Node.
export const EVENT = 'mediadeck-now-playing';
// `paused` and `mini` (MediaDeck 0.13.2+ / paused, in its corner) — the sky may come over a
// mini-player in pause (idleSky.mayRest), which then steps aside for it (stepAside, MediaDeck 0.36.0)
export type Playing = { title: string; channel: string; service: string; live: boolean; paused?: boolean; mini?: boolean };

const NAMES: Record<string, string> = { youtube: 'YouTube', twitch: 'Twitch', kick: 'Kick', jellyfin: 'Jellyfin' };
// The service as shown: its name, MediaDeck itself when it is not one of those.
// An unknown service is said by nothing (never the player's plugin name: the console's rule)
export const serviceName = (service: string) => NAMES[service] || '';

function face(scope: any): any {
  try { const f = scope?.MediaDeckNowPlaying; return f && typeof f.get === 'function' ? f : undefined; } catch { return undefined; }
}
const text = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, 200) : '');

export function read(scope: any = globalThis): Playing | null {
  try {
    const n = face(scope)?.get();
    if (!n || typeof n !== 'object' || n.playing !== true) return null;
    const service = typeof n.service === 'string' && NAMES[n.service] ? n.service : '';
    return { title: text(n.title), channel: text(n.channel), service, live: n.live === true, paused: n.paused === true, mini: n.mini === true };
  } catch { return null; }
}
export const same = (a: Playing | null, b: Playing | null) =>
  a === b || (!!a && !!b && a.title === b.title && a.channel === b.channel && a.service === b.service && a.live === b.live && !!a.paused === !!b.paused && !!a.mini === !!b.mini);

// What was watched last and can be resumed, when MediaDeck says it (`recent()`;
// null while something plays). Plain text and numbers only; nothing when MediaDeck is older or says
// something unexpected. `openRecent()` opens its sheet in MediaDeck, « Resume at … » first.
export type Recent = { title: string; channel: string; service: string; position: number; duration: number; live?: boolean };
const secs = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v) : 0);
export function recent(scope: any = globalThis): Recent | null {
  try {
    const f = face(scope);
    if (typeof f?.recent !== 'function' || typeof f?.openRecent !== 'function') return null;
    const r = f.recent();
    if (!r || typeof r !== 'object') return null;
    const title = text(r.title);
    if (!title) return null;
    // A Twitch or Kick channel watched last too, when MediaDeck gives one (a live: no position, no length)
    const service = ['youtube', 'jellyfin', 'twitch', 'kick'].includes(r.service) ? r.service : '';
    const live = service === 'twitch' || service === 'kick' || r.live === true;
    return { title, channel: text(r.channel), service, position: live ? 0 : secs(r.position), duration: live ? 0 : secs(r.duration), live };
  } catch { return null; }
}
export const sameRecent = (a: Recent | null, b: Recent | null) =>
  a === b || (!!a && !!b && a.title === b.title && a.channel === b.channel && a.service === b.service && a.position === b.position && a.duration === b.duration && !!a.live === !!b.live);
/** What is left to watch, in seconds; 0 when it cannot be told (a stream, a length unknown). */
export const left = (r: Recent) => (r.duration > 0 && r.position > 0 && r.position < r.duration ? r.duration - r.position : 0);

// The commands: true when MediaDeck took them.
function ask(scope: any, what: 'expand' | 'stop' | 'openRecent'): boolean {
  try { const f = face(scope); if (typeof f?.[what] !== 'function') return false; f[what](); return true; } catch { return false; }
}
export const expand = (scope: any = globalThis) => ask(scope, 'expand');
export const stop = (scope: any = globalThis) => ask(scope, 'stop');
export const openRecent = (scope: any = globalThis) => ask(scope, 'openRecent');
/** The mini-player steps aside for the sky (MediaDeck 0.36.0); what it returns gives it back (once).
 *  MediaDeck absent or older: nothing to give back. */
export function stepAside(who: string, scope: any = globalThis): () => void {
  try {
    const f = face(scope);
    if (typeof f?.stepAside !== 'function') return () => undefined;
    const back = f.stepAside(who);
    let done = false;
    return () => { if (done) return; done = true; try { if (typeof back === 'function') back(); } catch { /* gone */ } };
  } catch { return () => undefined; }
}
/** Whether what MediaDeck plays keeps the sky away — something that moves, or a picture full screen; a mini-player
 *  in pause does not (someone left it there: the sky comes and the picture steps aside). */
export const keepsAwake = (p: Playing | null) => !!p && !(p.paused && p.mini);

// `on` gets what plays each time MediaDeck says it changed; returns what stops listening.
export function watch(on: (p: Playing | null) => void, scope: any = globalThis): () => void {
  const again = () => on(read(scope));
  try { scope?.addEventListener?.(EVENT, again); } catch { /* nothing to listen to */ }
  return () => { try { scope?.removeEventListener?.(EVENT, again); } catch { /* gone */ } };
}
