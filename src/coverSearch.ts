// A console game that came with a banner alone (the Catalogue's Tears of the Kingdom, Mario Kart World, Super Mario Bros. Wonder)
// gets the box Consoles has of the same work. A search for « mario » does not always bring that work back from Consoles: its very
// title is then asked of it, once, one game after the other, never during a game; only the work of the same IGDB number lends its
// box (storeMerge.lendCovers reads what was found). Nothing is written: kept while the plugin lives.
// Pure: nothing here imports Steam, Decky or React.
import { type Merged, coverKeys, coverLent, family, noteCover, pictured, sheetQuery } from './storeMerge';
import type { StoreItem } from './ui/novaStores';

/** How many games a page asks for, and how long one that Consoles did not know waits before it is asked again. */
export const COVERS_A_PAGE = 8, COVERS_AGAIN_MS = 30 * 60_000;
/** Whether a tile waits for a cover: a console game identified, which has a wide picture alone. */
export const lacksCover = (t: Merged) => family(t.platform) !== 'pc' && !!t.igdb?.length && pictured(t) && !t.art?.portrait && !coverLent(t);
/** Among a source's answers, the box of that very work: the one of the same console first. */
export function boxOf(t: Merged, items: readonly StoreItem[]): string {
  const keys = coverKeys(t), its = items.filter((i) => !!i.art?.portrait && !!i.keys?.igdb && coverKeys({ title: i.title, platform: i.platform, igdb: [i.keys.igdb] }).some((k) => keys.includes(k)));
  return (its.find((i) => family(i.platform) === family(t.platform)) || its[0])?.art?.portrait || '';
}
/** `find`: Consoles' answer to a title (null: none came); `told`: a box was found. */
export function makeCoverSearch(o: { find: (title: string) => Promise<StoreItem[] | null>; told: () => void; playing: () => boolean; now?: () => number }) {
  const asked = new Map<string, number>(), now = o.now || (() => Date.now());
  let line: Promise<void> = Promise.resolve();
  return (tiles: readonly Merged[]): Promise<void> => {
    if (o.playing()) return line;
    const wait = tiles.filter((t) => lacksCover(t) && now() - (asked.get(t.key) ?? -Infinity) >= COVERS_AGAIN_MS).slice(0, COVERS_A_PAGE);
    if (asked.size > 800) asked.clear();
    for (const t of wait) asked.set(t.key, now());
    for (const t of wait) line = line.then(async () => {
      if (o.playing()) { asked.delete(t.key); return; }
      const got = await o.find(sheetQuery(t.title)).catch(() => null);
      if (!got) { asked.delete(t.key); return; }   // no answer: asked again at the next page drawn
      const url = boxOf(t, got);
      if (url) { noteCover(t, url); o.told(); }
    });
    return line;
  };
}
