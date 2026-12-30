// What every source finds under a sheet's title (one sheet whatever the door: discover.tsx completes the tile with it). Asked
// once per title and language; each source's answer tells the sheet as it comes; a source late or failing (just after the
// console's plugins started) is asked again a little later, three times at most, the sheet told so that it asks. As the
// search (searchKeep.ts), what was found is asked again after 10 minutes, and a source that told something since it was asked
// (`told`) is asked again, itself only, 10 s later at the soonest, then every 30 s at most (featuredKeep.wordGap) — what it had
// found stays until its new answer comes. Pure: the
// sources' asking, the timers and the clock are given; runs under Node.
import { wordGap } from './featuredKeep';

type Work = { source: string; id: string; title: string; keys?: { igdb?: string } };
/** A game's console versions when they go by another name than the PC game's (« HITMAN World of Assassination » on Steam is
 *  « Hitman 3 » on PlayStation), asked when its title found none: its first word, then the name found there — the lines of
 *  that very work alone (`igdb`). null when the source did not answer. */
export async function byWork<I extends Work>(find: (q: string) => Promise<I[] | null>, q: string, igdb: readonly string[]): Promise<I[] | null> {
  const same = (l: I[]) => l.filter((i) => !!i.keys?.igdb && igdb.includes(i.keys.igdb));
  const word = q.split(/[\s:–—-]+/).filter(Boolean)[0] || '';
  if (word.length < 4 || word.length >= q.trim().length) return [];
  const near = await find(word);
  if (!near) return null;
  const mine = same(near);
  if (!mine.length) return [];
  const all = [...mine, ...same((await find(mine[0].title).catch(() => null)) || [])];
  return all.filter((x, n) => all.findIndex((y) => y.source === x.source && y.id === x.id) === n);
}

export type SheetAsk<I> = { id: string; ask: (q: string) => Promise<I[] | null> };
type Kept<I> = { got: Map<string, I[]>; items: I[] | null; at: number; since: number; asked: Map<string, number>; heard: Map<string, number>; words: number; partial: boolean; tries: number; waits: boolean; round: number };
export function makeSheetSearch<I>(o: { later?: (f: () => void, ms: number) => unknown; now?: () => number; playing?: () => boolean; tries?: number; againMs?: number; most?: number;
  keepMs?: number; gap?: (n: number) => number; told?: (id: string) => number } = {}) {
  const later = o.later || ((f: () => void, ms: number) => setTimeout(f, ms));
  const now = o.now || (() => Date.now());
  const tries = o.tries ?? 3, again = o.againMs ?? 3500, most = o.most ?? 120, keepMs = o.keepMs ?? 10 * 60_000, gap = o.gap || wordGap;
  const told = o.told || (() => 0);
  const kept = new Map<string, Kept<I>>();
  /** The items found for `key` so far (null while none came), asking `sources` when needed; `said` told at each answer. */
  function itemsFor(key: string, q: string, sources: SheetAsk<I>[], said: () => void): I[] | null {
    const was = kept.get(key);
    let ask = sources;
    let fresh = true;   // a first question, or a whole one after 10 minutes: the tries start again
    if (was) {
      const old = now() - was.since > keepMs, late = was.partial && was.tries < tries && now() - was.at > again;
      if (!old && !late) {
        ask = sources.filter((s) => was.asked.get(s.id) !== told(s.id));   // …or one that came since
        if (!ask.length) return was.items;
        const wait = was.at + gap(was.words) - now();
        if (wait > 0) {   // it spoke again at once: one question later, not one per word
          if (!was.waits) { was.waits = true; later(() => { was.waits = false; if (!o.playing?.()) said(); }, wait + 50); }
          return was.items;
        }
      }
      fresh = old;
    }
    if (o.playing?.() || !q) return was?.items ?? [];
    const whole = ask === sources;
    const c: Kept<I> = was || { got: new Map(), items: null, at: 0, since: 0, asked: new Map(), heard: new Map(), words: 0, partial: false, tries: 0, waits: false, round: 0 };
    // no source to ask yet (the plugins still starting): asked again as a late one
    c.items = c.items ?? (sources.length ? null : []);
    c.at = now();
    if (fresh || !was) { c.since = c.at; c.tries = 0; c.words = 0; } else if (!whole) c.words++;
    if (whole) { c.tries++; c.partial = !sources.length; }
    kept.delete(key); kept.set(key, c);
    if (kept.size > most) kept.delete(kept.keys().next().value as string);
    const mine = ++c.round;
    const ids = new Set(sources.map((s) => s.id));
    for (const id of [...c.got.keys()]) if (sources.length && !ids.has(id)) c.got.delete(id);   // a source gone
    const retry = () => { if (mine === c.round && c.partial && c.tries < tries) later(() => { if (!o.playing?.()) said(); }, again + 100); };
    if (!sources.length) { retry(); return c.items; }
    void Promise.all(ask.map((s) => {
      const n = told(s.id);
      c.asked.set(s.id, n);
      return s.ask(q).catch(() => null).then((r) => {
        if (Array.isArray(r)) { if (c.asked.get(s.id) === n || !c.got.has(s.id)) { c.got.set(s.id, r); c.heard.set(s.id, n); } } else if (whole && mine === c.round) c.partial = true;
        // in the sources' order, whichever answers first; a failure keeps what the source had found
        const order = [...c.got.keys()].sort((a, b) => (sources.findIndex((x) => x.id === a) - sources.findIndex((x) => x.id === b)));
        if (c.got.size || Array.isArray(r)) c.items = order.flatMap((id) => c.got.get(id)!); else if (c.items === null) c.items = [];
        said();
      });
    })).then(retry);
    return c.items;
  }
  /** Everything asked again at the next opening, what was found still given until then (« Refresh the stores »). */
  const renew = () => { for (const c of kept.values()) { c.since = -Infinity; c.at = -Infinity; } };
  /** Whether what `id` found for `key` is its last word (nothing told since): else the tile's own state is the newer one. */
  const current = (key: string, id: string) => { const c = kept.get(key); return !!c && c.heard.has(id) && c.heard.get(id) === told(id); };
  return Object.assign(itemsFor, { renew, current });
}
