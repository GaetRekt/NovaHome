/** A place of ours in Steam's main menu (the Steam button), beside « Bibliothèque ». The same file in MediaDeck
 * (« Vidéos et directs ») and in NovaHome (« Découvrir »); the Catalog, the consoles and the rooms do the same with theirs.
 *
 * Steam draws this menu with one React component (props `loggedIn` / `menuOpen`) which maps objects
 * `{key, route, active, label, icon}` to its own route item. That component is wrapped on its fiber, and one element of the
 * very same type is added, copied from « library » with our route: Steam draws it, gives it its place in the controller's
 * navigation, lights it on our page and opens it with its own router. When Steam's structure is not the one known, nothing
 * is added and `status().reason` says why.
 *
 * Several plugins wrap the same component, in the order they load, which changes from one start to the next. Two rules
 * keep the menu the same each time:
 * - the place: each entry goes right after the last of the entries that come before it in MENU_ORDER, whichever are there.
 *   The three first ones are put by their plugins with the same rule, so ours come after them: in the middle of them, the
 *   place would depend on who loaded first;
 * - the wrappers: one of ours already in the chain (under another plugin's, or left by the version before an update) is
 *   taken over, never wrapped again.
 *
 * Cost: one look when it starts, when the menu's window appears and every 15 s; none while a game runs. No import of Steam
 * nor of Decky here: the plugin gives what is needed, and the tests run this file as it is. */
import { cloneElement, createElement, isValidElement } from 'react';

/** The menu's order after Steam's library: Catalog, consoles, rooms, Discover, videos and live. */
export const MENU_ORDER = ['library', 'gamedeck-store', 'romdeck', 'decklink-friends', 'novahome-discover', 'mediadeck'] as const;
export type MenuEntryKey = 'novahome-discover' | 'mediadeck';

export type MenuEntry = {
  key: MenuEntryKey;
  route: string;
  /** Read each time the menu is drawn: the language of Steam is not known at load. */
  label: () => string;
  /** The paths of a 36 × 36 line icon, as Steam's. */
  paths: string[];
  /** Called just before Steam opens the route (a page to open on its first section, for instance). */
  onOpen?: () => void;
};
export type MenuHost = {
  win?: any;
  /** Decky's getGamepadNavigationTrees. */
  trees?: () => any[] | undefined;
  /** Tells the start and the end of a game; returns its stop. */
  onGame?: (cb: (running: boolean) => void) => () => void;
  playing?: () => boolean;
};
export type MenuStatus = { reason: string; rendered: boolean; patched: boolean; patches: number; wrappers: number };

const ORIGINAL = 'MainMenuOriginal';   // every plugin keeps what it wrapped under a key with this end
const CHAIN_MAX = 4096, RECHECK_MS = 15000, MISS_MAX_MS = 60000;
const isMenu = (name: unknown) => /^MainMenu/i.test(String(name || ''));

function menuDocuments(host: MenuHost): Document[] {
  const win = host.win ?? globalThis, out = new Set<Document>();
  const named = (doc: any) => { if (doc && isMenu(doc.title)) out.add(doc); };
  try {
    win.g_PopupManager?.m_mapPopups?.forEach?.((popup: any, name: string) => {
      const doc = popup?.m_popup?.document || popup?.window?.document;
      if (doc && isMenu(name)) out.add(doc);
    });
  } catch { /* Steam's windows are kept another way */ }
  try {
    const nav = win.SteamUIStore?.m_GamepadNavigationManager ?? win.FocusNavController;
    for (const c of nav?.m_rgAllContexts ?? []) for (const t of c?.m_rgGamepadNavigationTrees ?? []) named(t?.m_window?.document || t?.m_Root?.m_element?.ownerDocument);
  } catch { /* its navigation too */ }
  try { for (const t of host.trees?.() || []) named(t?.m_Root?.m_element?.ownerDocument || t?.Root?.Element?.ownerDocument); } catch { /* an older Decky */ }
  if (win.document) out.add(win.document);
  return [...out];
}

/** The fiber of Steam's menu: the component with `loggedIn` and `menuOpen` above a `role="menu"` element. */
export function findMenu(doc: Document): { fiber: any; host: Element } | null {
  let hosts: Element[] = [];
  try { hosts = Array.from(doc.querySelectorAll('[role="menu"]')); } catch { return null; }
  for (const host of hosts) {
    const key = Object.keys(host).find((k) => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$'));
    let fiber = key ? (host as any)[key] : null;
    for (let depth = 0; fiber && depth < 14; depth++, fiber = fiber.return) {
      const props = fiber.memoizedProps;
      if (typeof fiber.type === 'function' && props && typeof props === 'object' && 'menuOpen' in props && 'loggedIn' in props) return { fiber, host };
    }
  }
  return null;
}

/** The wrappers of the menu, outermost first, down to Steam's own; `complete` is false when the end was not reached. */
export function wrappersOf(type: any): { chain: any[]; complete: boolean } {
  const chain: any[] = [];
  for (let i = 0, at = type; typeof at === 'function'; i++) {
    if (i >= CHAIN_MAX) return { chain, complete: false };
    chain.push(at);
    const key = Object.keys(at).find((name) => name.endsWith(ORIGINAL));
    if (!key) break;
    at = at[key];
  }
  return { chain, complete: true };
}

// Steam's own route item, its action told first: its routing, its light and its parental check stay Steam's.
const told = new WeakMap<object, { type: any; onOpen: () => void }>();
function itemType(Native: any, onOpen?: () => void) {
  if (!onOpen || typeof Native !== 'function') return Native;
  const kept = told.get(Native);
  if (kept) { kept.onOpen = onOpen; return kept.type; }
  const mine = { onOpen, type: (props: any) => {
    const out: any = Native(props), action = out?.props?.action;
    if (!isValidElement(out) || typeof action !== 'function') return out;
    return cloneElement(out as any, { action: (...a: any[]) => { try { mine.onOpen(); } catch { /* the page opens all the same */ } return action(...a); } });
  } };
  told.set(Native, mine);
  return mine.type;
}

/** What Steam's menu drew, with the entry in its place. */
export function withEntry(out: any, entry: MenuEntry): { tree: any; reason: string } {
  if (!isValidElement(out)) return { tree: out, reason: 'menu_unrecognized' };
  const children = (out.props as any)?.children;
  const holds = (l: any) => Array.isArray(l) && l.some((x: any) => isValidElement(x) && x.key === 'library');
  const alone = holds(children);   // the items are the menu's only children
  const lists: any[] = alone || !Array.isArray(children) ? [children] : children;
  const at = lists.findIndex(holds);
  if (at < 0) return { tree: out, reason: 'library_not_found' };
  const items: any[] = lists[at], place = (key: string) => items.findIndex((x) => isValidElement(x) && x.key === key);
  if (place(entry.key) >= 0) return { tree: out, reason: 'shown' };
  const library = items[place('library')];
  if (typeof library.props?.route !== 'string') return { tree: out, reason: 'item_changed' };
  const before = Math.max(...MENU_ORDER.slice(0, MENU_ORDER.indexOf(entry.key)).map(place));
  const icon = createElement('svg', { viewBox: '0 0 36 36', fill: 'none', stroke: 'currentColor', strokeWidth: 2.6, strokeLinecap: 'round',
    strokeLinejoin: 'round', width: '100%', height: '100%', 'aria-hidden': true }, ...entry.paths.map((d, i) => createElement('path', { key: i, d })));
  const mine = createElement(itemType(library.type, entry.onOpen), { ...library.props, key: entry.key, route: entry.route,
    active: 'if-within-route', routeState: undefined, label: entry.label(), icon });
  const next = [...items.slice(0, before + 1), mine, ...items.slice(before + 1)];
  if (alone) return { tree: cloneElement(out, undefined, next), reason: 'shown' };
  const all = lists.slice(); all[at] = next;
  return { tree: cloneElement(out, undefined, ...all), reason: 'shown' };
}

/** The entry, shown or hidden by its setting (`sync`), taken away by `stop`. */
export function steamMenuEntry(entry: MenuEntry, host: MenuHost = {}): { sync: (on: boolean) => void; stop: () => void; look: () => void; status: () => MenuStatus } {
  const slug = '__' + entry.key.replace(/[^a-z]/g, ''), MARK = slug + ORIGINAL, LIVE = slug + 'MainMenuRender';
  const win = host.win ?? globalThis;
  const status: MenuStatus = { reason: 'off', rendered: false, patched: false, patches: 0, wrappers: 0 };
  let on = false, misses = 0, timer: ReturnType<typeof setTimeout> | undefined;
  let patch: { fiber: any; original: any; wrapped: any; host: Element } | null = null;
  let unlisten: (() => void)[] = [];

  const render = (out: any) => {
    if (!on) return out;
    try { const r = withEntry(out, entry); status.reason = r.reason; status.rendered = r.reason === 'shown'; return r.tree; }
    catch { status.reason = 'draw_failed'; status.rendered = false; return out; }
  };
  const release = () => {
    if (!patch) return;
    const { fiber, wrapped, original } = patch;
    let top = false;
    for (const f of [fiber, fiber?.alternate]) if (f && f.type === wrapped) { f.type = original; top = true; }
    // Under another plugin's wrapper ours cannot be taken out: it stays, adds nothing, and is taken over later.
    if (!top && wrapped[LIVE] === render) wrapped[LIVE] = null;
    patch = null; status.patched = false; status.rendered = false;
  };
  const install = (found: { fiber: any; host: Element }) => {
    const original = found.fiber.type, { chain, complete } = wrappersOf(original);
    status.wrappers = chain.length - 1;
    if (!complete) { status.reason = 'too_many_wrappers'; return; }
    let wrapped = chain.find((fn) => LIVE in fn && typeof fn[MARK] === 'function');
    if (!wrapped) {
      wrapped = function (this: any, props: any) { const out = original.call(this, props), live = wrapped[LIVE]; return typeof live === 'function' ? live(out) : out; };
      wrapped[MARK] = original;
      try { Object.defineProperty(wrapped, 'name', { value: original.name || 'MainMenu' }); } catch { /* the name only helps to read */ }
      for (const f of [found.fiber, found.fiber.alternate]) if (f) f.type = wrapped;
      status.patches++; status.wrappers++;
    }
    wrapped[LIVE] = render;
    patch = { fiber: found.fiber, original: wrapped[MARK], wrapped, host: found.host };
    status.patched = true; status.reason = 'ready';
  };
  const inPlace = () => !!patch && patch.host.isConnected && patch.wrapped[LIVE] === render && wrappersOf(patch.fiber.type).chain.includes(patch.wrapped);
  const scan = () => {
    timer = undefined;
    if (!on || host.playing?.()) return;   // its end looks again
    try {
      if (!inPlace()) {
        release();
        let found: ReturnType<typeof findMenu> = null;
        for (const doc of menuDocuments(host)) if ((found = findMenu(doc))) break;
        if (found) install(found); else status.reason = 'menu_not_found';
      }
    } catch { status.reason = 'look_failed'; }
    misses = patch ? 0 : misses + 1;   // a menu not known is looked for less and less, down to once a minute
    timer = setTimeout(scan, patch ? RECHECK_MS : Math.min(MISS_MAX_MS, 2000 * misses));
  };
  const look = (ms = 0) => { if (!on) return; clearTimeout(timer); timer = setTimeout(scan, ms); };
  const stop = () => {
    on = false; clearTimeout(timer); timer = undefined;
    for (const f of unlisten) try { f(); } catch { /* already gone */ }
    unlisten = [];
    release(); status.reason = 'off';
  };
  const start = () => {
    on = true; misses = 0; status.reason = 'waiting';
    try {
      const h = win.g_PopupManager?.AddPopupCreatedCallback?.((p: any) => { try { if (isMenu(p?.GetName?.() ?? p?.m_strName)) look(300); } catch { /* another window */ } });
      if (h?.Unregister) unlisten.push(() => h.Unregister());
    } catch { /* found at the next look */ }
    if (host.onGame) unlisten.push(host.onGame((running) => { if (running) { clearTimeout(timer); timer = undefined; } else look(); }));
    look();
  };
  return { sync: (want) => { if (want && !on) start(); else if (!want && on) stop(); }, stop, look: () => look(), status: () => ({ ...status }) };
}
