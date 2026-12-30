// A friend's chat in NovaHome's own page (chatPage.tsx): its messages, sending one, the recent chats, all
// through Steam's own chat store, the one Steam's chat window uses. Read in Steam's interface code as archived publicly
// (SteamDatabase/SteamTracking, ClientExtracted/steamui/ui.js, 4 December 2026):
// - `window.g_FriendsUIApp` (l. 48311), its `ChatStore` (l. 48454);
// - `ChatStore.GetFriendChat(accountid, create = true)` (l. 26436): the friend's chat (a CFriendChat, l. 24433), null
// for oneself; `ChatStore.FriendChatStore` (l. 26367), whose `GetFriendChatsByLastChatTime()` (l. 24314) lists the
// chats with a message, the most recent first, else `GetAllChats()` (l. 24353);
// - on the chat (its base class, l. 13987): `LoadChatLogs()` (l. 14524) loads the last 100 messages once,
// `chat_messages` (l. 14515) holds them (each: `unAccountID`, `rtTimestamp` in seconds, `strMessage` in BBCode,
// `BIsLocalEcho()` / `BHasServerAcknowledged()` while it is being sent, `eErrorSending`, `eDeleteState`, `UniqueKey()`,
// l. 12518 and 12637), `IsMoreHistoryAvailable()` / `LoadMoreHistory()` (l. 14135 and 14162) the older ones,
// `SendChatMessage(bbcode)` (l. 14057) sends — Steam's own chat escapes the text first with `op()` (l. 13246:
// `[` and `\` get a `\`), as `escape` does here —, `RetryFailedMessage(msg)` (l. 14266) sends a failed one again,
// `unread_message_count` (l. 24505), `time_last_message` (l. 24491), `is_friend_typing` (l. 24807);
// - read: Steam's chat window, once its tab is active and scrolled to the bottom, calls `OnActivate()` (l. 14199, from
// l. 25771 and 25754): the unread count goes to 0 and the last message is acknowledged to Steam's servers
// (`AckChatMsg` l. 14374, `AckChatMsgOnServer` l. 24638, the « AckMessage » service); `OnDeactivate()` (l. 14209)
// when it leaves. The page does the same: on opening a chat, and each time a message comes while it is shown.
// No new message callback exists for a friend's chat (only group rooms have `RegisterOnNewChatMsgAdded`, l. 21110; a
// friend's `OnNewChatMsgAdded` is empty, l. 24634): the page listens to the chat's own MobX observables (observe.ts) —
// the message list and the fields Steam changes when a message comes in (`CheckShouldNotify`, l. 14314 to 14352) — and uses
// `RegisterOnNewChatMsgAdded` first if a later Steam gives it to friends' chats too.
// No public plugin reads or sends Steam chat messages (BrenticusMaximus/FriendsBar, src/index.tsx, only opens Steam's
// dialog with `SteamClient.WebChat.ShowFriendChatDialog`, then `SteamClient.Overlay.OpenChatDialog`).
// Anything missing: `open` gives null and the page falls back on Steam's own chat, and says so.
// Messages, names: in memory for the page only — never written, logged or kept.
// Nothing here imports Steam or Decky: this file also runs as it is under Node.
import { gather, observe, release } from './observe';

export const ROUTE = '/novahome/chat';
export const PATTERN = ROUTE + '/:steamid?';
export const routeFor = (steamid64: string) => `${ROUTE}/${steamid64}`;
export const MAX = 4000;
// The person asked for when the page is opened: the route says it (`/novahome/chat/<SteamID64>`); this is kept too in
// case Steam's router does not hand the route's parameter to the page.
let wanted = '';
export const want = (steamid64: string) => { wanted = /^7656119\d{10}$/.test(steamid64) ? steamid64 : ''; wantedRoom = ''; };
export const wantedId = () => wanted;
// A Matrix conversation asked for (its room), instead of a Steam friend
let wantedRoom = '';
export const wantRoom = (roomId: string) => { wantedRoom = /^![^\s]{1,255}$/.test(roomId) ? roomId : ''; wanted = ''; };
export const wantedRoomId = () => wantedRoom;
// A SteamID64 of the public universe as an account id; 0 when it is not one.
export function accountOf(steamid64: string): number {
  if (!/^7656119\d{10}$/.test(steamid64 || '')) return 0;
  const n = Number(BigInt(steamid64) - BigInt('76561197960265728'));
  return Number.isInteger(n) && n > 0 && n < 0x100000000 ? n : 0;
}

const get = (o: any, k: string): any => { try { return o?.[k]; } catch { return undefined; } };
const fn = (o: any, k: string) => typeof get(o, k) === 'function';
const account = (v: any): number => { const n = Number(v); return Number.isInteger(n) && n > 0 && n < 0x100000000 ? n : 0; };

export const app = (scope: any = globalThis): any => get(scope, 'g_FriendsUIApp');
export const chatStore = (scope: any = globalThis): any => get(app(scope), 'ChatStore');
// Steam's chat store is there (nothing is opened or called).
export const can = (scope: any = globalThis): boolean => fn(chatStore(scope), 'GetFriendChat');

// The friend's chat, when it can be read and written; else null (the page then falls back on Steam's own chat).
export function open(accountid: number, scope: any = globalThis): any {
  const s = chatStore(scope), a = account(accountid);
  if (!a || !fn(s, 'GetFriendChat')) return null;
  try {
    const c = s.GetFriendChat(a, true);
    const list = get(c, 'chat_messages');
    return c && list && typeof list.length === 'number' && fn(c, 'SendChatMessage') ? c : null;
  } catch { return null; }
}

// Asks Steam for the last messages (once: Steam keeps them); resolves when they are there, or failed.
export function load(chat: any): Promise<void> {
  try { return fn(chat, 'LoadChatLogs') ? Promise.resolve(chat.LoadChatLogs()).then(() => undefined, () => undefined) : Promise.resolve(); } catch { return Promise.resolve(); }
}
export const more = (chat: any): boolean => { try { return fn(chat, 'IsMoreHistoryAvailable') && chat.IsMoreHistoryAvailable() === true; } catch { return false; } };
export function older(chat: any): Promise<void> {
  try { return fn(chat, 'LoadMoreHistory') ? Promise.resolve(chat.LoadMoreHistory()).then(() => undefined, () => undefined) : Promise.resolve(); } catch { return Promise.resolve(); }
}
// What Steam's chat window does when its tab is shown at the bottom: read, acknowledged to Steam.
export function markRead(chat: any): boolean { try { if (!fn(chat, 'OnActivate')) return false; chat.OnActivate(); return true; } catch { return false; } }
export function leave(chat: any) { try { if (fn(chat, 'OnDeactivate')) chat.OnDeactivate(); } catch { /* gone */ } }
export const unread = (chat: any): number => { const n = Number(get(chat, 'unread_message_count')); return Number.isFinite(n) && n > 0 ? n : 0; };
export const typing = (chat: any): boolean => get(chat, 'is_friend_typing') === true;

// BBCode as plain words: the text of links and quotes kept, emoticons as :name:, what cannot be shown as text (a picture,
// a sticker, an invitation) named. Steam's escapes (`\[`, `\\`) undone.
const NAMED: Record<string, [string, string]> = {
  img: ['Image', 'Picture'], sticker: ['Autocollant', 'Sticker'], gameinvite: ['Invitation à jouer', 'Game invite'],
  lobbyinvite: ['Invitation à jouer', 'Game invite'], tradeoffer: ['Offre d’échange', 'Trade offer'], broadcastinvite: ['Invitation à regarder', 'Broadcast invite'],
  broadcastviewrequest: ['Demande à regarder', 'Request to watch'], remoteplay: ['Jouer ensemble à distance', 'Remote Play Together'],
  invite: ['Invitation', 'Invite'], video: ['Vidéo', 'Video'], spoiler: ['Spoiler', 'Spoiler'], roomeffect: ['Effet', 'Effect'],
  storeurl: ['Lien du magasin', 'Store link'], sharedfile: ['Fichier', 'File'], appinvite: ['Invitation', 'Invite'],
};
export function plain(s: string, french = false): string {
  if (typeof s !== 'string' || !s) return '';
  let out = '', i = 0, skip = '';
  while (i < s.length) {
    const c = s[i];
    if (c === '\\' && (s[i + 1] === '[' || s[i + 1] === '\\' || s[i + 1] === ']')) { if (!skip) out += s[i + 1]; i += 2; continue; }
    if (c === '[') {
      const end = s.indexOf(']', i);
      const m = end > 0 ? /^(\/?)([a-z][a-z0-9_]*)([\s=][^]*?)?(\/?)$/i.exec(s.slice(i + 1, end)) : null;
      if (m) {
        const closing = m[1] === '/', tag = m[2].toLowerCase(), selfClosed = m[4] === '/';
        i = end + 1;
        if (skip) { if (closing && tag === skip) skip = ''; continue; }
        if (tag === 'plusone') { if (!closing) out += '+1'; if (!closing && !selfClosed) skip = tag; continue; }
        if (tag === 'emoticon') { out += ':'; continue; }
        const named = NAMED[tag];
        if (named && !closing) { out += `[${named[french ? 0 : 1]}]`; if (!selfClosed) skip = tag; }
        continue;   // any other tag (url, b, i, quote, code…): only its text
      }
    }
    if (!skip) out += c;
    i++;
  }
  return out.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

// Text as Steam's own chat sends it: trimmed, bounded, `[` and `\` escaped (ui.js l. 13246).
export const clean = (text: string): string => (typeof text === 'string' ? text.replace(/\r\n?/g, '\n').trim().slice(0, MAX) : '');
export const escape = (text: string): string => text.replace(/[\[\\]/g, '\\$&');

// Sends `text`; true when Steam took it (Steam then shows it at once, and marks it failed if its servers refuse it).
export function send(chat: any, text: string): boolean {
  const t = clean(text);
  if (!t || !fn(chat, 'SendChatMessage')) return false;
  try { void Promise.resolve(chat.SendChatMessage(escape(t))).catch(() => {}); return true; } catch { return false; }
}
export function retry(chat: any, ref: any): boolean {
  try { if (!fn(chat, 'RetryFailedMessage') || !ref) return false; chat.RetryFailedMessage(ref); return true; } catch { return false; }
}

export type Msg = { key: string; mine: boolean; text: string; time: number; pending: boolean; failed: boolean; ref: any };
// The chat's messages, oldest first; `partner`: the friend's account id (any other sender is me).
export function messages(chat: any, partner: number, french = false): Msg[] {
  let list: any[] = [];
  try { const l = get(chat, 'chat_messages'); if (l && typeof l.length === 'number') list = Array.from(l as ArrayLike<any>); } catch { return []; }
  const out: Msg[] = [], seen = new Set<string>();
  for (const m of list) {
    try {
      if (Number(get(m, 'eDeleteState')) === 2) continue;
      const text = plain(String(get(m, 'strMessage') ?? ''), french);
      if (!text) continue;
      const local = fn(m, 'BIsLocalEcho') && m.BIsLocalEcho() === true;
      const acked = !fn(m, 'BHasServerAcknowledged') || m.BHasServerAcknowledged() === true;
      const failed = Number(get(m, 'eErrorSending')) > 0;
      let key = String(fn(m, 'UniqueKey') ? m.UniqueKey() : `${get(m, 'rtTimestamp')}_${get(m, 'unOrdinal')}`);
      while (seen.has(key)) key += '+';
      seen.add(key);
      const t = Number(get(m, 'rtTimestamp'));
      out.push({ key, mine: account(get(m, 'unAccountID')) !== partner, text, time: Number.isFinite(t) && t > 0 ? t * 1000 : 0,
        pending: local && !acked && !failed, failed, ref: m });
    } catch { /* one message unreadable: the others are shown */ }
  }
  return out;
}

export type Recent = { accountid: number; unread: number; time: number };
// The chats with a message, the most recent first; null when Steam's list cannot be read.
export function recent(scope: any = globalThis, limit = 30): Recent[] | null {
  const fcs = get(chatStore(scope), 'FriendChatStore');
  let list: any[] | null = null;
  try {
    if (fn(fcs, 'GetFriendChatsByLastChatTime')) list = Array.from(fcs.GetFriendChatsByLastChatTime() as ArrayLike<any>);
    else if (fn(fcs, 'GetAllChats')) list = Array.from(fcs.GetAllChats() as ArrayLike<any>).sort((a, b) => (Number(get(b, 'time_last_message')) || 0) - (Number(get(a, 'time_last_message')) || 0));
  } catch { return null; }
  if (!list) return null;
  const out: Recent[] = [], seen = new Set<number>();
  for (const c of list) {
    const a = account(get(c, 'accountid_partner'));
    if (!a || seen.has(a)) continue;
    seen.add(a);
    const t = Number(get(c, 'time_last_message'));
    out.push({ accountid: a, unread: unread(c), time: Number.isFinite(t) && t > 0 ? t * 1000 : 0 });
    if (out.length >= limit) break;
  }
  return out;
}

// `changed` is called (gathered) each time Steam changes the chat: a message in, a message sent or acknowledged, the
// history loaded, the friend typing. `live`: false when nothing could be listened to (the page then says that new messages
// show when it is opened again). Only Steam's own notifications: no reading at intervals, ever.
export function watch(chat: any, changed: () => void, quiet = 150): { live: boolean; stop: () => void } {
  const g = gather(changed, quiet), offs: (() => void)[] = [];
  let h: any;
  try { h = fn(chat, 'RegisterOnNewChatMsgAdded') ? chat.RegisterOnNewChatMsgAdded(g.told) : undefined; } catch { h = undefined; }
  if (h) offs.push(() => release(h));
  let offList: (() => void) | null = null;
  const follow = () => { try { offList?.(); } catch { /* gone */ } offList = observe(get(chat, 'chat_messages'), g.told); };
  const offChat = observe(chat, (c: any) => { if (c?.name === 'm_rgChatMessages') follow(); g.told(); });
  if (offChat) { offs.push(offChat); follow(); }
  return { live: offs.length > 0, stop: () => { g.stop(); try { offList?.(); } catch { /* gone */ } offList = null; offs.forEach((f) => { try { f(); } catch { /* gone */ } }); } };
}

// `changed` each time a message comes or goes in any chat (Steam notes the time of the last one per friend, l. 24193).
export function watchRecent(changed: () => void, scope: any = globalThis, quiet = 300): () => void {
  const fcs = get(chatStore(scope), 'FriendChatStore'), g = gather(changed, quiet);
  const offs = [observe(get(fcs, 'm_mapLastChatTimeByFriend'), g.told), observe(get(fcs, 'm_rgFriendChats'), g.told)].filter(Boolean) as (() => void)[];
  return () => { g.stop(); offs.forEach((f) => { try { f(); } catch { /* gone */ } }); };
}

// The quick answers, to answer without the keyboard.
export const QUICK: [string, string][] = [
  ['J’arrive !', 'On my way!'], ['Tu joues à quoi ?', 'What are you playing?'], ['On lance une partie ?', 'Shall we play?'], ['Pas dispo, plus tard', 'Busy, later'],
];
