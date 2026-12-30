// ROMDeck gives, as
// a game's « hero » and « header », a capture of the game cut to 16 : 9 when its catalogue has no art (GameSourceHub's own
// pictures: `artwork_meta.hero.provider` « gamesourcehub », 940 × 529 on the console), and libretro's thumbnails are title
// screens and snaps. Such a picture is no art: it never stands as a tile's wide picture (`hero`, `landscape`) — the tile
// takes its cover on the console's card, or art from elsewhere. It is kept apart here, by item, so that a page may still
// show it whole on the console's card (« a wide picture standing whole in it », discover.tsx), never full-bleed.
// The contract nova.stores is not touched (its items keep portrait / landscape / hero): this is NovaHome's reading of them.
// ROMDeck registers its own source since alpha.47x, without `artwork_meta`: there, its capture is the picture it gives as BOTH
// the hero and the wide capsule of a console game (GameSourceHub's, the same
// address twice); merge() reads every item through captureFree().
// Nothing here imports Steam, Decky or React: this file also runs as it is under Node.

const SCREEN_PROVIDERS = new Set(['gamesourcehub']);
const SCREEN_ROLES = /^(screen(shot)?s?|snaps?|titles?|title[_ -]?screens?|captures?)$/i;
const IGDB_PICTURE = /^https:\/\/images\.igdb\.com\//, IGDB_CAPTURE = /^https:\/\/images\.igdb\.com\/.*\/sc[a-z0-9]+\.\w+$/;
const LIBRETRO_SCREENS = /\/Named_(Titles|Snaps)\//;

/** Whether ROMDeck's picture `url`, told by `meta` (its `artwork_meta` entry), is a capture of the game and not art. */
export function isScreen(meta: unknown, url: unknown): boolean {
  if (typeof url === 'string' && LIBRETRO_SCREENS.test(url)) return true;
  if (!meta || typeof meta !== 'object') return false;
  const m = meta as { provider?: unknown; role?: unknown; kind?: unknown };
  return (typeof m.provider === 'string' && SCREEN_PROVIDERS.has(m.provider.trim().toLowerCase()))
    || [m.role, m.kind].some((r) => typeof r === 'string' && SCREEN_ROLES.test(r.trim()));
}

const screens = new Map<string, string>();
/** The capture of the item `source:id`, kept while the page lives. */
export function noteScreen(source: string, id: string, url: string) {
  if (!url) return;
  if (screens.size > 2000) screens.clear();
  screens.set(`${source}:${id}`, url);
}
export const screenOf = (source: string, id: string) => screens.get(`${source}:${id}`) || '';

type Pictured = { source: string; id: string; platform: string; art?: { portrait?: string; landscape?: string; hero?: string } };
/** GameSourceHub's own « Cover unavailable » plate, served as a game's cover (one picture, whatever the game): no cover at all. */
const NO_COVER = new Set(['baa52128756ed49cff7fe6264f38dd43c3bd38982adc71d62547a08310fef0f1']);
export const noCover = (url: unknown) => typeof url === 'string' && NO_COVER.has(url.slice(url.lastIndexOf('/') + 1));
/** The item without its captures among its wide pictures (kept apart by noteScreen): a libretro title screen or snap, or a
 *  console game's one picture given both as its hero and as its wide capsule. A PC game is left as it is. */
export function captureFree<T extends Pictured>(i: T): T {
  if (noCover(i.art?.portrait)) { const { portrait: _none, ...art } = i.art!; i = { ...i, art }; }
  const a = i.art;
  if (!a || i.platform === 'pc' || (!a.hero && !a.landscape)) return i;
  // the Catalogue gives IGDB's drawn picture twice too (Breath of the Wild): that one is art, IGDB's own captures (« sc… ») are not
  const twice = !!a.hero && a.hero === a.landscape && !IGDB_PICTURE.test(a.hero);
  const shot = (u: string | undefined) => !!u && (twice || LIBRETRO_SCREENS.test(u) || IGDB_CAPTURE.test(u));
  if (!shot(a.hero) && !shot(a.landscape)) return i;
  noteScreen(i.source, i.id, (shot(a.hero) ? a.hero : a.landscape) as string);
  const art: NonNullable<Pictured['art']> = { ...(a.portrait ? { portrait: a.portrait } : {}) };
  if (a.hero && !shot(a.hero)) art.hero = a.hero;
  if (a.landscape && !shot(a.landscape)) art.landscape = a.landscape;
  return { ...i, art };
}
