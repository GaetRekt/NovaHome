// « Discord » at the head of NovaHome's quick access panel, over a game too, while Discord is open: the call in progress, the
// microphone (the console's own, muted by the system), the page, and « Close ». Nothing without Discord open. Discord kept by
// Steamcord has its own panel: only a call is said here, without « Close » (its panel hangs up).
import { useEffect, useState } from 'react';
import { ButtonItem, Field, Navigation, PanelSection, PanelSectionRow } from '@decky/ui';
import * as call from './discordCall';
import * as d from './discord';
import * as voice from './voice';
import { hasSteamcord, openDiscord } from './apps';
import { tr } from './i18n';

export function useDiscordCall(): { open: boolean; call: call.Call } {
  const [, again] = useState(0);
  useEffect(() => { const f = () => again((n) => n + 1); const a = d.onChange(f), b = call.onChange(f); return () => { a(); b(); }; }, []);
  const c = call.current();
  return { open: d.current() !== 'closed' || c.call, call: c };
}

export function DiscordCard() {
  const { open, call: c } = useDiscordCall();
  const [, tick] = useState(0);
  useEffect(() => { if (open) void call.read(); }, [open]);
  useEffect(() => { if (!c.call) return; const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t); }, [c.call]);
  if (!open) return null;
  const site = d.current() !== 'closed';
  return (
    <PanelSection title="Discord">
      <PanelSectionRow><Field label={c.call ? tr(`Appel en cours · ${voice.length(Date.now() - c.since)}`, `Call in progress · ${voice.length(Date.now() - c.since)}`) : tr('Ouvert en arrière-plan', 'Open in the background')}
        description={c.muted ? tr('Votre micro est coupé.', 'Your microphone is muted.')
          : c.call || hasSteamcord() ? undefined : tr('En appel, vous entendez les autres ; Steam ne donne pas le micro aux sites.', 'In a call you hear the others; Steam does not give websites the microphone.')} /></PanelSectionRow>
      {c.mic && <PanelSectionRow><ButtonItem layout="below" onClick={() => void call.mute(!c.muted)}>{c.muted ? tr('Rétablir le micro', 'Unmute the microphone') : tr('Couper le micro', 'Mute the microphone')}</ButtonItem></PanelSectionRow>}
      <PanelSectionRow><ButtonItem layout="below" onClick={() => { openDiscord(); Navigation.CloseSideMenus(); }}>{tr('Ouvrir Discord', 'Open Discord')}</ButtonItem></PanelSectionRow>
      {site && <PanelSectionRow><ButtonItem layout="below" description={c.call ? tr('L’appel en cours s’arrête.', 'The call in progress ends.') : tr('Environ 570 Mo de mémoire sont rendus. Si vous êtes en appel, il s’arrête.', 'Frees about 570 MB of memory. A call in progress ends.')}
        onClick={() => { d.close(); Navigation.CloseSideMenus(); }}>{tr('Fermer Discord', 'Close Discord')}</ButtonItem></PanelSectionRow>}
    </PanelSection>
  );
}
