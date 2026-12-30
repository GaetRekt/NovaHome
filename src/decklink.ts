// DeckLink's contacts, read on the Friends page through DeckLink's public interface only:
// `globalThis.DeckLinkFriends` = { version: 1, list(), subscribe(cb), open(id?), join(id), invite(id) }, with the window
// event `decklink-friends` sent on each change (read like mediadeck.ts reads
// MediaDeck). Absent, of another version, or anything unexpected in what it gives: no DeckLink contact at all, and the
// page shows only a quiet « DeckLink » line that opens DeckLink's own page. DeckLink's internal objects are never read.
// Names stay in memory: nothing here writes, logs or keeps them.
// Nothing here imports Steam or Decky: this file also runs as it is under Node.
export const EVENT = 'decklink-friends';
export const VERSION = 1;
export type Status = 'ingame' | 'online' | 'away' | 'offline';
export type Contact = { id: string; name: string; steamId?: string; status: Status; game?: { title: string; appid?: number }; joinable: boolean; lastSeen?: number };
export type Result = { ok: boolean; error?: string };

const STATUSES = new Set<Status>(['ingame', 'online', 'away', 'offline']);
const STEAM64 = /^7656119\d{10}$/;
const MAX = 500;

// The interface, only when it is the version NovaHome knows and can list.
export function face(scope: any = globalThis): any {
  try { const f = scope?.DeckLinkFriends; return f && typeof f === 'object' && f.version === VERSION && typeof f.list === 'function' ? f : undefined; } catch { return undefined; }
}
export const present = (scope: any = globalThis) => !!face(scope);

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

function contact(c: any): Contact | null {
  try {
    if (!c || typeof c !== 'object') return null;
    const id = text(c.id, 128), name = text(c.name, 64);
    if (!id || !name) return null;
    const out: Contact = { id, name, status: STATUSES.has(c.status) ? c.status : 'offline', joinable: c.joinable === true };
    const sid = typeof c.steamId === 'string' ? c.steamId.trim() : '';
    if (STEAM64.test(sid)) out.steamId = sid;
    const title = text(c.game?.title, 120);
    if (title) {
      out.game = { title };
      const app = Number(c.game?.appid);
      if (Number.isInteger(app) && app > 0 && app < 0x80000000) out.game.appid = app;
    }
    const seen = Number(c.lastSeen);
    if (Number.isFinite(seen) && seen > 0) out.lastSeen = seen;
    return out;
  } catch { return null; }
}

// DeckLink's contacts as it lists them; null when DeckLink's interface is not there (or fails).
export function read(scope: any = globalThis): Contact[] | null {
  const f = face(scope);
  if (!f) return null;
  try {
    const l = f.list();
    if (!l || typeof l.length !== 'number') return null;
    const out: Contact[] = [], ids = new Set<string>();
    for (const raw of Array.from(l as ArrayLike<any>).slice(0, MAX)) {
      const c = contact(raw);
      if (c && !ids.has(c.id)) { ids.add(c.id); out.push(c); }
    }
    return out;
  } catch { return null; }
}

// What DeckLink can be asked; each one false when its function is not there.
export function can(scope: any = globalThis): { open: boolean; join: boolean; invite: boolean } {
  const f = face(scope);
  return { open: typeof f?.open === 'function', join: typeof f?.join === 'function', invite: typeof f?.invite === 'function' };
}

// DeckLink's page on this contact (or its home): true when DeckLink took it.
export function open(id?: string, scope: any = globalThis): boolean {
  try { const f = face(scope); if (typeof f?.open !== 'function') return false; f.open(id); return true; } catch { return false; }
}

async function ask(what: 'join' | 'invite', id: string, scope: any): Promise<Result> {
  try {
    const f = face(scope);
    if (typeof f?.[what] !== 'function') return { ok: false, error: 'unavailable' };
    const r = await f[what](id);
    return { ok: r?.ok === true, error: r?.ok === true ? undefined : text(r?.error, 200) || 'failed' };
  } catch { return { ok: false, error: 'failed' }; }
}
export const join = (id: string, scope: any = globalThis) => ask('join', id, scope);
export const invite = (id: string, scope: any = globalThis) => ask('invite', id, scope);

// The invitations DeckLink has received and not answered yet — `pendingInvites()` of its
// interface (a number) — and its page of invitations, `openInvites()`. null when DeckLink does not give them (an older
// DeckLink, or none): the Friends page then shows nothing about them.
export function invites(scope: any = globalThis): number | null {
  try {
    const f = face(scope);
    if (typeof f?.pendingInvites !== 'function') return null;
    const n = Number(f.pendingInvites());
    return Number.isInteger(n) && n >= 0 ? Math.min(n, 99) : null;
  } catch { return null; }
}
export function openInvites(scope: any = globalThis): boolean {
  try { const f = face(scope); if (typeof f?.openInvites !== 'function') return false; f.openInvites('NovaHome'); return true; } catch { return false; }
}

/** The invitations waiting, as the home follows them: DeckLink's count, read when the home opens and each time it tells a
 *  change (0 when DeckLink does not give it), and since when one waits (`since`, ms; 0 when none). */
export type Invites = { count: number; since: number };
/** How long an invitation keeps « Ciel des jeux » away: 15 minutes, ConsoleDeck's own bound for the lease that keeps Steam's
 *  screen saver away (callHold.ts INVITE_MAX_MS). Past it, an invitation nobody answered no longer holds the screen lit
 *  all night (24/12/2026: the sky was held as long as the invitation lived, up to 2 h). */
export const INVITE_SKY_MS = 15 * 60_000;
/** « Ciel des jeux » never covers an invitation while it is fresh: no sky while one waits and came less than
 *  INVITE_SKY_MS ago, wherever the home was when it came (during ConsoleDeck's Rest the home is not even there: it opens
 *  with the invitation already waiting); a sky already there goes when one comes. As ConsoleDeck holds Steam's screen saver
 *  off for the same time. `now` in ms. */
export const holdsSky = (i: Invites, now = Date.now()) => i.count > 0 && now - (i.since || now) < INVITE_SKY_MS;
/** When the hold of `i` ends (ms), for one timer that lets the sky come then; null when nothing holds it. */
export const skyHoldEnds = (i: Invites, now = Date.now()): number | null => (holdsSky(i, now) ? (i.since || now) + INVITE_SKY_MS : null);
/** Since when invitations wait, as the home sees them while Steam runs (it is opened and closed many times): the first
 *  reading with one, a new one (the count grows) starts the time again, none clears it. */
export function inviteClock() {
  let since = 0, was = 0;
  return (count: number, now = Date.now()): number => {
    if (count <= 0) since = 0;
    else if (!since || count > was) since = now;
    was = Math.max(0, count);
    return since;
  };
}
/** How long without a press on the home counts as « not moving on it »: an invitation that comes then takes the focus to
 *  its pill; one that comes while the player moves on the home leaves the focus where it is. */
export const NAV_QUIET_MS = 15000;
/** Which invitations the home has already brought the focus to, kept while Steam runs (the home is opened and closed many
 *  times: by the Rest, a game's page, a game). `want(count, quietMs)`: one waits that the focus was not brought to yet
 *  (`count` above the count it last went to) and the player is not moving on the home (`quietMs`, the time since the last
 *  press on it; Infinity when the home just opened or the sky just went). `gave(count)` once the focus went to the pill;
 *  `seen(count)` each time DeckLink's count is read — fewer (one answered or taken back): the memory follows it down, so the
 *  next one is new again. */
export function inviteFocusMemory() {
  let given = 0;
  return {
    want: (count: number, quietMs: number) => count > given && quietMs >= NAV_QUIET_MS,
    gave: (count: number) => { given = Math.max(given, count); },
    seen: (count: number) => { if (count < given) given = Math.max(0, count); },
  };
}
/** The invitation pill's words: where it comes from (« Salons », DeckLink's place), what waits, and what A does. */
export function inviteWords(n: number, fr: boolean): { kicker: string; title: string; ok: string } {
  const one = n <= 1;
  return fr
    ? { kicker: 'Salons', title: one ? 'Une invitation à jouer' : `${n} invitations à jouer`, ok: one ? 'Voir l’invitation' : 'Voir les invitations' }
    : { kicker: 'Rooms', title: one ? 'An invitation to play' : `${n} invitations to play`, ok: one ? 'View the invitation' : 'View the invitations' };
}

// `changed` is called each time DeckLink says its contacts changed (the window event: no polling); returns the stop.
export function watch(changed: () => void, scope: any = globalThis): () => void {
  const told = () => { try { changed(); } catch { /* the page goes on */ } };
  try { scope?.addEventListener?.(EVENT, told); } catch { /* nothing to listen to */ }
  return () => { try { scope?.removeEventListener?.(EVENT, told); } catch { /* gone */ } };
}
