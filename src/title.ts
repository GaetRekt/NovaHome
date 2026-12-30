// The title a shortcut shows on the home.
// Nothing here imports Steam or Decky: this file also runs as it is under Node.
/** A shortcut's name without the technical edition GameDeck writes after « · » (« Unreal Tournament 2004 ·
 *  OldUnreal » → « Unreal Tournament 2004 », edition « OldUnreal »). Only for a shortcut (`shortcut`), only a short last part
 *  (28 characters, 3 words at most), never the whole name. A Steam game keeps its name as Steam gives it. */
export function titleOf(name: string, shortcut: boolean): { title: string; edition: string } {
  const full = String(name ?? '').replace(/\s+/g, ' ').trim();
  if (!shortcut) return { title: full, edition: '' };
  const at = full.lastIndexOf(' · ');
  if (at <= 0) return { title: full, edition: '' };
  const title = full.slice(0, at).trim(), edition = full.slice(at + 3).trim();
  if (!title || !edition || edition.length > 28 || edition.split(' ').length > 3) return { title: full, edition: '' };
  return { title, edition };
}
