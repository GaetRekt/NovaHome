// The sheet « Switch profile » (profile.ts), opened from the round buttons of the home. Steam's own dialog
// (ConfirmModal), so the controller and B work as everywhere in Steam. The accounts remembered on the console are shown
// as Steam's sign-in screen will show them (persona name, avatar or initial); nothing is typed for the player, no password
// is ever asked or written: Steam restarts on its own sign-in screen and the player chooses there.
import { useEffect, useState } from 'react';
import { ConfirmModal, Navigation, showModal } from '@decky/ui';
import { DIALOG_CLASS, DialogLook } from './dialogLook';
import { french, tr } from './i18n';
import * as profile from './profile';
import { fontOf } from './layout';
import { screenK } from './friendsPage';
import { CxDialogBody, cx, cxMix } from './ui/console';

// The charter's tokens
const SOFT = cxMix(cx.text, 64), WARN = cx.warn;

function Face({ a, k }: { a: profile.Account; k: number }) {
  const [broken, setBroken] = useState(false);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, padding: '8px 12px 8px 8px', borderRadius: 12,
      background: a.current ? `color-mix(in srgb, ${cx.accent} 16%, ${cx.surface})` : cx.surface,
      border: `1px solid ${a.current ? cxMix(cx.accent, 50) : cx.line}` }}>
      {a.avatar && !broken
        ? <img src={a.avatar} onError={() => setBroken(true)} draggable={false} style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'cover', flex: '0 0 auto' }} />
        : <span style={{ width: 40, height: 40, borderRadius: 8, display: 'grid', placeItems: 'center', flex: '0 0 auto', background: cxMix(cx.text, 10), color: cx.text, fontSize: fontOf(18, 1), fontWeight: 600 }}>{profile.initial(a.name)}</span>}
      <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0, lineHeight: 1.25 }}>
        <span style={{ color: cx.text, fontSize: fontOf(16, 1), fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.name}</span>
        {a.current && <span style={{ color: SOFT, fontSize: fontOf(16, k) }}>{tr('Profil actuel', 'Current profile')}</span>}
      </span>
    </div>
  );
}

function Sheet({ closeModal, now }: { closeModal?: () => void; now: () => profile.Blocker }) {
  const can = profile.can();
  const k = screenK();   // The small texts follow the screen, as the rest
  const [block, setBlock] = useState<profile.Blocker>(now);
  const [people, setPeople] = useState<profile.Account[]>([]);
  useEffect(() => {
    let alive = true;
    if (can.list) void profile.remembered().then((l) => { if (alive) setPeople(l); });
    // what forbids it is read again while the sheet is open (a download that ends, a game that starts)
    const id = setInterval(() => setBlock(now()), 1000);
    return () => { alive = false; clearInterval(id); };
  }, []);

  if (!can.change) {
    return <ConfirmModal closeModal={closeModal} className={DIALOG_CLASS} bAlertDialog strTitle={tr('Changer de profil', 'Switch profile')}
      strOKButtonText={tr('Paramètres de Steam', 'Steam settings')} onOK={() => Navigation.Navigate('/settings')}
      strDescription={<CxDialogBody style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: fontOf(16, 1), lineHeight: 1.45, color: 'inherit' }}><DialogLook />
        <span>{tr('Cette version de Steam ne laisse pas revenir à son écran de connexion d’ici.', 'This version of Steam can’t open its sign-in screen from here.')}</span>
        <span style={{ color: SOFT }}>{tr('Le changement de compte se fait depuis les paramètres de Steam ; Steam redémarre alors sur son écran de connexion, où l’on choisit l’autre compte.',
          'To switch accounts, use Steam’s settings: Steam restarts on its sign-in screen, where you pick the other account.')}</span>
      </CxDialogBody>} />;
  }

  const go = () => {
    const b = now();
    if (b) { setBlock(b); return; }
    profile.switchNow(b);
  };
  return <ConfirmModal closeModal={closeModal} className={DIALOG_CLASS} strTitle={tr('Changer de profil', 'Switch profile')} bOKDisabled={!!block} bDestructiveWarning
    strOKButtonText={tr('Redémarrer Steam', 'Restart Steam')} strCancelButtonText={tr('Annuler', 'Cancel')} onOK={go}
    strDescription={<CxDialogBody style={{ display: 'flex', flexDirection: 'column', gap: 16, fontSize: fontOf(16, 1), lineHeight: 1.45, color: 'inherit' }}><DialogLook />
      <span>{tr('Steam va redémarrer sur son écran de connexion, où se choisit le compte. Les jeux en cours seront fermés.',
        'Steam will restart on its sign-in screen, where you choose the account. Running games will be closed.')}</span>
      {people.length > 0 && <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <span style={{ color: SOFT, fontSize: fontOf(16, k) }}>{tr('Comptes mémorisés sur cette console', 'Accounts remembered on this console')}</span>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 8 }}>{people.map((a, n) => <Face key={n} a={a} k={k} />)}</div>
      </div>}
      {block && <span style={{ display: 'flex', gap: 10, alignItems: 'baseline', color: WARN }}>
        <span style={{ width: 8, height: 8, borderRadius: 2, background: WARN, flex: '0 0 auto', transform: 'translateY(-1px)' }} />{profile.refusal(block, french)}</span>}
      <span style={{ color: SOFT, fontSize: fontOf(16, k) }}>{tr('Aucun mot de passe n’est demandé ni enregistré ici.', 'No password is asked for nor stored here.')}</span>
    </CxDialogBody>} />;
}

/** Opens the sheet; `now` says what forbids the switch at this instant (a game, a download, a call). */
export function openProfileSheet(now: () => profile.Blocker) {
  showModal(<Sheet now={now} />);
}
