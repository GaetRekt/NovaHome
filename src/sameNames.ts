// Two different games under one name on the same shelf (« Resident Evil 2 », four times: the one of 1998, the remake of 2019,
// two entries of the Catalogue): each tile then says what tells it apart, after its name — its console when it is not the
// others', else the year of its FIRST release (storeDetails.firstYear: never the day an old game came to a store), else the
// place it comes from. A name alone on its shelf is left as it is, and a game nothing tells apart too (never a number nor an
// id).
// Pure: nothing here imports Steam, Decky or React.
import { type Merged, consoleLabel, consoleSaid, family, norm, placeWords } from './storeMerge';

const platform = (t: Merged) => ((t.consoles?.length || 0) > 1 ? '' : family(t.platform) === 'pc' ? 'PC'
  : consoleSaid(t.platform, consoleLabel(t)));

/** What each tile of a shelf adds to its name, by key ('' never kept). `yearOf`: the year of the tile's first release, when
 *  sure; `nameOf`: its name as every door says it (storeDetails.shownName). The names are compared as they are read on a tile:
 *  case, accents and marks aside (a year in the name makes another name). */
export function namesApart(list: readonly Merged[], yearOf: (t: Merged) => number | undefined, fr: boolean, nameOf: (t: Merged) => string = (t) => t.title): Map<string, string> {
  const groups = new Map<string, Merged[]>(), out = new Map<string, string>();
  for (const t of list) {
    const k = norm(nameOf(t));
    if (!k) continue;
    const g = groups.get(k) || [];
    if (!g.some((x) => x.key === t.key)) g.push(t);
    groups.set(k, g);
  }
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    const marks = g.map((t) => ({ t, on: platform(t), year: yearOf(t), place: placeWords(t.offers[0], fr) }));
    const several = new Set(marks.map((m) => m.on)).size > 1;
    for (const m of marks) {
      const peers = marks.filter((x) => x !== m && x.on === m.on);
      if (several && !peers.length) { if (m.on) out.set(m.t.key, m.on); continue; }
      // the console first when the shelf mixes them, then the year (alone in telling two games of one console apart)
      const words = m.year ? String(m.year) : peers.some((x) => x.place !== m.place) ? m.place : '';
      const twin = !!m.year && peers.some((x) => x.year === m.year && x.place !== m.place);
      const say = [several ? m.on : '', words, twin ? m.place : ''].filter(Boolean).join(', ');
      if (say) out.set(m.t.key, say);
    }
  }
  return out;
}
/** A tile's name with what tells it apart: « Resident Evil 2 (2019) ». */
export const nameWith = (name: string, note: string | undefined) => (note ? `${name} (${note})` : name);
