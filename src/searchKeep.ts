// « Rechercher » in Découvrir kept while Steam runs. A search's results live here,
// not in the page: B from a source's page (A on a Game Boy Color tile opens /romdeck) mounts the page again, and its tiles
// are there at once, so the tile left takes the focus back as it does in « À la une ». Before, the search was asked again
// at each return: the tiles came after the page's mount, nothing took the focus (the legend said only « B Retour »), and the
// first press went to the first tile.
// The same query in the same language is never asked again within `keepMs` (the field left, B from a source); a new query
// starts over, and the answers of an older one are dropped. `restore` covers what is left: results asked again after
// `keepMs` come after the mount, and the tile left is given the focus when it arrives (once, within `RESTORE_MS`, and only
// if the player has not moved since).
// The key of a search is its words, its language AND the sources it asked (their ids): a source registered after
// the search (ROMDeck starting late, a plugin enabled) asks the search again with it, instead of keeping 10 minutes of
// results without it.
// A source that told something new since it was asked (the window's `nova-stores` event with its id: storeTold.ts)
// is asked again, the same words or not — before, « the same words, language and sources » answered « already asked » and
// ROMDeck's catalogue, ready after the search, never came into it. Only the sources that need it are asked again (a source
// registered late, one that told something): the others' tiles stay where they are, the focus with them; a source's tiles
// are replaced when its new answer comes, never emptied before; a source gone takes its tiles with it.
// A source slower than the others never holds the page: past `slow`, the page stops waiting for it (`waiting`) and says it is
// still searched (`late`), its games come in when it answers. One that fails is said silent (`silent`) and asked again by the
// search itself, `retry` ms after each failure, until it answers or the delays are used up.
// Nothing here imports Steam, Decky or React: this file also runs as it is under Node.
import type { StoreItem, StoreSource } from './ui/novaStores';

export type Found = { q: string; lang: string; items: StoreItem[]; /** the sources the page waits for */ waiting: number; at: number; sources: string;
  /** those that take longer: still asked, the page no longer waits for them */ late: readonly string[]; /** those that failed (asked again by the search itself) */ silent: readonly string[] };

/** The sources of a search, as a key: their ids, sorted (the order they come in does not count). */
export const sourcesKey = (list: Pick<StoreSource, 'id'>[]) => [...new Set(list.map((s) => String(s?.id ?? '')))].sort().join('\n');
export const KEEP_MS = 10 * 60000, RESTORE_MS = 10000;

/** `told(id)`: how many times the source `id` has told something (storeTold.ts); a change since it was asked asks it again. */
export function makeSearch(ask: (s: StoreSource, q: string, lang: string) => Promise<StoreItem[] | null>, now = () => Date.now(), keepMs = KEEP_MS,
  told: (id: string) => number = () => 0, o: { gap?: (n: number) => number; later?: (f: () => void, ms: number) => unknown; may?: () => boolean; slow?: number; retry?: readonly number[] } = {}) {
  const gap = o.gap || (() => 0), later = o.later || ((f: () => void, ms: number) => setTimeout(f, ms));
  const slow = o.slow ?? Infinity, retry = o.retry || [];
  let found: Found = { q: '', lang: '', items: [], waiting: 0, at: 0, sources: '', late: [], silent: [] };
  // the current search's questions the page no longer waits for, its sources that failed and how many times each did
  let slowed = new Set<string>(), failed = new Map<string, number>(), quiet = new Set<string>();
  const afresh = () => { gen++; when = new Map(); per = new Map(); asked = new Map(); waiting = new Map(); slowed = new Set(); failed = new Map(); quiet = new Set(); };
  const state = () => ({ items: items(), waiting: [...waiting.keys()].filter((id) => !slowed.has(id)).length, late: [...slowed], silent: [...quiet].filter((id) => !slowed.has(id)) });
  let gen = 0, ticket = 0, taken = 0;
  // per source of the current search: its items (in the order the sources first answered), what it had told when asked,
  // the ticket of its question still waiting
  let per = new Map<string, StoreItem[]>();
  // when each source was asked last and how many of its words were heeded (`gap`: featuredKeep.wordGap); the search a
  // question is held for
  let when = new Map<string, { at: number; words: number }>(), held = -1, last: StoreSource[] = [];
  let asked = new Map<string, number>();
  let waiting = new Map<string, number>();
  const listeners = new Set<() => void>();
  const tell = () => { for (const f of [...listeners]) { try { f(); } catch { /* a page gone */ } } };
  const items = () => [...per.values()].flat();
  const askAll = (list: StoreSource[], q: string, lang: string) => {
    const mine = gen;
    for (const s of list) {
      const id = String(s?.id ?? ''), t = ++ticket;
      asked.set(id, told(id)); waiting.set(id, t); when.set(id, { at: now(), words: (when.get(id)?.words ?? -1) + 1 });
      void Promise.resolve().then(() => ask(s, q, lang)).catch(() => null).then((got) => {
        if (mine !== gen || waiting.get(id) !== t) return;   // an older search, or an older question of this source: dropped
        waiting.delete(id); slowed.delete(id); taken++;
        // a source that fails keeps what it had found, and is asked again the next time the search is (Enter, the page's return)
        if (Array.isArray(got)) { per.set(id, got); quiet.delete(id); failed.delete(id); }
        else {
          asked.delete(id); quiet.add(id); if (!per.has(id)) per.set(id, []);
          const n = failed.get(id) || 0;
          failed.set(id, n + 1);
          if (n < retry.length) later(() => {
            const again = mine === gen && !asked.has(id) && (!o.may || o.may()) ? last.find((x) => String(x?.id ?? '') === id) : undefined;
            if (!again) return;
            askAll([again], q, lang); slowed.add(id);   // (the page has gone on without it: it does not wait again)
            found = { ...found, ...state() }; tell();
          }, retry[n]);
        }
        found = { ...found, ...state() };
        tell();
      });
      if (slow !== Infinity) later(() => { if (mine !== gen || waiting.get(id) !== t) return; slowed.add(id); found = { ...found, ...state() }; tell(); }, slow);
    }
  };
  const api = {
    get: (): Found => found,
    /** How many answers were taken: the same words may bring other states (a game installed since). */
    version: (): number => taken,
    listen(f: () => void): () => void { listeners.add(f); return () => { listeners.delete(f); }; },
    /** Asks the sources, the results kept as they come. False when nothing was asked (kept — the same words and language
     *  within `keepMs`, every source asked already and none has told anything since —, or too short). */
    run(list: StoreSource[], text: string, lang: string): boolean {
      const q = String(text || '').trim();
      const sources = sourcesKey(list);
      last = list;
      if (q.length < 2) {
        afresh();
        found = { q, lang, at: now(), sources, ...state() }; tell(); return false;
      }
      const kept = found.q === q && found.lang === lang && (waiting.size > 0 || now() - found.at < keepMs);
      if (!kept) {
        afresh();
        askAll(list, q, lang);
        found = { q, lang, at: now(), sources, ...state() };
        tell();
        return true;
      }
      const ids = new Set(list.map((s) => String(s?.id ?? '')));
      const gone = [...new Set([...asked.keys(), ...per.keys()])].filter((id) => !ids.has(id));
      for (const id of gone) { per.delete(id); asked.delete(id); waiting.delete(id); slowed.delete(id); quiet.delete(id); }
      // a source asked already is asked again spaced: one that speaks at each of its answers never makes a loop
      let wait = Infinity;
      const stale = list.filter((s) => {
        const id = String(s?.id ?? ''), w = when.get(id);
        if (asked.has(id) && asked.get(id) === told(id)) return false;
        const ms = w ? w.at + gap(w.words) - now() : 0;
        if (ms > 0) wait = Math.min(wait, ms);
        return ms <= 0;
      });
      if (wait !== Infinity && held !== gen) {
        const mine = held = gen;
        later(() => { if (held === mine) held = -1; if (mine === gen && (!o.may || o.may())) api.run(last, q, lang); }, wait + 50);
      }
      if (!stale.length && !gone.length) return false;
      askAll(stale, q, lang);
      found = { ...found, ...state(), sources };
      tell();
      return true;
    },
  };
  return api;
}

/** The tile to give the focus back to, once its tile is drawn: armed at the page's mount with the tile left, taken when that
 *  tile is there, given up when the player moved (another tile, another rubric) or after `RESTORE_MS`. */
export function makeRestore(now = () => Date.now()) {
  let key = '', since = 0;
  return {
    arm(k: string) { key = k || ''; since = now(); },
    /** The key to focus now (then disarmed), or ''. `current`: the tile the page keeps as left; `drawn`: whether it is in the page. */
    take(current: string, drawn: (k: string) => boolean): string {
      if (!key) return '';
      if (current !== key || now() - since > RESTORE_MS) { key = ''; return ''; }
      if (!drawn(key)) return '';
      const k = key; key = ''; return k;
    },
    get armed() { return key; },
  };
}

/** Enter in the search field asks the search, from every keyboard: a key of a physical or remote keyboard (its
 *  keydown: « Enter », the keypad's, or key code 13; never while a composition is open, never with Shift, Ctrl, Alt or
 *  Meta), and Steam's own virtual keyboard, whose Enter key calls the field's `onEnterKeyPress` (read in Steam's
 *  keyboard: a falsy answer keeps the Enter out of the field) and shows `strEnterKeyLabel` on its key. `read` gives the
 *  field's current words (the virtual keyboard keeps the props of the moment the field took the focus: never a stale copy). */
export function isEnter(e: any): boolean {
  if (!e || e.isComposing || e.nativeEvent?.isComposing || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return false;
  return e.key === 'Enter' || e.code === 'Enter' || e.code === 'NumpadEnter' || e.keyCode === 13 || e.which === 13;
}
/** The key of Steam's virtual keyboard that hides it. */
export const CLOSE_KEY = 'VKClose';
export function enterProps(read: () => string, search: (text: string) => void, label: string) {
  return {
    onKeyDown(e: any) {
      if (!isEnter(e)) return;
      try { e.preventDefault?.(); } catch { /* as it is */ }
      const v = e?.currentTarget?.value ?? e?.target?.value;
      search(typeof v === 'string' ? v : read());
    },
    // The search asked, the virtual keyboard closes — Steam's keyboard takes what this answers as
    // the key pressed, and its own « VKClose » key hides the keyboard (read in its HandleVirtualKeyDown: nothing typed, no
    // internal call of ours); a falsy answer left it open over the results
    onEnterKeyPress() { search(read()); return CLOSE_KEY; },
    strEnterKeyLabel: label,
  };
}

/** How a row of Découvrir is entered — ▼ from the search field into the FIRST row lands on its first
 *  tile ('first'; Steam's MAINTAIN_X kept the field's middle and landed on the 2nd or 3rd tile); every other way in keeps the
 *  column of the tile left ('keep': ▼ / ▲ between rows, the tile under the one left). */
export const rowEntry = (firstRow: boolean, fromField: boolean): 'first' | 'keep' => (firstRow && fromField ? 'first' : 'keep');
