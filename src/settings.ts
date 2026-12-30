// What NovaHome's Settings page (route /novahome/settings) reads and changes: my status, voice chat, the
// notifications of friends and chat. Only what Steam's own settings pages call, read in Steam's interface code as
// archived publicly (SteamDatabase/SteamTracking, ClientExtracted/steamui/ui.js, December 2026):
//
// My status — `g_FriendsUIApp.GetCurrentUserStatusInterface()` (l. 48613), the object Steam's own status menu uses
// (`Aln`, l. 215536: Online, Away, Invisible, Signed out; `SetDesiredPersonaState`, l. 192619, calls exactly these):
// - `GetPersonaState()` (l. 48318), `SetUserOnline()` / `SetUserAway()` / `SetUserInvisible()` / `SetUserOffline()`
// (l. 48323-48329: SetUserPersonaState 1, 3, 7; offline signs out of friends, then 0);
// - Do not disturb: `GetUserDoNotDisturb()` / `SetUserDoNotDisturb(on)` (l. 48330-48331; Steam's toggle `jln`,
// l. 215586).
//
// Voice chat — `g_FriendsUIApp.GetVoiceInterface()` (l. 48616; the methods listed l. 48333-48402, each one calling
// VoiceStore's of the same name), as Steam's Settings › Voice page does (`AOr`, l. 303334: `NR.GetVoiceInterface()`):
// - devices: `navigator.mediaDevices.enumerateDevices()` (`bOr`, l. 303093), `GetSelectedMic` / `SetSelectedMic`,
// `GetSelectedOutputDevice` / `SetSelectedOutput` (`vOr` l. 303070, `yOr` l. 303082; VoiceStore l. 45395-45420);
// - volumes: `GetVoiceInputGain` / `SetVoiceInputGain`, `GetVoiceOutputGain` / `SetVoiceOutputGain` (`SOr` l. 303137,
// `COr` l. 303149; VoiceStore l. 45556-45610), on Steam's slider (`xOr`, l. 303122: `GetMaxInputOutputGain()` = 4,
// l. 48369 and 44860; `ConvertGainValueToSliderValue`, l. 45635);
// - transmission: open microphone, push to talk, push to mute (`wOr`, l. 303161): `SteamClient.WebChat.SetPushToTalkEnabled`
// / `SetPushToMuteEnabled` and the interface's own setters, read with `GetPushToTalkEnabled` / `GetPushToMuteEnabled`
// (`DOr`, l. 303237); the key with `GetPushToTalkHotKeyDisplayString` (`TOr`, l. 303190);
// - the sounds of push to talk: `Get/SetPushToTalkOrMuteSoundsEnabled` (`EOr`, l. 303227);
// - the transmission threshold: `Get/SetUseNoiseGateLevel` (`OOr`, l. 303250: off, medium, high; low shown as off);
// - echo cancellation, noise suppression, automatic gain: `Get/SetUseEchoCancellation`, `Get/SetUseNoiseCancellation`,
// `Get/SetUseAutoGainControl` (`kOr`, l. 303282; VoiceStore l. 45421-45447).
//
// Notifications — `g_FriendsUIApp.SettingsStore` (l. 48463): `FriendsSettings` (l. 32591, its keys and defaults l. 2346) and
// `BUpdateFriendsSettings(settings)` (l. 32594: `SteamClient.FriendSettings.SetFriendSettings`, l. 32862), as Steam's
// friends window saves them (l. 62617) and as `SetUserDoNotDisturb` does (l. 17956). The four of Steam's Settings ›
// Notifications › Friends (`$zr`, l. 316157): a friend starts a game, comes online, a message, a group chat.
// What Steam does not expose here opens Steam's own pages: Settings › Notifications, Friends & Chat, Voice
// (`Z.Settings.Notifications/Friends/Voice`, l. 156401, 156413, 156426, under `/settings`, l. 156327).
//
// Anything missing: its setting is not shown. Nothing is read at intervals, nothing is listened to: read when the page
// opens and after each change the person makes. Nothing here imports Steam or Decky: this file also runs as it is under Node.

const get = (o: any, k: string): any => { try { return o?.[k]; } catch { return undefined; } };
const fn = (o: any, k: string) => typeof get(o, k) === 'function';
const call0 = (o: any, k: string, ...a: any[]): any => { try { return fn(o, k) ? o[k](...a) : undefined; } catch { return undefined; } };
const bool = (v: any): boolean | null => (typeof v === 'boolean' ? v : null);

export const ROUTE = '/novahome/settings';
export const STEAM_PAGES = { notifications: '/settings/notifications', friends: '/settings/friends', voice: '/settings/voice' } as const;

const app = (scope: any) => get(scope, 'g_FriendsUIApp');

// ---- My status ---------------------------------------------------------------------------------------------------------
export type Persona = 1 | 3 | 7 | 0;
export const STATES: Persona[] = [1, 3, 7, 0];
const SETTER: Record<Persona, string> = { 1: 'SetUserOnline', 3: 'SetUserAway', 7: 'SetUserInvisible', 0: 'SetUserOffline' };

export const statusApi = (scope: any = globalThis): any => call0(app(scope), 'GetCurrentUserStatusInterface') ?? null;
export function statusCan(s: any = statusApi()) {
  return { states: fn(s, 'GetPersonaState') ? STATES.filter((k) => fn(s, SETTER[k])) : [], dnd: fn(s, 'GetUserDoNotDisturb') && fn(s, 'SetUserDoNotDisturb') };
}
// The state as Steam's menu shows it; snooze (4) is a kind of away. Any other (busy, looking to play…): none selected.
export function myStatus(s: any = statusApi()): Persona | null {
  const n = Number(call0(s, 'GetPersonaState'));
  if (n === 4) return 3;
  return (STATES as number[]).includes(n) ? (n as Persona) : null;
}
export function setStatus(state: Persona, s: any = statusApi()): boolean {
  if (!STATES.includes(state) || !fn(s, SETTER[state])) return false;
  try { s[SETTER[state]](); return true; } catch { return false; }
}
export const dnd = (s: any = statusApi()): boolean | null => bool(call0(s, 'GetUserDoNotDisturb'));
export function setDnd(on: boolean, s: any = statusApi()): boolean {
  if (!fn(s, 'SetUserDoNotDisturb')) return false;
  try { s.SetUserDoNotDisturb(!!on); return true; } catch { return false; }
}

// ---- Voice chat --------------------------------------------------------------------------------------------------------
export const voiceApi = (scope: any = globalThis): any => {
  const a = app(scope);
  return call0(a, 'GetVoiceInterface') ?? get(a, 'VoiceStore') ?? get(get(a, 'ChatStore'), 'VoiceChat') ?? null;
};
const webChat = (scope: any) => get(get(scope, 'SteamClient'), 'WebChat');
const both = (v: any, k: string) => fn(v, 'Get' + k) && fn(v, 'Set' + k);

export type VoiceCan = { mic: boolean; output: boolean; inputGain: boolean; outputGain: boolean; transmission: boolean; key: boolean;
  pttSounds: boolean; gate: boolean; echo: boolean; noise: boolean; agc: boolean };
export function voiceCan(v: any = voiceApi(), scope: any = globalThis): VoiceCan {
  const w = webChat(scope);
  return {
    mic: fn(v, 'GetSelectedMic') && fn(v, 'SetSelectedMic'),
    output: fn(v, 'GetSelectedOutputDevice') && fn(v, 'SetSelectedOutput'),
    inputGain: both(v, 'VoiceInputGain'),
    outputGain: both(v, 'VoiceOutputGain'),
    transmission: both(v, 'PushToTalkEnabled') && both(v, 'PushToMuteEnabled') && fn(w, 'SetPushToTalkEnabled') && fn(w, 'SetPushToMuteEnabled'),
    key: fn(v, 'GetPushToTalkHotKeyDisplayString'),
    pttSounds: both(v, 'PushToTalkOrMuteSoundsEnabled'),
    gate: both(v, 'UseNoiseGateLevel'),
    echo: both(v, 'UseEchoCancellation'),
    noise: both(v, 'UseNoiseCancellation'),
    agc: both(v, 'UseAutoGainControl'),
  };
}

export const MAX_GAIN = 4;   // k_MaxInputOutputGainValue (l. 44860), when the interface does not say it
export type Transmission = 0 | 1 | 2;   // open microphone, push to talk, push to mute (`wOr`)
export type Gate = 0 | 2 | 3;           // off, medium (Steam recommends it), high (`OOr`)
export type VoiceNow = { mic: string; output: string; inputGain: number | null; outputGain: number | null; maxGain: number;
  transmission: Transmission | null; key: string; pttSounds: boolean | null; gate: Gate | null; echo: boolean | null; noise: boolean | null; agc: boolean | null };
const num = (v: any): number | null => { const n = Number(v); return v !== null && v !== undefined && v !== '' && Number.isFinite(n) ? n : null; };
const str = (v: any): string => (typeof v === 'string' ? v : '');

export function readVoice(v: any = voiceApi()): VoiceNow {
  const max = num(call0(v, 'GetMaxInputOutputGain'));
  const ptt = bool(call0(v, 'GetPushToTalkEnabled')), ptm = bool(call0(v, 'GetPushToMuteEnabled'));
  const gate = num(call0(v, 'GetUseNoiseGateLevel'));
  const key = str(call0(v, 'GetPushToTalkHotKeyDisplayString'));
  return {
    mic: str(call0(v, 'GetSelectedMic')) || 'default',
    output: str(call0(v, 'GetSelectedOutputDevice')) || 'default',
    inputGain: num(call0(v, 'GetVoiceInputGain')),
    outputGain: num(call0(v, 'GetVoiceOutputGain')),
    maxGain: max && max > 1 ? max : MAX_GAIN,
    transmission: ptt === null && ptm === null ? null : ptt ? 1 : ptm ? 2 : 0,
    key: key === 'None' ? '' : key,
    pttSounds: bool(call0(v, 'GetPushToTalkOrMuteSoundsEnabled')),
    // Steam shows « low » as « off » (`OOr`)
    gate: gate === null ? null : gate <= 1 ? 0 : gate >= 3 ? 3 : 2,
    echo: bool(call0(v, 'GetUseEchoCancellation')),
    noise: bool(call0(v, 'GetUseNoiseCancellation')),
    agc: bool(call0(v, 'GetUseAutoGainControl')),
  };
}

const set1 = (v: any, k: string, value: any): boolean => { if (!fn(v, k)) return false; try { v[k](value); return true; } catch { return false; } };
export const setMic = (id: string, v: any = voiceApi()) => typeof id === 'string' && !!id && set1(v, 'SetSelectedMic', id);
export const setOutput = (id: string, v: any = voiceApi()) => typeof id === 'string' && !!id && set1(v, 'SetSelectedOutput', id);
const gain = (g: number, max: number) => Math.max(0, Math.min(max, g));
export const setInputGain = (g: number, v: any = voiceApi(), max = readVoice(v).maxGain) => Number.isFinite(g) && set1(v, 'SetVoiceInputGain', gain(g, max));
export const setOutputGain = (g: number, v: any = voiceApi(), max = readVoice(v).maxGain) => Number.isFinite(g) && set1(v, 'SetVoiceOutputGain', gain(g, max));
export const setGate = (level: Gate, v: any = voiceApi()) => [0, 2, 3].includes(level) && set1(v, 'SetUseNoiseGateLevel', level);
export const setEcho = (on: boolean, v: any = voiceApi()) => set1(v, 'SetUseEchoCancellation', !!on);
export const setNoise = (on: boolean, v: any = voiceApi()) => set1(v, 'SetUseNoiseCancellation', !!on);
export const setAgc = (on: boolean, v: any = voiceApi()) => set1(v, 'SetUseAutoGainControl', !!on);
export const setPttSounds = (on: boolean, v: any = voiceApi()) => set1(v, 'SetPushToTalkOrMuteSoundsEnabled', !!on);
// As Steam's own choice (`wOr`): Steam's client first, then the voice store.
export function setTransmission(t: Transmission, v: any = voiceApi(), scope: any = globalThis): boolean {
  const w = webChat(scope);
  if (![0, 1, 2].includes(t) || !voiceCan(v, scope).transmission) return false;
  try {
    if (t === 2) { w.SetPushToMuteEnabled(true); v.SetPushToMuteEnabled(true); }
    else { w.SetPushToTalkEnabled(t === 1); v.SetPushToTalkEnabled(t === 1); }
    return true;
  } catch { return false; }
}

// Steam's slider of 0 to 100 for a gain of 0 to `max`, the middle (50) being the normal level (l. 45635 and 45638).
export const toSlider = (g: number, max = MAX_GAIN) => Math.round(g <= 1 ? 50 * Math.max(0, g) : 50 + ((Math.min(g, max) - 1) / (max - 1)) * 50);
export const toGain = (slider: number, max = MAX_GAIN) => { const s = Math.max(0, Math.min(100, slider)); return s <= 50 ? s / 50 : 1 + ((s - 50) / 50) * (max - 1); };

// The sound devices, as Steam's Voice page lists them (`bOr`): « default » first, then each one but « default ».
// `communications` is Windows' default for calls: told by `common: true`, named by the page.
export type Device = { id: string; label: string; common?: boolean };
export type Devices = { inputs: Device[]; outputs: Device[] } | null;
export async function devices(nav: any = (globalThis as any).navigator, ms = 2000): Promise<Devices> {
  const md = get(nav, 'mediaDevices');
  if (!fn(md, 'enumerateDevices')) return null;
  let timer: any;
  try {
    const list: any = await Promise.race([Promise.resolve().then(() => md.enumerateDevices()), new Promise((done) => { timer = setTimeout(() => done(undefined), ms); })]);
    if (!list || typeof list.length !== 'number') return null;
    const of = (kind: string): Device[] => Array.from(list as ArrayLike<any>)
      .filter((d) => get(d, 'kind') === kind && typeof get(d, 'deviceId') === 'string' && d.deviceId && d.deviceId !== 'default')
      .map((d) => (d.deviceId === 'communications' ? { id: d.deviceId, label: '', common: true } : { id: d.deviceId, label: str(d.label) }));
    return { inputs: of('audioinput'), outputs: of('audiooutput') };
  } catch { return null; } finally { clearTimeout(timer); }
}

// ---- Notifications of friends and chat ---------------------------------------------------------------------------------
export type Notify = 'ingame' | 'online' | 'message' | 'room';
export const NOTIFY: { id: Notify; show: string; sound: string }[] = [
  { id: 'ingame', show: 'bNotifications_ShowIngame', sound: 'bSounds_PlayIngame' },
  { id: 'online', show: 'bNotifications_ShowOnline', sound: 'bSounds_PlayOnline' },
  { id: 'message', show: 'bNotifications_ShowMessage', sound: 'bSounds_PlayMessage' },
  { id: 'room', show: 'bNotifications_ShowChatRoomNotification', sound: 'bSounds_PlayChatRoomNotification' },
];
const KEYS = new Set(NOTIFY.flatMap((n) => [n.show, n.sound]));

export const settingsStore = (scope: any = globalThis): any => get(app(scope), 'SettingsStore');
// The notification settings Steam has (only those that are booleans), or null when they cannot be read or changed.
export function readNotify(st: any = settingsStore()): Record<string, boolean> | null {
  const cur = get(st, 'FriendsSettings');
  if (!cur || typeof cur !== 'object' || !fn(st, 'BUpdateFriendsSettings')) return null;
  const out: Record<string, boolean> = {};
  for (const k of KEYS) { const v = get(cur, k); if (typeof v === 'boolean') out[k] = v; }
  return Object.keys(out).length ? out : null;
}
// One of these settings changed, the others kept as Steam has them.
export function setNotify(key: string, on: boolean, st: any = settingsStore()): boolean {
  if (!KEYS.has(key)) return false;
  const cur = get(st, 'FriendsSettings');
  if (!cur || typeof cur !== 'object' || typeof get(cur, key) !== 'boolean' || !fn(st, 'BUpdateFriendsSettings')) return false;
  try { return st.BUpdateFriendsSettings({ ...cur, [key]: !!on }) !== false; } catch { return false; }
}
