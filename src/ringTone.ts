// The ring of a Matrix call out of a game (callSheet.tsx plays it): two short tones a third apart, a pause, again —
// a phone's ring, soft (a living room, the TV's volume). It stops when the call stops ringing, and after a minute in any
// case (a Matrix invite lives a minute). Nothing here imports Steam or Decky: this file also runs as it is under Node.
export type Note = { hz: number; at: number; length: number };
export const ring = {
  notes: [{ hz: 784, at: 0, length: 0.18 }, { hz: 988, at: 0.22, length: 0.18 }, { hz: 784, at: 0.6, length: 0.18 }, { hz: 988, at: 0.82, length: 0.18 }] as Note[],
  every: 3,      // seconds from one ring to the next
  volume: 0.12,  // of WebAudio's full scale
  most: 60,      // seconds: never longer
};
