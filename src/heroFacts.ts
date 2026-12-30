// What stands under the logo of the game in focus (two facts at most, and nothing that
// points at another device): one state when there is one — running, being installed, a warning — then the two most
// useful facts, in this order: friends playing it now, where it comes from (a console of ROMDeck, a launcher) or how it
// plays with a controller, how far it is in its length (its length alone when never played), when it was played last, its length, the time played, its
// size. The achievements keep their gauge under them.
// Nothing here imports Steam or Decky: this file also runs as it is under Node.

export type FactKey = 'here' | 'origin' | 'compat' | 'hltb' | 'last' | 'hours' | 'size';
export type Fact = { key: FactKey; text: string; tone: 'ac' | 'plain' };
export type StateKey = 'running' | 'installing' | 'warning';
export type State = { key: StateKey; text: string };

export type Known = {
  running?: string; installing?: string; warning?: string;
  here?: string; origin?: string; compat?: { label: string; tone: 'ac' | 'plain' };
  /** how far the game is in its length (« 6 h jouées, environ 12 h pour finir »), or the length of a game never played */ hltb?: string;
  /** the length of a game played, after its last session */ length?: string; last?: string; hours?: string; size?: string;
};

export const MOST = 2;

/** The one state shown, the worst first: running, then being installed, then a warning (not installed, storage offline). */
export function stateOf(k: Known): State | null {
  if (k.running) return { key: 'running', text: k.running };
  if (k.installing) return { key: 'installing', text: k.installing };
  if (k.warning) return { key: 'warning', text: k.warning };
  return null;
}

/** The facts shown, `most` at most, in their order of use. « Played … » is left out while the game runs. */
export function facts(k: Known, most = MOST): Fact[] {
  const all: Fact[] = [];
  if (k.here) all.push({ key: 'here', text: k.here, tone: 'ac' });
  if (k.origin) all.push({ key: 'origin', text: k.origin, tone: 'ac' });
  else if (k.compat) all.push({ key: 'compat', text: k.compat.label, tone: k.compat.tone });
  if (k.hltb) all.push({ key: 'hltb', text: k.hltb, tone: 'plain' });
  if (k.last && !k.running) all.push({ key: 'last', text: k.last, tone: 'plain' });
  if (k.length && !k.hltb) all.push({ key: 'hltb', text: k.length, tone: 'plain' });
  if (k.hours) all.push({ key: 'hours', text: k.hours, tone: 'plain' });
  if (k.size) all.push({ key: 'size', text: k.size, tone: 'plain' });
  return all.slice(0, Math.max(0, most));
}
