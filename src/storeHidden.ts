// The games hidden from Découvrir (« Masquer ce jeu », ≡ on a tile or a sheet). Each one is kept with its title, so that Options › « Jeux
// masqués » names it whatever the stores answer that day, and with every name the page may know it by: its tile, each offer of it, the
// same work on another console. The home's own list (hidden.ts, its Steam games) is read here, never written: a game hidden from the
// home is hidden from Découvrir too. Nothing here imports Steam or Decky: this file also runs as it is under Node.
import type { Hides, Merged } from './storeMerge';

export type HiddenGame = { title: string; ids: string[] };
export const MOST = 500, IDS = 24;

/** The list kept, checked: a title and one name at least each, the last `MOST` at most. */
export function cleanHidden(v: unknown): HiddenGame[] {
  const out: HiddenGame[] = [];
  for (const g of Array.isArray(v) ? v : []) {
    if (!g || typeof g !== 'object' || typeof (g as HiddenGame).title !== 'string') continue;
    const list = (g as HiddenGame).ids, ids = [...new Set((Array.isArray(list) ? list : []).filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 200))].slice(0, IDS);
    if (ids.length) out.push({ title: (g as HiddenGame).title.trim().slice(0, 160), ids });
  }
  return out.slice(-MOST);
}
/** Every name a tile's game goes by: its own, its offers', then those of the same work in another family. */
export function idsOf(t: Pick<Merged, 'key' | 'steam' | 'offers' | 'linked'>): string[] {
  const own = (m: Pick<Merged, 'key' | 'steam' | 'offers'>) => [m.key, ...(m.steam ? [`steam:${m.steam}`] : []), ...m.offers.map((o) => `${o.item.source}:${o.item.id}`)];
  return [...new Set([...own(t), ...(t.linked || []).flatMap(own)])].slice(0, IDS);
}
/** The list with this game added, last. */
export function hideGame(list: readonly HiddenGame[], t: Parameters<typeof idsOf>[0], title: string): HiddenGame[] {
  // (Steam's game of the library and of its store are one)
  const ids = idsOf(t), apps = appsOf({ title, ids }), same = (g: HiddenGame) => g.ids.some((i) => ids.includes(i)) || appsOf(g).some((a) => apps.includes(a));
  return cleanHidden([...list.filter((g) => !same(g)), { title, ids: [...ids, ...list.filter(same).flatMap((g) => g.ids)] }]);
}
/** The list without this one. */
export const showGame = (list: readonly HiddenGame[], g: HiddenGame): HiddenGame[] => list.filter((x) => x !== g && x.ids[0] !== g.ids[0]);

/** The library's games among them, by app id: « Ce soir » reads the library itself. */
const appOf = (id: string): number => { const m = /^(?:lib|library|steam):(-?\d+)$/.exec(id), n = m ? Number(m[1]) : 0; return Number.isInteger(n) && n !== 0 && Math.abs(n) <= 0xffffffff ? n >>> 0 : 0; };
export const appsOf = (g: HiddenGame): number[] => [...new Set(g.ids.map(appOf).filter(Boolean))];

let kept: { list: readonly HiddenGame[]; home: readonly number[]; hides: Hides } | null = null;
/** What the page leaves out: the home's hidden games and Découvrir's own; the same answer while neither list changed. */
export function hidesOf(p: { hidden: readonly number[]; hiddenStore: readonly HiddenGame[] }): Exclude<Hides, readonly number[]> {
  if (!kept || kept.list !== p.hiddenStore || kept.home !== p.hidden) {
    kept = { list: p.hiddenStore, home: p.hidden, hides: { apps: [...new Set([...p.hidden, ...p.hiddenStore.flatMap(appsOf)])], keys: new Set(p.hiddenStore.flatMap((g) => g.ids)) } };
  }
  return kept.hides as Exclude<Hides, readonly number[]>;
}

/** A line of Options › « Jeux masqués »: `home`, the app ids to take back from the home's list with it. */
export type HiddenLine = { id: string; title: string; home: number[]; game?: HiddenGame };
/** Every game hidden, the last one first: Découvrir's own, then those the home alone hides (`name`: what the library calls one). */
export function hiddenLines(p: { hidden: readonly number[]; hiddenStore: readonly HiddenGame[] }, name: (appid: number) => string): HiddenLine[] {
  const own = [...p.hiddenStore].reverse().map((g) => ({ id: g.ids[0], title: g.title, home: appsOf(g).filter((a) => p.hidden.includes(a)), game: g }));
  const said = new Set(own.flatMap((l) => l.home));
  return [...own, ...[...p.hidden].reverse().filter((a) => !said.has(a)).map((a) => ({ id: `home:${a}`, title: name(a), home: [a] }))];
}
/** The two lists once a line is shown again. */
export const showLine = (p: { hidden: number[]; hiddenStore: HiddenGame[] }, l: HiddenLine): { hidden: number[]; hiddenStore: HiddenGame[] } => ({
  hidden: l.home.length ? p.hidden.filter((a) => !l.home.includes(a)) : p.hidden, hiddenStore: l.game ? showGame(p.hiddenStore, l.game) : p.hiddenStore });
