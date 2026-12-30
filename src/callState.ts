// The call to show everywhere (callBadge.tsx): Matrix first, then Steam's voice chat, then a call on Discord's page (of which
// nothing is known but that it goes on). Pure: run as it is in the
// tests (node).
export type Badge = { network: 'Steam' | 'Matrix' | 'Discord'; who: string; state: 'ringing' | 'calling' | 'connected'; since: number; muted: boolean };

// What to show, from the two sources (pure: tested in node).
export function badge(steam: { state: string; partner: number; since?: number; muted?: boolean } | null, name: (a: number) => string,
  matrix: { state: string; incoming: boolean; peer: string; muted: boolean } | null, now: number, started: Record<string, number>,
  discord: { call: boolean; since: number; muted: boolean } | null = null): Badge | null {
  if (matrix && matrix.state !== 'ended') {
    const state = matrix.state === 'connected' ? 'connected' : matrix.incoming && matrix.state === 'ringing' ? 'ringing' : 'calling';
    return { network: 'Matrix', who: matrix.peer, state, since: state === 'connected' ? (started.matrix ||= now) : 0, muted: matrix.muted };
  }
  delete started.matrix;
  if (steam && steam.state !== 'none') {
    const state = steam.state === 'active' ? 'connected' : steam.state === 'incoming' ? 'ringing' : 'calling';
    return { network: 'Steam', who: name(steam.partner), state, since: state === 'connected' ? steam.since || (started.steam ||= now) : 0, muted: !!steam.muted };
  }
  delete started.steam;
  if (discord?.call) return { network: 'Discord', who: '', state: 'connected', since: discord.since, muted: discord.muted };
  return null;
}


// The call bubble over a game (bubble.ts). Between two sentences the ring (and, « while someone speaks », the
// bubble) holds this long: no blinking at every breath.
export const HOLD = 1200;
/** Whether the bubble shows: always in « whole call », while someone speaks (or did less than HOLD ago) in « speaking »,
 *  never in « never »; and whether its ring is lit. */
export function visible(pref: string, speaking: boolean, lastSpoke: number, now: number): { show: boolean; ring: boolean } {
  const ring = speaking || (lastSpoke > 0 && now - lastSpoke < HOLD);
  return { show: pref === 'always' || (pref === 'speaking' && ring), ring };
}

// When the bubble reads again (bubble.ts), instead of every 250 ms for the whole call. Steam's voice store tells its
// changes (voice.watch: the call, the sound meters), so a Steam call needs no timer at all, only one wake when the ring's
// HOLD runs out after the last word. A Matrix call has no event for its sound: its level is read 4 times a second while
// someone speaks or did a moment ago, once a second when nothing changes. `heard`: false when Steam's store could not be
// listened to (then once a second too). 0: no timer.
export const FAST = 250, SLOW = 1000;
export function nextRead(o: { metered: boolean; heard: boolean; speaking: boolean; lastSpoke: number; now: number }): number {
  const since = o.lastSpoke > 0 ? o.now - o.lastSpoke : Infinity;
  if (o.metered) return o.speaking || since < 2 * HOLD ? FAST : SLOW;
  if (!o.heard) return SLOW;
  if (!o.speaking && since < HOLD) return HOLD - since + 20;
  return 0;
}
