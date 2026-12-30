// Matrix, on the page's side: the engine (dist/matrix.js, ./engine.ts) loaded only when Matrix is on, one for the
// whole plugin; its state for every page (the Friends list, the chat, the settings, the home's call pill); the toasts of
// a message or a call. The session itself goes from the backend to the engine and nowhere else.
// Nothing runs while Matrix is off. While it is on, the engine keeps one long request open with the homeserver (the
// /sync of the protocol): new messages and calls come at once.
// Paused during a game — the engine stopped, its bundle never even loaded when Steam starts with a game
// running — unless a call is in progress or Settings › Matrix › « During a game » keeps it; its toasts follow « do not
// disturb » (Steam's drops them; a game holds them until it ends, then one per conversation, the ones that came during
// the pause included).
// The console's one queue (../toast.ts, ui/novaNotify.ts): when ConsoleDeck runs, a message goes to it at
// once and its « Ne pas déranger pendant un jeu » holds it (the newest per conversation); Steam's « do not disturb » still
// drops a chat's toasts here, as before.
import { callable } from '@decky/api';
import { Navigation } from '@decky/ui';
import { useEffect, useState } from 'react';
import type * as E from './engine';
import { french, tr } from '../i18n';
import { onGameActivity, playing } from '../game';
import { prefs } from '../prefs';
import { dnd, readNotify } from '../settings';
import * as P from './policy';
import { liveToast, novaToast } from '../toast';
import { ring as ringPlan } from '../ringTone';
import { novaHost } from '../ui/novaNotify';
import * as chat from '../chat';

export type Status = 'off' | 'loading' | 'syncing' | 'ready' | 'offline' | 'error' | 'logged-out' | 'paused';
export type State = { enabled: boolean; signedIn: boolean; userId: string; server: string; status: Status; detail: string };
export type Public = { enabled: boolean; server: string; signedIn: boolean; userId: string; baseUrl: string };

const ask = {
  state: callable<[], Public>('matrix_state'),
  session: callable<[], E.Session | null>('matrix_session'),
  save: callable<[E.Session], Public>('matrix_save'),
  set: callable<[boolean | null, string | null], Public>('matrix_set'),
  forget: callable<[], Public>('matrix_forget'),
  doorOpen: callable<[], { url: string; firewall: string; port: number }>('matrix_door_open'),
  doorTake: callable<[], { token: string; waiting: boolean }>('matrix_door_take'),
  doorClose: callable<[], boolean>('matrix_door_close'),
  version: callable<[], string>('version'),
};

const BUNDLE = 'http://127.0.0.1:1337/plugins/NovaHome/dist/matrix.js';
let mod: Promise<typeof E> | null = null;
/** The engine, loaded once. Its address says the plugin's version: the page keeps a module by its address, and an update without a
 *  restart of Steam would go on with the former engine. A load that failed is tried again the next time. */
export const sdk = (): Promise<typeof E> => (mod ||= (async () => {
  try {
    const version = await ask.version().catch(() => '');
    return await (import(/* @vite-ignore */ `${BUNDLE}?v=${encodeURIComponent(version || '')}`) as Promise<typeof E>);
  } catch (err) { mod = null; throw err; }
})());

let engine: E.MatrixEngine | null = null;
let state: State = { enabled: false, signedIn: false, userId: '', server: '', status: 'off', detail: '' };
let people: E.Person[] = [];
let call: E.CallView | null = null;
let verification: E.Verification | null = null;
let openRoom = '';   // the conversation on screen: its messages are not toasted
const listeners = new Set<() => void>();
const said = () => { for (const l of Array.from(listeners)) { try { l(); } catch { /* a page's own error */ } } };
const set = (s: Partial<State>) => { state = { ...state, ...s }; said(); };
const fromPublic = (p: Public) => set({ enabled: p.enabled, signedIn: p.signedIn, userId: p.userId, server: p.server });

export const current = () => ({ state, people, call, verification });
export const engineNow = () => engine;
export function subscribe(cb: () => void): () => void { listeners.add(cb); return () => { listeners.delete(cb); }; }
export function useMatrix() {
  const [, setTick] = useState(0);
  useEffect(() => subscribe(() => setTick((t) => t + 1)), []);
  return current();
}
/** The call alone (the home's pill, the sky kept away): drawn again only when the engine tells a new view of the call, never
 *  at a sync, a presence or a read receipt, which come several times a minute and told the whole home to draw again. */
export function useMatrixCall(): E.CallView | null {
  const [c, setC] = useState<E.CallView | null>(() => call);
  useEffect(() => {
    let seen = call;
    const look = () => { if (call !== seen) { seen = call; setC(call); } };
    look();
    return subscribe(look);
  }, []);
  return c;
}
/** `cb` once per `ms` at most for what Matrix says (the first sync after the start tells dozens of changes at once), the
 *  last word always heard; what it returns stops it. */
export function subscribeGathered(cb: () => void, ms = 500): () => void {
  let soon: any = null, over = false;
  const off = subscribe(() => { if (!over && soon === null) soon = setTimeout(() => { soon = null; if (!over) { try { cb(); } catch { /* the page goes on */ } } }, ms); });
  return () => { over = true; if (soon !== null) clearTimeout(soon); soon = null; off(); };
}
export const viewing = (roomId: string) => { openRoom = roomId; };

// ---- the toasts: a message, a call; held during a game, dropped with Steam's « do not disturb » (policy.ts)
// A message has the level policy.ts messageNotice gives (a short sound when Steam plays one for a message, never the ring of a
// call); a call ringing alone has the level `call`
function toast(title: string, body: string, onClick?: () => void, key?: string, level: 'action' | 'info' = 'info') {
  novaToast({ title, body, onClick, duration: 6000, key, level });
}
const steamNotify = () => { try { return readNotify(); } catch { return null; } };
// The call's sheet and ring out of a game, drawn by the page side (callSheet.tsx: this file has no JSX); `quiet`
// closes them when the call stops ringing.
export type Ringer = { ring: (c: E.CallView) => void; quiet: () => void };
let ringer: Ringer | null = null;
// The notification of a call ringing during a game, shown while it rings (policy.ts ringNotice)
let ringingCall: E.CallView | null = null;
const ringing = P.ringNotice((ms) => {
  const c = ringingCall;
  if (!c) return null;
  return liveToast({ title: tr(`${c.peer} vous appelle`, `${c.peer} is calling you`), body: c.video ? tr('Appel vidéo Matrix', 'Matrix video call') : tr('Appel vocal Matrix', 'Matrix voice call'),
    onClick: () => goTo(c.roomId), urgent: true, level: 'call' }, ms);
}, ringPlan.most);
export const onRing = (r: Ringer | null) => { ringer = r; };
let declined = '';   // the id of the call declined here: not a missed one
/** Declines a call ringing (or hangs up one in progress), from the sheet, the home's pill or the chat page. */
export function hangup() {
  const c = call;
  if (c && P.ringingIn(c)) declined = c.id;
  try { engine?.hangup(); } catch { /* gone already */ }
}
// A toast pressed opens its conversation: by the chat page when it is mounted (it picks the room itself), else by its
// route with that room asked for (chat.wantRoom: the page opens on it). Before, nothing happened until the chat page had
// been opened once, and a page gone kept its own way in.
const openers: ((roomId: string) => void)[] = [];
function goTo(roomId: string) {
  const own = openers[openers.length - 1];
  try {
    if (own) own(roomId);
    else { chat.wantRoom(roomId); Navigation.Navigate(chat.ROUTE); }
  } catch { /* left where it is */ }
}
/** Opens a Matrix conversation as a toast does. */
export const openChat = (roomId: string) => goTo(roomId);
/** The chat page, mounted, opens a conversation itself; returns its undo, for its unmount. */
export const onOpenChat = (fn: (roomId: string) => void) => {
  openers.push(fn);
  return () => { const i = openers.lastIndexOf(fn); if (i >= 0) openers.splice(i, 1); };
};
const steamDnd = () => { try { return dnd(); } catch { return null; } };
const held = new P.Held();
function say(room: string, who: string, body: string) {
  const n = P.messageNotice(steamNotify());
  if (!n.show) return;   // Steam shows no message of a friend: none of Matrix either
  const r = P.route({ gaming: playing() && !novaHost(), dnd: steamDnd() });   // ConsoleDeck there: its rule holds it
  if (r === 'show') toast(who, body, () => goTo(room), `matrix:${room}`, n.level);
  else if (r === 'hold') held.add(room, who, body);
}
// the end of a game: what waited, unless Steam's « do not disturb » was set in the meantime
function flush() {
  if (playing() || !held.size) return;
  const list = held.take(french);
  if (steamDnd() === true) return;
  const n = P.messageNotice(steamNotify());
  if (!n.show) return;
  // what waited: one sound for the lot (the first toast), as one message of Steam would ring once
  list.forEach((t, i) => { const room = t.room; toast(t.title, t.body, room ? () => goTo(room) : undefined, room ? `matrix:${room}` : undefined, i === 0 ? n.level : 'info'); });
}

// ---- the pause during a game
let session: E.Session | null = null;   // kept while signed in, to start the engine again after a pause
let paused = false, before: Record<string, number> = {}, catchUp = false, offGame: (() => void) | null = null, later: any = 0;
function follow() {
  clearTimeout(later); later = 0;
  const want = P.shouldRun({ enabled: state.enabled, signedIn: state.signedIn, gaming: playing(), inGame: prefs().matrixInGame, calling: P.calling(call) });
  if (!want && engine && !paused) {
    before = P.unreadOf(people);
    engine.stop(); engine = null; paused = true;
    set({ status: 'paused', detail: '' });
  } else if (want && paused && session) {
    paused = false; catchUp = true;
    void run(session).catch((err) => set({ status: 'error', detail: String((err as any)?.message || err).slice(0, 120) }));
  }
}
function watchGame() {
  if (offGame) return;
  offGame = onGameActivity((g) => { if (!g) flush(); follow(); });
}
// the first sync after a pause: the conversations that got messages meanwhile, told as the held ones
function caughtUp(e: E.MatrixEngine) {
  catchUp = false;
  // A conversation whose last event is a call got a call nobody could answer: « Missed call »
  for (const g of P.grown(before, e.people())) if (g.room !== openRoom) held.add(g.room, g.who, g.call ? tr('Appel manqué', 'Missed call') : g.last, g.count);
  before = {};
  flush();
}

let ends = 0;   // how many times Matrix was put away here (turned off, signed out, the plugin gone)
async function run(s: E.Session) {
  const at = ends;
  session = s;
  watchGame();
  set({ status: 'loading', detail: '' });
  const m = await sdk();
  if (ends !== at || session !== s) return;   // put away, or another session, while it loaded: no engine nobody would stop
  engine?.stop();
  const e = m.engine(s);
  engine = e;
  const starting = e.start({
    change: () => { if (engine === e) { people = e.people(); said(); } },
    message: (roomId, msg) => {
      if (engine !== e || roomId === openRoom) return;
      const who = people.find((p) => p.roomId === roomId)?.name || msg.sender;
      say(roomId, who, msg.kind === 'text' || msg.kind === 'notice' ? msg.text.slice(0, 140) : msg.kind === 'locked' ? tr('Message chiffré', 'Encrypted message') : tr('Pièce jointe', 'Attachment'));
    },
    call: (c) => {
      const was = call;
      call = c;
      const step = P.turn(was, c, !!was && declined === was.id);
      if (step.quiet) { try { ringer?.quiet(); } catch { /* the sheet is gone */ } ringing.stop(); }
      if (step.ring && c && P.route({ gaming: playing(), dnd: steamDnd(), urgent: true }) === 'show') {
        // out of a game: its sheet and its ring; during a game, or without the sheet: a notification that rings
        // (level « call ») and stays while the call rings — taken away when it stops
        let sheet = false;
        if (!playing() && ringer) { try { ringer.ring(c); sheet = true; } catch { sheet = false; } }
        if (!sheet) { ringingCall = c; ringing.ring(); }
      }
      if (step.missed && was && c?.ended !== 'answered_elsewhere') say(was.roomId, was.peer || 'Matrix', tr('Appel manqué', 'Missed call'));
      if (!c || (was && c.id !== was.id)) declined = '';
      said();
      // a call over during a game: the engine pauses a moment later (the hang-up goes out first)
      if (!P.calling(c) && P.calling(was) && engine === e) { clearTimeout(later); later = setTimeout(follow, 3000); }
    },
    state: (s, detail) => {
      if (engine !== e) return;
      if (s === 'logged-out') { void ask.forget().then(fromPublic); void e.forget(); engine = null; people = []; session = null; }
      set({ status: s, detail: detail || '' });
      if (s === 'ready' && catchUp) setTimeout(() => { if (engine === e && catchUp) caughtUp(e); }, 1500);
    },
    verification: (v) => { verification = v; said(); },
  });
  try { await starting; } catch (err) { if (engine === e) throw err; }   // stopped by a pause while it started: not an error
  if (engine !== e) { e.stop(); return; }   // paused or replaced while it was starting: it does not stay behind
  follow();   // a game started while it was starting
}

// At the plugin's start: Matrix on and signed in → the engine starts, or waits for the end of the game running. Nothing at
// all otherwise.
export async function boot(): Promise<void> {
  const at = ends;
  try {
    const p = await ask.state();
    fromPublic(p);
    if (!p.enabled || !p.signedIn) return;
    const s = await ask.session();
    if (!s || ends !== at) return;
    if (!P.shouldRun({ enabled: true, signedIn: true, gaming: playing(), inGame: prefs().matrixInGame, calling: false })) {
      session = s; paused = true; watchGame(); set({ status: 'paused', detail: '' });   // nothing loaded before the game ends
      return;
    }
    await run(s);
  } catch (err) { set({ status: 'error', detail: String((err as any)?.message || err).slice(0, 120) }); }
}
export function shutdown() {
  ends += 1;
  ringing.stop();
  engine?.stop(); engine = null; people = []; call = null;
  offGame?.(); offGame = null; clearTimeout(later); later = 0;
  session = null; paused = false; catchUp = false; before = {}; held.clear();
}
/** Settings › Matrix › « During a game » changed: the engine follows at once (a game running, it stops or starts). */
export const inGameChanged = () => follow();

// ---- signing in
export async function findServer(name: string): Promise<E.Server> {
  const m = await sdk();
  const s = await m.discover(name);
  fromPublic(await ask.set(null, name));
  return s;
}
async function signedIn(session: E.Session) { fromPublic(await ask.save(session)); await run(session); }
export async function withPassword(server: E.Server, user: string, password: string) {
  const m = await sdk();
  await signedIn(await m.loginPassword(server.baseUrl, user, password));
}
// The phone: a QR code to the homeserver's own sign-in page, which sends the phone back to the console with a token.
export async function phoneStart(server: E.Server, idp?: string): Promise<{ url: string; firewall: string; port: number }> {
  const m = await sdk();
  const door = await ask.doorOpen();
  return { url: m.ssoUrl(server.baseUrl, door.url, idp), firewall: door.firewall, port: door.port };
}
export async function phoneWait(server: E.Server, alive: () => boolean): Promise<boolean> {
  const m = await sdk();
  while (alive()) {
    const r = await ask.doorTake();
    if (r.token) { await signedIn(await m.loginToken(server.baseUrl, r.token)); return true; }
    if (!r.waiting) return false;
    await new Promise((ok) => setTimeout(ok, 1500));
  }
  void ask.doorClose();
  return false;
}
export const phoneCancel = () => ask.doorClose();
export async function signOut() {
  // paused during a game: an engine of a moment, only to close the session on the server
  if (!engine && session) { try { const m = await sdk(); await m.engine(session).logout(); } catch { /* forgotten here all the same */ } }
  await engine?.logout(); shutdown(); fromPublic(await ask.forget()); set({ status: 'off' }); }
export async function turn(on: boolean) {
  fromPublic(await ask.set(on, null));
  if (!on) { shutdown(); set({ status: 'off' }); } else await boot();
}
