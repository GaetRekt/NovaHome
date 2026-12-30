// When Matrix runs, and what becomes of its toasts (matrix/load.ts follows these rules).
// - Paused during a game: the engine (3.4 MB of JS, 7.8 MB of WebAssembly, one long request held open with the
// homeserver) is stopped when a game starts and started again when it ends; a call in progress keeps it running until
// it ends. Settings › Matrix › « During a game » keeps it connected (calls come in during a game).
// - Its toasts follow « do not disturb »: Steam's own (Settings › My status) drops them; during a game, a message waits for
// the end of the game and is shown then, one toast per conversation (three at most, then one for the rest). A call ringing
// is not held: it shows over the game, as a phone rings.
// - The messages that came while it was paused are told at the end of the game the same way: the conversations whose
// unread count grew, read from the first sync after the pause.
// Pure: this file also runs as it is under Node.
export type RunWhen = { enabled: boolean; signedIn: boolean; gaming: boolean; inGame: boolean; calling: boolean };
/** Whether the engine should run now. */
export const shouldRun = (o: RunWhen): boolean => o.enabled && o.signedIn && (!o.gaming || o.inGame || o.calling);

/** A call that is not over keeps the engine running during a game. */
export const calling = (c: { state?: string } | null | undefined): boolean => !!c && c.state !== 'ended';

export type Route = 'show' | 'hold' | 'drop';
/** What a toast does: Steam's « do not disturb » drops it, a game holds it unless it is urgent (a call ringing). */
export function route(o: { gaming: boolean; dnd: boolean | null; urgent?: boolean }): Route {
  if (o.dnd === true) return 'drop';
  if (o.gaming && !o.urgent) return 'hold';
  return 'show';
}

/** A Matrix message is told as Steam tells a message of a friend — Steam's own choices of
 *  Settings › Notifications › Friends (`FriendsSettings`, settings.ts readNotify): not shown when « a message » is off there,
 *  with the short sound of a notice (the charter's `action` level) when its sound is on, silent (`info`) when it is off.
 *  Never the `call` level: that one is the ring of a call (Steam's ToastMessage, the console's pack) and, with ConsoleDeck, the
 *  level that wakes the screen at night — a message is not a call (24/12/2026: with NovaHome alone a Matrix message rang
 *  like a call). Settings that cannot be read: Steam's defaults (shown, with its sound). */
export type MessageNotice = { show: boolean; level: 'action' | 'info' };
export function messageNotice(notify: Record<string, boolean> | null | undefined): MessageNotice {
  const n = notify || {};
  return { show: n.bNotifications_ShowMessage !== false, level: n.bSounds_PlayMessage === false ? 'info' : 'action' };
}

export type Toast = { title: string; body: string; room?: string };
const MAX_SHOWN = 3, MAX_ROOMS = 50;
const clip = (s: string, n = 140) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

/** The messages held during a game, per conversation: who, how many, the last one. */
export class Held {
  private rooms = new Map<string, { who: string; count: number; last: string }>();
  add(room: string, who: string, text: string, count = 1) {
    if (!room || count <= 0) return;
    const was = this.rooms.get(room);
    this.rooms.delete(room);   // the newest last
    this.rooms.set(room, { who: who || was?.who || '', count: (was?.count || 0) + count, last: text || was?.last || '' });
    while (this.rooms.size > MAX_ROOMS) this.rooms.delete(this.rooms.keys().next().value as string);
  }
  get size() { return this.rooms.size; }
  clear() { this.rooms.clear(); }
  /** The toasts to show now, the newest conversations first; empties the list. */
  take(french: boolean): Toast[] {
    const all = Array.from(this.rooms.entries()).reverse();
    this.rooms.clear();
    const out: Toast[] = all.slice(0, MAX_SHOWN).map(([room, r]) => ({ room, title: r.who || 'Matrix',
      body: clip(r.count > 1 ? `${r.count} messages${r.last ? ' · ' + r.last : ''}` : r.last || (french ? 'Nouveau message' : 'New message')) }));
    const rest = all.length - MAX_SHOWN;
    if (rest > 0) {
      const n = all.slice(MAX_SHOWN).reduce((s, [, r]) => s + r.count, 0);
      out.push({ title: 'Matrix', body: french ? `${n} autre${n > 1 ? 's' : ''} message${n > 1 ? 's' : ''} dans ${rest} conversation${rest > 1 ? 's' : ''}`
        : `${n} more message${n > 1 ? 's' : ''} in ${rest} conversation${rest > 1 ? 's' : ''}` });
    }
    return out;
  }
}

export type Seen = { roomId: string; name: string; unread: number; lastText?: string; lastCall?: boolean };
/** The unread counts per conversation, kept when the engine pauses. */
export const unreadOf = (people: Seen[]): Record<string, number> => Object.fromEntries(people.map((p) => [p.roomId, Math.max(0, Number(p.unread) || 0)]));
/** The conversations whose unread count grew since `before`, and by how much (a conversation new since then counts whole). */
export function grown(before: Record<string, number>, people: Seen[]): { room: string; who: string; count: number; last: string; call: boolean }[] {
  return people.map((p) => ({ room: p.roomId, who: p.name, count: (Math.max(0, Number(p.unread) || 0)) - (before[p.roomId] || 0), last: p.lastText || '', call: p.lastCall === true }))
    .filter((g) => g.count > 0);
}

// A call that rings like a call. Out of a game, a sheet of its own (A Answer, B Decline)
// and a ring that repeats while it rings; during a game, an urgent notification; at its end, unanswered and not declined
// here, « Missed call » — held until the end of the game like a message. A call that came while Matrix was paused for a
// game (the last event of its conversation is a call) is told the same way at the end of the game.
// The urgent notification of a call ringing during a game lasted 30 s while the call rings a minute, and stayed after
// the call stopped; given in spans of 10 s, it would stay up to 10 s after the end, and each span would leave its own
// entry in Steam's notification centre (five « X is calling you » for a minute's ring). So ONE notification per
// call: Steam's own way of keeping a toast up while something lasts (`fnNotificationResolved`, polled by Steam's toast
// renderer at each frame, as its incoming voice chat does, holdToast below) keeps it on screen while the call rings; when
// it stops — answered, declined, over, or after `most` seconds at most — it leaves the screen, the tray and Steam's queue at
// once. Then « Missed call » follows, once (load.ts).
export type Shown = { dismiss: () => void } | null | undefined;
export type Timers = { set: (fn: () => void, ms: number) => any; clear: (t: any) => void; now: () => number };
const realTimers: Timers = { set: (fn, ms) => setTimeout(fn, ms), clear: (t) => clearTimeout(t), now: () => Date.now() };
export function ringNotice(show: (ms: number) => Shown, most: number, timers: Timers = realTimers) {
  let shown: Shown = null, timer: any = null;
  const stop = () => {
    if (timer !== null) { timers.clear(timer); timer = null; }
    const s = shown; shown = null;
    try { s?.dismiss(); } catch { /* already gone */ }
  };
  return {
    /** The call starts ringing: its one notification, for `most` seconds at most (another call ringing replaces it). */
    ring: () => {
      stop();
      try { shown = show(most * 1000) || null; } catch { shown = null; }
      if (shown) timer = timers.set(stop, most * 1000);
    },
    /** The call stopped ringing: its notification goes, from the screen, the tray and the queue. */
    stop,
    up: () => !!shown,
  };
}

/** The part of Steam's NotificationStore a held toast uses (SharedJSContext's `NotificationStore`). */
export type SteamToasts = { m_rgNotificationToasts?: any[]; RemoveFromToastsWhere?: (keep: (x: any) => boolean) => void; RemoveFromTrayWhere?: (keep: (g: any) => boolean) => void };
/** Gives a toast through Decky's toaster (`give`, with the fields to add to the toast) and holds it on screen until
 * `dismiss`. Decky puts the toast in Steam's queue at once; its entry there gets `fnNotificationResolved`, which Steam's
 * renderer asks at each frame while it shows the toast — true, it leaves. The entry is found by a mark of its own
 * (`novaHold`): Steam's store is a MobX observable that copies what it is given, so neither the entry nor its `data` is
 * the object Decky returned. `dismiss` also takes its group out of the notification centre and
 * its entry out of Steam's queue if it still waits there, both by the same mark. Never Decky's own `dismiss`: it calls
 * Steam's RemoveGroupFromTray, which finds a group by `notificationID` — null for every Decky toast — so it takes out the
 * NEWEST toast of any plugin, not this one. Steam's `RemoveFromTrayWhere` and
 * `RemoveFromToastsWhere` KEEP what their test says true (in-place filters, as its incoming voice chat uses them): the test
 * is « not this one ». `held` is false when the entry was not found (Steam dropped it, or changed): the toast then lasts
 * the time it was given. */
let holdMarks = 0;
export function holdToast(give: (extra: { novaHold: string }) => any, store: SteamToasts | null | undefined): { dismiss: () => void; held: boolean } | null {
  const mark = `nova-hold-${Date.now()}-${++holdMarks}`;
  const n = give({ novaHold: mark });
  if (!n || typeof n.dismiss !== 'function') return null;
  let over = false, held = false;
  const mine = (x: any) => { try { return !!x && !!x.data && x.data.novaHold === mark; } catch { return false; } };
  const myGroup = (g: any) => { try { return Array.isArray(g?.notifications) && g.notifications.some(mine); } catch { return false; } };
  try {
    const entry = Array.isArray(store?.m_rgNotificationToasts) ? store!.m_rgNotificationToasts!.find(mine) : null;
    if (entry) { entry.fnNotificationResolved = () => over; held = true; }
  } catch { held = false; }
  return {
    held,
    dismiss: () => {
      if (over) return;
      over = true;
      try { store?.RemoveFromTrayWhere?.((g: any) => !myGroup(g)); } catch { /* not in the tray */ }
      try { store?.RemoveFromToastsWhere?.((x: any) => !mine(x)); } catch { /* not waiting */ }
    },
  };
}
export type CallSeen = { id: string; incoming: boolean; state: string } | null | undefined;
/** An incoming call ringing now. */
export const ringingIn = (c: CallSeen): boolean => !!c && c.incoming && c.state === 'ringing';
export type CallTurn = { ring: boolean; quiet: boolean; missed: boolean; answered: boolean };
/** What a change of the call means: it starts ringing, it stops ringing, it was missed (rang, then over or replaced, never
 * answered nor declined here), it was answered (left « ringing » for anything but the end). */
export function turn(was: CallSeen, now: CallSeen, declined: boolean): CallTurn {
  const wasRinging = ringingIn(was), nowRinging = ringingIn(now), same = !!was && !!now && was.id === now.id;
  const answered = wasRinging && same && !nowRinging && now!.state !== 'ended';
  const over = wasRinging && (!now || !same || now.state === 'ended');
  return { ring: nowRinging && !(wasRinging && same), quiet: wasRinging && !(nowRinging && same), missed: over && !declined, answered };
}
