// « Hide from Home », per game, from the ≡ menu of a tile. A game hidden leaves the strip, « Resume » and the
// row of a collection; it stays in Steam's library, untouched (nothing is written to Steam: the list is one of NovaHome's
// choices, kept in Steam's browser with the others, prefs.ts). « Show everything again » in the quick access menu empties
// it. A shortcut's id may come signed or unsigned: both are the same game.
// Nothing here imports Steam or Decky: this file also runs as it is under Node.
export const MAX = 500;

const id = (v: any): number => { const n = Number(v); return Number.isInteger(n) && n !== 0 && Math.abs(n) <= 0xffffffff ? n >>> 0 : 0; };

/** The ids kept, checked: whole numbers, once each, unsigned, the last `MAX` at most. */
export function ids(v: any): number[] {
  const out: number[] = [];
  for (const x of Array.isArray(v) ? v : []) { const n = id(x); if (n && !out.includes(n)) out.push(n); }
  return out.slice(-MAX);
}

/** The list with this game added (its id unsigned; already there: unchanged). */
export const hide = (list: any, appid: any): number[] => { const n = id(appid), l = ids(list); return n && !l.includes(n) ? ids([...l, n]) : l; };

/** Whether a game is hidden. */
export const isHidden = (list: number[], appid: any): boolean => { const n = id(appid); return !!n && list.includes(n); };

/** The games that are not hidden, in their order. */
export function without<T extends { appid: number }>(apps: T[] | null | undefined, list: number[]): T[] {
  const set = new Set((Array.isArray(list) ? list : []).map(id).filter(Boolean));
  return (Array.isArray(apps) ? apps : []).filter((a) => a && !set.has(id(a.appid)));
}

/** Restore focus to a neighbour, or to the library when the games strip becomes empty. */
export function neighbour(order: number[], appid: number, row: 'g' | 'c' = 'g'): string {
  const at = order.indexOf(appid);
  if (at < 0) return '';
  const to = order[at + 1] ?? order[at - 1];
  return to !== undefined ? row + to : row === 'g' ? 'a:lib' : '';
}
