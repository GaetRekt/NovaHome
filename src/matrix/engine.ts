// NovaHome's Matrix engine: built apart (dist/matrix.js) and loaded only when Matrix is turned on, so Steam's
// start and the home stay as they were without it. No React, no Decky: the page talks to it through `MatrixEngine`.
//
// What it does, with matrix-js-sdk (matrix-org, Apache-2.0) and its Rust crypto in WebAssembly (dist/pkg/…wasm,
// fetched by the SDK next to this file):
// - finds the homeserver of a name (« matrix.org », « @me:example.org ») by its .well-known, and the ways it signs in;
// - signs in with a password, or with a login token (SSO: the phone signs in, the console gets the token back);
// - keeps the end-to-end keys in Steam's IndexedDB (one store per account and device); restores the key backup from
// the recovery key the user types, or verifies this device with another one (emojis to compare);
// - lists the direct conversations (m.direct, or a room of two), their last message and unread count, the presence;
// - reads and sends text, marks as read, opens a direct conversation with someone;
// - places and answers 1:1 voice or video calls (Matrix VoIP, m.call.*): media through WebRTC in Steam's context.
// Nothing here logs a message, a name, a token or a key.
import { createClient, ClientEvent, RoomEvent, MatrixEventEvent, EventType, MsgType, Preset, Visibility, AutoDiscovery, SyncState,
  type MatrixClient, type MatrixEvent, type Room, type IContent } from 'matrix-js-sdk';
import { CallEvent, CallState, CallErrorCode, type MatrixCall } from 'matrix-js-sdk/lib/webrtc/call';
import { CallEventHandlerEvent } from 'matrix-js-sdk/lib/webrtc/callEventHandler';
import { CryptoEvent, VerificationPhase, VerifierEvent, type VerificationRequest } from 'matrix-js-sdk/lib/crypto-api';
import { logger } from 'matrix-js-sdk/lib/logger';

export const VERSION = 1;
export type Session = { baseUrl: string; userId: string; deviceId: string; accessToken: string };
export type Server = { baseUrl: string; name: string; password: boolean; sso: boolean; providers: { id: string; name: string }[] };
export type Presence = 'online' | 'unavailable' | 'offline';
export type Person = { roomId: string; userId: string; name: string; avatar: string; presence: Presence; unread: number;
  lastTs: number; lastText: string; invited: boolean; encrypted: boolean; lastCall?: boolean };
export type Message = { id: string; mine: boolean; sender: string; ts: number; text: string; kind: 'text' | 'notice' | 'call' | 'locked' | 'media' };
export type CallView = { id: string; roomId: string; peer: string; incoming: boolean; video: boolean; state: string; muted: boolean;
  cameraOff: boolean; remote?: MediaStream; local?: MediaStream; ended?: string };
export type Verification = { phase: 'waiting' | 'emojis' | 'done' | 'cancelled'; emojis?: { symbol: string; name: string }[] };
export type Events = {
  change?: () => void;                                   // the list of people, an unread count, a presence
  message?: (roomId: string, m: Message) => void;        // a new message (not mine), live only
  call?: (c: CallView | null) => void;                   // the call in progress, or none
  state?: (s: 'syncing' | 'ready' | 'offline' | 'error' | 'logged-out', detail?: string) => void;
  verification?: (v: Verification) => void;
};

// The SDK writes nothing: its logger off, and every child it asks for a silent one (a child of the SDK's own starts again at
// « debug » whatever its parent says, and names the conversations). The one its modules made on their way in goes by its name.
const nothing = () => undefined;
const SILENT: any = { trace: nothing, debug: nothing, info: nothing, warn: nothing, error: nothing, getChild: () => SILENT };
const quiet = () => {
  const l = logger as any;
  try { if (l.getChild !== SILENT.getChild) { l.getChild?.('RoomStickyEvents')?.setLevel?.('silent', false); l.getChild = SILENT.getChild; } l.setLevel?.('silent', false); } catch { /* the SDK changed */ }
};

// « matrix.org », « https://matrix.example.org », « @me:example.org » → the homeserver and how it signs in.
export async function discover(input: string): Promise<Server> {
  quiet();
  const raw = String(input || '').trim();
  const domain = raw.startsWith('@') && raw.includes(':') ? raw.slice(raw.indexOf(':') + 1) : raw.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  if (!domain) throw new Error('server');
  let baseUrl = /^https?:\/\//.test(raw) ? raw.replace(/\/+$/, '') : '';
  if (!baseUrl) {
    const config = await AutoDiscovery.findClientConfig(domain);
    const hs = config?.['m.homeserver'];
    baseUrl = hs?.state === 'SUCCESS' && hs.base_url ? String(hs.base_url) : `https://${domain}`;
  }
  const temp = createClient({ logger: SILENT, baseUrl });
  const flows = (await temp.loginFlows()).flows || [];
  const sso = flows.find((f: any) => f.type === 'm.login.sso' || f.type === 'm.login.cas') as any;
  return { baseUrl, name: domain, password: flows.some((f: any) => f.type === 'm.login.password'), sso: !!sso,
    providers: (sso?.identity_providers || []).map((p: any) => ({ id: String(p.id), name: String(p.name || p.id) })) };
}

export function ssoUrl(baseUrl: string, redirect: string, idp?: string): string {
  return createClient({ logger: SILENT, baseUrl }).getSsoLoginUrl(redirect, 'sso', idp);
}

async function signIn(baseUrl: string, data: any): Promise<Session> {
  quiet();
  const r = await createClient({ logger: SILENT, baseUrl }).loginRequest({ initial_device_display_name: 'NovaHome (Steam)', ...data });
  const url = (r as any).well_known?.['m.homeserver']?.base_url;
  return { baseUrl: url ? String(url).replace(/\/+$/, '') : baseUrl, userId: r.user_id, deviceId: r.device_id!, accessToken: r.access_token };
}
export const loginPassword = (baseUrl: string, user: string, password: string) =>
  signIn(baseUrl, { type: 'm.login.password', identifier: { type: 'm.id.user', user }, password });
export const loginToken = (baseUrl: string, token: string) => signIn(baseUrl, { type: 'm.login.token', token });

const http = (c: MatrixClient, mxc?: string | null, size = 96): string => {
  if (!mxc) return '';
  try { return c.mxcUrlToHttp(mxc, size, size, 'crop', false, true, true) || ''; } catch { return ''; }
};

function text(e: MatrixEvent): { text: string; kind: Message['kind'] } | null {
  const type = e.getType();
  if (type === EventType.RoomMessageEncrypted || e.isDecryptionFailure()) return { text: '', kind: 'locked' };
  if (type === EventType.CallInvite) return { text: (e.getContent() as any)?.offer?.sdp?.includes('m=video') ? 'video' : 'voice', kind: 'call' };
  if (type !== EventType.RoomMessage) return null;
  const c = e.getContent() as IContent;
  if (e.isRedacted() || !c?.msgtype) return null;
  if (c.msgtype === MsgType.Text || c.msgtype === MsgType.Emote) return { text: String(c.body || ''), kind: 'text' };
  if (c.msgtype === MsgType.Notice) return { text: String(c.body || ''), kind: 'notice' };
  return { text: String(c.body || ''), kind: 'media' };
}

export class MatrixEngine {
  readonly c: MatrixClient;
  private on: Events = {};
  private call: MatrixCall | null = null;
  private request: VerificationRequest | null = null;
  private started = false;
  private caught = false;   // the first sync is in: what comes from now on is new

  constructor(readonly session: Session) {
    quiet();
    this.c = createClient({ logger: SILENT, baseUrl: session.baseUrl, userId: session.userId, deviceId: session.deviceId, accessToken: session.accessToken,
      timelineSupport: true, useAuthorizationHeader: true } as any);
  }

  async start(on: Events): Promise<void> {
    this.on = on;
    const c = this.c;
    await c.initRustCrypto({ useIndexedDB: true, cryptoDatabasePrefix: this.keysAt });
    c.on(ClientEvent.Sync, (state: SyncState, _prev: SyncState | null, data?: any) => {
      if (state === SyncState.Prepared || state === SyncState.Syncing) { this.caught = true; this.on.state?.('ready'); }
      else if (state === SyncState.Error || state === SyncState.Reconnecting) this.on.state?.('offline', data?.error?.errcode);
      this.on.change?.();
    });
    c.on(ClientEvent.Event, (e: MatrixEvent) => { if (e.getType() === EventType.Presence) this.on.change?.(); });
    c.on(RoomEvent.Timeline, (e: MatrixEvent, room: Room | undefined, toStart?: boolean, removed?: boolean, data?: any) => {
      if (!room || toStart || removed || !data?.liveEvent) return;
      // The SDK keeps nothing between two starts: its first sync tells the last twenty messages of every conversation as live
      // ones, read or not. None is new (load.ts tells what came during a pause by the unread counts).
      if (this.caught && text(e) && e.getSender() !== this.session.userId) void this.tell(room.roomId, e);
      this.on.change?.();
    });
    c.on(RoomEvent.Receipt, () => this.on.change?.());
    c.on(RoomEvent.MyMembership, () => this.on.change?.());
    c.on(ClientEvent.AccountData, () => this.on.change?.());
    c.on(CallEventHandlerEvent.Incoming as any, (call: MatrixCall) => this.follow(call));
    c.on(CryptoEvent.VerificationRequestReceived as any, (r: VerificationRequest) => { if (r.isSelfVerification) this.verifying(r); });
    c.on(MatrixEventEvent.Decrypted, () => this.on.change?.());   // the text is there: the page drew the message closed
    (c as any).on?.('Session.logged_out', () => this.on.state?.('logged-out'));
    this.on.state?.('syncing');
    await c.startClient({ initialSyncLimit: 20, lazyLoadMembers: true });
    this.started = true;
  }

  /** A new message, told by its text: the SDK gives an encrypted one before it opens it. */
  private async tell(roomId: string, e: MatrixEvent) {
    try { await this.c.decryptEventIfNeeded(e); } catch { /* told as closed */ }
    if (text(e)) this.on.message?.(roomId, this.message(e));   // opened, it may be no message at all
  }

  stop() { try { this.hangup(); this.c.stopClient(); } catch { /* gone already */ } this.started = false; }
  private get keysAt() { return `novahome-${this.session.userId}-${this.session.deviceId}`; }
  /** The session is over: the engine stopped and its keys taken off Steam's IndexedDB. A sign-in makes a new device, with a store of
   *  its own: these would never be read again. The browser may wait for the store to be closed before it deletes it: not waited for long. */
  async forget() {
    this.stop();
    try { await Promise.race([this.c.clearStores({ cryptoDatabasePrefix: this.keysAt }), new Promise((ok) => setTimeout(ok, 5000))]); } catch { /* the next sign-in works all the same */ }
  }
  async logout() { try { await this.c.logout(true); } catch { /* the token may be gone already */ } await this.forget(); }
  get running() { return this.started; }

  // ---- people: the direct conversations
  private directRooms(): Map<string, string> {
    const out = new Map<string, string>();   // roomId -> the other one
    const direct = (this.c.getAccountData(EventType.Direct as any)?.getContent() || {}) as Record<string, string[]>;
    for (const [user, rooms] of Object.entries(direct)) for (const r of Array.isArray(rooms) ? rooms : []) out.set(r, user);
    return out;
  }
  people(): Person[] {
    const c = this.c, me = this.session.userId, direct = this.directRooms(), out: Person[] = [];
    for (const room of c.getRooms()) {
      const mine = room.getMyMembership();
      if (mine !== 'join' && mine !== 'invite') continue;
      let other = direct.get(room.roomId) || '';
      const members = room.getJoinedMembers();
      if (!other && mine === 'join' && members.length === 2) other = members.find((m) => m.userId !== me)?.userId || '';
      if (!other && mine === 'invite') {
        const inviter = room.getDMInviter() || room.getMember(me)?.events?.member?.getSender();
        if (inviter && (room.getInvitedAndJoinedMemberCount() <= 2)) other = inviter;
      }
      if (!other || members.length > 2) continue;
      const member = room.getMember(other);
      const user = c.getUser(other);
      const last = [...room.getLiveTimeline().getEvents()].reverse().find((e) => text(e));
      const t = last ? text(last)! : null;
      out.push({ roomId: room.roomId, userId: other, name: member?.name || user?.displayName || other, avatar: http(c, member?.getMxcAvatarUrl() || user?.avatarUrl),
        presence: (user?.presence as Presence) || 'offline', unread: room.getUnreadNotificationCount() || 0, lastTs: last?.getTs() || 0,
        lastText: t ? (t.kind === 'text' || t.kind === 'notice' ? t.text : '') : '', lastCall: t?.kind === 'call', invited: mine === 'invite', encrypted: c.isRoomEncrypted?.(room.roomId) ?? room.hasEncryptionStateEvent() });
    }
    return out.sort((a, b) => b.lastTs - a.lastTs);
  }

  private message(e: MatrixEvent): Message {
    const t = text(e) || { text: '', kind: 'notice' as const };
    return { id: e.getId() || '', mine: e.getSender() === this.session.userId, sender: e.sender?.name || e.getSender() || '', ts: e.getTs(), text: t.text, kind: t.kind };
  }
  messages(roomId: string): Message[] {
    const room = this.c.getRoom(roomId);
    return room ? room.getLiveTimeline().getEvents().filter((e) => text(e)).map((e) => this.message(e)) : [];
  }
  async older(roomId: string): Promise<void> { const room = this.c.getRoom(roomId); if (room) await this.c.scrollback(room, 30); }
  async send(roomId: string, body: string) { const t = body.trim(); if (t) await this.c.sendTextMessage(roomId, t); }
  async read(roomId: string) {
    const room = this.c.getRoom(roomId), last = room?.getLiveTimeline().getEvents().slice(-1)[0];
    if (last) try { await this.c.sendReadReceipt(last); } catch { /* next time */ }
  }
  async join(roomId: string) { await this.c.joinRoom(roomId); }
  async decline(roomId: string) { await this.c.leave(roomId); }
  // A direct conversation with someone: the existing one, else a new private and encrypted room, marked direct.
  async open(userId: string): Promise<string> {
    for (const [roomId, other] of this.directRooms()) if (other === userId && this.c.getRoom(roomId)?.getMyMembership() === 'join') return roomId;
    const r = await this.c.createRoom({ is_direct: true, invite: [userId], preset: Preset.TrustedPrivateChat, visibility: Visibility.Private,
      initial_state: [{ type: 'm.room.encryption', state_key: '', content: { algorithm: 'm.megolm.v1.aes-sha2' } }] });
    const direct = { ...((this.c.getAccountData(EventType.Direct as any)?.getContent() || {}) as Record<string, string[]>) };
    direct[userId] = [...(direct[userId] || []), r.room_id];
    await this.c.setAccountData(EventType.Direct as any, direct as any);
    return r.room_id;
  }

  // ---- keys: the backup restored from the recovery key, or this device verified by another one
  async keys(): Promise<{ crossSigning: boolean; verified: boolean; backup: boolean }> {
    const crypto = this.c.getCrypto();
    if (!crypto) return { crossSigning: false, verified: false, backup: false };
    const status = await crypto.getDeviceVerificationStatus(this.session.userId, this.session.deviceId);
    return { crossSigning: await crypto.isCrossSigningReady(), verified: !!status?.crossSigningVerified, backup: !!(await crypto.getActiveSessionBackupVersion()) };
  }
  async restore(recoveryKey: string): Promise<number> {
    const crypto = this.c.getCrypto()!;
    const { decodeRecoveryKey } = await import('matrix-js-sdk/lib/crypto-api');
    const key = decodeRecoveryKey(recoveryKey.trim());
    const info = await crypto.getKeyBackupInfo();
    if (!info) throw new Error('backup');
    await crypto.storeSessionBackupPrivateKey(key, info.version!);
    const r: any = await crypto.restoreKeyBackup();
    await crypto.checkKeyBackupAndEnable();
    return Number(r?.imported || 0);
  }
  async verifyWithOtherDevice(): Promise<void> {
    const crypto = this.c.getCrypto()!;
    this.verifying(await crypto.requestOwnUserVerification());
  }
  private verifying(r: VerificationRequest) {
    this.request = r;
    const say = () => {
      if (r.phase === VerificationPhase.Cancelled) return this.on.verification?.({ phase: 'cancelled' });
      if (r.phase === VerificationPhase.Done) return this.on.verification?.({ phase: 'done' });
      const v = r.verifier;
      if (v) {
        v.on(VerifierEvent.ShowSas, (sas: any) => this.on.verification?.({ phase: 'emojis', emojis: (sas.sas.emoji || []).map(([symbol, name]: [string, string]) => ({ symbol, name })) }));
        void v.verify().catch(() => undefined);
      } else this.on.verification?.({ phase: 'waiting' });
    };
    r.on('change' as any, () => {
      if (r.phase === VerificationPhase.Ready && !r.verifier) void r.startVerification('m.sas.v1').catch(() => undefined);
      say();
    });
    if (r.phase === VerificationPhase.Requested && !r.initiatedByMe) void r.accept().catch(() => undefined);
    say();
  }
  confirmEmojis(same: boolean) {
    const v = this.request?.verifier as any;
    const sas = v?.getShowSasCallbacks?.();
    if (!sas) return;
    if (same) void sas.confirm(); else sas.mismatch();
  }
  cancelVerification() { void this.request?.cancel().catch(() => undefined); this.request = null; }

  // ---- calls (Matrix VoIP 1:1)
  private view(): CallView | null {
    const call = this.call;
    if (!call) return null;
    const peer = call.getOpponentMember()?.name || call.invitee || call.getOpponentMember()?.userId || '';
    return { id: call.callId, roomId: call.roomId!, peer, incoming: call.direction === 'inbound', video: call.type === 'video', state: call.state,
      muted: call.isMicrophoneMuted(), cameraOff: call.isLocalVideoMuted(), remote: call.remoteUsermediaStream, local: call.localUsermediaStream,
      ended: call.state === CallState.Ended ? String(call.hangupReason || '') : undefined };
  }
  private follow(call: MatrixCall) {
    if (this.call && this.call !== call && this.call.state !== CallState.Ended) { call.reject(); return; }   // one call at a time
    this.call = call;
    const say = () => this.on.call?.(this.view());
    call.on(CallEvent.State, say);
    call.on(CallEvent.FeedsChanged, say);
    call.on(CallEvent.LocalHoldUnhold, say);
    call.on(CallEvent.Hangup, () => { say(); if (this.call === call) setTimeout(() => { if (this.call === call) { this.call = null; this.on.call?.(null); } }, 1500); });
    call.on(CallEvent.Error, () => say());
    say();
  }
  async place(roomId: string, video: boolean): Promise<void> {
    const call = this.c.createCall(roomId);
    if (!call) throw new Error('calls');
    this.follow(call);
    if (video) await call.placeVideoCall(); else await call.placeVoiceCall();
  }
  async answer(video: boolean) { const call = this.call; if (call && call.state === CallState.Ringing) await call.answer(true, video); }
  hangup() { const call = this.call; if (!call) return; if (call.state === CallState.Ringing && call.direction === 'inbound') call.reject(); else call.hangup(CallErrorCode.UserHangup, false); }
  mute(on: boolean) { void this.call?.setMicrophoneMuted(on); }
  camera(off: boolean) { void this.call?.setLocalVideoMuted(off); }
  current() { return this.view(); }
}

export function engine(session: Session) { return new MatrixEngine(session); }
