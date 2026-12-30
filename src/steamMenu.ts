// « Découvrir » in Steam's main menu (the Steam button), while the player keeps it there (`steamMenu`, on by default): the panel and
// Découvrir › Options turn it off and on at once. How it is put there and its place among the others: shared/steamMenuEntry.ts, the
// same file as MediaDeck's.
import { getGamepadNavigationTrees } from '@decky/ui';
import { DISCOVER, enterDiscover } from './discover';
import { onGameActivity, playing } from './game';
import { tr } from './i18n';
import { CHANGED, prefs } from './prefs';
import { steamMenuEntry } from './shared/steamMenuEntry';

export function startMenuEntry(host: Parameters<typeof steamMenuEntry>[1] = {}): () => void {
  const entry = steamMenuEntry({ key: 'novahome-discover', route: DISCOVER, label: () => tr('Découvrir', 'Discover'), onOpen: () => enterDiscover(),
    // a compass, as on the home
    paths: ['M18 4a14 14 0 1 0 0 28a14 14 0 1 0 0 -28', 'M23.5 12.5l-3.2 7.8l-7.8 3.2l3.2 -7.8z'] },
  { trees: () => getGamepadNavigationTrees() as any[], onGame: onGameActivity, playing, ...host });
  const follow = () => entry.sync(prefs().steamMenu);
  follow();
  window.addEventListener?.(CHANGED, follow);
  return () => { window.removeEventListener?.(CHANGED, follow); entry.stop(); };
}
