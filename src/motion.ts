// What moves on the home by itself, and when it may (the drift of the art).
// The drift (`.nh-drift`) was an animation without end: it ran as long as the home stood in the page. It now runs only
// while the home is seen (home.tsx: `still` pauses it — Steam's window hidden, another page over the home, a game
// running), and not at all with less motion: NovaHome's « Reduced animations » choice, or the system's wish
// (`prefers-reduced-motion`) when Steam's browser exposes it. With less motion nothing on the home loops.
// Nothing here imports Steam or Decky: this file also runs as it is under Node.
export const QUERY = '(prefers-reduced-motion: reduce)';

/** Whether the system asks for less motion; false when Steam's browser does not tell (or cannot be asked). */
export function systemReduced(view?: any): boolean {
  try { return !!view?.matchMedia?.(QUERY)?.matches; } catch { return false; }
}

/** Calls `told` each time the system's wish changes; returns the stop. A media query, not a timer: nothing runs. */
export function watchSystemReduced(view: any, told: (reduced: boolean) => void): () => void {
  try {
    const mq = view?.matchMedia?.(QUERY);
    const on = (e: any) => { try { told(!!e?.matches); } catch { /* the home goes on */ } };
    if (mq && typeof mq.addEventListener === 'function') { mq.addEventListener('change', on); return () => { try { mq.removeEventListener('change', on); } catch { /* gone */ } }; }
    if (mq && typeof mq.addListener === 'function') { mq.addListener(on); return () => { try { mq.removeListener(on); } catch { /* gone */ } }; }
  } catch { /* nothing to listen to */ }
  return () => undefined;
}

// On a home left alone the drift still asked for a frame every 16 ms for 0.05 px of movement (about 16 % of a core
// in the compositor): after a minute without a press it pauses
// (`nh-still`), and takes up again where it was at the first press.
export const REST_MS = 60000;

/** Tells `told(true)` once nothing has been pressed for `ms`, then `told(false)` at the next press (`poke`). */
export function restWatch(ms: number, told: (resting: boolean) => void, timers: { set: (f: () => void, ms: number) => any; clear: (id: any) => void } = { set: (f, t) => setTimeout(f, t), clear: (id) => clearTimeout(id) }) {
  let id: any, resting = false;
  const arm = () => { id = timers.set(() => { resting = true; told(true); }, ms); };
  const poke = () => { timers.clear(id); if (resting) { resting = false; told(false); } arm(); };
  arm();
  return { poke, stop: () => timers.clear(id) };
}

/** Whether what moves on the home pauses: a game or another page (idle), the home not seen, a minute without a press
 *  (resting), and the rest's sky over it (asleep: the sky takes the focus, which would count as a press
 *  and set the drift going again for 60 s under its opaque veil). */
export const stillOf = (o: { idle: boolean; seen: boolean; resting: boolean; asleep: boolean }) => !!o.idle || !o.seen || !!o.resting || !!o.asleep;

/** Less motion: NovaHome's own choice, or the system's. */
export const reduced = (calm: boolean, system: boolean) => !!calm || !!system;

/** « Animations réduites » of the console (--cx-motion: 0), written by ConsoleDeck › Apparence;
 *  anything else (1, nothing: no ConsoleDeck, no theme) is motion as usual. */
export const consoleStill = (value: unknown) => { const v = parseFloat(String(value ?? '').trim()); return Number.isFinite(v) && v <= 0; };

/** The class of the art's layer: the drift only when the choice « Slow drift of the art » is on and motion is not reduced. */
export const driftClass = (motion: boolean, less: boolean) => (motion && !less ? 'nh-drift' : '');

/** The classes of the home's root: `nh-still` pauses what moves (nobody sees it), `nh-calm` takes every loop away. */
export function rootClass(still: boolean, less: boolean): string {
  return 'nh-root' + (still ? ' nh-still' : '') + (less ? ' nh-calm' : '');
}

/** The home's rules about motion. The drift loops while seen; paused when not; gone, with every other loop, when reduced.
 *  The second loop, `.nh-spin`, turns the arc of a GameDeck job that does not say how far it is (one turn in 4 s),
 *  under the same rules: paused while nobody looks or presses, still with less motion. */
export const MOTION_CSS = `
@keyframes nh-in{from{opacity:0}to{opacity:1}}
@keyframes nh-drift{from{transform:scale(1.02) translateX(0)}to{transform:scale(1.09) translateX(-1.5%)}}
.nh-fade{animation:nh-in .7s ease both;}
.nh-drift{animation:nh-drift 26s ease-in-out infinite alternate;}
.nh-still .nh-drift{animation-play-state:paused;}
.nh-calm .nh-drift{animation:none;}
@keyframes nh-spin{to{transform:rotate(360deg)}}
.nh-spin{animation:nh-spin 4s linear infinite;}
.nh-still .nh-spin{animation-play-state:paused;}
.nh-calm .nh-spin{animation:none;}
.nh-calm .nh-fade{animation-duration:.2s;}
.nh-calm *,.nh-calm *::before,.nh-calm *::after{animation-iteration-count:1 !important;transition-duration:.12s !important;}
@media (prefers-reduced-motion: reduce){
.nh-drift{animation:none;}
.nh-spin{animation:none;}
.nh-fade{animation-duration:.2s;}
.nh-root *,.nh-root *::before,.nh-root *::after{animation-iteration-count:1 !important;transition-duration:.12s !important;}
}`;
