// Voice chat with a friend: start it, answer it, mute my microphone, set the friend's volume, hang up — through
// Steam's own voice store, the one its chat window uses. Read in Steam's interface code as archived publicly
// (SteamDatabase/SteamTracking, ClientExtracted/steamui/ui.js, 4 December 2026):
// - `g_FriendsUIApp.VoiceStore` (l. 48457; the same object as `ChatStore.VoiceChat`, l. 26352);
// - what Steam's own chat button does on a Steam Deck (`renderSteamDeck`, l. 117373): in a call
// (`BSelfHasAcceptedOrInitiatedOneOnOneChat(friend)`, l. 45842) A ends it — `OnUserEndVoiceChat()` (l. 45314), only
// when `GetActiveOneOnOneVoiceChatAccountID()` (l. 45720) is that friend —; called by the friend
// (`BPartnerHasRequestedAndIsInOneOnOneChat(friend)`, l. 45870) A answers with `InitiateFriendChat(friend)` (l. 45253:
// it accepts a waiting call) and X declines with `OnRejectOneOnOneVoiceChatForPartner(friend)` (l. 45278); else, when
// the chat allows voice (`BIsVoiceAllowed()`, l. 24669: a friend, online), A — Y in Steam's chat panel — calls with
// `InitiateFriendChat(friend)`;
// - connected: `BPartnerHasAcceptedOrInitiatedOneOnOneChat` (l. 45861); still connecting: `HasBeenAttemptingOverTwoSeconds`
// (l. 45887), `IsAttemptingReconnect` (l. 45892); since when: `m_VoiceCallState.m_timeFinishedConnecting`
// (performance.now(), l. 46820; the call's state, l. 44466 and 44840);
// - my microphone: `ToggleMicMuting()` (l. 45669), `IsMicMuted()` (l. 45702); no microphone in the call:
// `BNoMicAvailableForSession()` (l. 45695); refused: `GetUserDeniedMicAccess()` (l. 45412);
// - who speaks: `get_volume(accountid)` (l. 45744; mine with `GetLocalAccountID()`, l. 45219), from the volume meters
// Steam updates itself during a call (l. 43442: `m_flRoundedVolume`, observable);
// - the friend's volume: `GetPerUserGainLevel` / `SetPerUserGainLevel(friend, gain)` (l. 45762 and 45777), 0 to 2 in
// Steam's own slider (`k_MaxPerUserGainMultiplier`, l. 44859; `ConvertGainValueToSliderValue`, l. 45638);
// - Steam's callback when voice starts or stops: `RegisterForVoiceChatActiveStateChange` (l. 45264);
// - a call coming in: Steam already rings and shows its own notification (`#Friend_RequestingOneOnOneChat`, l. 44959).
// Microphones present: `SteamClient.System.Audio.GetDevices()` (Steam's audio store does the same, l. 210529;
// `bHasInput`, @decky/ui globals/steam-client/system/Audio.d.ts), told again by `RegisterForDeviceAdded/Removed`.
// No public plugin drives Steam's voice chat (FriendsBar, RemotePlayWhatever: none of these calls).
// Anything missing: its button is not shown. Nothing here imports Steam or Decky: this file also runs as it is under Node.
import { gather, observe, release } from './observe';

const get = (o: any, k: string): any => { try { return o?.[k]; } catch { return undefined; } };
const fn = (o: any, k: string) => typeof get(o, k) === 'function';
const call0 = (o: any, k: string, ...a: any[]): any => { try { return fn(o, k) ? o[k](...a) : undefined; } catch { return undefined; } };
const account = (v: any): number => { const n = Number(v); return Number.isInteger(n) && n > 0 && n < 0x100000000 ? n : 0; };

export const MAX_GAIN = 2;
export const store = (scope: any = globalThis): any => {
  const app = get(scope, 'g_FriendsUIApp');
  return get(app, 'VoiceStore') ?? get(get(app, 'ChatStore'), 'VoiceChat');
};

// Which buttons can be shown (none called).
export type Can = { start: boolean; answer: boolean; decline: boolean; hangUp: boolean; mute: boolean; volume: boolean };
export function can(v: any = store()): Can {
  const state = fn(v, 'BSelfHasAcceptedOrInitiatedOneOnOneChat') && fn(v, 'BPartnerHasRequestedAndIsInOneOnOneChat') && fn(v, 'GetActiveOneOnOneVoiceChatAccountID');
  return {
    start: state && fn(v, 'InitiateFriendChat'),
    answer: state && fn(v, 'InitiateFriendChat'),
    decline: state && fn(v, 'OnRejectOneOnOneVoiceChatForPartner'),
    hangUp: state && fn(v, 'OnUserEndVoiceChat'),
    mute: fn(v, 'ToggleMicMuting') && fn(v, 'IsMicMuted'),
    volume: fn(v, 'GetPerUserGainLevel') && fn(v, 'SetPerUserGainLevel'),
  };
}

export type State = 'none' | 'incoming' | 'calling' | 'active';
export type Call = { partner: number; state: State; connecting: boolean; muted: boolean; noMic: boolean; deniedMic: boolean;
  gain: number | null; meTalking: boolean; themTalking: boolean; since: number };
const TALK = 0.04;

// The one-to-one call with `partner`, as Steam's own chat button sees it.
export function call(partner: number, v: any = store()): Call {
  const a = account(partner);
  const mine = a > 0 && call0(v, 'BSelfHasAcceptedOrInitiatedOneOnOneChat', a) === true;
  const theirs = a > 0 && call0(v, 'BPartnerHasRequestedAndIsInOneOnOneChat', a) === true;
  const ongoing = mine && account(call0(v, 'GetActiveOneOnOneVoiceChatAccountID')) === a;
  const state: State = ongoing ? (call0(v, 'BPartnerHasAcceptedOrInitiatedOneOnOneChat', a) === true ? 'active' : 'calling') : !mine && theirs ? 'incoming' : 'none';
  const me = account(call0(v, 'GetLocalAccountID'));
  const level = (who: number) => { const n = Number(call0(v, 'get_volume', who)); return Number.isFinite(n) ? n : 0; };
  const g = Number(call0(v, 'GetPerUserGainLevel', a));
  return {
    partner: a, state,
    connecting: ongoing && (call0(v, 'HasBeenAttemptingOverTwoSeconds') === true || call0(v, 'IsAttemptingReconnect') === true),
    muted: call0(v, 'IsMicMuted') === true,
    noMic: ongoing && call0(v, 'BNoMicAvailableForSession') === true,
    deniedMic: call0(v, 'GetUserDeniedMicAccess') === true,
    gain: fn(v, 'GetPerUserGainLevel') && Number.isFinite(g) ? Math.max(0, Math.min(MAX_GAIN, g)) : null,
    meTalking: state === 'active' && me > 0 && level(me) > TALK,
    themTalking: state === 'active' && level(a) > TALK,
    since: state === 'active' ? started(v, a) : 0,
  };
}

// When the call began (ms since 1970): from Steam's own moment, else the first time NovaHome saw it connected.
const seen = new Map<number, number>();
function started(v: any, a: number): number {
  const t = Number(get(get(v, 'm_VoiceCallState'), 'm_timeFinishedConnecting'));
  const perf = (globalThis as any).performance;
  if (Number.isFinite(t) && t > 0 && perf && typeof perf.now === 'function' && t <= perf.now()) return Math.round(Date.now() - (perf.now() - t));
  if (!seen.has(a)) { seen.clear(); seen.set(a, Date.now()); }
  return seen.get(a) as number;
}

// The friend in a call with me now, else the first one calling me; 0 when none.
export function current(v: any = store()): { partner: number; state: State } {
  const a = account(call0(v, 'GetActiveOneOnOneVoiceChatAccountID'));
  if (a) { const c = call(a, v); if (c.state !== 'none') return { partner: a, state: c.state }; }
  try {
    const waiting = call0(v, 'GetOneOnOneCallsWaitingForJoinOrAccept');
    for (const k of waiting && typeof waiting.keys === 'function' ? Array.from(waiting.keys() as Iterable<any>) : []) {
      const p = account(k);
      if (p && call(p, v).state === 'incoming') return { partner: p, state: 'incoming' };
    }
  } catch { /* none */ }
  return { partner: 0, state: 'none' };
}

// The commands; each returns whether Steam took it. Nothing is called that Steam's own buttons would not call.
export function start(partner: number, v: any = store()): boolean {
  const a = account(partner);
  if (!a || !fn(v, 'InitiateFriendChat')) return false;
  try { v.InitiateFriendChat(a); return true; } catch { return false; }
}
export const answer = start;   // Steam: InitiateFriendChat accepts the call that waits (l. 45253)
export function decline(partner: number, v: any = store()): boolean {
  const a = account(partner);
  if (!a || !fn(v, 'OnRejectOneOnOneVoiceChatForPartner')) return false;
  try { return v.OnRejectOneOnOneVoiceChatForPartner(a) !== false; } catch { return false; }
}
export function hangUp(partner: number, v: any = store()): boolean {
  const a = account(partner);
  if (!a || !fn(v, 'OnUserEndVoiceChat') || account(call0(v, 'GetActiveOneOnOneVoiceChatAccountID')) !== a) return false;
  try { v.OnUserEndVoiceChat(); return true; } catch { return false; }
}
export function setMuted(muted: boolean, v: any = store()): boolean {
  if (!fn(v, 'ToggleMicMuting') || !fn(v, 'IsMicMuted')) return false;
  try { if ((v.IsMicMuted() === true) !== muted) v.ToggleMicMuting(); return true; } catch { return false; }
}
export function setGain(partner: number, gain: number, v: any = store()): boolean {
  const a = account(partner);
  if (!a || !fn(v, 'SetPerUserGainLevel') || !Number.isFinite(gain)) return false;
  try { v.SetPerUserGainLevel(a, Math.max(0, Math.min(MAX_GAIN, gain))); return true; } catch { return false; }
}

// Microphones, as Steam's audio service lists them: 'yes', 'no', or 'unknown' when it cannot be told.
export type Mics = 'yes' | 'no' | 'unknown';
export async function mics(scope: any = globalThis, ms = 2000): Promise<Mics> {
  const audio = get(get(get(scope, 'SteamClient'), 'System'), 'Audio');
  if (!fn(audio, 'GetDevices')) return 'unknown';
  let timer: any;
  try {
    const info: any = await Promise.race([Promise.resolve().then(() => audio.GetDevices()), new Promise((done) => { timer = setTimeout(() => done(undefined), ms); })]);
    const list = get(info, 'vecDevices');
    if (!list || typeof list.length !== 'number') return 'unknown';
    return Array.from(list as ArrayLike<any>).some((d) => get(d, 'bHasInput') === true) ? 'yes' : 'no';
  } catch { return 'unknown'; } finally { clearTimeout(timer); }
}
// `changed` when a sound device comes or goes (Steam's callbacks); returns the stop.
export function watchMics(changed: () => void, scope: any = globalThis): () => void {
  const audio = get(get(get(scope, 'SteamClient'), 'System'), 'Audio');
  const hs = [call0(audio, 'RegisterForDeviceAdded', changed), call0(audio, 'RegisterForDeviceRemoved', changed)];
  return () => hs.forEach(release);
}

// `changed` (gathered) each time the call changes: Steam's own callback, and the store's observables (the call's state,
// the calls waiting, my microphone, the volumes, the sound meters while somebody speaks). Only Steam's notifications:
// no reading at intervals. `live`: false when nothing could be listened to. `meters`: false where who speaks is not
// shown (the home): the sound meters are then not listened to.
export function watch(changed: () => void, v: any = store(), quiet = 250, meters = true): { live: boolean; stop: () => void } {
  const g = gather(changed, quiet), offs: (() => void)[] = [];
  const h = call0(v, 'RegisterForVoiceChatActiveStateChange', g.told);
  if (h) offs.push(() => release(h));
  let streamOffs: (() => void)[] = [];
  const follow = () => {
    if (!meters) return;
    streamOffs.forEach((f) => { try { f(); } catch { /* gone */ } });
    streamOffs = [];
    const list = get(v, 'audio_streams') ?? get(v, 'm_rgAudioStreams');
    const off = observe(list, () => { follow(); g.told(); });
    if (off) streamOffs.push(off);
    try {
      for (const s of list && typeof list.length === 'number' ? Array.from(list as ArrayLike<any>) : []) {
        const m = observe(get(s, 'volume_meter'), g.told);
        if (m) streamOffs.push(m);
      }
    } catch { /* no meter */ }
  };
  const self = observe(v, (c: any) => { if (c?.name === 'm_rgAudioStreams') follow(); g.told(); });
  if (self) { offs.push(self); follow(); }
  for (const o of [get(v, 'm_VoiceCallState'), get(v, 'm_mapOneOnOneCallsWaitingJoinOrAccept'), get(v, 'm_mapPerUserOutputGain')]) {
    const off = observe(o, g.told);
    if (off) offs.push(off);
  }
  return { live: offs.length > 0, stop: () => { g.stop(); streamOffs.forEach((f) => { try { f(); } catch { /* gone */ } }); streamOffs = []; offs.forEach((f) => { try { f(); } catch { /* gone */ } }); } };
}

// The volume slider, as Steam's own (`ConvertGainValueToSliderValue` / `ConvertSliderToGainValue`, l. 45635 and 45638):
// 0 to 100, the middle (50) being the friend's normal volume, 100 twice as loud.
export const toSlider = (gain: number) => Math.round(gain <= 1 ? 50 * gain : 50 + ((gain - 1) / (MAX_GAIN - 1)) * 50);
export const toGain = (slider: number) => { const v = Math.max(0, Math.min(100, slider)); return v <= 50 ? v / 50 : 1 + ((v - 50) / 50) * (MAX_GAIN - 1); };

// « 4:05 », « 1:02:09 »: how long the call has lasted.
export function length(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`;
}
