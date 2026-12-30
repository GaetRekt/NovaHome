// The call in progress, everywhere in Steam: a small capsule at the top right, under Steam's bar, on every page
// but the home (it has its own pill, which A opens and X ends) and the chat (it has the call bar). Steam's voice chat
// (voice.ts) and Matrix (matrix/load.ts) alike: the network, who, how long, my microphone. It never takes the focus
// (the controller stays on the page); it is drawn again only when the call or the page changes — a second at a time
// for the length, only while a call is connected — and not at all while a game runs.
import { useEffect, useState } from 'react';
import { callable } from '@decky/api';
import { FaMicrophoneSlash, FaPhone } from 'react-icons/fa';
import * as voice from './voice';
import * as roster from './roster';
import * as mx from './matrix/load';
import { useDiscordCall } from './discordCard';
import { ROUTE as DISCORD } from './discord';
import { tr } from './i18n';
import { usePlaceLook } from './consoleLook';
import { PLACE } from './accent';
import { onGameActivity, playing as gameKnown } from './game';
import { badge } from './callState';
import { fontOf } from './layout';
import { screenK } from './friendsPage';
import { cx, cxMix } from './ui/console';

const HIDDEN = [/^\/library\/home\/?$/, /^\/novahome\/chat/, new RegExp(`^${DISCORD}`)];
const history = (): any => { try { return (window as any).SteamUIStore?.WindowStore?.GamepadUIMainWindowInstance?.m_history; } catch { return undefined; } };
const path = (): string => { try { return String(history()?.location?.pathname || ''); } catch { return ''; } };

const started: Record<string, number> = {};
// « in use » during a call, Steam or Matrix — an « idle » lock of logind that ConsoleDeck respects
const inUse = callable<[boolean, string], boolean>('in_use');
let holding = false;
function holdWhile(on: boolean) { if (on !== holding) { holding = on; void inUse(on, 'NovaHome').catch(() => undefined); } }
const friendName = (a: number) => (roster.steamPeople() || []).find((p) => p.steam?.accountid === a)?.name || '';

export function CallBadge() {
  const m = mx.useMatrix();
  const dc = useDiscordCall().call;
  const accent = usePlaceLook(PLACE.call);   // the look of a call (accent.ts): Friends and Chats' hue and the ink over it
  const [tick, setTick] = useState(0);
  const [where, setWhere] = useState(path);
  const [gaming, setGaming] = useState(gameKnown);
  useEffect(() => onGameActivity(setGaming), []);
  useEffect(() => { const h = history(); const off = h?.listen?.(() => setWhere(path())); return () => { try { off?.(); } catch { /* gone */ } }; }, []);
  useEffect(() => { if (gaming) return; const w = voice.watch(() => setTick((t) => t + 1), voice.store(), 250, false); return w.stop; }, [gaming]);
  const cur = voice.current();
  const steam = cur.state === 'none' ? null : { ...cur, ...(() => { const c = voice.call(cur.partner); return { since: c.since, muted: c.muted }; })() };
  const b = badge(steam, friendName, m.call, Date.now(), started, dc);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { if (!b || b.state !== 'connected' || gaming) return; const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, [b?.state, gaming]);
  void tick;
  useEffect(() => { holdWhile(!!b); });
  useEffect(() => () => holdWhile(false), []);
  if (!b || gaming || HIDDEN.some((r) => r.test(where))) return null;
  const words = b.state === 'ringing' ? tr(`${b.who || 'Un ami'} vous appelle`, `${b.who || 'Your friend'} is calling`)
    : b.state === 'calling' ? tr(`Appel de ${b.who || 'l’ami'}…`, `Calling ${b.who || 'your friend'}…`) : b.who || tr('En appel', 'In a call');
  const length = b.state === 'connected' ? voice.length(Math.max(0, now - b.since)) : '';
  const k = screenK(), main = fontOf(18, k), small = fontOf(16, k);   // the floor of 16 px
  return (
    <div style={{ position: 'fixed', top: 58, right: 24, zIndex: 7000, pointerEvents: 'none',
      display: 'flex', alignItems: 'center', gap: 10, height: 40, padding: '0 16px 0 6px', borderRadius: 999, boxSizing: 'border-box',
      background: cxMix(cx.ink, 88), border: `1px solid ${cxMix(cx.place, 45)}`, boxShadow: `0 10px 30px ${cxMix(cx.shade, 45)}`, color: cx.text, ...accent }}>
      <span style={{ width: 28, height: 28, borderRadius: 999, background: b.state === 'ringing' ? cx.warn : cx.accent, color: cx.onAccent, display: 'grid', placeItems: 'center' }}>
        <FaPhone style={{ width: 12, height: 12 }} /></span>
      <span style={{ fontSize: main, fontWeight: 700, whiteSpace: 'nowrap', maxWidth: Math.round(280 * k), overflow: 'hidden', textOverflow: 'ellipsis' }}>{words}</span>
      {length && <span style={{ fontSize: small, color: cxMix(cx.text, 70), fontVariantNumeric: 'tabular-nums' }}>{length}</span>}
      {b.muted && <FaMicrophoneSlash style={{ color: cx.warn }} />}
      <span style={{ fontSize: small, color: cxMix(cx.text, 60), fontWeight: 700 }}>{b.network}</span>
    </div>
  );
}
