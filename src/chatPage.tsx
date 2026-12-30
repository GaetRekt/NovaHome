// NovaHome's chat page (route /novahome/chat/<SteamID64>): a friend's chat, full screen, in NovaHome's look.
// On the left, the recent chats (Steam's own list, the most recent first, the unread ones counted); on the right, the
// person (avatar, name, presence), the actions of their card (join, invite, Remote Play Together, DeckLink) and voice
// chat, the messages in bubbles (mine on the right in mint, theirs on the left), a few quick answers, and the field
// « Write a message… » at the bottom: A on it opens Steam's keyboard, Enter or « Send » sends.
// During a call, a bar on top: who, how long, who speaks, my microphone, the friend's volume, hang up.
// B goes back to the Friends page, on the person's card.
// Steam's stores (chat.ts, voice.ts): the chat read and marked read when it opens, then followed only while the page is
// shown and no game runs (Steam's own notifications, no reading at intervals); over a game, read again when the focus
// moves on the page. A call keeps its bar alive during a game, and only it. Steam's chat store missing: the page says so
// and opens Steam's own chat.
// Messages, names, avatars: in memory for the page only — never written, logged or kept.
// With the controller: the right side is a
// column of its own (it was a plain block, so Steam saw the person's top, the messages, the quick answers and the field
// as neighbours of the recent chats in one row, and ▼ did nothing). Now:
// - ▼ / ▲ go from the person's top to the messages, the quick answers, the field; the messages are entered on the
// latest one (`NavEntryPositionPreferences.LAST`), so that a long chat is crossed in one press;
// - Y, from anywhere on the page, puts the focus on the field (« Write », in Steam's bottom bar);
// - A on a recent chat opens it and puts the focus on its field; ◀ from the field goes back to the recent chats (on the
// chat shown, `PREFERRED_CHILD`), ▶ from there comes back to the field; ▶ from the field reaches « Send »;
// - « Join » first and filled in mint in the person's top when their game can be joined; « Settings » (settingsPage.tsx)
// at the end of it.
import { fontOf } from './layout';
import { RefObject, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Focusable, NavEntryPositionPreferences, Navigation, TextField, useParams, GamepadButton } from '@decky/ui';
import { FaCheck, FaChevronUp, FaCog, FaCommentDots, FaGamepad, FaLock, FaMicrophone, FaMicrophoneSlash, FaPaperPlane, FaPhone, FaPhoneSlash, FaTimes, FaUserFriends, FaVideo, FaVideoSlash } from 'react-icons/fa';
import * as mx from './matrix/load';
import type { CallView, Message as MxMessage } from './matrix/engine';
import * as chat from './chat';
import * as voice from './voice';
import * as roster from './roster';
import { Person } from './roster';
import * as decklink from './decklink';
import { french, locale, tr } from './i18n';
import { useTopBar } from './topbar';
import { ACCENT, Avatar, Chip, DIM, INK, TEXT, failed, label, openSettings, presence, returnOnCard, run, steamChat, tell, useGame, useMyGame, useRoster, useScale } from './friendsPage';
import { focusOn } from './focus';
import { goBack } from './back';
import { usePlaceLook } from './consoleLook';
import { PLACE } from './accent';
import { CX_CSS, CX_ON_MARK, CxButton, CxSlider, cx, cxMix } from './ui/console';
import { chatCss, recentLook } from './chatLook';

const ON_ACCENT = cx.onAccent, SURFACE = cx.surface, LINE = cx.line;   // The charter's tokens
const WARN = cx.warn;

// The person asked for: the route's SteamID64, else the one the Friends page asked for.
function useRouteId(): string {
  let p: any = {};
  try { p = typeof useParams === 'function' ? (useParams as any)() : {}; } catch { p = {}; }
  const sid = String(p?.steamid || '');
  return /^7656119\d{10}$/.test(sid) ? sid : chat.wantedId();
}

// Steam's window shown (not hidden behind another one).
function useShown(root: RefObject<HTMLDivElement>): boolean {
  const [shown, setShown] = useState(true);
  useEffect(() => {
    const doc = root.current?.ownerDocument;
    const look = () => setShown(doc?.visibilityState !== 'hidden');
    look();
    doc?.addEventListener('visibilitychange', look);
    return () => doc?.removeEventListener('visibilitychange', look);
  }, []);
  return shown;
}

// Read again when the focus moves on the page: what stands for Steam's notifications while a game runs.
function onLook(root: RefObject<HTMLDivElement>, again: () => void): (() => void) | undefined {
  const el = root.current;
  if (!el) return undefined;
  el.addEventListener('focusin', again);
  return () => el.removeEventListener('focusin', again);
}

// The chat with `partner`: opened, loaded and marked read when it opens; followed while `live`.
function useChat(partner: number, live: boolean, gaming: boolean, root: RefObject<HTMLDivElement>) {
  // opened at once (not after the first drawing): the page never flashes « not available » while it opens
  const c = useMemo(() => (partner ? chat.open(partner) : null), [partner]);
  const [tick, setTick] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [following, setFollowing] = useState(true);
  useEffect(() => {
    setLoaded(false);
    const o = c;
    if (!o) return;
    let alive = true;
    chat.markRead(o);
    void chat.load(o).then(() => { if (alive) { setLoaded(true); setTick((t) => t + 1); chat.markRead(o); } });
    return () => { alive = false; chat.leave(o); };
  }, [c]);
  useEffect(() => {
    if (!c) return;
    const again = () => { setTick((t) => t + 1); chat.markRead(c); };
    if (!live) return gaming ? onLook(root, again) : undefined;
    again();
    const w = chat.watch(c, again);
    setFollowing(w.live);
    return w.stop;
  }, [c, live]);
  const msgs = useMemo(() => (c ? chat.messages(c, partner, french) : []), [c, tick]);
  return { c, msgs, tick, loaded, following, typing: !!c && chat.typing(c), more: !!c && chat.more(c), refresh: () => setTick((t) => t + 1) };
}

// A Matrix conversation (matrix/load.ts): its messages as the chat's bubbles, read again when the engine says
// something changed; marked read when shown; its messages not toasted while it is on screen.
const mxText = (m: MxMessage): string => m.kind === 'locked' ? tr('Message chiffré : la clé de cette session manque (Accueil et amis › Matrix).', 'Encrypted message: this session’s key is missing (Home and friends › Matrix).')
  : m.kind === 'call' ? (m.text === 'video' ? tr('Appel vidéo', 'Video call') : tr('Appel vocal', 'Voice call'))
    : m.kind === 'media' ? tr(`Pièce jointe : ${m.text}`, `Attachment: ${m.text}`) : m.text;
function useMatrixChat(roomId: string, shown: boolean) {
  const m = mx.useMatrix();
  const e = mx.engineNow();
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (!roomId || !e) return;
    mx.viewing(roomId);
    setLoaded(true);
    return () => mx.viewing('');
  }, [roomId, e]);
  const msgs: chat.Msg[] = useMemo(() => (roomId && e ? e.messages(roomId).map((x) => ({ key: x.id || String(x.ts), mine: x.mine, text: mxText(x), time: x.ts, pending: false, failed: false, ref: null })) : []), [roomId, e, m.people]);
  useEffect(() => { if (roomId && e && shown) void e.read(roomId); }, [roomId, e, shown, msgs.length]);
  return { msgs, loaded, more: !!roomId && !!e, ready: !!e, send: (s: string) => { if (!e || !roomId) return false; void e.send(roomId, s).catch(() => tell(tr('Le message n’est pas parti.', 'The message was not sent.'))); return true; },
    older: () => (e && roomId ? e.older(roomId) : Promise.resolve()) };
}

// The recent chats, followed while `live`.
function useRecent(live: boolean, gaming: boolean, root: RefObject<HTMLDivElement>, bump: number) {
  const [r, setR] = useState(() => chat.recent());
  useEffect(() => { setR(chat.recent()); }, [bump]);
  useEffect(() => {
    const again = () => setR(chat.recent());
    if (!live) return gaming ? onLook(root, again) : undefined;
    again();
    return chat.watchRecent(again);
  }, [live]);
  return r;
}

// Voice: read again each time Steam's voice store changes, while `on`.
function useVoice(on: boolean): number {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    setTick((t) => t + 1);
    if (!on) return;
    const w = voice.watch(() => setTick((t) => t + 1));
    return w.stop;
  }, [on]);
  return tick;
}
// Microphones: asked when the page opens, then each time Steam says a sound device came or went (while `on`).
function useMics(on: boolean): voice.Mics {
  const [m, setM] = useState<voice.Mics>('unknown');
  useEffect(() => {
    if (!on) return;
    let alive = true;
    const ask = () => { void voice.mics().then((r) => { if (alive) setM(r); }); };
    ask();
    const off = voice.watchMics(ask);
    return () => { alive = false; off(); };
  }, [on]);
  return m;
}
// The clock of a call's length: one second at a time, only while a call is connected and the page is shown.
function useNow(on: boolean): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!on) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [on]);
  return now;
}

const timeOf = (ms: number) => { try { return new Date(ms).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }); } catch { return ''; } };
const dayOf = (ms: number) => {
  try {
    const d = new Date(ms), today = new Date();
    if (d.toDateString() === today.toDateString()) return tr('Aujourd’hui', 'Today');
    const y = new Date(today); y.setDate(today.getDate() - 1);
    if (d.toDateString() === y.toDateString()) return tr('Hier', 'Yesterday');
    const s = d.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });
    return s.charAt(0).toUpperCase() + s.slice(1);
  } catch { return ''; }
};
const NO_MIC = () => tr('Aucun micro : la voix de l’ami s’entend, la vôtre ne part pas.', 'No microphone: you will hear without being heard.');
const DENIED_MIC = () => tr('Steam n’a pas accès au micro : la voix de l’ami s’entend, la vôtre ne part pas.', 'Steam cannot use the microphone: you will hear without being heard.');

const scrollIn = (e: any) => { try { e.currentTarget?.scrollIntoView?.({ block: 'nearest' }); } catch { /* left as it is */ } };

// One message.
function Bubble({ m, k, showTime, onRetry }: { m: chat.Msg; k: number; showTime: boolean; onRetry: () => void }) {
  const note = m.failed ? tr('Non envoyé', 'Not sent') : m.pending ? tr('Envoi…', 'Sending…') : showTime ? timeOf(m.time) : '';
  return (
    <Focusable className="nc-msg" focusClassName="cx-focus" noFocusRing onFocus={scrollIn}
      onActivate={m.failed ? onRetry : undefined} onOKActionDescription={m.failed ? tr('Réessayer', 'Try again') : ''}
      style={{ alignSelf: m.mine ? 'flex-end' : 'flex-start', maxWidth: '72%', display: 'flex', flexDirection: 'column', alignItems: m.mine ? 'flex-end' : 'flex-start', gap: 4,
        borderRadius: 18, padding: 2 }}>
      <span style={{ padding: `${Math.round(10 * k)}px ${Math.round(16 * k)}px`, borderRadius: 18, borderBottomRightRadius: m.mine ? 6 : 18, borderBottomLeftRadius: m.mine ? 18 : 6,
        fontSize: fontOf(18, k, 16), lineHeight: 1.4, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere',
        background: m.mine ? ACCENT : SURFACE, color: m.mine ? ON_ACCENT : TEXT, border: m.mine ? 'none' : `1px solid ${LINE}`, opacity: m.pending ? 0.7 : 1 }}>{m.text}</span>
      {note && <span style={{ fontSize: fontOf(16, 1), color: m.failed ? WARN : DIM, padding: '0 6px' }}>{note}</span>}
    </Focusable>
  );
}

// A quiet button for a quick answer.
function Quick({ text, onSend }: { text: string; onSend: () => void }) {
  return (
    <Focusable className="nc-quick" focusClassName="cx-focus" noFocusRing onActivate={onSend} onOKActionDescription={tr('Envoyer', 'Send')}
      style={{ height: 40, padding: '0 18px', display: 'flex', alignItems: 'center', borderRadius: 999, whiteSpace: 'nowrap', fontSize: fontOf(16, 1), fontWeight: 700, color: TEXT,
        background: SURFACE, border: `1px solid ${LINE}`, boxSizing: 'border-box' }}>{text}</Focusable>
  );
}

// One line of the recent chats.
function Recent({ p, unread, current, start, onOpen, k }: { p: Person; unread: number; current: boolean; start: boolean; onOpen: () => void; k: number }) {
  return (
    <Focusable className="nc-recent" focusClassName="cx-focus" noFocusRing autoFocus={start} preferredFocus={current} onActivate={onOpen} onOKActionDescription={tr('Ouvrir', 'Open')} onFocus={scrollIn}
      style={{ display: 'flex', alignItems: 'center', gap: 12, padding: `${Math.round(10 * k)}px ${Math.round(14 * k)}px`, borderRadius: cx.radius, minWidth: 0,
        ...recentLook(current, { surfaceFocus: cx.surfaceFocus, accent: ACCENT }, CX_ON_MARK) }}>
      <Avatar p={p} d={Math.max(36, Math.round(44 * k))} />
      <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: '1 1 auto', gap: 2 }}>
        <span style={{ color: TEXT, fontSize: fontOf(17, k, 16), fontWeight: unread ? 800 : 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</span>
        <span style={{ color: p.status === 'ingame' ? cx.place : DIM, fontSize: fontOf(16, 1), whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{presence(p)}</span>
      </span>
      {unread > 0 && <span style={{ minWidth: 24, height: 24, padding: '0 7px', borderRadius: 999, background: ACCENT, color: ON_ACCENT, fontSize: fontOf(16, 1), fontWeight: 800,
        display: 'grid', placeItems: 'center', boxSizing: 'border-box', flex: '0 0 auto' }}>{unread > 99 ? '99+' : unread}</span>}
    </Focusable>
  );
}

// The bar of a call in progress (with this person or another one).
function CallBar({ c, who, here, now, mics, can, onOpen, k }: { c: voice.Call; who?: Person; here: boolean; now: number; mics: voice.Mics; can: voice.Can; onOpen: () => void; k: number }) {
  const [gain, setGain] = useState(c.gain ?? 1);
  useEffect(() => { if (c.gain !== null) setGain(c.gain); }, [c.gain]);
  const name = who?.name || tr('Un ami', 'A friend');
  const status = c.state === 'calling' ? tr('Appel…', 'Calling…') : c.connecting ? tr('Connexion…', 'Connecting…') : voice.length(now - c.since);
  const noMic = c.noMic || mics === 'no', denied = !noMic && c.deniedMic;
  return (
    // the call's line (who, its state, its buttons: ◀ ▶ between them), then the call's volume on a line of its own under it — the
    // kit's slider takes ◀ ▶ for itself (charter § 5, 4.1: never Steam's blue-grey SliderField on a full-screen page), so it
    // never stands among the buttons: ▼ from them, ▲ back
    <Focusable className="nc-call" flow-children="column" style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: `${Math.round(12 * k)}px ${Math.round(18 * k)}px`,
      borderRadius: cx.radius, background: `color-mix(in srgb, ${cx.place} 16%, ${INK})`, border: `1px solid color-mix(in srgb, ${cx.place} 45%, transparent)` }}>
    <Focusable className="nc-call-row" flow-children="row" style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
      <span style={{ position: 'relative', borderRadius: 999, boxShadow: c.themTalking ? `0 0 0 3px ${cx.place}` : 'none', transition: 'box-shadow .18s ease' }}>
        {who ? <Avatar p={who} d={44} /> : <span style={{ width: 44, height: 44, borderRadius: 999, display: 'grid', placeItems: 'center', background: SURFACE, color: TEXT }}><FaPhone /></span>}
      </span>
      <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0, marginRight: 'auto', gap: 2 }}>
        <span style={{ color: TEXT, fontSize: fontOf(17, 1), fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{tr(`Appel avec ${name}`, `Call with ${name}`)}</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', color: DIM, fontSize: fontOf(16, 1) }}>
          <span style={{ fontVariantNumeric: 'tabular-nums' }}>{status}</span>
          {c.themTalking && <Chip tone={cx.place}>{tr(`${name} parle`, `${name} is speaking`)}</Chip>}
          {c.meTalking && <Chip tone={cx.place}>{tr('Micro ouvert', 'Microphone open')}</Chip>}
          {c.muted && !noMic && <Chip tone={WARN}>{tr('Micro coupé', 'Microphone off')}</Chip>}
        </span>
        {(noMic || denied) && <span style={{ color: WARN, fontSize: fontOf(16, 1) }}>{noMic ? NO_MIC() : DENIED_MIC()}</span>}
      </span>
      {!here && <CxButton icon={<FaCommentDots />} legend={{ ok: tr('Ouvrir', 'Open') }} onClick={onOpen}>{tr('Ouvrir la discussion', 'Open the chat')}</CxButton>}
      {can.mute && !noMic && <CxButton icon={c.muted ? <FaMicrophoneSlash /> : <FaMicrophone />} legend={{ ok: c.muted ? tr('Réactiver', 'Unmute') : tr('Couper', 'Mute') }} onClick={() => { if (!voice.setMuted(!c.muted)) failed(); }}>{c.muted ? tr('Réactiver mon micro', 'Unmute me') : tr('Couper mon micro', 'Mute me')}</CxButton>}
      {can.hangUp && <CxButton kind="danger" icon={<FaPhoneSlash />} legend={{ ok: tr('Raccrocher', 'Hang up') }} onClick={() => { if (!voice.hangUp(c.partner)) failed(); }}>{tr('Raccrocher', 'Hang up')}</CxButton>}
    </Focusable>
      {can.volume && c.state === 'active' && <CxSlider className="nc-volume" label={tr('Volume de l’appel', 'Call volume')} value={voice.toSlider(gain)} min={0} max={100} step={5}
        format={(n) => (french ? `${Math.round(voice.toGain(n) * 100)}\u202f%` : `${Math.round(voice.toGain(n) * 100)}%`)}
        onChange={(n: number) => { const g = voice.toGain(n); setGain(g); voice.setGain(c.partner, g); }} />}
    </Focusable>
  );
}

// A Matrix call — who, its state, the video when there is one (theirs large, mine small), my microphone and
// camera, hang up; ringing: answer (voice or video) or decline.
function MatrixCallBar({ c, who, here, onOpen, k }: { c: CallView; who?: Person; here: boolean; onOpen: () => void; k: number }) {
  const e = mx.engineNow();
  const remote = useRef<HTMLVideoElement>(null), local = useRef<HTMLVideoElement>(null), sound = useRef<HTMLAudioElement>(null);
  useEffect(() => { if (remote.current) remote.current.srcObject = c.remote || null; if (sound.current) sound.current.srcObject = c.remote || null; if (local.current) local.current.srcObject = c.local || null; }, [c.remote, c.local]);
  const name = who?.name || c.peer || tr('Un ami', 'A friend');
  const ringing = c.state === 'ringing' && c.incoming;
  const status = ringing ? tr('vous appelle…', 'is calling you…') : c.state === 'ringing' || c.state === 'invite_sent' || c.state === 'create_offer' ? tr('Appel…', 'Calling…')
    : c.state === 'connected' ? tr('En appel', 'In a call') : c.state === 'ended' ? tr('Appel terminé', 'Call ended') : tr('Connexion…', 'Connecting…');
  const video = c.video && !!c.remote && c.state === 'connected';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {video && <div style={{ position: 'relative', borderRadius: cx.radius, overflow: 'hidden', background: cx.shade, aspectRatio: '16 / 9', maxHeight: Math.round(420 * k) }}>
        <video ref={remote} autoPlay playsInline style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
        {c.local && !c.cameraOff && <video ref={local} autoPlay playsInline muted style={{ position: 'absolute', right: 12, bottom: 12, width: '22%', borderRadius: 10, boxShadow: `0 6px 20px ${cxMix(cx.shade, 50)}` }} />}
      </div>}
      {!video && <audio ref={sound} autoPlay />}
      <Focusable className="nc-call" flow-children="row" style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', padding: `${Math.round(12 * k)}px ${Math.round(18 * k)}px`,
        borderRadius: cx.radius, background: `color-mix(in srgb, ${cx.place} 16%, ${INK})`, border: `1px solid color-mix(in srgb, ${cx.place} 45%, transparent)` }}>
        {who ? <Avatar p={who} d={44} /> : <span style={{ width: 44, height: 44, borderRadius: 999, display: 'grid', placeItems: 'center', background: SURFACE, color: TEXT }}><FaPhone /></span>}
        <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0, marginRight: 'auto', gap: 2 }}>
          <span style={{ color: TEXT, fontSize: fontOf(17, 1), fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ringing ? name : tr(`Appel avec ${name}`, `Call with ${name}`)}</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', color: DIM, fontSize: fontOf(16, 1) }}>
            <span>{status}</span><Chip tone={DIM}>Matrix</Chip>
            {c.muted && <Chip tone={WARN}>{tr('Micro coupé', 'Microphone off')}</Chip>}
          </span>
        </span>
        {!here && <CxButton icon={<FaCommentDots />} legend={{ ok: tr('Ouvrir', 'Open') }} onClick={onOpen}>{tr('Ouvrir la discussion', 'Open the chat')}</CxButton>}
        {ringing && <>
          <CxButton kind="main" autoFocus icon={<FaPhone />} legend={{ ok: tr('Répondre', 'Answer') }} onClick={() => void e?.answer(false).catch(failed)}>{tr('Répondre', 'Answer')}</CxButton>
          {c.video && <CxButton kind="plain" icon={<FaVideo />} legend={{ ok: tr('Répondre', 'Answer') }} onClick={() => void e?.answer(true).catch(failed)}>{tr('Répondre en vidéo', 'Answer with video')}</CxButton>}
          <CxButton kind="danger" icon={<FaPhoneSlash />} legend={{ ok: tr('Refuser', 'Decline') }} onClick={() => mx.hangup()}>{tr('Refuser', 'Decline')}</CxButton>
        </>}
        {!ringing && c.state !== 'ended' && <>
          <CxButton icon={c.muted ? <FaMicrophoneSlash /> : <FaMicrophone />} legend={{ ok: c.muted ? tr('Réactiver', 'Unmute') : tr('Couper', 'Mute') }} onClick={() => e?.mute(!c.muted)}>{c.muted ? tr('Réactiver mon micro', 'Unmute me') : tr('Couper mon micro', 'Mute me')}</CxButton>
          {c.video && <CxButton icon={c.cameraOff ? <FaVideoSlash /> : <FaVideo />} legend={{ ok: c.cameraOff ? tr('Activer', 'Turn on') : tr('Couper', 'Turn off') }} onClick={() => e?.camera(!c.cameraOff)}>{c.cameraOff ? tr('Activer ma caméra', 'Turn my camera on') : tr('Couper ma caméra', 'Turn my camera off')}</CxButton>}
          <CxButton kind="danger" icon={<FaPhoneSlash />} legend={{ ok: tr('Raccrocher', 'Hang up') }} onClick={() => mx.hangup()}>{tr('Raccrocher', 'Hang up')}</CxButton>
        </>}
      </Focusable>
    </div>
  );
}

// The charter's rules first (CX_CSS ends with the rings, which add the open conversation's edge), then the page's
const CSS = `${CX_CSS}${chatCss(cx)}`;

// ▲ from the field went to the chats on the left instead of the quick answers — Steam's own guess across
// the two columns. The right column moves itself: ▲/▼ go to the next part that can take the focus (the newest message
// for the history, the first control elsewhere); at its ends Steam takes over again.
function sideMove(e: any): boolean {
  const b = e?.detail?.button;
  const step = b === GamepadButton.DIR_UP ? -1 : b === GamepadButton.DIR_DOWN ? 1 : 0;
  if (!step) return false;
  const row = e?.currentTarget as HTMLElement | null, side = row?.closest('.nc-side');
  if (!row || !side) return false;
  const parts = [...side.children] as HTMLElement[];
  const target = (p: HTMLElement): HTMLElement | null => p.classList.contains('nc-scroll')
    ? ([...p.querySelectorAll('.nc-msg')].pop() as HTMLElement | undefined) || (p.querySelector('.nc-quick') as HTMLElement | null)
    : (p.querySelector('.nc-input input') as HTMLElement | null) || (p.querySelector('.Focusable') as HTMLElement | null);
  for (let i = parts.indexOf(row) + step; i >= 0 && i < parts.length; i += step) {
    const t = target(parts[i]);
    if (t && focusOn(t)) return true;
  }
  return false;
}

export function ChatPage() {
  const root = useRef<HTMLDivElement>(null), list = useRef<HTMLDivElement>(null);
  const accent = usePlaceLook(PLACE.chat);   // the look of Friends and Chats (accent.ts)
  const k = useScale(root);
  const bar = useTopBar(root);
  const gaming = useGame();
  const shown = useShown(root);
  const live = shown && !gaming;
  const v = useRoster(root, gaming);
  const mine = useMyGame(v.me);
  const routeId = useRouteId();
  const [sel, setSel] = useState(() => chat.accountOf(routeId));
  // A Matrix conversation instead (its room); a Steam friend asked for clears it
  const [room, setRoom] = useState(() => (routeId ? '' : chat.wantedRoomId()));
  const pickSteam = (a: number) => { setRoom(''); setSel(a); };
  const pickRoom = (r: string) => { setRoom(r); chat.wantRoom(r); };
  // opened again on another person while it is shown (the home's call pill): that person
  useEffect(() => { const a = chat.accountOf(routeId); if (a) pickSteam(a); }, [routeId]);
  useEffect(() => mx.onOpenChat((r) => { pickRoom(r); Navigation.Navigate(chat.ROUTE); }), []);
  const [bump, setBump] = useState(0);
  const recents = useRecent(live, gaming, root, bump);
  const storeOk = chat.can();
  const bySteam = useMemo(() => new Map(v.people.filter((p) => p.steam).map((p) => [p.steam!.accountid, p])), [v.people]);
  const mxs = mx.useMatrix();
  const byRoom = useMemo(() => new Map(v.people.filter((p) => p.matrix).map((p) => [p.matrix!.roomId, p])), [v.people]);
  const mperson = room ? byRoom.get(room) : undefined;
  const partner = room ? 0 : sel || recents?.find((r) => bySteam.has(r.accountid))?.accountid || 0;
  const person = room ? mperson : partner ? bySteam.get(partner) : undefined;
  const t = useChat(storeOk ? partner : 0, live, gaming, root);
  const mt = useMatrixChat(room, shown);
  const mcall = mxs.call;
  useEffect(() => { setBump((b) => b + 1); }, [t.tick]);

  // voice: followed while the page is shown and no game runs — or during a game while a call goes on
  const vs = voice.store(), vcan = voice.can(vs);
  const [calling, setCalling] = useState(() => voice.current(vs).state !== 'none');
  const vtick = useVoice(shown && (!gaming || calling));
  const cur = useMemo(() => voice.current(vs), [vtick]);
  useEffect(() => { setCalling(cur.state !== 'none'); }, [cur.state]);
  const here = useMemo(() => voice.call(partner, vs), [vtick, partner]);
  const barCall = cur.state === 'active' || cur.state === 'calling' ? (cur.partner === partner ? here : voice.call(cur.partner, vs)) : null;
  const now = useNow(shown && barCall?.state === 'active');
  const mics = useMics(shown && (!gaming || calling));
  const voiceAllowed = (() => { try { return typeof t.c?.BIsVoiceAllowed === 'function' ? t.c.BIsVoiceAllowed() !== false : !!person && person.status !== 'offline'; } catch { return false; } })();

  const x: roster.Ctx = { me: v.me, privateConnect: mine.privateConnect, remotePlay: mine.remotePlay, playing: gaming || v.me.app > 0, can: roster.can(globalThis, decklink.can()) };
  const actions = person ? roster.offers(person, x).filter((o) => o.id !== 'message') : [];
  // « Join » first and filled in mint: the action wanted most when the friend's game can be joined
  const join = actions.find((o) => o.id === 'join'), others = actions.filter((o) => o.id !== 'join');

  // the field
  const [text, setText] = useState('');
  const sendText = (s: string) => {
    if (room) return !!chat.clean(s) && mt.send(chat.clean(s));
    if (!t.c || !chat.clean(s)) return false;
    if (!chat.send(t.c, s)) { tell(tr('Le message n’est pas parti.', 'The message was not sent.')); return false; }
    t.refresh();
    return true;
  };
  const submit = () => { if (sendText(text)) setText(''); };
  // Y « Write »: the field takes the focus, from anywhere on the page; A on a recent chat does the same once
  // that chat is shown.
  const write = () => focusOn(root.current?.querySelector('.nc-input input') as HTMLElement | null);
  const canWrite = !!person && (room ? mt.ready && !person.matrix?.invited : !!t.c);
  // Opened from « Message », the field had the page's focus only (focusOnMount) — Steam still placed its
  // own on the chat at the left, so ▲ from the field went there. The field now takes Steam's focus too, as Y does.
  const toField = useRef(!!routeId);
  useEffect(() => {
    if (!toField.current || !canWrite) return;
    toField.current = false;
    const ids = [60, 400].map((ms) => setTimeout(write, ms));
    return () => ids.forEach(clearTimeout);
  }, [partner, room, canWrite]);

  // the messages start at the bottom, and stay there as new ones come, unless the person scrolled up
  const stick = useRef(true), keep = useRef(-1);
  useLayoutEffect(() => { stick.current = true; }, [partner]);
  useLayoutEffect(() => {
    const el = list.current; if (!el) return;
    if (keep.current >= 0) { el.scrollTop = el.scrollHeight - keep.current; keep.current = -1; return; }
    if (stick.current) el.scrollTop = el.scrollHeight;
  }, [t.msgs, mt.msgs, partner, room]);
  const loadOlder = () => { const el = list.current; keep.current = el ? el.scrollHeight - el.scrollTop : -1; if (room) void mt.older(); else void chat.older(t.c).then(t.refresh); };

  // Back where the chat was opened from (the Friends page, the home's call pill, a toast), Friends without history
  const back = () => { returnOnCard(person ? person.key : 'chat'); goBack(Navigation, roster.ROUTE); };
  const side = Math.round(72 * k), colW = Math.round(400 * k), gap = Math.round(28 * k);
  const startOnInput = !!routeId && !!person;
  const column = (recents || []).map((r) => ({ r, p: bySteam.get(r.accountid) })).filter((e) => !!e.p) as { r: chat.Recent; p: Person }[];
  // The Matrix conversations among them, by the time of their last message
  for (const p of byRoom.values()) column.push({ r: { accountid: 0, unread: p.matrix!.unread, time: p.matrix!.lastTs }, p });
  column.sort((a, b) => b.r.time - a.r.time);
  if (person && !column.some((e) => e.p.key === person.key)) column.unshift({ r: { accountid: partner, unread: 0, time: 0 }, p: person });
  const isCurrent = (p: Person) => (room ? p.matrix?.roomId === room : !!p.steam && p.steam.accountid === partner);

  // what the right side shows: the chat, Steam's chat (no store), or nothing to show
  let body: JSX.Element;
  if (!room && (!storeOk || (partner && !t.c && person))) {
    body = <div style={{ margin: 'auto', maxWidth: 640, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
      <div style={{ color: TEXT, fontSize: fontOf(22, k, 18), fontWeight: 700 }}>{tr('Discussion indisponible ici', 'Chat not available here')}</div>
      <div style={{ color: DIM, fontSize: fontOf(18, k, 16) }}>{tr('Steam ne laisse pas lire cette discussion ici. Elle s’ouvre dans le panneau de Steam, comme avant.',
        'Steam does not let this chat be read here. It opens in Steam’s own panel, as before.')}</div>
      <CxButton kind="main" autoFocus icon={<FaCommentDots />} legend={{ ok: tr('Ouvrir', 'Open') }} onClick={() => steamChat(person)}>{tr('Ouvrir dans Steam', 'Open in Steam')}</CxButton>
    </div>;
  } else if (!person) {
    body = <div style={{ margin: 'auto', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
      <div style={{ color: TEXT, fontSize: fontOf(22, k, 18), fontWeight: 700 }}>{v.steamReady ? tr('Aucune discussion récente.', 'No recent chat.') : tr('Lecture des discussions…', 'Reading the chats…')}</div>
      <div style={{ color: DIM, fontSize: fontOf(18, k, 16) }}>{tr('Choisir un ami sur la page Amis, puis « Message ».', 'Pick a friend on the Friends page, then “Message”.')}</div>
      <CxButton autoFocus={!column.length} icon={<FaUserFriends />} legend={{ ok: tr('Ouvrir', 'Open') }} onClick={back}>{tr('Amis', 'Friends')}</CxButton>
    </div>;
  } else {
    const p = person;
    const msgs = room ? mt.msgs : t.msgs;
    const mxHere = room && mcall && mcall.roomId === room ? mcall : null;
    const inv = room && p.matrix?.invited;
    body = <>
      {/* the person, and what can be done with them */}
      <Focusable flow-children="row" onGamepadDirection={sideMove} style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', paddingBottom: Math.round(16 * k), borderBottom: `1px solid ${LINE}` }}>
        <Avatar p={p} d={Math.max(52, Math.round(64 * k))} />
        <div style={{ minWidth: 0, marginRight: 'auto' }}>
          <div style={{ color: TEXT, fontSize: fontOf(30, k, 24), fontWeight: 800, lineHeight: 1.15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</div>
          <div style={{ color: t.typing ? cx.place : p.status === 'ingame' ? cx.place : DIM, fontSize: fontOf(16, k, 16), marginTop: 4 }}>{t.typing ? tr('écrit…', 'is typing…') : presence(p)}</div>
        </div>
        {room && !mxHere && !inv && mt.ready && <>
          <CxButton icon={<FaPhone />} legend={{ ok: tr('Appeler', 'Call') }} onClick={() => void mx.engineNow()?.place(room, false).catch(() => failed())}>{tr('Appel vocal', 'Voice call')}</CxButton>
          <CxButton icon={<FaVideo />} legend={{ ok: tr('Appeler', 'Call') }} onClick={() => void mx.engineNow()?.place(room, true).catch(() => failed())}>{tr('Appel vidéo', 'Video call')}</CxButton>
        </>}
        {!room && here.state === 'incoming' && <>
          {vcan.answer && <CxButton kind="main" icon={<FaPhone />} legend={{ ok: tr('Répondre', 'Answer') }} onClick={() => { if (!voice.answer(partner)) failed(); }}>{tr('Répondre', 'Answer')}</CxButton>}
          {vcan.decline && <CxButton kind="danger" icon={<FaPhoneSlash />} legend={{ ok: tr('Refuser', 'Decline') }} onClick={() => { if (!voice.decline(partner)) failed(); }}>{tr('Refuser', 'Decline')}</CxButton>}
        </>}
        {!room && join && <CxButton kind={vcan.answer ? 'plain' : 'main'} icon={<FaGamepad />} legend={{ ok: label(join) }} onClick={() => run(join, p, x)}>{label(join)}</CxButton>}
        {!room && here.state === 'none' && vcan.start && voiceAllowed && <CxButton icon={<FaPhone />} legend={{ ok: tr('Appeler', 'Call') }} onClick={() => { if (!voice.start(partner)) failed(); }}>{tr('Appel vocal', 'Voice call')}</CxButton>}
        {!room && others.map((o) => <CxButton key={o.id} icon={<FaUserFriends />} legend={{ ok: label(o) }} onClick={() => run(o, p, x)}>{label(o)}</CxButton>)}
        <CxButton icon={<FaCog />} legend={{ ok: tr('Ouvrir', 'Open') }} onClick={() => { if (p.steam) chat.want(p.steam.steamid64); openSettings(p.steam ? chat.routeFor(p.steam.steamid64) : chat.ROUTE); }}>{tr('Accueil et amis', 'Home and friends')}</CxButton>
      </Focusable>
      {room && p.matrix?.encrypted && <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: DIM, fontSize: fontOf(16, 1), marginTop: 10 }}><FaLock />{tr('Chiffré de bout en bout · Matrix', 'End-to-end encrypted · Matrix')}</div>}
      {!room && here.state === 'incoming' && <div style={{ color: cx.place, fontSize: fontOf(18, k, 16), fontWeight: 700, marginTop: 12 }}>
        {tr(`${p.name} vous appelle.`, `${p.name} is calling you.`)}{mics === 'no' ? ' ' + NO_MIC() : ''}</div>}
      {!room && here.state === 'none' && vcan.start && voiceAllowed && mics === 'no' && <div style={{ color: DIM, fontSize: fontOf(16, 1), marginTop: 10 }}>{NO_MIC()}</div>}
      {/* the messages: each one a stop of the controller, so that it scrolls the history */}
      <Focusable ref={list} className="nc-scroll" flow-children="column" onGamepadDirection={sideMove} navEntryPreferPosition={NavEntryPositionPreferences.LAST}
        onScroll={(e: any) => { const el = e.currentTarget; stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40; }}
        style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', overflowX: 'hidden', display: 'flex', flexDirection: 'column', gap: 6, padding: `${Math.round(16 * k)}px 8px`,
          scrollPaddingTop: 16, scrollPaddingBottom: 16 }}>
        {(room ? mt.more : t.more) && <Focusable className="nc-quick" focusClassName="cx-focus" noFocusRing onActivate={loadOlder} onOKActionDescription={tr('Afficher', 'Show')} onFocus={scrollIn}
          style={{ alignSelf: 'center', height: 38, padding: '0 18px', display: 'flex', alignItems: 'center', gap: 10, borderRadius: 999, color: DIM, fontSize: fontOf(16, 1), fontWeight: 700, background: SURFACE }}>
          <FaChevronUp />{tr('Messages plus anciens', 'Older messages')}</Focusable>}
        {!msgs.length && <div style={{ margin: 'auto', color: DIM, fontSize: fontOf(18, k, 16) }}>
          {(room ? mt.loaded : t.loaded) ? tr('Aucun message pour l’instant. Dis bonjour !', 'No message yet. Say hello!') : tr('Lecture de la discussion…', 'Reading the chat…')}</div>}
        {msgs.map((m, n) => {
          const prev = msgs[n - 1], next = msgs[n + 1];
          const newDay = !!m.time && (!prev || !prev.time || new Date(prev.time).toDateString() !== new Date(m.time).toDateString());
          const showTime = !next || next.mine !== m.mine || next.time - m.time > 5 * 60000;
          return <div key={m.key} style={{ display: 'flex', flexDirection: 'column', marginTop: prev && prev.mine !== m.mine ? 8 : 0 }}>
            {newDay && <div style={{ alignSelf: 'center', color: DIM, fontSize: fontOf(16, 1), fontWeight: 700, margin: '10px 0 6px' }}>{dayOf(m.time)}</div>}
            <Bubble m={m} k={k} showTime={showTime} onRetry={() => { if (!chat.retry(t.c, m.ref)) failed(); }} />
          </div>;
        })}
        {!room && !t.following && <div style={{ alignSelf: 'center', color: DIM, fontSize: fontOf(16, 1), marginTop: 8 }}>
          {tr('Les nouveaux messages s’affichent au retour sur cette page.', 'New messages show when you come back to this page.')}</div>}
      </Focusable>
      {inv && <Focusable flow-children="row" onGamepadDirection={sideMove} style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', padding: `${Math.round(12 * k)}px 0` }}>
        <span style={{ color: TEXT, fontSize: fontOf(17, 1), fontWeight: 700, marginRight: 'auto' }}>{tr(`${p.name} vous invite à discuter sur Matrix.`, `${p.name} invites you to chat on Matrix.`)}</span>
        <CxButton kind="main" autoFocus icon={<FaCheck />} legend={{ ok: tr('Accepter', 'Accept') }} onClick={() => void mx.engineNow()?.join(room).catch(() => failed())}>{tr('Accepter', 'Accept')}</CxButton>
        <CxButton kind="danger" icon={<FaTimes />} legend={{ ok: tr('Refuser', 'Decline') }} onClick={() => void mx.engineNow()?.decline(room).then(back).catch(() => failed())}>{tr('Refuser', 'Decline')}</CxButton>
      </Focusable>}
      {/* quick answers, then the field */}
      {!inv && <Focusable flow-children="row" onGamepadDirection={sideMove} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', padding: `${Math.round(10 * k)}px 0` }}>
        {chat.QUICK.map(([fr, en]) => <Quick key={en} text={french ? fr : en} onSend={() => { sendText(french ? fr : en); }} />)}
      </Focusable>}
      {!inv && <Focusable className="nc-field" flow-children="row" onGamepadDirection={sideMove} preferredFocus style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <div className="nc-input" style={{ flex: '1 1 auto', minWidth: 0 }}>
          <TextField label="" value={text} focusOnMount={startOnInput}
            // passed on to the input (not in @decky/ui's types)
            // No red underline under the words: a console's keyboard has no way to take a correction
            {...({ placeholder: tr('Écrire un message…', 'Write a message…'), maxLength: chat.MAX, spellCheck: false } as any)}
            onChange={(e: any) => setText(String(e?.target?.value ?? ''))}
            // Enter of Steam's keyboard: sent; the keyboard closes (blur)
            onKeyDown={(e: any) => { if (e.key === 'Enter') { e.preventDefault?.(); e.target?.blur?.(); submit(); } }} />
        </div>
        <CxButton kind="main" icon={<FaPaperPlane />} legend={{ ok: tr('Envoyer', 'Send') }} onClick={submit}>{tr('Envoyer', 'Send')}</CxButton>
      </Focusable>}
    </>;
  }

  return (
    <div ref={root} className="nc-root" style={{ position: 'fixed', inset: 0, top: bar, overflow: 'hidden', background: INK, ...accent }}>
      <style>{CSS}</style>
      {/* B: back to the Friends page, on the person's card */}
      <Focusable flow-children="row" onCancelButton={back} onCancelActionDescription={tr('Amis', 'Friends')}
        onOptionsButton={canWrite ? write : undefined} onOptionsActionDescription={canWrite ? tr('Écrire', 'Write') : undefined}
        style={{ position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: `${colW}px minmax(0, 1fr)`, gap, boxSizing: 'border-box',
          padding: `${Math.round(24 * k)}px ${side}px calc(var(--gamepadui-current-footer-height, 40px) + 16px)` }}>
        {/* the recent chats */}
        <Focusable className="nc-scroll nc-recents" flow-children="column" navEntryPreferPosition={NavEntryPositionPreferences.PREFERRED_CHILD} style={{ overflowY: 'auto', overflowX: 'hidden', minHeight: 0, display: 'flex', flexDirection: 'column', gap: 4,
          scrollPaddingTop: 12, scrollPaddingBottom: 12 }}>
          <div style={{ color: TEXT, fontSize: fontOf(22, k, 18), fontWeight: 700, margin: `0 0 ${Math.round(12 * k)}px 4px` }}>{tr('Discussions', 'Chats')}</div>
          {column.map(({ r, p }, n) => <Recent key={p.key} p={p} unread={isCurrent(p) ? 0 : r.unread} current={isCurrent(p)} k={k}
            start={!startOnInput && (storeOk || !!room) && n === 0} onOpen={() => {
              if (isCurrent(p)) { write(); return; }
              toField.current = true;
              if (p.matrix) { pickRoom(p.matrix.roomId); return; }
              if (!p.steam) return;
              pickSteam(p.steam.accountid); chat.want(p.steam.steamid64);
            }} />)}
          {storeOk && recents !== null && !column.length && <div style={{ color: DIM, fontSize: fontOf(16, 1), padding: '0 4px' }}>{tr('Aucune discussion récente.', 'No recent chat.')}</div>}
        </Focusable>
        {/* the right side: one column — the call, the person, the messages, the quick answers, the field */}
        <Focusable className="nc-side" flow-children="column" navEntryPreferPosition={NavEntryPositionPreferences.PREFERRED_CHILD}
          style={{ display: 'flex', flexDirection: 'column', minHeight: 0, minWidth: 0, gap: 0 }}>
          {mcall && <div style={{ marginBottom: Math.round(14 * k) }}>
            <MatrixCallBar c={mcall} who={byRoom.get(mcall.roomId)} here={mcall.roomId === room} k={k} onOpen={() => pickRoom(mcall.roomId)} /></div>}
          {barCall && <div style={{ marginBottom: Math.round(14 * k) }}>
            <CallBar c={barCall} who={bySteam.get(barCall.partner)} here={barCall.partner === partner} now={now} mics={mics} can={vcan} k={k}
              onOpen={() => { setSel(barCall.partner); const w = bySteam.get(barCall.partner); if (w?.steam) chat.want(w.steam.steamid64); }} /></div>}
          {body}
        </Focusable>
      </Focusable>
    </div>
  );
}
