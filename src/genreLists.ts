// The lists behind Découvrir's genres, asked of the backend one by one (steamstore.Browse: one public call of Steam's store a list,
// kept 6 hours): two at a time, in the order the page shows them, never during a game. A list that failed keeps its last answer and is
// asked again a minute later, at the page's next word.
// Nothing here imports Steam, Decky or React: this file also runs as it is under Node.

type Held<T> = { items: T[]; /** 0: never answered */ at: number; tried: number; failed: boolean };
export type GenreLists<T> = { /** what is known of a list */ get: (id: string) => T[] | undefined; /** asks those that are due */ want: (ids: readonly string[]) => void;
  /** asked, its first answer still to come */ waiting: (id: string) => boolean; /** asked and answered once, were it by a failure */ answered: (id: string) => boolean; version: () => number; listen: (f: () => void) => () => void; /** every list is due again; `failed`: those that failed alone */ renew: (failed?: boolean) => void; reset: () => void };
export function makeGenreLists<T>(ask: (id: string) => Promise<{ ok: boolean; items: T[] } | null>, o: { may?: () => boolean; now?: () => number; atOnce?: number; keep?: number; retry?: number } = {}): GenreLists<T> {
  const now = o.now || Date.now, may = o.may || (() => true), keep = o.keep ?? 6 * 3600e3, retry = o.retry ?? 60e3, atOnce = o.atOnce ?? 2;
  const held = new Map<string, Held<T>>(), going = new Set<string>(), told = new Set<() => void>();
  let queue: string[] = [], n = 0, life = 0;
  const due = (id: string) => { const h = held.get(id); return !h || (h.failed ? now() - h.tried >= retry : now() - h.at >= keep); };
  const say = () => { n++; for (const f of [...told]) { try { f(); } catch { /* a page gone */ } } };
  const step = () => {
    while (queue.length && going.size < atOnce) {
      if (!may()) { queue = []; return; }   // (a game started: asked again when the page speaks)
      const id = queue.shift()!, mine = life;
      going.add(id);
      void ask(id).catch(() => null).then((r) => {
        if (mine !== life) return;
        going.delete(id);
        const was = held.get(id), items = Array.isArray(r?.items) && r!.items.length ? r!.items : was?.items || [], ok = r?.ok === true && items.length > 0;
        held.set(id, { items, at: ok ? now() : was?.at || 0, tried: now(), failed: !ok });
        say(); step();
      });
    }
  };
  return {
    get: (id) => { const h = held.get(id); return h?.items.length ? h.items : undefined; },
    want(ids) { if (!may()) return; const add = ids.filter((id) => !going.has(id) && !queue.includes(id) && due(id)); if (!add.length) return; queue = [...queue, ...add]; step(); },
    waiting: (id) => !held.get(id)?.items.length && (going.has(id) || queue.includes(id)),
    answered: (id) => held.has(id),
    version: () => n,
    listen(f) { told.add(f); return () => { told.delete(f); }; },
    renew(failed = false) { for (const h of held.values()) if (h.failed || !failed) { h.at = 0; h.tried = 0; } },
    reset() { life++; queue = []; going.clear(); held.clear(); told.clear(); },
  };
}
