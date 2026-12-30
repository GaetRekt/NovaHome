// The Friends page: one list of people, made of Steam's friends and DeckLink's contacts, and what can be done
// with each one. Names and avatars stay in memory, for the page only: nothing here writes, logs or keeps them.
//
// Steam's side is read in Steam's own store of the interface, `window.friendStore`, as GameDeck does
// (src/core/steamFriendsData.ts: `allFriends` guarded by `m_FriendsUIFriendStore.friends_list_ready`, `is_friend`,
// `is_blocked`, `is_ready`, `persona.m_ePersonaState`, `m_unGamePlayedAppID`, `display_name`, the avatar hash). Steam
// says when a friend changed through `m_FriendsUIFriendStore.AddPersonaStateChangedCallback` (GameDeck:
// src/core/useSteamFriends.ts). The actions are the ones Steam's own friends menu runs, read in Steam's interface code as
// archived publicly (SteamDatabase/SteamTracking, ClientExtracted/steamui/ui.js, 4 December 2026):
// - join: Steam's « Join game » builds `steam://joinlobby/<app>/<lobby>/<friend>` (a lobby) or
// `steam://rungame/<app>/<friend>[/<connect>]` and hands it to `SteamClient.URL.ExecuteSteamURL` — GameDeck hands its
// lobbies the same way (src/core/presenceJoin.ts, lobbyHandover.ts). Only when the persona `is_in_joinable_game`;
// a game that flags itself joinable without a connect string makes Steam wait in a dialog of its own: not offered;
// - invite: `InviteToLobby(friend, app, my lobby)`, else `InviteToGame(friend, app, connect)` with Steam's private
// connect string (`SteamClient.WebChat.GetPrivateConnectString(app)`) or my persona's `connect_string`;
// - Remote Play Together: offered when `SteamClient.RemotePlay.BCanCreateInviteForGame(my game id, false)` says so;
// the invitation is `SteamClient.Friends.InviteUserToRemotePlayTogetherCurrentGame(friend's SteamID64)` (Steam's
// overlay picker), else `SteamClient.Friends.ShowRemotePlayTogetherUI()`;
// - message: NovaHome's own chat page when Steam's chat store is there (chat.ts); else
// `g_FriendsUIApp.ShowFriendChatDialog(GetDefaultBrowserContext(), accountid, true)` (Steam's own, then
// the chat page), else `SteamClient.WebChat.ShowFriendChatDialog(SteamID64)` (BrenticusMaximus/FriendsBar,
// src/index.tsx). Types: @decky/ui 4.12.1, globals/steam-client (Friends, WebChat, RemotePlay, URL).
// Any function missing: its action is not offered. DeckLink's side comes from decklink.ts (its public interface only).
// Nothing here imports Steam or Decky: this file also runs as it is under Node.
import type { Contact, Status } from './decklink';
import type { Person as MxPerson } from './matrix/engine';

export const ROUTE = '/novahome/friends';
export type { Status };
export type SteamSide = { accountid: number; steamid64: string; joinUrl: string; player: any; app?: number };
export type Person = { key: string; name: string; avatar: string; status: Status; game: string; lastSeen: number; steam?: SteamSide; decklink?: Contact; matrix?: MxPerson };

const LOBBY = /^[1-9]\d{14,19}$/;
const STEAM64 = /^7656119\d{10}$/;
const BASE = BigInt('76561197960265728');   // an individual account of the public universe, account id 0
const RANK: Record<Status, number> = { ingame: 0, online: 1, away: 2, offline: 3 };

export const store = (scope: any = globalThis): any => { try { return scope?.friendStore; } catch { return undefined; } };
export const ui = (s: any): any => { try { return s?.m_FriendsUIFriendStore; } catch { return undefined; } };
export const ready = (s: any): boolean => { try { return ui(s)?.friends_list_ready === true; } catch { return false; } };
const steamApp = (id: any): number => { const n = Number(id); return Number.isInteger(n) && n > 0 && n < 0x80000000 ? n : 0; };
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const get = (o: any, k: string): any => { try { return o?.[k]; } catch { return undefined; } };

function list(s: any): any[] | null {
  try { const l = s?.allFriends; return l && typeof l.length === 'number' ? Array.from(l as ArrayLike<any>) : null; } catch { return null; }
}

function accountOf(p: any): number {
  const n = Number(get(p, 'accountid') ?? get(p, 'm_unAccountID'));
  return Number.isInteger(n) && n > 0 && n < 0x100000000 ? n : 0;
}
export function steamid64(p: any, account = accountOf(p)): string {
  const s = get(p, 'steamid64');
  if (typeof s === 'string' && STEAM64.test(s)) return s;
  return account ? (BASE + BigInt(account)).toString() : '';
}

// Steam's own avatar address of the friend, else the one GameDeck makes from the avatar's hash; '' when none.
function avatarOf(persona: any): string {
  const u = get(persona, 'avatar_url_medium');
  if (typeof u === 'string' && /^(https?:\/\/|\/)/.test(u)) return u;
  const hash = String(get(persona, 'm_strAvatarHash') || '');
  return /^[a-f0-9]{40}$/i.test(hash) ? `https://avatars.steamstatic.com/${hash}_medium.jpg` : '';
}

function statusOf(persona: any): Status {
  const st = Number(get(persona, 'm_ePersonaState'));
  if (!(st >= 1 && st <= 6)) return 'offline';   // 0 offline, 7 invisible: shown offline, as Steam does
  const gameid = String(get(persona, 'm_gameid') ?? '');
  if (steamApp(get(persona, 'm_unGamePlayedAppID')) || (gameid && gameid !== '0')) return 'ingame';
  return st === 3 || st === 4 ? 'away' : 'online';
}

// The one count of friends « in game », for the Friends button of the home and the Friends page alike: a friend
// (not blocked, ready) whose status is « in game » by statusOf — a Steam game, or anything else Steam names by its
// `m_gameid` (a shortcut, a mod). null when Steam's list is not ready or cannot be read.
export function inGameCount(s: any = store()): number | null {
  if (!ready(s)) return null;
  const all = list(s);
  if (!all) return null;
  let n = 0;
  for (const p of all) {
    try { if (get(p, 'is_friend') === true && !get(p, 'is_blocked') && get(p, 'is_ready') === true && statusOf(get(p, 'persona')) === 'ingame') n++; } catch { /* one unreadable */ }
  }
  return n;
}

// The address Steam itself would open to join the friend's game; '' when Steam would not offer « Join ».
export function joinUrl(persona: any, sid: string): string {
  try {
    if (!persona || !STEAM64.test(sid) || get(persona, 'is_in_joinable_game') !== true) return '';
    const connect = get(persona, 'connect_string');
    if (get(persona, 'has_joinable_game_flag') === true && !connect) return '';
    const app = steamApp(get(persona, 'm_unGamePlayedAppID'));
    if (!app) return '';
    const lobby = String(get(persona, 'm_game_lobby_id') ?? '');
    if (get(persona, 'is_in_valid_lobby') === true && LOBBY.test(lobby)) return `steam://joinlobby/${app}/${lobby}/${sid}`;
    return `steam://rungame/${app}/${sid}` + (typeof connect === 'string' && connect ? '/' + encodeURIComponent(connect) : '');
  } catch { return ''; }
}

// Steam's friends as people; null when Steam's list is not ready or cannot be read (never an empty list taken for « no friend »).
export function steamPeople(s: any = store()): Person[] | null {
  if (!ready(s)) return null;
  const all = list(s);
  if (!all) return null;
  const out: Person[] = [];
  for (const p of all) {
    try {
      if (get(p, 'is_friend') !== true || get(p, 'is_blocked') || get(p, 'is_ready') !== true) continue;
      const persona = get(p, 'persona'), account = accountOf(p), sid = steamid64(p, account);
      const name = text(get(p, 'display_name'), 64);
      if (!account || !sid || !name) continue;
      const status = statusOf(persona);
      const seen = Number(get(persona, 'm_rtLastSeenOnline'));
      out.push({ key: 's:' + account, name, avatar: avatarOf(persona), status, game: status === 'ingame' ? text(get(p, 'current_game_name'), 120) : '',
        lastSeen: Number.isFinite(seen) && seen > 0 ? seen * 1000 : 0, steam: { accountid: account, steamid64: sid, joinUrl: status === 'ingame' ? joinUrl(persona, sid) : '', player: p,
          app: status === 'ingame' ? steamApp(get(persona, 'm_unGamePlayedAppID')) : 0 } });
    } catch { /* one friend unreadable: the others are shown */ }
  }
  return out;
}

// One card per person: a DeckLink contact whose SteamID64 is a Steam friend's joins that friend's card (the best of
// both presences); any other contact has a card of its own.
export function merge(steam: Person[] | null, contacts: Contact[] | null): Person[] {
  const people = (steam || []).map((p) => ({ ...p }));
  const bySid = new Map<string, Person>();
  for (const p of people) if (p.steam) bySid.set(p.steam.steamid64, p);
  for (const c of contacts || []) {
    const mate = c.steamId ? bySid.get(c.steamId) : undefined;
    if (mate && !mate.decklink) {
      mate.decklink = c;
      if (RANK[c.status] < RANK[mate.status]) mate.status = c.status;
      if (!mate.game && c.game?.title && mate.status === 'ingame') mate.game = c.game.title;
      if (!mate.lastSeen && c.lastSeen) mate.lastSeen = c.lastSeen;
      continue;
    }
    people.push({ key: 'd:' + c.id, name: c.name, avatar: '', status: c.status, game: c.status === 'ingame' ? c.game?.title || '' : '', lastSeen: c.lastSeen || 0, decklink: c });
  }
  return people;
}

// Matrix — one card per direct conversation (matrix/engine.ts), its presence as Steam's words: Matrix has no
// « in game ». A Matrix friend is never guessed to be a Steam friend: no shared identifier says so.
const MX: Record<string, Status> = { online: 'online', unavailable: 'away', offline: 'offline' };
export function withMatrix(people: Person[], mx: MxPerson[] | null | undefined): Person[] {
  if (!mx?.length) return people;
  return [...people, ...mx.map((m) => ({ key: 'm:' + m.roomId, name: m.name, avatar: m.avatar, status: MX[m.presence] || 'offline', game: '', lastSeen: m.lastTs, matrix: m }))];
}

const byName = (a: Person, b: Person) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }) || a.key.localeCompare(b.key);
// The four sections, in the order of the page; those in game grouped by game.
export function sections(people: Person[]): Record<Status, Person[]> {
  const out: Record<Status, Person[]> = { ingame: [], online: [], away: [], offline: [] };
  for (const p of people) out[p.status].push(p);
  out.ingame.sort((a, b) => a.game.localeCompare(b.game, undefined, { sensitivity: 'base' }) || byName(a, b));
  out.online.sort(byName); out.away.sort(byName); out.offline.sort(byName);
  return out;
}

// My own presence, as Steam holds it (GameDeck: src/core/steamLobby.ts reads `m_self` the same way).
export type Self = { app: number; gameid: string; lobby: string; connect: string };
export function self(s: any = store()): Self {
  const u = ui(s), me = get(u, 'self') ?? get(u, 'm_self'), p = get(me, 'persona') ?? get(me, 'm_persona');
  const lobby = String(get(p, 'm_game_lobby_id') ?? ''), gameid = String(get(p, 'm_gameid') ?? ''), connect = get(p, 'connect_string');
  return { app: steamApp(get(p, 'm_unGamePlayedAppID')), gameid: gameid && gameid !== '0' ? gameid : '', lobby: LOBBY.test(lobby) ? lobby : '',
    connect: typeof connect === 'string' ? connect : '' };
}

// Which functions are there (none called): an action whose function is missing is not offered.
export type Can = { url: boolean; chat: boolean; invite: boolean; rpt: boolean; dl: { open: boolean; join: boolean; invite: boolean } };
export function can(scope: any = globalThis, dl: Can['dl'] = { open: false, join: false, invite: false }): Can {
  const c = get(scope, 'SteamClient'), u = ui(store(scope)), app = get(scope, 'g_FriendsUIApp');
  const fn = (o: any, k: string) => typeof get(o, k) === 'function';
  return {
    url: fn(get(c, 'URL'), 'ExecuteSteamURL'),
    // NovaHome's chat page (Steam's chat store, chat.ts), else Steam's own chat as in 0.7.0
    chat: fn(get(app, 'ChatStore'), 'GetFriendChat') || (fn(app, 'ShowFriendChatDialog') && fn(app, 'GetDefaultBrowserContext')) || fn(get(c, 'WebChat'), 'ShowFriendChatDialog'),
    invite: fn(u, 'InviteToLobby') || fn(u, 'InviteToGame'),
    rpt: fn(get(c, 'Friends'), 'InviteUserToRemotePlayTogetherCurrentGame') || fn(get(c, 'Friends'), 'ShowRemotePlayTogetherUI'),
    dl,
  };
}

export type Action = 'join' | 'view' | 'message' | 'invite' | 'remoteplay' | 'decklink';
export type Offer = { id: Action; via: 'steam' | 'decklink' | 'matrix' };
// `privateConnect` and `remotePlay` are asked of Steam once, when my game changes (the page does it); `playing`: a game runs.
// `installed` says whether a Steam game is on this console (Steam's overview): « Join » only then, else « View the game ».
export type Ctx = { me: Self; privateConnect: string; remotePlay: boolean; playing: boolean; can: Can; installed?: (app: number) => boolean };

function steamInviteTo(me: Self, privateConnect: string, u?: any): { how: 'lobby' | 'game'; arg: string } | null {
  if (!me.app) return null;
  if (me.lobby && (!u || typeof get(u, 'InviteToLobby') === 'function')) return { how: 'lobby', arg: me.lobby };
  const connect = privateConnect || me.connect;
  if (connect && (!u || typeof get(u, 'InviteToGame') === 'function')) return { how: 'game', arg: connect };
  return null;
}

// What A offers on a card, in the order of the menu.
export function offers(p: Person, x: Ctx): Offer[] {
  const out: Offer[] = [], dl = p.decklink, online = p.status !== 'offline';
  const app = p.steam?.app || 0;
  if (p.steam?.joinUrl && x.can.url && (!app || !x.installed || x.installed(app))) out.push({ id: 'join', via: 'steam' });
  else if (p.steam?.joinUrl && app && x.installed) out.push({ id: 'view', via: 'steam' });
  else if (dl?.joinable && x.can.dl.join) out.push({ id: 'join', via: 'decklink' });
  if (p.steam && x.can.chat) out.push({ id: 'message', via: 'steam' });
  else if (p.matrix) out.push({ id: 'message', via: 'matrix' });
  if (online && x.playing) {
    if (p.steam && x.can.invite && steamInviteTo(x.me, x.privateConnect)) out.push({ id: 'invite', via: 'steam' });
    else if (dl && x.can.dl.invite) out.push({ id: 'invite', via: 'decklink' });
  }
  if (online && p.steam && x.remotePlay && x.can.rpt) out.push({ id: 'remoteplay', via: 'steam' });
  if (dl && x.can.dl.open) out.push({ id: 'decklink', via: 'decklink' });
  return out;
}
// X: the most useful action at once — join, else a message, else DeckLink's page. Y: invite to my game, when it can.
export const primary = (l: Offer[]) => l.find((o) => o.id === 'join') || l.find((o) => o.id === 'view') || l.find((o) => o.id === 'message') || l.find((o) => o.id === 'decklink');
/** Where « View the game » goes: a game of this account (Steam has its overview, even
 *  uninstalled) opens its library page, where it installs; a game the console does not own opens its Store page — Steam
 *  leaves /library/app/<id> of a game it does not know: nothing happened. */
export function gamePage(app: number, scope: any = globalThis): { library: string } | { store: string } | null {
  const id = Number(app);
  if (!Number.isInteger(id) || id <= 0) return null;
  let owned = false;
  try { owned = !!get(scope, 'appStore')?.GetAppOverviewByAppID?.(id); } catch { owned = false; }
  return owned ? { library: `/library/app/${id}` } : { store: `https://store.steampowered.com/app/${id}/` };
}
/** Steam's own word on a game: installed on this console (its overview says `installed: true`). */
export function installedApp(app: number, scope: any = globalThis): boolean {
  try { return get(get(scope, 'appStore')?.GetAppOverviewByAppID?.(app), 'installed') === true; } catch { return false; }
}
export const secondary = (l: Offer[]) => l.find((o) => o.id === 'invite');

// Steam's side of the actions; each returns whether Steam took it.
export function steamJoin(p: Person, scope: any = globalThis): boolean {
  try {
    const url = p.steam?.joinUrl, u = get(get(scope, 'SteamClient'), 'URL');
    if (!url || typeof get(u, 'ExecuteSteamURL') !== 'function') return false;
    u.ExecuteSteamURL(url); return true;
  } catch { return false; }
}
// 'app': Steam's own chat was told to show this friend (the page then opens Steam's chat page); 'webchat': the
// client's dialog; '': nothing could open it.
export function steamMessage(p: Person, scope: any = globalThis): 'app' | 'webchat' | '' {
  if (!p.steam) return '';
  try {
    const app = get(scope, 'g_FriendsUIApp');
    if (typeof get(app, 'ShowFriendChatDialog') === 'function' && typeof get(app, 'GetDefaultBrowserContext') === 'function') {
      app.ShowFriendChatDialog(app.GetDefaultBrowserContext(), p.steam.accountid, true); return 'app';
    }
  } catch { /* the client's dialog below */ }
  try {
    const wc = get(get(scope, 'SteamClient'), 'WebChat');
    if (typeof get(wc, 'ShowFriendChatDialog') === 'function') { wc.ShowFriendChatDialog(p.steam.steamid64); return 'webchat'; }
  } catch { /* nothing */ }
  return '';
}
export function steamInvite(p: Person, x: Ctx, scope: any = globalThis): boolean {
  try {
    const u = ui(store(scope)), to = p.steam && steamInviteTo(x.me, x.privateConnect, u);
    if (!to || !p.steam) return false;
    if (to.how === 'lobby') u.InviteToLobby(p.steam.player, x.me.app, to.arg);
    else u.InviteToGame(p.steam.player, x.me.app, to.arg);
    return true;
  } catch { return false; }
}
export function steamRemotePlay(p: Person, scope: any = globalThis): boolean {
  try {
    const f = get(get(scope, 'SteamClient'), 'Friends');
    if (!p.steam) return false;
    if (typeof get(f, 'InviteUserToRemotePlayTogetherCurrentGame') === 'function') { void Promise.resolve(f.InviteUserToRemotePlayTogetherCurrentGame(p.steam.steamid64)).catch(() => {}); return true; }
    if (typeof get(f, 'ShowRemotePlayTogetherUI') === 'function') { f.ShowRemotePlayTogetherUI(); return true; }
  } catch { /* not taken */ }
  return false;
}

// What Steam says, asked once when my game changes: its private connect string, and whether Remote Play Together can
// invite to it. Bounded: an answer that never comes counts as « no » after `ms`.
function bounded<T>(fn: () => any, fallback: T, ms: number): Promise<T> {
  let timer: any;
  return Promise.race([Promise.resolve().then(fn), new Promise<T>((done) => { timer = setTimeout(() => done(fallback), ms); })])
    .catch(() => fallback).finally(() => clearTimeout(timer)) as Promise<T>;
}
export async function myGame(me: Self, scope: any = globalThis, ms = 2000): Promise<{ privateConnect: string; remotePlay: boolean }> {
  const c = get(scope, 'SteamClient');
  const [pc, rp] = await Promise.all([
    me.app && typeof get(get(c, 'WebChat'), 'GetPrivateConnectString') === 'function' ? bounded(() => c.WebChat.GetPrivateConnectString(me.app), '', ms) : '',
    me.gameid && typeof get(get(c, 'RemotePlay'), 'BCanCreateInviteForGame') === 'function' ? bounded(() => c.RemotePlay.BCanCreateInviteForGame(me.gameid, false), false, ms) : false,
  ]);
  return { privateConnect: typeof pc === 'string' ? pc : '', remotePlay: rp === true };
}

// `changed` is called (gathered: once per `quiet` ms at most) each time Steam says a persona changed; returns the stop.
// Only Steam's callback: no reading at intervals, ever.
export function watchSteam(changed: () => void, s: any = store(), quiet = 500): () => void {
  let soon: any = null, over = false, h: any;
  const told = () => { if (!over && !soon) soon = setTimeout(() => { soon = null; if (!over) { try { changed(); } catch { /* the page goes on */ } } }, quiet); };
  try { h = ui(s)?.AddPersonaStateChangedCallback?.(told); } catch { h = undefined; }
  return () => {
    over = true; if (soon) clearTimeout(soon); soon = null;
    try { if (typeof h === 'function') h(); else if (typeof h?.Unregister === 'function') h.Unregister(); else if (typeof h?.unregister === 'function') h.unregister(); } catch { /* gone */ }
  };
}
