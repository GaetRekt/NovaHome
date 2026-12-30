// What the console has installed, whatever its source calls it. A game of the
// Steam Store installed as a shortcut (Cyberpunk 2077 by GameDeck) or a ROM of ROMDeck installed as its shortcut (Nova the
// Squirrel) is installed: never offered as a discovery, never « À acheter ». Read from Steam's library (its installed games
// and its shortcuts, the hidden ones too), ROMDeck's shortcuts (their console) and GameDeck's library (the store's app id
// of each game it installed); a shortcut known not to be installed is left out — GameDeck's waiting launcher of a game not
// installed, a program gone (steam.notInstalled, steam.deadOf). Read at most every minute, never during a game; the index
// itself is storeMerge.hereOf.
import { type Here, NOWHERE, hereOf, type HereApp } from './storeMerge';
import * as steam from './steam';
import { currentStoreIds, readLibrary } from './gameDeckLibrary';
import { currentPlatforms, readPlatforms } from './romDeckPlatforms';
import { playing } from './game';

declare const collectionStore: any;

let snap: Here = NOWHERE, at = 0;
let pending: Promise<Here> | null = null;
/** The index as last read (NOWHERE before the first reading). */
export const here = (): Here => snap;

/** Every game of Steam's library, the hidden ones too (a hidden game is still installed). */
function allGames(): HereApp[] {
  try {
    const c = collectionStore?.GetCollection?.('type-games');
    const list = [...(c?.allApps ?? c?.visibleApps ?? [])];
    return list.length ? list : steam.library();
  } catch { return steam.library(); }
}

/** The index read again when it is older than a minute (`force`: now); `told` once it changed. */
export function refreshHere(told?: () => void, force = false): Promise<Here> {
  if (pending) return pending.then((h) => { told?.(); return h; });
  if (!force && (Date.now() - at < 60000 || playing())) return Promise.resolve(snap);
  pending = (async () => {
    const apps = allGames();
    const shortcuts = apps.filter((a) => a.app_type === steam.SHORTCUT) as steam.App[];
    const [platforms, , waiting, dead] = await Promise.all([readPlatforms().catch(() => currentPlatforms()), readLibrary().catch(() => undefined),
      steam.notInstalled(shortcuts).catch(() => new Set<number>()), steam.deadOf(shortcuts).catch(() => new Map<number, boolean>())]);
    const gone = new Set<number>([...waiting].map((id) => id >>> 0));
    for (const [id, d] of dead) if (d) gone.add(id >>> 0);
    snap = hereOf(apps, (id) => platforms.get(id >>> 0)?.system, gone, currentStoreIds());
    at = Date.now();
    return snap;
  })().catch(() => snap).finally(() => { pending = null; });
  return pending.then((h) => { told?.(); return h; });
}
