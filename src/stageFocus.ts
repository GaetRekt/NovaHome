// The game Découvrir holds in focus — the store's window reacts to the focus as a console's showcase does: a tile that keeps
// the focus ENGAGE_MS (250 ms) is « engaged », and only then does the scene at the top of the page change (its picture, its
// title, its offer, its facts). A focus that moves on before that time cancels the wait: five presses of ▶ in 200 ms engage
// one game, the last. Nothing is asked to a server here: the scene reads what is already known (storeDetails.ts asks by
// shelves, never per press).
// Each focus raises a generation: an answer that comes for an older one (a picture decoded, a detail read) is dropped
// (`current(gen)`), so a game left never paints over the one in focus.
// The video preview (VIDEO_MS after the engagement, off by default): only when the player chose it, motion is not reduced,
// no game runs and the page is shown; any focus stops it at once.
// Only the scene subscribes (`listen`): a press of ◀ ▶ never draws the shelves again.
// Nothing here imports Steam, Decky or React: this file also runs as it is under Node.

export const ENGAGE_MS = 250, VIDEO_MS = 4000;
export type Timers = { set: (f: () => void, ms: number) => any; clear: (id: any) => void };
const realTimers: Timers = { set: (f, ms) => setTimeout(f, ms), clear: (id) => clearTimeout(id) };

export type Engaged<T> = { key: string; value: T; gen: number };
/** Whether a video may start now: chosen, motion not reduced, no game, the page shown. */
export type VideoGate = { chosen: () => boolean; motion: () => boolean; playing: () => boolean; shown: () => boolean };

export function makeStage<T>(timers: Timers = realTimers, engageMs = ENGAGE_MS, videoMs = VIDEO_MS) {
  let gen = 0, wait: any = null, vwait: any = null;
  let engaged: Engaged<T> | null = null;
  let resting = false;   // the scene's game came from rest(), not from a focus: a later rest() may change it
  let video: string | null = null;
  const listeners = new Set<(e: Engaged<T> | null) => void>();
  const videoListeners = new Set<(key: string | null) => void>();
  let gate: VideoGate | null = null;
  const tell = () => { for (const f of [...listeners]) { try { f(engaged); } catch { /* a scene gone */ } } };
  const tellVideo = () => { for (const f of [...videoListeners]) { try { f(video); } catch { /* gone */ } } };
  const stopVideo = () => {
    if (vwait !== null) { timers.clear(vwait); vwait = null; }
    if (video !== null) { video = null; tellVideo(); }
  };
  const mayPlay = () => { try { return !!gate && gate.chosen() && gate.motion() && !gate.playing() && gate.shown(); } catch { return false; } };
  const armVideo = (e: Engaged<T>) => {
    if (!gate || !mayPlay()) return;
    vwait = timers.set(() => {
      vwait = null;
      if (gen !== e.gen || !mayPlay()) return;
      video = e.key; tellVideo();
    }, videoMs);
  };
  return {
    /** A tile took the focus: the wait starts again; the video stops. */
    focus(key: string, value: T): number {
      gen++;
      const mine = gen;
      if (wait !== null) timers.clear(wait);
      stopVideo();
      // the same game again (back from the rail): engaged at once, nothing changes on screen
      if (engaged && engaged.key === key) { engaged = { key, value, gen: mine }; wait = null; resting = false; armVideo(engaged); return mine; }
      wait = timers.set(() => {
        wait = null;
        if (mine !== gen) return;
        resting = false;
        engaged = { key, value, gen: mine };
        tell();
        armVideo(engaged);
      }, engageMs);
      return mine;
    },
    /** The focus left the tiles (the rail, the field): the scene keeps the last game; a wait in course is dropped. */
    leave() {
      gen++;
      if (wait !== null) { timers.clear(wait); wait = null; }
      stopVideo();
    },
    /** The scene's game without a focus (the page opens: the first tile of the first shelf, where ▶ goes). */
    rest(key: string, value: T) {
      if ((engaged && !resting) || wait !== null || engaged?.key === key) return;
      resting = true;
      gen++;
      engaged = { key, value, gen };
      tell();
    },
    engaged: () => engaged,
    gen: () => gen,
    /** Whether an answer asked for generation `g` still concerns the game in focus. */
    current: (g: number) => g === gen || (!!engaged && engaged.gen === g && wait === null),
    listen(f: (e: Engaged<T> | null) => void): () => void { listeners.add(f); return () => { listeners.delete(f); }; },
    /** The video's gate (the page sets it); `onVideo` is told the key of the game to preview, or null to stop. */
    videoGate(g: VideoGate | null) { gate = g; if (!g) stopVideo(); },
    onVideo(f: (key: string | null) => void): () => void { videoListeners.add(f); return () => { videoListeners.delete(f); }; },
    stopVideo,
    video: () => video,
    /** The page goes: every wait dropped, the scene forgotten. */
    reset() { gen++; if (wait !== null) timers.clear(wait); wait = null; stopVideo(); engaged = null; resting = false; },
  };
}
export type Stage<T> = ReturnType<typeof makeStage<T>>;
