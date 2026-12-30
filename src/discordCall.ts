// A call on Discord's page (discord.ts), known without reading the site: Steam's interface records the console's microphone
// (py_modules/novahome/mic.py asks PipeWire). It is what keeps the site open when the page is left — a call never ends by surprise —
// and what the home's pill, the badge of the other pages and the quick access card show. Asked only while Discord is open.
// With the plugin Steamcord, Discord is a program of its own: its recording is looked for as well, less often, page or no page —
// and PipeWire is asked only while that program runs (mic.py).
// A call of Steam's or Matrix's records the same microphone from the same program: while one goes on, it is that one.
//
import * as d from './discord';

export type Said = { call: boolean; mic: boolean; muted: boolean } | null;
export type Call = { call: boolean; mic: boolean; muted: boolean; since: number };
export type Backend = { /** `closed`: the page is closed, only Steamcord's client may be in a call */ state: (closed: boolean) => Promise<Said>; mute: (on: boolean) => Promise<boolean>; restore: () => Promise<unknown> };
export const EVERY_MS = 5000, APART = 2;   // Steamcord alone: every second time

const NONE: Call = { call: false, mic: false, muted: false, since: 0 };
let now = NONE, back: Backend | null = null, others: () => boolean = () => false, timer: any = 0, every = EVERY_MS;
let apart: () => boolean = () => false;   // Steamcord is here
const watched = () => d.current() !== 'closed' || apart();
let parked = false;   // the page was left without « Keep Discord open »: closed as soon as it is sure that nobody is in a call
const heard = new Set<() => void>();
export const current = (): Call => now;
export function onChange(f: () => void): () => void { heard.add(f); return () => { heard.delete(f); }; }
const be = (n: Call) => {
  if (n.call === now.call && n.mic === now.mic && n.muted === now.muted) return;
  now = n;
  for (const f of [...heard]) { try { f(); } catch { /* its own matter */ } }
};

/** Asked now. Null (PipeWire did not answer) changes nothing, and closes nothing. */
export async function read(): Promise<void> {
  const s = back && watched() ? await back.state(d.current() === 'closed').catch(() => null) : null;
  if (!s || !watched()) return;
  const call = s.call && !others(), over = now.call && !s.call && d.current() === 'closed';
  be({ call, mic: s.mic, muted: s.muted, since: call ? now.since || Date.now() : 0 });
  if (over) giveBack();   // Steamcord's call is over: the page's own closing does it for the page
  if (parked && !s.call) d.close();
}
const giveBack = () => { void back?.restore().catch(() => undefined); };   // the microphone muted from here, given back
function loop() { clearTimeout(timer); timer = 0; if (watched()) timer = setTimeout(() => { void read().then(loop, loop); }, d.current() === 'closed' ? every * APART : every); }
/** A plugin came or went: Steamcord may be one of them. */
export function again() { if (!back) return; if (!timer && watched()) loop(); else if (!watched()) be(NONE); }

/** Started with the plugin; returns what stops it. */
export function start(backend: Backend, otherCall: () => boolean, ms = EVERY_MS, steamcord: () => boolean = () => false): () => void {
  back = backend; others = otherCall; every = ms; apart = steamcord; again();
  const off = d.onChange(() => {
    if (d.current() !== 'closed') { if (!timer || apart()) { clearTimeout(timer); timer = setTimeout(() => { void read().then(loop, loop); }, 1000); } return; }
    clearTimeout(timer); timer = 0; parked = false;
    if (apart()) { void read().then(loop, loop); if (now.call) return; } else be(NONE);
    giveBack();
  });
  return () => { off(); clearTimeout(timer); timer = 0; back = null; now = NONE; parked = false; apart = () => false; };
}

/** The page shows: the site stays. */
export function shown() { parked = false; void read(); }
/** The page is left: the site is hidden and stays, or closes — never during a call, whatever the choice. */
export function left(keep: boolean) {
  if (!['in', 'out'].includes(d.current())) { d.close(); return; }   // nothing came: nobody is in a call, and the next visit starts afresh
  d.place(null);
  if (!keep) { parked = true; void read(); }
}
export async function mute(on: boolean): Promise<boolean> { const ok = back ? await back.mute(on).catch(() => false) : false; await read(); return ok === true; }
