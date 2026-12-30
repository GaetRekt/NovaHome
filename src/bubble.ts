// The call bubble over a game: who is in the
// call, a ring while they speak, the network, my microphone muted.
// Drawn by the frontend. A window of its own (a GTK window marked GAMESCOPE_EXTERNAL_OVERLAY) never shows in a game:
// gamescope composes one external overlay only, and Steam's performance overlay keeps it. The bubble is a BrowserView of
// Steam's main window, kept composed over the game the way Steam keeps its own
// notifications (UI composition « Notification ») — the way MediaDeck draws its picture over a game
// (bubbleView.tsx; its page: bubblePage.ts). Nothing runs in the backend.
// This file decides what to show: Settings › Calls: never, while someone speaks (the default: the view is hidden in
// between, and Steam no longer composes it), or the whole call; one of the four corners. Only during a call AND a game:
// outside a game the call shows in Steam (callBadge.tsx). Who speaks: Steam's voice store says it (voice.ts, its meters,
// listened to during a call in a game only); for Matrix, the level of the friend's sound (an analyser on the call's
// stream). Nothing runs without a call. « Try » shows it 5 s, in a game or not.
// No reading every 250 ms for the whole call any more (callState.nextRead): a Steam call is read on the store's
// events only, plus one wake when the ring runs out; a Matrix call 4 times a second while someone speaks, once a second
// when nothing changes.
import { readLook } from './consoleLook';
import * as voice from './voice';
import * as mx from './matrix/load';
import { prefs } from './prefs';
import { onGameActivity, playing } from './game';
import { badge, nextRead, visible } from './callState';
import { french } from './i18n';
import * as roster from './roster';
import * as motion from './motion';

export type State = { view: boolean; show: boolean; name: string; network: string; speaking: boolean; muted: boolean; corner: string; lang: 'fr' | 'en'; calm: boolean };
const NONE: State = { view: false, show: false, name: '', network: '', speaking: false, muted: false, corner: 'tr', lang: 'en', calm: false };

let current: State = NONE;
const listeners = new Set<(s: State) => void>();
export const state = () => current;
export function subscribe(cb: (s: State) => void): () => void { listeners.add(cb); return () => { listeners.delete(cb); }; }
function publish(next: State) {
  if (JSON.stringify(next) === JSON.stringify(current)) return;
  current = next;
  for (const cb of Array.from(listeners)) { try { cb(next); } catch { /* one listener never stops the others */ } }
}

// « Animations réduites » of the look (the console's, or NovaHome's own; consoleLook.ts readLook)
const calmNow = () => readLook().still;

let trial = 0;
/** Settings › « Try the bubble (5 s) »: shown at once, wherever one is (over Steam's pages too), then gone. */
export const tryIt = async (ms = 5000) => {
  const p = prefs(), mine = ++trial;
  publish({ view: true, show: true, name: french ? 'Essai de la bulle' : 'Bubble test', network: 'Matrix', speaking: true, muted: false, corner: p.corner,
    lang: french ? 'fr' : 'en', calm: calmNow() });
  setTimeout(() => { if (mine === trial) { trial = 0; publish(NONE); } }, ms);
};

// The level of a stream (0–1), read when asked.
function meter(stream: MediaStream): { level: () => number; close: () => void } | null {
  try {
    const ctx = new AudioContext(), src = ctx.createMediaStreamSource(stream), an = ctx.createAnalyser();
    an.fftSize = 512; src.connect(an);
    const buf = new Uint8Array(an.fftSize);
    return { level: () => { an.getByteTimeDomainData(buf); let s = 0; for (const v of buf) { const x = (v - 128) / 128; s += x * x; } return Math.sqrt(s / buf.length); },
      close: () => { try { src.disconnect(); void ctx.close(); } catch { /* gone */ } } };
  } catch { return null; }
}

const friendName = (a: number) => (roster.steamPeople() || []).find((p) => p.steam?.accountid === a)?.name || '';

export function startBubble(): () => void {
  let gaming = playing(), timer: any = 0, offVoice: (() => void) | null = null, lastSpoke = 0, heard = false;
  let m: { level: () => number; close: () => void } | null = null, mStream: MediaStream | undefined;
  const started: Record<string, number> = {};
  const tick = () => {
    const p = prefs();
    const cur = voice.current(), mc = mx.current().call;
    const steam = cur.state === 'none' ? null : { ...cur, ...(() => { const c = voice.call(cur.partner); return { since: c.since, muted: c.muted, talking: c.themTalking }; })() };
    const b = badge(steam, friendName, mc, Date.now(), started);
    const live = gaming && !!b && b.state === 'connected' && p.bubble !== 'never';
    // Matrix: the friend's sound measured only while it may show
    const stream = live && b!.network === 'Matrix' ? mc?.remote : undefined;
    if (stream !== mStream) { m?.close(); m = stream ? meter(stream) : null; mStream = stream; }
    const speaking = !!b && (b.network === 'Matrix' ? (m ? m.level() > 0.03 : false) : !!(steam as any)?.talking);
    const now = Date.now();
    if (speaking) lastSpoke = now;
    const v = visible(p.bubble, speaking, lastSpoke, now);
    if (!trial) publish(live ? { view: true, show: v.show, name: b!.who || '', network: b!.network || '', speaking: v.ring, muted: !!b!.muted, corner: p.corner,
      lang: french ? 'fr' : 'en', calm: motion.reduced(calmNow(), motion.systemReduced(globalThis)) } : NONE);   // « Try » holds it for its 5 s
    const want = gaming && !!b;
    if (timer) { clearTimeout(timer); timer = 0; }
    if (want) {
      const wait = nextRead({ metered: !!m, heard: b!.network === 'Matrix' || heard, speaking, lastSpoke, now });
      if (wait > 0) timer = setTimeout(tick, wait);
    } else {
      m?.close(); m = null; mStream = undefined; lastSpoke = 0;
    }
  };
  // Steam's voice store: followed only during a game (outside, the call shows in Steam's pages)
  const wire = () => { offVoice?.(); offVoice = null; heard = false; if (gaming) { const w = voice.watch(tick, voice.store(), 250, true); offVoice = w.stop; heard = w.live; } tick(); };
  const offGame = onGameActivity((g) => { gaming = g; wire(); });
  const offMx = mx.subscribe(tick);
  wire();
  return () => { offGame(); offMx(); offVoice?.(); if (timer) clearTimeout(timer); m?.close(); trial = 0; publish(NONE); };
}
