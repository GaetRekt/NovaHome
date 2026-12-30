// What a rubric of Découvrir shows, computed ONCE per change of its data and kept by rubric (LB / RB with the theme: each
// press merged, folded and ordered every shelf of the rubric again in the press's own task, 13 ms of it before React and the
// style pass); the rubrics beside the open one are computed ahead while the page rests. Pure: runs under Node.

/** A memory of rubrics' data by key: computed once, kept until 32 keys (then forgotten together: a change of the page's data
 *  makes a new memory anyway). */
export function makeRubricMemo<T>(most = 32) {
  const kept = new Map<string, T>();
  return {
    get(key: string, compute: () => T): T {
      if (kept.has(key)) return kept.get(key) as T;
      if (kept.size >= most) kept.clear();
      const d = compute();
      kept.set(key, d);
      return d;
    },
    has: (key: string) => kept.has(key),
    size: () => kept.size,
  };
}

/** What the player chose on each category's page (its sort, its filters), kept while Steam runs and never written: `plain` until they
 *  choose, the oldest forgotten past `most`. */
export function makeChoiceMemo<T extends object>(plain: Readonly<T>, most = 60) {
  const kept = new Map<string, T>();
  return {
    of: (key: string): T => kept.get(key) || { ...plain },
    set(key: string, c: Partial<T>): void {
      const now = { ...plain, ...kept.get(key), ...c };
      kept.delete(key); kept.set(key, now);
      while (kept.size > most) kept.delete(kept.keys().next().value as string);
    },
  };
}

/** The rubrics to compute ahead, the open one's neighbours first (RB, then LB), each once, never the open one. */
export const warmOrder = <R extends string>(ids: R[], open: R): R[] => {
  const at = ids.indexOf(open);
  return [ids[at + 1], ids[at - 1], ...ids].filter((x, n, l): x is R => !!x && x !== open && l.indexOf(x) === n);
};

type Idle = { timeRemaining: () => number };
/** What the player must SEE (a shelf, a batch of tiles) waits for a moment of rest AT_MOST ms, then comes all the same; two
 *  things that came without rest are GAP ms apart, so that each keeps a frame of its own (25/12/2026: anything that animates
 *  the window without end leaves 13 to 16 ms free per frame, never 30: the shelves after the third never came). */
export const AT_MOST = 1000, GAP = 150;
/** What is only computed ahead (the rubrics beside the open one) may wait longer: AHEAD_MOST, then one per AHEAD_GAP. */
export const AHEAD_MOST = 5000, AHEAD_GAP = 1000;
// a clock that never goes back (the console's date is set again when the network comes)
const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const FREE = 30;   // ms a moment of rest must have left
// one at a time, whoever asks: the last thing that came without rest, and the shelves whose turn it is (before the tiles)
let lastForced = -Infinity;
const shelvesDue = new Set<object>();

/** The window's own moments of rest (requestIdleCallback), when it has them. */
export const restOf = (view: any): { idle?: (f: (d?: Idle) => void) => unknown; cancel?: (h: unknown) => void } => (view?.requestIdleCallback
  ? { idle: (f) => view.requestIdleCallback(f), cancel: (h) => view.cancelIdleCallback?.(h) } : {});

type Warm = { idle?: (f: (d?: Idle) => void) => unknown; cancel?: (h: unknown) => void; later?: (f: () => void, ms: number) => unknown; clear?: (h: unknown) => void;
  playing?: () => boolean; /** tells the end of a game (game.onGameActivity); returns its stop */ activity?: (f: (running: boolean) => void) => () => void;
  wait?: number; /** ms after the start when the next one comes even without rest */ most?: number; /** ms between two that come without rest */ gap?: number;
  /** a shelf: its turn comes before a batch of tiles */ shelf?: boolean; now?: () => number };
/** Computes `next`'s things one per moment of rest (`idle`: the window's requestIdleCallback, or a timer), never sooner than
 *  `wait` ms after it starts, never during a game (it goes on when the game ends: `activity`). A moment with less than 30 ms
 *  left is skipped until `most` ms; from then on the next one comes without rest, one per `gap`. Returns its stop. */
export function warmRubrics(next: string[], compute: (r: string) => void, o: Warm = {}): () => void {
  const later = o.later || ((f: () => void, ms: number) => setTimeout(f, ms));
  const clear = o.clear || ((h: unknown) => clearTimeout(h as ReturnType<typeof setTimeout>));
  const now = o.now || clock, wait = o.wait ?? 700, gap = o.gap ?? AHEAD_GAP, me = {};
  const list = [...next];
  let alive = true, idleH: unknown, timer: unknown, dueH: unknown, due = 0, offGame: (() => void) | undefined;
  const rest = () => {
    clear(timer); clear(dueH); shelvesDue.delete(me);
    if (idleH !== undefined) { o.cancel?.(idleH); idleH = undefined; }
  };
  const begin = (first: number, most: number) => {
    due = now() + most;
    timer = later(ask, first);
    if (o.idle) dueH = later(force, most);
  };
  const ask = () => { if (o.idle) idleH = o.idle(step); else timer = later(() => step(), 150); };
  // a game runs: nothing, until it ends; then the same wait again, and as long to find a moment of rest
  const held = () => {
    if (!o.playing?.()) return false;
    rest();
    if (!offGame) offGame = o.activity?.((running) => { if (running || !alive) return; offGame?.(); offGame = undefined; begin(700, Math.max(o.most ?? AHEAD_MOST, 700 + AT_MOST)); });
    return true;
  };
  const one = () => { const r = list.shift(); if (r === undefined) return false; try { compute(r); } catch { /* the press computes it */ } return alive && list.length > 0; };
  const step = (d?: Idle) => {
    idleH = undefined;
    if (!alive || held()) return;
    if (d && d.timeRemaining() < FREE) { ask(); return; }
    if (one()) ask(); else rest();
  };
  const force = () => {
    if (!alive || held() || !list.length) return;
    if (o.shelf) shelvesDue.add(me);
    const t = Math.max(due, lastForced + GAP) - now();
    if (t > 0 || (!o.shelf && shelvesDue.size)) { dueH = later(force, Math.max(t, 16)); return; }
    lastForced = now(); shelvesDue.delete(me);
    if (one()) dueH = later(force, gap); else rest();
  };
  begin(wait, Math.max(wait, o.most ?? AHEAD_MOST));
  return () => { alive = false; rest(); offGame?.(); };
}

/** When the next shelf (or batch of tiles) may come and must have come, whatever draws the page again meanwhile: at rest from
 *  700 ms after the last LB / RB, at most AT_MOST later, then one per GAP. `press`: LB / RB; `came`: one more is there;
 *  `whole`: none is missing (a shelf that comes later starts its own wait). */
export function makeArrivals(now: () => number = clock) {
  let from = -Infinity, since: number | undefined, last = -Infinity;
  return {
    press() { from = now(); since = undefined; last = -Infinity; },
    came() { last = now(); },
    whole() { since = undefined; last = -Infinity; },
    next(): { wait: number; most: number } {
      const t = now(), start = from + 700;
      since ??= t;
      return { wait: Math.max(0, start - t), most: Math.max(0, Math.max(start, since) + AT_MOST - t, last + GAP - t) };
    },
  };
}

/** The shelves a rubric mounts in the frames after LB / RB: those the screen shows and one more (24/12/2026: mounting every
 *  shelf one per frame after the press — each one 400 to 600 elements to style with the theme — made the frames of 66 to
 *  117 ms on « Possédés » and « Jeux PC »). */
export const FIRST_ROWS = 3;
/** How the next shelf of a rubric comes: in the next frame while the screen is not full ('frame'), at the page's rest for the
 *  shelves below it ('idle', one per moment of rest, or one by one when the page never rests), or not at all ('none', every shelf there). */
export const rowsStep = (shown: number, total: number, first = FIRST_ROWS): 'frame' | 'idle' | 'none' =>
  (shown >= total ? 'none' : shown < first ? 'frame' : 'idle');
