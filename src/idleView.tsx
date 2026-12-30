// « Ciel des jeux » drawn (idleSky.ts decides). Over the home, inside its page: the ink, the picture of
// the star lit at 40 %, the stars and the path of the week, the title and one line beside the lit star, the time in large
// figures at the bottom left with the place's stroke under it (the screen's only stroke) and the date.
// The first press wakes and does nothing else (ConsoleDeck's rest, rest.tsx): the veil is a Focusable that takes the focus
// when it opens; its buttons only wake; keyboard, click and touch are caught on the window. The home is then exactly as it
// was: the veil fades in 220 ms and the focus goes back to the tile it was on. Steam's own buttons (Steam, « … ») are
// handled by Steam before the page: they open their menu, and the rest ends because the home is no longer seen.
// Cost: nothing moves between two changes — one change of opacity every 40 s, the time written once a minute, no loop.
// The constellations (idleSky.constellations) over a dust of fixed stars, stars of 6 to 12 px (the
// lit one 16 px, haloed), lines of 1.5 px; the picture at 32 % under a veil of ink at the top and the bottom (no edge of
// a picture — a reddish line across the top — reaches the screen's border).
import { CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import { Focusable } from '@decky/ui';
import { App } from './steam';
import * as steam from './steam';
import * as sky from './idleSky';
import { lastPlayed, missed } from './playTimes';
import { minutesOf } from './gameinfo';
import { knownDrawn } from './drawnTile';
import { fontOf } from './layout';
import { FitText } from './fitText';
import { ago, clock, day, french, tr } from './i18n';
import { cx, cxMix } from './ui/console';
import { focusOn } from './focus';

const INK = cx.ink, FG = cx.text;

function useMinute(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let id: any;
    const arm = () => { const d = new Date(); id = setTimeout(() => { setNow(new Date()); arm(); }, 60000 - (d.getSeconds() * 1000 + d.getMilliseconds()) + 50); };
    arm();
    return () => clearTimeout(id);
  }, []);
  return now;
}

/** A game's last session and its minutes, as the home says them (playTimes.ts). */
export const skyTimes: sky.Times = (g) => ({ last: lastPlayed(g), minutes: missed(g) ? minutesOf(g) : g.minutes_playtime_forever || 0 });

/** The picture of a star: its hero, else its wide capsule; a drawn tile (drawnTile.ts) is no picture. */
const pictures = (a: App) => [...steam.hero(a), ...steam.landscape(a)].filter((u) => knownDrawn(u) !== true);

function Art({ app, less }: { app: App; less: boolean }) {
  const srcs = useMemo(() => pictures(app), [app.appid]);
  const [i, setI] = useState(0);
  if (i >= srcs.length) return null;
  return <img src={srcs[i]} alt="" draggable={false} decoding="async" onError={() => setI(i + 1)} className={less ? undefined : 'nh-sky-in'}
    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.32 }} />;
}

export function IdleSky({ games, h12, k, less, onWake }: { games: App[]; h12: boolean; k: number; less: boolean; onWake: () => void }) {
  const byId = useMemo(() => new Map(games.map((a) => [a.appid, a])), [games]);
  const stars = useMemo(() => sky.place(games, sky.MAX_STARS, skyTimes), [games]);
  const few = stars.length < sky.MIN_STARS;
  const links = useMemo(() => sky.constellations(stars), [stars]);
  const dust = useMemo(() => sky.dust(), []);
  const px = (n: number) => Math.max(n, Math.round(n * k));
  const [at, setAt] = useState(0);
  const [n, setN] = useState(0);   // how many changes: the composition's shift
  const [waking, setWaking] = useState(false);
  const opened = useRef(Date.now());
  const root = useRef<HTMLDivElement>(null);
  const now = useMinute();
  // one star after the other; the next picture asked 5 s before its turn (from Steam's own files: nothing from the network)
  useEffect(() => {
    if (few || stars.length < 2) return;
    const step = less ? sky.CALM_STEP_MS : sky.STEP_MS;
    const ahead = setTimeout(() => { const a = byId.get(stars[sky.next(at, stars.length)].appid); const u = a && pictures(a)[0]; if (u) { const im = new Image(); im.decoding = 'async'; im.src = u; } }, step - 5000);
    const id = setTimeout(() => { setAt((x) => sky.next(x, stars.length)); setN((x) => x + 1); }, step);
    return () => { clearTimeout(ahead); clearTimeout(id); };
  }, [at, few, less, stars]);
  // keyboard, click and touch: caught on the window, they only wake
  // a press only wakes: it goes no further (B would otherwise reach Steam's history and leave the home
  // after a visit to another page)
  const wake = (e?: any) => {
    try { e?.preventDefault?.(); e?.stopPropagation?.(); } catch { /* a plain call */ }
    if (waking || !sky.wakes(Date.now() - opened.current)) return;
    setWaking(true);
    // The presses that follow the wake go no further, even once the veil is gone (idleSky.eatenAfterWake)
    const win = root.current?.ownerDocument?.defaultView;
    if (win) {
      const at = Date.now();
      const eat = (ev: Event) => { if (sky.eatenAfterWake(ev.type, Date.now() - at)) { try { ev.preventDefault(); ev.stopPropagation(); } catch { /* as it is */ } } };
      sky.GAMEPAD_EVENTS.forEach((t) => win.addEventListener(t, eat, { capture: true }));
      setTimeout(() => sky.GAMEPAD_EVENTS.forEach((t) => win.removeEventListener(t, eat, { capture: true })), sky.AFTER_WAKE_MS + 50);
    }
    setTimeout(onWake, less ? 0 : sky.WAKE_MS);
  };
  const wakeRef = useRef(wake); wakeRef.current = wake;
  const wakingRef = useRef(false); wakingRef.current = waking;
  useEffect(() => {
    const el = root.current, win = el?.ownerDocument.defaultView;
    const on = (e: Event) => { try { e.preventDefault(); e.stopPropagation(); } catch { /* as it is */ } wakeRef.current(); };
    const events = ['keydown', 'pointerdown', 'wheel', 'touchstart'];
    events.forEach((e) => win?.addEventListener(e, on, { capture: true }));
    // The pad too, on the whole window — wherever Steam put its focus (the home's tile under the sky
    // after Steam's screensaver), a press wakes and goes no further; Steam's own buttons open their menu as before
    const pad = (e: any) => { if (!sky.padWakes(e?.detail?.button)) return; on(e); };
    win?.addEventListener('vgp_onbuttondown', pad, { capture: true });
    // and the focus that lands in the home under the sky comes back to the sky
    const home = (el?.closest?.('.nh-root') as HTMLElement | null) || el?.parentElement;   // The sky sits in its own box (.nh-sky-slot)
    const back = (e: Event) => {
      const t = e.target as Node | null;
      if (!el || !t || !sky.takesBack(!!home?.contains(t), el.contains(t), wakingRef.current)) return;
      setTimeout(() => { if (!wakingRef.current && el.isConnected && !el.contains(el.ownerDocument.activeElement)) focusOn(el); }, 0);
    };
    home?.addEventListener('focusin', back);
    return () => {
      events.forEach((e) => win?.removeEventListener(e, on, { capture: true }));
      win?.removeEventListener('vgp_onbuttondown', pad, { capture: true });
      home?.removeEventListener('focusin', back);
    };
  }, []);
  const lit = few ? undefined : stars[at];
  // fewer than 4 stars: the latest game with time played, else the latest played, else the first
  const app = lit ? byId.get(lit.appid) : sky.restGame(games, stars);
  const [dx, dy] = less ? [0, 0] : sky.shift(n);
  const time = clock(now, h12);
  const clockPx = fontOf(160, k, 48);
  const right = !!lit && lit.x > 0.62;
  const label: CSSProperties = lit ? {
    position: 'absolute', top: `calc(${lit.y * 100}% - ${fontOf(22, k, 16) * 0.65}px)`,
    ...(right ? { right: `calc(${(1 - lit.x) * 100}% + 22px)`, textAlign: 'right' } : { left: `calc(${lit.x * 100}% + 22px)` }),
    maxWidth: '34%',
  } : {};
  return (
    <Focusable ref={root} autoFocus noFocusRing className={'nh-sky' + (waking ? ' nh-sky-out' : '')}
      onButtonDown={wake} onOKButton={wake} onCancelButton={wake} onActivate={wake} onSecondaryButton={wake} onOptionsButton={wake}
      onOKActionDescription="" onCancelActionDescription="" aria-label={tr('Écran de repos de l’accueil', 'Home rest screen')}
      style={{ position: 'absolute', inset: 0, zIndex: 40, background: INK, overflow: 'hidden', cursor: 'none', outline: 'none' }}>
      <style>{SKY_CSS}</style>
      {app && <Art key={app.appid} app={app} less={less} />}
      {/* the ink over the picture's top and foot: the sky reads on it, and no edge of the picture shows */}
      <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${INK} 0%, ${cxMix(cx.ink, 55)} 16%, transparent 40%, transparent 62%, ${cxMix(cx.ink, 80)} 88%, ${INK} 100%)` }} />
      <div className="nh-sky-move" style={{ position: 'absolute', inset: 0, transform: `translate(${dx}px, ${dy}px)`, transition: less ? 'none' : `transform ${sky.FADE_MS}ms ease` }}>
        {!few && <>
          <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
            {links.map(([a, b]) => <line key={a + '-' + b} x1={stars[a].x * 1000} y1={stars[a].y * 1000} x2={stars[b].x * 1000} y2={stars[b].y * 1000}
              stroke={cxMix(cx.text, 30)} strokeWidth={1.5} strokeLinecap="round" vectorEffect="non-scaling-stroke" />)}
          </svg>
          {dust.map((d, j) => <span key={'d' + j} aria-hidden="true" style={{ position: 'absolute', left: `${d.x * 100}%`, top: `${d.y * 100}%`, width: 2, height: 2,
            borderRadius: 999, background: cx.text, opacity: d.o }} />)}
          {stars.map((s, j) => {
            const on = j === at, d = px(on ? 16 : sky.starSize(s, stars));
            return <span key={s.appid} aria-hidden="true" style={{ position: 'absolute', left: `calc(${s.x * 100}% - ${d / 2}px)`, top: `calc(${s.y * 100}% - ${d / 2}px)`,
              width: d, height: d, borderRadius: 999, background: on ? cx.place : cxMix(cx.text, 82),
              // the star of the moment in the place's hue, a ring of the same hue round it; no glow on any star
              boxShadow: on ? `0 0 0 6px ${cxMix(cx.place, 22)}` : 'none' }} />;
          })}
          {/* On a veil of ink of its own — a line of the constellation never runs through the words */}
          {lit && <div className="nh-sky-label" style={{ ...label, color: FG, textShadow: `0 2px 14px ${cxMix(cx.shade, 60)}`, background: cxMix(cx.ink, 78),
            padding: '8px 12px', borderRadius: 10, margin: '-8px -12px' }}>
            {/* Never cut between two letters — smaller, then a syllable and its hyphen (fitText.tsx) */}
            <FitText text={sky.nameOf(byId.get(lit.appid)) || lit.title} font={fontOf(22, k, 16)} floor={fontOf(16, 1, 16)} style={{ fontWeight: 700, lineHeight: 1.2 }} />
            <div style={{ marginTop: 4, fontSize: fontOf(16, k, 16), color: cxMix(cx.text, 78), lineHeight: 1.3 }}>{sky.lineOf(lit, Date.now(), french, ago)}</div>
          </div>}
        </>}
        <div className="nh-sky-clock" style={{ position: 'absolute', left: '5.5%', bottom: '9%', color: FG, textShadow: `0 2px 18px ${cxMix(cx.shade, 55)}` }}>
          <div style={{ fontSize: clockPx, fontWeight: 650, lineHeight: 1, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }}>
            {time.time}{time.period && <span style={{ fontSize: '0.28em', fontWeight: 400, letterSpacing: 0, marginLeft: '0.3em' }}>{time.period}</span>}</div>
          {/* The place's stroke, the only one on this screen */}
          <span aria-hidden="true" style={{ display: 'block', width: Math.round(clockPx * 0.42), height: 3, borderRadius: 2, background: cx.place, margin: `${Math.round(clockPx * 0.14)}px 0 ${Math.round(clockPx * 0.1)}px` }} />
          <div style={{ fontSize: fontOf(24, k, 16), color: cxMix(cx.text, 82) }}>{day(now)}</div>
          {few && app && <div style={{ marginTop: 8, fontSize: fontOf(16, k, 16), color: cxMix(cx.text, 70) }}>{sky.nameOf(app)}</div>}
        </div>
      </div>
    </Focusable>
  );
}

// One-shot fades only: the picture comes in (600 ms) and the veil goes at the wake (220 ms). No loop.
const SKY_CSS = `
@keyframes nh-sky-in{from{opacity:0}to{opacity:.4}}
@keyframes nh-sky-open{from{opacity:0}to{opacity:1}}
.nh-sky{animation:nh-sky-open ${sky.FADE_MS}ms ease both;}
.nh-sky-in{animation:nh-sky-in ${sky.FADE_MS}ms ease both;}
.nh-sky.nh-sky-out{opacity:0;transition:opacity ${sky.WAKE_MS}ms ease;}
.nh-calm .nh-sky,.nh-calm .nh-sky-in{animation:none;}
@media (prefers-reduced-motion: reduce){.nh-sky,.nh-sky-in{animation:none;}}`;
