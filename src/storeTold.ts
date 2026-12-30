// What each source of « Découvrir » has told since NovaHome started: a count per source id, raised by the window's
// `nova-stores` event (`detail: { id }`, ui/novaStores.ts: a source registered, withdrawn, or with something new to say —
// the ROMDeck relay's late shelf, stores.ts). Whatever keeps an answer of a source (the search, searchKeep.ts; the ROMDeck
// relay's shelf and late search, stores.ts) notes this count when it asks, and asks again when it has changed since:
// « already asked » never hides what a source announced after the question.
// One listener for the whole plugin, on from NovaHome's start to its unload (startStores, stores.ts), so that a change
// announced while Découvrir is not shown (the player in ROMDeck's page) is known at its return.
// Nothing here imports Steam, Decky or React: this file also runs as it is under Node.

export const STORES_EVENT = 'nova-stores';

export function makeTold() {
  const count = new Map<string, number>();
  const raise = (id: string) => { count.set(id, (count.get(id) || 0) + 1); };
  return {
    /** How many times `id` has told something (0 before the first). */
    of: (id: string): number => count.get(String(id)) || 0,
    raise,
    /** Listens to `scope`'s `nova-stores` events; returns the stop. An event without an id raises nothing. */
    watch(scope: any = globalThis): () => void {
      const on = (e: any) => { const id = e?.detail?.id; if (typeof id === 'string' && id) raise(id); };
      try { scope?.addEventListener?.(STORES_EVENT, on); } catch { return () => undefined; }
      return () => { try { scope?.removeEventListener?.(STORES_EVENT, on); } catch { /* gone */ } };
    },
  };
}

/** The plugin's own count (stores.ts starts and stops its listener). */
export const told = makeTold();
