// The shelves the sources put forward (discover.tsx), kept by source while Steam runs. One rule: what is on screen is never
// taken away before what replaces it is there, and a failure never replaces good shelves.
// - A source that says something changed (`changed`) is asked again; its shelves stay until its answer comes.
// - A source late, failing, or that gives nothing after having given shelves keeps the ones it gave; it is asked again
//   15 s, 60 s, 5 minutes, then every 30 minutes later (the page's « Try again » and the network back: at once); one that
//   never had anything 2 minutes, 5 minutes, then every 30 minutes later. A source whose shelves may honestly become empty
//   (`mayEmpty`: the games owned, the offers of the moment) is believed at once; another one when it has answered « nothing »
//   four times in a row over half an hour.
// - An answer older than one already taken is dropped; the same shelves again change nothing (no redraw).
// - A source that speaks often is asked at most 10 s after its last question, then every 30 s (wordGap): a source whose own
//   answer makes it speak never makes a loop.
// Nothing here imports Steam, Decky or React: this file also runs as it is under Node.

export const EVERY_MS = 6 * 3600_000;
const QUIET_MS = 10 * 60_000, GONE_MS = 30 * 60_000, GONE_TIMES = 4, TWICE_MS = 2000;
/** How long after its last question a source that spoke is asked again, `n` being how many of its words were heeded lately
 *  (none for 10 minutes: 0 again): 10 s, then 30 s. */
export const wordGap = (n: number) => (n > 0 ? 30_000 : 10_000);
const LATE = [15_000, 60_000, 300_000, 1_800_000], EMPTY = [120_000, 300_000, 1_800_000];
const at = (l: number[], n: number) => l[Math.min(Math.max(1, n), l.length) - 1];

/** `ok`: the source answered (an empty list is its word); `stale`: it gave what it kept from before (its own server silent). */
export type Answer<S> = { ok: boolean; shelves: S[]; stale?: boolean };
export type Asked<S> = { key: string; mayEmpty?: boolean; ask: () => Promise<Answer<S>> };
type Entry<S> = { shelves: S[]; at: number; said: boolean; due: number; asked: number; fails: number; news: number; ticket: number; taken: number; words: number; spoke: boolean;
  empties: number; emptyAt: number; flying: Promise<void> | null };

export function makeFeaturedKeep<S>(o: { now?: () => number; same?: (a: S[], b: S[]) => boolean } = {}) {
  const now = o.now || (() => Date.now());
  const same = o.same || ((a: S[], b: S[]) => a === b);
  const all = new Map<string, Entry<S>>();
  let version = 0;
  const entry = (key: string) => {
    let e = all.get(key);
    if (!e) { e = { shelves: [], at: 0, said: false, due: 0, asked: 0, fails: 0, news: 0, ticket: 0, taken: 0, words: 0, spoke: false, empties: 0, emptyAt: 0, flying: null }; all.set(key, e); }
    return e;
  };
  return {
    /** Asks the sources that are due (`force`: every one), `told` when one of them changed what is known. */
    async load(list: Asked<S>[], told: () => void, o2: { force?: boolean; may?: () => boolean } = {}): Promise<void> {
      await Promise.all(list.map((s) => {
        const e = entry(s.key);
        if (!o2.force && now() < e.due) return e.flying?.then(told);
        if (o2.force && e.flying && now() - e.asked < TWICE_MS) return e.flying.then(told);   // pressed again at once
        if (now() - e.asked > QUIET_MS) e.words = 0;
        if (e.spoke) { e.spoke = false; e.words++; }
        const ticket = ++e.ticket, news = e.news;
        e.asked = now(); e.due = Infinity;   // asked: not again before it answers, unless it speaks
        const flying: Promise<void> = Promise.resolve().then(s.ask).catch((): Answer<S> => ({ ok: false, shelves: [] })).then((a) => {
          if (e.flying === flying) e.flying = null;
          const last = ticket === e.ticket;
          if (o2.may && !o2.may() && !a.shelves.length) { if (last) e.due = 0; return; }   // a game started meanwhile: not an answer
          if (ticket < e.taken) return;
          if (a.ok && !a.shelves.length) { if (!e.empties++) e.emptyAt = now(); } else e.empties = 0;
          const good = a.ok && (a.shelves.length > 0 || !e.shelves.length || !!s.mayEmpty || (e.empties >= GONE_TIMES && now() - e.emptyAt >= GONE_MS));
          if (good) e.taken = ticket;
          const settled = good && a.shelves.length > 0 && !a.stale;
          if (last) {
            e.fails = settled ? 0 : e.fails + 1;
            if (e.news === news) e.due = now() + (settled ? EVERY_MS : good && !a.stale ? at(EMPTY, e.fails) : at(LATE, e.fails));
          }
          const first = !e.said;
          e.said = true;
          if (good && a.shelves.length && !a.stale) e.at = now();
          if (good && !same(e.shelves, a.shelves)) { e.shelves = a.shelves; version++; } else if (!first) return;
          told();
        });
        e.flying = flying;
        return flying;
      }));
    },
    /** A source told something new: asked again, spaced (wordGap); one that has given nothing yet (its plugin starting) at
     *  once, three times. */
    changed(key: string) {
      const e = all.get(key);
      if (!e) return;
      e.news++; e.fails = 0; e.spoke = true;
      const lately = now() - e.asked > QUIET_MS ? 0 : e.words;
      e.due = e.shelves.length || lately > 2 ? Math.max(now(), e.asked + wordGap(lately)) : now();
    },
    /** The network is back: what failed is due now. */
    wake() { for (const e of all.values()) if (e.fails) { e.fails = 0; e.due = now(); } },
    /** When the first of these sources is due (Infinity: none). */
    next: (keys: string[]) => Math.min(Infinity, ...keys.map((k) => all.get(k)?.due ?? 0)),
    get: (key: string): S[] => all.get(key)?.shelves || [],
    /** When a source last gave its shelves (0: never), and whether it answered or failed at all. */
    at: (key: string) => all.get(key)?.at || 0,
    asked: (key: string) => all.get(key)?.asked || 0,
    said: (key: string) => !!all.get(key)?.said,
    version: () => version,
  };
}
