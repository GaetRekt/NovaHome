// The Discord page (route /novahome/discord), opened from the Friends page, from Settings › Discord, or from the apps when it
// was added there. Discord's own site stands in the middle, in a view of Steam's window (discord.ts); around it, the page is
// NovaHome's: the title of its place, its palette, Steam's legend for each button. The controller never enters the site: the
// page keeps the focus and hands the buttons over as keys, so that B always works, even when the site no longer answers.
//   ▲ ▼ ◀ ▶ move in a list, LB / RB from one section to the next (servers, conversations, messages), LT / RT to the item
//   before or after (what a list does not hold), A opens, X searches, Y writes, the right stick scrolls, B closes what A or X
//   opened on the site, else leaves the page.
// The view follows the room it has: above Steam's on-screen keyboard, hidden while a dialog of Steam's asks something.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Focusable, GamepadButton, Navigation } from '@decky/ui';
import { callable } from '@decky/api';
import { FaRedo } from 'react-icons/fa';
import * as backNav from './back';
import * as d from './discord';
import * as mediadeck from './mediadeck';
import * as call from './discordCall';
import { usePlaceLook } from './consoleLook';
import { PLACE } from './accent';
import { useScale } from './friendsPage';
import { fontOf } from './layout';
import { ROUTE as FRIENDS } from './roster';
import { prefs } from './prefs';
import { useTopBar } from './topbar';
import { tr } from './i18n';
import { CxButton, CxStyle, cx, cxLegend } from './ui/console';
import { mainWindow } from './ui/steamInternals';

const key = callable<[string], boolean>('discord_key');
const scroll = callable<[number, number, number], boolean>('discord_scroll');
const done = callable<[], boolean>('discord_done');

const KEYBOARD = 0.3;   // the part of the screen Steam's on-screen keyboard takes, from the bottom (its top row at 71.6 %)

/** Where an element stands on the page once the page is still: Steam grows a page as it opens, and a rectangle measured
 *  meanwhile is that of the smaller page. */
export function stillRect(el: HTMLElement, root: HTMLElement): { left: number; top: number; width: number; height: number } {
  let left = 0, top = 0;
  for (let e: HTMLElement | null = el; e && e !== root; e = e.offsetParent as HTMLElement | null) { left += e.offsetLeft + (e === el ? 0 : e.clientLeft); top += e.offsetTop + (e === el ? 0 : e.clientTop); }
  return { left: left + root.offsetLeft, top: top + root.offsetTop, width: el.offsetWidth, height: el.offsetHeight };
}

/** The site's room: the page's middle, less the keyboard while it is open. Null when nothing would be left of it. */
export function roomOf(r: { left: number; top: number; width: number; height: number }, screenH: number, keyboard: boolean): d.Box | null {
  const bottom = Math.min(r.top + r.height, keyboard ? Math.floor(screenH * (1 - KEYBOARD)) : Infinity);
  const box = { x: Math.round(r.left), y: Math.round(r.top), width: Math.round(r.width), height: Math.round(bottom - r.top) };
  return box.width > 100 && box.height > 100 ? box : null;
}

const WORDS: Record<d.State, () => string> = {
  closed: () => '',
  loading: () => tr('Ouverture de Discord…', 'Opening Discord…'),
  in: () => tr('Messages, serveurs et salons', 'Messages, servers and channels'),
  out: () => tr('Scannez le code avec l’application Discord du téléphone.', 'Scan the code with the Discord app on your phone.'),
  error: () => '',   // said in the middle of the page, with what to do
};

/** While the site shows: MediaDeck's mini-player out of its way; what is returned gives it back (once). */
export function clearCorner(shown: boolean, scope: any = globalThis): (() => void) | undefined {
  return shown ? mediadeck.stepAside('NovaHome', scope) : undefined;
}

export function DiscordPage() {
  const root = useRef<HTMLDivElement>(null), room = useRef<HTMLDivElement>(null);
  const accent = usePlaceLook(PLACE.friends);
  const k = useScale(root), bar = useTopBar(root);
  const [, again] = useState(0);
  const [keyboard, setKeyboard] = useState(false);
  const [aside, setAside] = useState(false);   // a dialog of Steam's has the focus
  const box = useRef<d.Box | null>(null);
  const state = d.current();

  useEffect(() => {
    // closed from the quick access menu over this page: nothing is left here to look at
    const offState = d.onChange(() => { again((n) => n + 1); if (d.current() === 'closed') backNav.goBack(Navigation, FRIENDS); });
    const win = mainWindow();
    d.open(win);
    call.shown();
    const offEnter = d.enter();
    const offKeyboard = d.watchKeyboard(win, setKeyboard);
    const offStick = d.watchStick((dy) => (box.current ? scroll(dy, box.current.width, box.current.height) : Promise.resolve(false)));
    again((n) => n + 1);
    return () => {
      offState(); offEnter(); offKeyboard(); offStick();
      call.left(prefs().discordStay);
      void done().catch(() => undefined);
    };
  }, []);

  const onSite = state === 'in' || state === 'out';
  useLayoutEffect(() => {
    const el = room.current, view = el?.ownerDocument.defaultView;
    if (!el || !view) return;
    const put = () => { box.current = onSite && !aside ? roomOf(stillRect(el, root.current!), view.innerHeight, keyboard) : null; d.place(box.current); };
    put();
    const RO = (view as any).ResizeObserver, ro = RO ? new RO(put) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [onSite, aside, keyboard, bar, k]);
  // MediaDeck's mini-player belongs to Steam's page, and the site's view is drawn by Steam above the whole page: the picture would play
  // unseen behind Discord. It steps aside while the site shows (the sound goes on) and comes back with the page left or a dialog over it.
  useEffect(() => clearCorner(onSite && !aside), [onSite, aside]);

  // The focus of Steam's page gone elsewhere in the same window: a dialog is over the page, and the view would cover it. While the
  // site has the keys, Steam's page hears no blur: the window told when it gets them back says it (`focusin`), and Steam's own
  // focus of the controller. The focus gone from the window itself (the site takes the keys) changes nothing.
  const look = () => { setTimeout(() => setAside(d.elsewhere(root.current, d.keyboardOpen(mainWindow()))), 0); };
  useEffect(() => {
    const doc = root.current?.ownerDocument;
    doc?.addEventListener('focusin', look, true);
    return () => doc?.removeEventListener('focusin', look, true);
  }, []);

  // The site gives the keys back before the page goes: Steam would look for its focus while its window has none, and land in the
  // search of its top bar
  const leave = () => { d.place(null); setTimeout(() => backNav.goBack(Navigation, FRIENDS), 60); };
  const keys: Record<number, () => unknown> = {
    [GamepadButton.DIR_UP]: () => d.arrow('up'), [GamepadButton.DIR_DOWN]: () => d.arrow('down'),
    [GamepadButton.DIR_LEFT]: () => d.arrow('left'), [GamepadButton.DIR_RIGHT]: () => d.arrow('right'),
    [GamepadButton.BUMPER_LEFT]: () => d.chord('section-before', key), [GamepadButton.BUMPER_RIGHT]: () => d.press('section'),
    [GamepadButton.TRIGGER_LEFT]: () => d.chord('item-before', key), [GamepadButton.TRIGGER_RIGHT]: () => d.press('tab'),
  };
  const down = (e: any) => {
    const act = onSite ? keys[Number(e?.detail?.button)] : undefined;
    if (!act) return;
    try { e.preventDefault?.(); e.stopPropagation?.(); } catch { /* a plain event */ }
    act();
  };
  const side = Math.round(40 * k), foot = 'calc(var(--gamepadui-current-footer-height, 40px) + 10px)';

  // The handlers stay whatever the state: Steam gives its focus only to what can be pressed when the page opens, before the site
  // is loaded. After an error, « Try again » alone takes it.
  return (
    <div ref={root} className="ndc-root" style={{ position: 'fixed', inset: 0, top: bar, bottom: 0, overflow: 'hidden', background: cx.ink, ...accent }}>
      <CxStyle />
      <Focusable autoFocus noFocusRing onFocus={() => setAside(false)} onBlur={look} onGamepadFocus={() => setAside(false)} onGamepadBlur={look} onButtonDown={down}
        onActivate={state === 'error' ? undefined : () => { if (onSite) d.ok(); }} onSecondaryButton={() => { if (onSite) d.search(key); }} onOptionsButton={() => { if (onSite) d.write(); }}
        onCancelButton={() => { if (!d.back()) leave(); }}
        {...cxLegend({ cancel: d.mayClose() ? tr('Fermer', 'Close') : tr('Retour', 'Back'),
          ...(onSite ? { ok: tr('Ouvrir', 'Open'), x: tr('Rechercher', 'Search'), y: tr('Écrire', 'Write'), lb: tr('Sections', 'Sections'), rb: tr('Sections', 'Sections') } : { ok: '' }) })}
        style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', boxSizing: 'border-box', padding: `${Math.round(14 * k)}px ${side}px 0` }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 16, flex: '0 0 auto', marginBottom: Math.round(12 * k) }}>
          <span style={{ color: cx.text, fontSize: fontOf(30, k, 24), fontWeight: 800, lineHeight: 1.1 }}>Discord</span>
          <span aria-hidden="true" style={{ width: 26, height: 3, borderRadius: 2, background: cx.accent, alignSelf: 'center', flex: '0 0 auto' }} />
          <span style={{ color: state === 'out' ? cx.text : cx.dim, fontSize: fontOf(state === 'out' ? 20 : 17, k, 16), fontWeight: state === 'out' ? 700 : 400 }}>{WORDS[state]()}</span>
        </div>
        {/* the frame of the site: one line of the page's own, the view exactly inside it */}
        <div style={{ flex: '1 1 auto', minHeight: 0, marginBottom: foot, border: `1px solid ${cx.line}`, background: cx.surface, display: 'flex' }}>
          <div ref={room} style={{ flex: '1 1 auto', minWidth: 0, display: 'grid', placeItems: 'center' }}>
            {state === 'error' && <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 14, maxWidth: 640 }}>
              <div style={{ color: cx.text, fontSize: fontOf(22, k, 18), fontWeight: 700 }}>{tr('Discord ne répond pas', 'Discord does not answer')}</div>
              <div style={{ color: cx.dim, fontSize: fontOf(18, k, 16) }}>{tr('Vérifiez que la console est connectée à Internet, puis réessayez.', 'Check that the console is connected to the Internet, then try again.')}</div>
              <CxButton kind="main" autoFocus icon={<FaRedo />} legend={{ ok: tr('Réessayer', 'Try again') }} onClick={() => d.retry(mainWindow())}>{tr('Réessayer', 'Try again')}</CxButton>
            </div>}
            {(state === 'loading' || aside) && <div style={{ color: cx.dim, fontSize: fontOf(18, k, 16) }}>{state === 'loading' ? WORDS.loading() : ''}</div>}
          </div>
        </div>
      </Focusable>
    </div>
  );
}
