// The sheet of the round Power button (power.ts says what it offers and does). A dialog of Steam (ModalRoot), so B
// closes it as everywhere in Steam; one stop per choice, each with what happens and how to come back. Turn off and
// Restart ask once more by the charter's destructive question (confirmDestructive, what would be cut first,
// « Annuler » focused; B brings the sheet back on the choice), and Rest too when it would pause an online game or mute a
// call; « More options » opens Steam's own menu.
import { fontOf } from './layout';
import { useEffect, useRef, useState } from 'react';
import { Focusable, ModalRoot, Navigation, showModal } from '@decky/ui';
import { FaEllipsisH, FaMoon, FaPowerOff, FaRedoAlt } from 'react-icons/fa';
import { french, tr } from './i18n';
import * as power from './power';
import { refresh as gameNow } from './game';
import { useScale } from './friendsPage';
import { CX_CSS, confirmDestructive, cx, useCxGround } from './ui/console';
import { usePlaceLook } from './consoleLook';
import { PLACE } from './accent';
import { dialogLook } from './dialogLook';
import * as gdTransfers from './gamedeckTransfers';
import * as steam from './steam';
import * as voice from './voice';
import { current as discordCall } from './discordCall';
import * as mediadeck from './mediadeck';
import * as mx from './matrix/load';
import * as roster from './roster';

const ICONS: Record<power.Choice, JSX.Element> = { rest: <FaMoon />, off: <FaPowerOff />, reboot: <FaRedoAlt /> };

// A choice of the sheet is a line of a menu — the mint fill when focused, its words and icon in the
// colour the fill gives.
const CSS = `${CX_CSS}
.np-stop.cx-focus-row,.np-stop.cx-focus-row *{color:${cx.onAccent} !important;}`;

// One choice: its icon in one column, its name, what happens.
function Stop({ icon, title, body, verb, onActivate, start, k, quiet }: { icon: JSX.Element; title: string; body?: string; verb: string; onActivate: () => void; start?: boolean; k: number; quiet?: boolean }) {
  return (
    <Focusable className="np-stop cx-item" focusClassName="cx-focus-row" noFocusRing autoFocus={start} onActivate={onActivate} onOKActionDescription={verb}
      style={{ display: 'flex', alignItems: 'flex-start', gap: 16, padding: `${Math.round(16 * k)}px 20px`, borderRadius: 12, background: quiet ? 'transparent' : cx.surface }}>
      <span className="np-ic" style={{ width: 24, display: 'grid', placeItems: 'center', color: cx.dim, paddingTop: 2, flex: '0 0 auto' }}>{icon}</span>
      <span style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
        <span style={{ color: cx.text, fontSize: fontOf(20, k, 16), fontWeight: 600, lineHeight: 1.25 }}>{title}</span>
        {body && <span className="np-body" style={{ color: cx.dim, fontSize: fontOf(16, k, 16), lineHeight: 1.4 }}>{body}</span>}
      </span>
    </Focusable>
  );
}

function Sheet({ closeModal, start, failure }: { closeModal?: () => void; start?: power.Choice; failure?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const k = useScale(root);
  const accent = usePlaceLook(PLACE.home);   // the look of the home's place (accent.ts): the fill of a focused choice
  const ground = useCxGround(root, accent);   // on a light theme's dialog, the ink
  const [gaming] = useState(() => gameNow());
  const [can] = useState(() => power.can());
  const [freeze, setFreeze] = useState(false);
  // during a game, ConsoleDeck says whether its rest freezes the game (read once when the sheet opens)
  useEffect(() => { let alive = true; if (gaming && can.rest) void power.freezes().then((f) => { if (alive) setFreeze(f); }); return () => { alive = false; }; }, []);
  const list = power.rows(can, gaming, french, freeze);
  // What turning off or restarting would cut, read when the sheet opens (ConsoleDeck's update, asked once)
  const [update, setUpdate] = useState(false);
  useEffect(() => { let alive = true; void power.consoleDeckStatus().then((st) => { if (alive) setUpdate(power.updating(st)); }); return () => { alive = false; }; }, []);
  // A game or a transfer of the other plugins (DeckLink, SplitDeck, ROMDeck, GameDeck), from logind's locks
  const [held, setHeld] = useState<power.Held[]>([]);
  useEffect(() => { let alive = true; void power.pluginLocks().then((h) => { if (alive) setHeld(h); }); return () => { alive = false; }; }, []);
  const cuts = (): power.Busy => {
    const me = (() => { try { return roster.self(); } catch { return null; } })();
    const mc = (() => { try { return mx.current().call; } catch { return null; } })();
    return { gaming, online: !!me && !!(me.lobby || me.connect), update,
      call: (() => { try { return voice.current().state !== 'none'; } catch { return false; } })() || (!!mc && mc.state !== 'ended') || discordCall().call,
      media: !!mediadeck.read(), steam: steam.downloading() ? { pct: (() => { const n = steam.progress(); return n === undefined ? undefined : n * 100; })() } : null,
      jobs: power.jobsOf(gdTransfers.current()), held };
  };
  const [picked] = useState<power.Choice | null>(start || null);
  const [error] = useState(failure || '');
  const close = () => { try { closeModal?.(); } catch { /* gone */ } };
  // One form for a question that destroys: the sheet closes, the charter's question
  // (confirmDestructive) asks with what would be cut first, the focus on « Annuler »; B or « Annuler » bring the sheet
  // back on the choice made, a refusal brings it back with its words
  const pick = (id: power.Choice) => {
    const a = power.confirmation(id, gaming, french, cuts());
    close();
    void (async () => {
      if (a && !(await confirmDestructive({ title: a.title, loss: a.loss, body: a.body, confirm: a.verb, keep: tr('Annuler', 'Cancel') }, dialogLook()))) { openPowerSheet(true, id); return; }
      const r = await power.run(id);
      if (!r.ok) openPowerSheet(true, id, r.error || tr('La console n’a pas répondu.', 'The console did not answer.'));
    })();
  };
  const back = () => close();
  const more = () => { close(); try { Navigation.OpenPowerMenu(); } catch { /* Steam's menu is not there */ } };
  const first = list.findIndex((r) => !r.blocked);
  const text = { fontSize: fontOf(16, k, 16), lineHeight: 1.45 };
  return (
    // Steam's ModalRoot closes itself after onCancel when it holds closeModal: it is not given it, B is ours (back), and
    // `close` (closeModal from showModal) closes the sheet
    <ModalRoot onCancel={back}>
      <style>{CSS}</style>
      <div ref={root} style={{ display: 'flex', flexDirection: 'column', gap: Math.round(16 * k), minWidth: 'min(560px, 80vw)', ...accent, ...ground }}>
        <div style={{ color: cx.text, fontSize: fontOf(26, k, 20), fontWeight: 600 }}>{tr('Alimentation', 'Power')}</div>
        <Focusable flow-children="column" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {list.map((r, n) => r.blocked
            ? <div key={r.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 16, padding: `${Math.round(16 * k)}px 20px`, opacity: 0.72 }}>
              <span style={{ width: 24, display: 'grid', placeItems: 'center', color: cx.dim, paddingTop: 2, flex: '0 0 auto' }}>{ICONS[r.id]}</span>
              <span style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={{ color: cx.text, fontSize: fontOf(20, k, 16), fontWeight: 600 }}>{r.title}</span>
                <span style={{ ...text, color: cx.warn }}>{r.blocked}</span>
              </span>
            </div>
            : <Stop key={r.id} start={picked ? picked === r.id : n === first} icon={ICONS[r.id]} title={r.title} body={r.body} verb={r.title} onActivate={() => pick(r.id)} k={k} />)}
          <Stop start={first < 0} icon={<FaEllipsisH />} title={tr('Plus d’options', 'More options')} body={tr('Le menu d’alimentation de Steam.', 'Steam’s power menu.')}
            verb={tr('Ouvrir', 'Open')} onActivate={more} k={k} quiet />
        </Focusable>
        {error && <div style={{ ...text, color: cx.warn }}>{error}</div>}
      </div>
    </ModalRoot>
  );
}

/** The Power button of the home: NovaHome's sheet, or Steam's own menu when the setting says so (prefs.powerSheet). */
export function openPowerSheet(own: boolean, start?: power.Choice, failure?: string) {
  if (!own) { try { Navigation.OpenPowerMenu(); } catch { /* no menu */ } return; }
  showModal(<Sheet start={start} failure={failure} />);
}
