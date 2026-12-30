// NovaHome's notifications: through the console's one queue when ConsoleDeck runs (ui/novaNotify.ts) —
// one at a time, at the place and for the time chosen in ConsoleDeck › Apparence, held during a game under its « Ne pas
// déranger » unless urgent (a call ringing) — and with Decky's toaster as before when it does not.
import { createElement } from 'react';
import { toaster } from '@decky/api';
import { FaHome } from 'react-icons/fa';
import { novaSend } from './ui/novaNotify';
import { CX_ACCENT_DEFAULT, CX_STEAM_SOUNDS, cxLevelOf, cxSoundOf, type CxLevel } from './ui/charter';
import { holdToast } from './matrix/policy';

// NovaHome's icon as the charter draws it (ui/console.tsx's toastLogo, written here without JSX: matrix/load.ts, which uses
// this file, is also checked by the build of dist/matrix.js, which has no JSX).
const logo = () => createElement(FaHome, { style: { width: '100%', height: '100%', padding: '18%', boxSizing: 'border-box', color: `var(--cx-accent, ${CX_ACCENT_DEFAULT})` } });

/** Who plays a file of Steam's interface (ui/console.tsx cxPlayUiSound, given by index.tsx: this
 *  file has no JSX and cannot import it). Without it, or when Steam's playback is not found, false. */
let playUi: (file: string) => boolean = () => false;
export const playUiWith = (fn: (file: string) => boolean) => { playUi = fn; };
const play = (file: string) => { try { return playUi(file) === true; } catch { return false; } };

export type Toast = { title: string; body: string; onClick?: () => void; urgent?: boolean; key?: string; duration?: number; level?: CxLevel };

/** True when ConsoleDeck took it (shown, queued or held); false when NovaHome drew it itself.
 * Its sound follows `level` — 'info' silent, 'action' and 'error' a short sound, 'call' the ring —
 * never its place; without `level`, an urgent one is 'action' and the rest 'info'. Decky's toaster is always told
 * `playSound` (it plays one for every toast otherwise); Steam's sound numbers of the charter (no JSX may be imported here). */
export function novaToast(t: Toast): boolean {
  const level = cxLevelOf(t);
  if (novaSend({ source: 'NovaHome', title: t.title, body: t.body, onClick: t.onClick, urgent: t.urgent, key: t.key, logo: logo(), level })) return true;
  let sound = cxSoundOf(level);
  // An error plays its own file (deck_ui_misc_08) through Steam's playback, its toast silent — the short sound if that
  // playback is missing; before, without ConsoleDeck, the file was dropped and the error toast made no sound at all
  if (sound.file && !play(sound.file)) sound = { playSound: true, sound: 'ToastMisc' };
  try {
    toaster.toast({ title: t.title, body: t.body, logo: logo(), playSound: sound.playSound, ...(sound.sound ? { sound: CX_STEAM_SOUNDS[sound.sound] } : {}),
      ...(t.onClick ? { onClick: t.onClick } : {}), ...(t.duration ? { duration: t.duration } : {}) } as any);
  } catch { /* no toaster */ }
  return false;
}

/** A notification that stays while something lasts (a Matrix call ringing during a game, policy.ts ringNotice):
 *  Steam's own toast through Decky's toaster — ConsoleDeck's queue can neither keep one up nor take it back — with the
 *  ring's sound, held on screen by Steam's `fnNotificationResolved` until `dismiss`, which takes it off the screen, out of
 *  the notification centre and out of Steam's queue by a mark of its own — never Decky's dismiss, which takes out the newest
 *  toast of any plugin (policy.ts holdToast). One entry in the notification centre, gone with it. */
export function liveToast(t: Toast, ms: number): { dismiss: () => void } | null {
  const s = cxSoundOf(cxLevelOf(t));
  try {
    return holdToast((extra) => toaster.toast({ title: t.title, body: t.body, logo: logo(), playSound: s.playSound, ...(s.sound ? { sound: CX_STEAM_SOUNDS[s.sound] } : {}),
      ...(t.onClick ? { onClick: t.onClick } : {}), duration: ms, critical: true, ...extra } as any), (globalThis as any).NotificationStore);
  } catch { return null; }
}
