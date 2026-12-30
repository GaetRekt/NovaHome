// A Matrix call out of a game rings like a phone: its own sheet, Steam's dialog (A
// Answer, B Decline, as everywhere in Steam), and a ring that repeats while it rings. matrix/load.ts says when (policy.ts
// `turn`); the sheet and the ring stop as soon as the call stops ringing — answered here or elsewhere, declined, given up.
// During a game there is no sheet: an urgent notification rings instead (load.ts).
import { ConfirmModal, Navigation, showModal } from '@decky/ui';
import { DIALOG_CLASS, DialogLook } from './dialogLook';
import { PLACE } from './accent';
import type { CallView } from './matrix/engine';
import * as mx from './matrix/load';
import { tr } from './i18n';
import * as chat from './chat';
import { ring as ringPlan } from './ringTone';
import { ringingIn } from './matrix/policy';

let shown: { Close: () => void } | null = null;
let tone: { stop: () => void } | null = null;

// The ring: two short tones, then silence, again and again (ringTone.ts says the pattern), quiet enough for a living room.
// Played by the page's own audio (WebAudio); nothing when Steam's page cannot play sound.
function startTone(): { stop: () => void } | null {
  try {
    const Ctx = (globalThis as any).AudioContext || (globalThis as any).webkitAudioContext;
    if (!Ctx) return null;
    const ctx = new Ctx();
    let timer: any = 0, over = false;
    const burst = () => {
      if (over) return;
      const t0 = ctx.currentTime + 0.02;
      for (const n of ringPlan.notes) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = n.hz;
        g.gain.setValueAtTime(0, t0 + n.at);
        g.gain.linearRampToValueAtTime(ringPlan.volume, t0 + n.at + 0.02);
        g.gain.setValueAtTime(ringPlan.volume, t0 + n.at + n.length - 0.03);
        g.gain.linearRampToValueAtTime(0, t0 + n.at + n.length);
        o.connect(g); g.connect(ctx.destination);
        o.start(t0 + n.at); o.stop(t0 + n.at + n.length + 0.02);
      }
      timer = setTimeout(burst, ringPlan.every * 1000);
    };
    void ctx.resume?.();
    burst();
    // a call rings a minute at most (Matrix's invite lifetime): the ring stops by itself after that in any case
    const cap = setTimeout(() => stop(), ringPlan.most * 1000);
    const stop = () => { if (over) return; over = true; clearTimeout(timer); clearTimeout(cap); try { void ctx.close(); } catch { /* closed */ } };
    return { stop };
  } catch { return null; }
}

function quiet() {
  try { tone?.stop(); } catch { /* stopped */ }
  tone = null;
  const s = shown; shown = null;
  try { s?.Close(); } catch { /* closed by B or A */ }
}

function ring(c: CallView) {
  quiet();
  const video = c.video;
  const answer = (withVideo: boolean) => {
    quiet();
    void mx.engineNow()?.answer(withVideo).catch(() => undefined);
    // the call on screen: its conversation, where the microphone, the camera and « Hang up » are
    try { chat.wantRoom(c.roomId); Navigation.Navigate(chat.ROUTE); } catch { /* left here */ }
  };
  tone = startTone();
  shown = showModal(<ConfirmModal className={DIALOG_CLASS} strTitle={tr(`${c.peer || 'Un ami'} vous appelle`, `${c.peer || 'Your friend'} is calling you`)}
    // NovaHome's accent on the sheet, not Steam's blue (dialogLook.tsx)
    strDescription={<>{video ? tr('Appel vidéo Matrix. Il est pris en vocal ; la caméra s’ajoute ensuite depuis la discussion.', 'Matrix video call. You answer with voice; the camera can be turned on from the chat.')
      : tr('Appel vocal Matrix.', 'Matrix voice call.')}<DialogLook place={PLACE.call} /></>}
    strOKButtonText={tr('Répondre', 'Answer')} strCancelButtonText={tr('Refuser', 'Decline')}
    onOK={() => answer(false)}
    // B declines only a call still ringing: the sheet closed because the call was answered or over never hangs up
    onCancel={() => { const ringing = ringingIn(mx.current().call); quiet(); if (ringing) mx.hangup(); }} />);
}

/** Started with the plugin; returns what stops it. */
export function startCallSheet(): () => void {
  mx.onRing({ ring, quiet });
  return () => { mx.onRing(null); quiet(); };
}
