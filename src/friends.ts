// Friends in game, on the home: counts only — never a name, never an avatar (a living-room screen, and the
// pictures of the README stay without friends).
// Read in Steam's own store of the interface, `window.friendStore`: its MobX objects are kept current by Steam itself
// and read without any network. GameDeck reads them the same way (src/core/steamFriendsData.ts: `allFriends`, guarded
// by `m_FriendsUIFriendStore.friends_list_ready`, a friend counted when `is_friend`, not blocked, `is_ready`, online
// (persona state 1 to 6) and `m_unGamePlayedAppID` set). Steam says when something changed through callbacks of
// `m_FriendsUIFriendStore` (GameDeck: src/core/useSteamFriends.ts, `AddPersonaStateChangedCallback`).
// Only typed, with no public use found (decky-frontend-lib, friendstore): `AddPlayerGameChangedCallback` (told only
// when a friend changes game, quieter: taken when there), `GetCountFriendsPlayingGames()` and
// `GetCountFriendsInGame(appid)` (read only when `allFriends` cannot be). Anything missing or unreadable: null, and the
// home shows nothing — never a « 0 » that may be wrong.
// The home gives `inGame` roster.inGameCount for the total, the rule of the Friends page (a game outside Steam
// counts too: « 4 » on the home and « 5 in game » on the page before); `byApp` stays the Steam games only, for « N friends
// playing » this game. (Passed in rather than imported: each file runs alone in node.)
// Nothing here imports Steam or Decky: this file also runs as it is under Node.

export type InGame = { total: number; byApp: Map<number, number> };

export const store = (scope: any = globalThis): any => { try { return scope?.friendStore; } catch { return undefined; } };
const ui = (s: any): any => { try { return s?.m_FriendsUIFriendStore; } catch { return undefined; } };
export const ready = (s: any): boolean => { try { return ui(s)?.friends_list_ready === true; } catch { return false; } };

const count = (v: any): number | null => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : null);
// Steam's own app ids (a shortcut's id is above 2^31, and a friend never « plays » it under that id).
export const steamApp = (id: any): number => { const n = Number(id); return Number.isInteger(n) && n > 0 && n < 0x80000000 ? n : 0; };

function list(s: any): any[] | null {
  try {
    const l = s?.allFriends;   // a MobX array may fail Array.isArray: any array-like list
    return l && typeof l.length === 'number' ? Array.from(l as ArrayLike<any>) : null;
  } catch { return null; }
}

// The game a friend plays now (its app id), 0 when none or when the friend cannot be told apart from a stranger.
function gameOf(p: any): number {
  try {
    if (p?.is_friend !== true || p?.is_blocked || !p?.is_ready) return 0;
    const st = Number(p.persona?.m_ePersonaState);
    if (!(st > 0 && st <= 6)) return 0;
    return steamApp(p.persona?.m_unGamePlayedAppID);
  } catch { return 0; }
}

// How many friends play now, in all and game by game; null when Steam's list is not ready or cannot be read.
export function inGame(s: any = store(), countAll?: (s: any) => number | null): InGame | null {
  if (!ready(s)) return null;
  const all = list(s);
  if (all) {
    const byApp = new Map<number, number>();
    let steamOnly = 0;
    for (const p of all) { const id = gameOf(p); if (id) { steamOnly++; byApp.set(id, (byApp.get(id) || 0) + 1); } }
    let total: number | null = null;
    try { total = countAll ? countAll(s) : null; } catch { total = null; }
    return { total: total ?? steamOnly, byApp };
  }
  // typed only: the total, and each game asked when shown (playing())
  try {
    const total = count(typeof s?.GetCountFriendsPlayingGames === 'function' ? s.GetCountFriendsPlayingGames() : undefined);
    return total === null ? null : { total, byApp: new Map() };
  } catch { return null; }
}

// How many friends play `appid` now; null when it cannot be told (then nothing is shown).
export function playing(seen: InGame | null, appid: any, s: any = store()): number | null {
  const id = steamApp(appid);
  if (!seen || !id) return null;
  if (seen.byApp.size || seen.total === 0 || list(s)) return seen.byApp.get(id) || 0;
  try {
    if (typeof s?.GetCountFriendsInGame === 'function') return count(s.GetCountFriendsInGame(id));
    if (typeof s?.GetFriendsInGame === 'function') { const l = s.GetFriendsInGame(id); return l && typeof l.length === 'number' ? count(l.length) : null; }
  } catch { /* unreadable */ }
  return null;
}

export const same = (a: InGame | null, b: InGame | null): boolean =>
  a === b || (!!a && !!b && a.total === b.total && a.byApp.size === b.byApp.size && [...a.byApp].every(([k, v]) => b.byApp.get(k) === v));

// What a subscription of Steam gives back to stop it: a function, or an object with Unregister / unregister.
function stopper(h: any): () => void {
  return () => {
    try {
      if (typeof h === 'function') h();
      else if (typeof h?.Unregister === 'function') h.Unregister();
      else if (typeof h?.unregister === 'function') h.unregister();
    } catch { /* gone */ }
  };
}

export type Watch = { quiet?: number; every?: number };
// Calls `changed` (gathered: once per `quiet` ms at most) when Steam says a friend changed game, or else changed at all;
// returns what stops it. The quieter callback is taken as soon as it exists and the list is ready (the busier one tells
// when the list comes). Neither callback there: one reading every `every` ms (30 s) — this runs only while the home is
// shown, never during a game. Nothing else waits.
export function watch(changed: () => void, s: any = store(), opts: Watch = {}): () => void {
  const quiet = opts.quiet ?? 1000, every = opts.every ?? 30000;
  let soon: any = null, stop: () => void = () => {}, kind: 'game' | 'persona' | 'none' = 'none', timer: any = null, over = false;
  const fire = () => {
    soon = null;
    if (over) return;
    if (kind === 'persona' && ready(s) && typeof ui(s)?.AddPlayerGameChangedCallback === 'function') subscribe();
    try { changed(); } catch { /* the home goes on */ }
  };
  const told = () => { if (!over && !soon) soon = setTimeout(fire, quiet); };
  function subscribe() {
    stop(); stop = () => {}; kind = 'none';
    const u = ui(s);
    try {
      if (ready(s) && typeof u?.AddPlayerGameChangedCallback === 'function') { stop = stopper(u.AddPlayerGameChangedCallback(told)); kind = 'game'; }
      else if (typeof u?.AddPersonaStateChangedCallback === 'function') { stop = stopper(u.AddPersonaStateChangedCallback(told)); kind = 'persona'; }
    } catch { stop = () => {}; kind = 'none'; }
  }
  subscribe();
  if (kind === 'none' && s) timer = setInterval(told, every);
  return () => { over = true; stop(); if (soon) clearTimeout(soon); if (timer) clearInterval(timer); soon = timer = null; };
}
