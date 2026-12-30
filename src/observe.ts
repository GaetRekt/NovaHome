// Listening to Steam's own stores, without reading at intervals. Steam's interface keeps its stores in MobX
// observables, its own copy of MobX (SteamDatabase/SteamTracking, ClientExtracted/steamui/domutils.js, 4 December 2026):
// each observable holds its « administration » under the symbol `Symbol('mobx administration')` (l. 929), put there by
// `addHiddenProp` (l. 718); an object's administration (l. 4250), an array's (l. 3102) and a map (l. 3713, the map is its
// own administration) each have `observe_(listener)`, which calls the listener on every change and returns the stop.
// These are MobX's inner names, not an interface Steam promises: everything here is guarded, and `observe` returns null
// when it cannot listen (the caller then says so, or falls back on Steam's own way).
// Nothing here imports Steam or Decky: this file also runs as it is under Node.
const ADMIN = 'mobx administration';

export function admin(o: any): any {
  if (!o || (typeof o !== 'object' && typeof o !== 'function')) return undefined;
  try {
    for (const s of Object.getOwnPropertySymbols(o)) {
      if (s.description !== ADMIN) continue;
      const a = o[s];
      if (a && typeof a.observe_ === 'function') return a;
    }
  } catch { /* not an observable */ }
  return undefined;
}

// Calls `told` on each change of `o` (an observable object, array or map); returns the stop, or null when `o` cannot be
// listened to.
export function observe(o: any, told: (change: any) => void): (() => void) | null {
  try {
    const target = o && typeof o.observe_ === 'function' ? o : admin(o);
    if (!target) return null;
    const off = target.observe_((c: any) => { try { told(c); } catch { /* the store goes on */ } });
    return typeof off === 'function' ? off : null;
  } catch { return null; }
}

// Steam's own callback registrations hand back a function, or an object with Unregister / unregister.
export function release(h: any) {
  try {
    if (typeof h === 'function') h();
    else if (typeof h?.Unregister === 'function') h.Unregister();
    else if (typeof h?.unregister === 'function') h.unregister();
  } catch { /* gone */ }
}

// Many changes told at once (a message arrives: five fields change) become one call of `changed`, `quiet` ms after the
// first; a stream of changes (a voice meter) gives one call every `quiet` ms at most. `stop` cancels what is pending.
export function gather(changed: () => void, quiet: number): { told: () => void; stop: () => void } {
  let soon: any = null, over = false;
  return {
    told: () => { if (!over && !soon) soon = setTimeout(() => { soon = null; if (!over) { try { changed(); } catch { /* the page goes on */ } } }, quiet); },
    stop: () => { over = true; if (soon) clearTimeout(soon); soon = null; },
  };
}
