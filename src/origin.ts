// Games without Steam on the home:
// - where a shortcut comes from, said under its title like ROMDeck's console: « Epic · Heroic », « GOG », « GameDeck »…
// read from the shortcut's target and launch options as Steam keeps them (nothing asked to any launcher);
// - the shortcuts whose program no longer exists (a launcher that
// has been removed) are left out of the
// home: the backend (`missing_exes`) says which targets are gone, never for a drive that is simply not plugged in (that
// game keeps its tile). They stay in Steam's library.
// Nothing here imports Steam or Decky: this file also runs as it is under Node.

const STORES: Record<string, string> = { legendary: 'Epic', epic: 'Epic', gog: 'GOG', nile: 'Amazon', amazon: 'Amazon' };

/** Where a shortcut comes from, in a few words; '' when its target says nothing known. */
export function origin(exe: string, options = ''): string {
  const e = String(exe || '').toLowerCase(), o = String(options || '').toLowerCase(), both = `${e} ${o}`;
  if (/heroic/.test(both)) {
    const runner = /runner=([a-z]+)/.exec(o)?.[1] || /heroic:\/\/launch\/([a-z]+)\//.exec(o)?.[1] || '';
    const store = STORES[runner];
    return store ? `${store} · Heroic` : 'Heroic';
  }
  if (/\/gamedeck\/launchers\//.test(e)) return 'GameDeck';
  if (/\/romdeck\/launchers\//.test(e)) return 'ROMDeck';
  if (/lutris/.test(both)) return 'Lutris';
  if (/minigalaxy/.test(both)) return 'GOG · Minigalaxy';
  if (/\blegendary\b/.test(both)) return 'Epic';
  if (/\bnile\b/.test(both)) return 'Amazon';
  if (/bottles/.test(both)) return 'Bottles';
  if (/io\.itch\.itch|\/itch\b/.test(both)) return 'itch.io';
  if (/emudeck|es-de\b|emulationstation/.test(both)) return 'EmuDeck';
  return '';
}

/** What the screen may say of where a shortcut comes from —
 *  a store (« Epic », « GOG », « Amazon », « itch.io »), or the console's place for a plugin's game (« Catalogue » for
 *  GameDeck's, « Consoles » for ROMDeck's); never a tool's or a plugin's name (« Heroic », « Lutris », « OldUnreal »,
 *  « GameDeck »): '' then. `fr`: the language of the places. */
export function placeOf(where: string, fr: boolean): string {
  const w = String(where || '').trim();
  if (!w) return '';
  if (w === 'GameDeck') return fr ? 'Catalogue' : 'Catalog';
  if (w === 'ROMDeck') return 'Consoles';
  const store = w.split(/\s+·\s+/)[0];
  return ['Epic', 'GOG', 'Amazon', 'itch.io'].includes(store) ? store : '';
}

/** The Steam game a community client's shortcut plays, for its pictures from Steam (its library
 *  cover and header on Steam's servers), when the edition GameDeck writes after « · » is a known client and the title is
 *  that game's: OldUnreal's « Unreal Tournament (GOTY) » is Steam's Unreal Tournament: Game of the Year Edition (13240),
 *  its « Unreal Tournament 2004 » Steam's Unreal Tournament 2004: Editor's Choice Edition (13230). Nothing else is guessed
 *  (a title alone is no proof: « Doom » is two games). 0 when not known. */
const CLIENT_GAMES: Record<string, Record<string, number>> = {
  oldunreal: { 'unreal tournament goty': 13240, 'unreal tournament': 13240, 'unreal tournament 2004': 13230 },
};
export function steamGameOf(title: string, edition: string): number {
  const games = CLIENT_GAMES[String(edition || '').trim().toLowerCase()];
  if (!games) return 0;
  const key = String(title || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  return games[key] || 0;
}

/** The target as a path: Steam keeps it between quotes; '' when it is not an absolute path (a command, a flatpak id). */
export function pathOf(exe: string): string {
  const s = String(exe || '').trim().replace(/^"(.*)"$/, '$1').trim();
  return s.startsWith('/') ? s : '';
}

// Known dead shortcuts, kept between two starts of Steam so that the home leaves them out at once; checked again each
// session (a program put back shows its tile again).
// So are the games GameDeck knows without their files (GONE): they do not come from the library into the strip.
const KEY = 'nova-home-dead';
export const GONE = 'nova-home-gone';
export function loadDead(store: any = globalThis.localStorage, key = KEY): Set<number> {
  try { const v = JSON.parse(store?.getItem?.(key) || '[]'); return new Set(Array.isArray(v) ? v.map((n) => Number(n) >>> 0).filter((n) => n > 0).slice(0, 2000) : []); }
  catch { return new Set(); }
}
export function saveDead(ids: Set<number>, store: any = globalThis.localStorage, key = KEY) {
  try { store?.setItem?.(key, JSON.stringify([...ids].slice(0, 2000))); } catch { /* kept for this session */ }
}

/** The new set of dead shortcuts once some were checked: `checked` ids with their answer (true: the program is gone). */
export function merge(was: Set<number>, checked: Map<number, boolean>): Set<number> {
  const next = new Set(was);
  for (const [id, gone] of checked) { if (gone) next.add(id >>> 0); else next.delete(id >>> 0); }
  return next;
}
export const sameSet = (a: Set<number>, b: Set<number>) => a.size === b.size && [...a].every((x) => b.has(x));
