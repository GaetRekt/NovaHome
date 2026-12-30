// The wide picture at the top of a Découvrir sheet (and of « À la une »'s first game), sharp: never Steam's 460 × 215
// capsule stretched over the whole width.
// The order: Steam's own `library_hero` (3840 × 1240) when the tile's Steam app id is known — the one in Steam's files for a
// game of the library, else Steam's CDN (its old path, then its newer one) —, then the source's hero, then its wide picture.
// Each one is kept only if it is wide enough for the band (`wideEnough`, read once it is loaded): never stretched. None
// wide enough: the cover (or the wide picture) drawn at its own size at the band's right, on the console's ink and mint
// (`framed`), the title and the button at the left as before.
// A game put on Steam since 2025 has its pictures under a hashed folder; the paths made up from its
// id (steamHeroes) answer 404 for it. The source's own pictures (Steam's answer gives them: steamstore.py) come first, the
// made-up paths after them only as a last try; each picture that fails gives way to the next, the framed cover too
// (`framedList`): the band is never an empty frame while one picture of the game loads.
// Nothing here imports Steam, Decky or React: this file also runs as it is under Node.

export type Art = { portrait?: string; landscape?: string; hero?: string };

/** Steam's library hero of an app id, on its CDN: the old path, then the newer one (games added since 2024 have only it). */
export const steamHeroes = (appid: number) => (Number.isInteger(appid) && appid > 0 && appid < 0x80000000
  ? [`https://cdn.akamai.steamstatic.com/steam/apps/${appid}/library_hero.jpg`, `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appid}/library_hero.jpg`]
  : []);

/** The wide pictures to try, the best first. `local`: Steam's own files of an owned game (steam.hero); `drawn`: whether a
 *  picture is a plugin's drawn tile (drawnTile.ts), never shown. */
export function wideCandidates(t: { steam?: number; art?: Art }, local: string[] = [], drawn: (u: string) => boolean | null | undefined = () => null): string[] {
  const list = [...local, t.art?.hero, ...(t.steam ? steamHeroes(t.steam) : []), t.art?.landscape];
  return [...new Set(list.filter((u): u is string => typeof u === 'string' && u.length > 0))].filter((u) => drawn(u) !== true);
}

/** Wide enough for a band `band` px wide: at least 960 px of its own and three quarters of the band (a 460 × 215 capsule
 *  never is; a 1920 × 620 hero is on any screen up to 2560 px). */
export const wideEnough = (natural: number, band: number) => Number.isFinite(natural) && natural >= Math.max(960, 0.75 * (Number(band) || 0));

/** The pictures to draw at their own size when no wide one fits, the best first: the cover, the wide picture, the hero (each
 *  one that fails gives way to the next); [] for none. */
export function framedList(t: { art?: Art }, drawn: (u: string) => boolean | null | undefined = () => null): string[] {
  return [...new Set([t.art?.portrait, t.art?.landscape, t.art?.hero].filter((u): u is string => typeof u === 'string' && !!u && drawn(u) !== true))];
}

/** The first of them; '' for none. */
export const framed = (t: { art?: Art }, drawn: (u: string) => boolean | null | undefined = () => null): string => framedList(t, drawn)[0] || '';

/** The framed picture's size in the band: its own size, never larger, at most `room` px high. */
export function framedSize(w: number, h: number, room: number): { width: number; height: number } {
  if (!(w > 0 && h > 0 && room > 0)) return { width: 0, height: 0 };
  const k = Math.min(1, room / h);
  return { width: Math.round(w * k), height: Math.round(h * k) };
}

// ---- Découvrir's chain of pictures (23/12/2026, « jamais étirée, jamais vide ») -------------------------------------------
// A tile's frame is a 2 : 3 cover. What a picture becomes in it, by its own shape (width / height):
//  - 0.62 to 0.70 (2 : 3): it fills the frame (`cover`, 5 % cut at most);
//  - 0.70 to 0.80 (IGDB's 3 : 4, 528 × 704): whole, at the top, on a blurred copy of itself (`top`) — never stretched nor cut;
//  - 0.80 to 1.2 (a DS box, almost square): whole, centred, on its blurred copy (`centre`);
//  - wider than 1.2: never in a 2 : 3 frame (`wide`: the tile becomes wide, or the fallback card shows it whole).
// The scene at the top of Découvrir (and the home's large picture) takes, in this order: a hero (2.6 : 1 at least and 960 px
// wide at least), a wide picture (1.7 : 1 and 900 px: Steam's 460 × 215 header is refused, blurred once grown 2.5 times; a
// « wide » picture that is in fact a 600 × 900 cover too), else a capture of the game, whole, else its cover (sharp, at its
// own size), else the ink with the title. A logo of more than 4 megapixels decoded is refused (AC Black Flag
// Resynced's is 9657 × 12589). Each picture judged is kept by its address for the session: never judged again at each focus.
export type CoverFit = 'cover' | 'top' | 'centre' | 'wide';
export function coverFit(w: number, h: number): CoverFit {
  if (!(w > 0 && h > 0)) return 'cover';
  const r = w / h;
  // a 2 : 3 cover and IGDB's 3 : 4 boxes fill the frame (a 3 : 4 one loses an eighth of its width, never a band of a blurred
  // copy at its foot); a box almost square stands whole on its blur, filling the whole frame
  if (r <= 0.8) return 'cover';
  if (r <= 1.2) return 'centre';
  return 'wide';
}
/** Whether a picture fills a large tile (16 : 9), sharp: wide enough once cut to that shape. Steam's 616 × 353 capsule, a hero, IGDB's art;
 *  never its 460 × 215 header (382 px of it would be left, its title cut at both ends) nor a cover. */
export const LARGE_MIN_PX = 560;
export const largeFits = (w: number, h: number) => w > 0 && h > 0 && w / h >= 1.5 && Math.min(w, (h * 16) / 9) >= LARGE_MIN_PX;
/** The pictures a large tile tries, the best first: the wide one of its source (Steam's capsule), Steam's own at its fixed place, the
 *  hero; a header never (largeFits refuses it: not even asked). */
export function largeCandidates(t: { steam?: number; art?: Art }, drawn: (u: string) => boolean | null | undefined = () => null): string[] {
  const steam = Number.isInteger(t.steam) && t.steam! > 0 && t.steam! < 0x80000000 ? [`https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${t.steam}/capsule_616x353.jpg`] : [];
  return [...new Set([t.art?.landscape, ...steam, t.art?.hero].filter((u): u is string => typeof u === 'string' && !!u && !/\/header(?:_\w+)?\.jpg/.test(u) && drawn(u) !== true))];
}
export type SceneKind = 'hero' | 'wide' | null;
/** A screenshot that may stand in the scene when the game has no wide picture: wider than tall, drawn WHOLE at the scene's height
 *  (300 px or so), never spread over its width — a capture of 640 px stays sharp there. */
export const SHOT_MIN_PX = 320;
export const shotFits = (w: number, h: number) => w > 0 && h > 0 && w / h >= 1.2 && w >= SHOT_MIN_PX;
export const isSnap = (url: string) => /\/libretro-thumbnails\/.*\/Named_Snaps\//.test(url);
/** A picture that stands whole in a scene leaves this much above and under it. */
export const WHOLE_AIR = 24;
/** The box of a picture that stands whole in a scene `height` tall: its height, at the scene's right edge, in its own shape — an old
 *  console's screen in the 4 : 3 of its television, a handheld's as it is (240 px wide at most); never wider than `room`. */
export function wholeBox(s: { url: string; w: number; h: number }, height: number, room: number): { width: number; height: number } {
  const ratio = isSnap(s.url) && s.w > 240 ? 4 / 3 : s.w / s.h, h = height - 2 * WHOLE_AIR;
  return ratio * h > room ? { width: Math.round(room), height: Math.round(room / ratio) } : { width: Math.round(h * ratio), height: Math.round(h) };
}
/** An old console's own screen, small as it was (NES 256 × 240, Game Boy 160 × 144). */
export const snapFits = (w: number, h: number) => w >= 160 && h >= 140 && h <= 480 && w / h >= 1 && w / h <= 1.8;
export const HERO_RATIO = 2.6, HERO_MIN_PX = 960, SCENE_WIDE_RATIO = 1.7, SCENE_WIDE_MIN_PX = 900, LOGO_MAX_PX = 4_000_000;
/** What a picture may be in the scene: a hero, a wide picture, or nothing (null). */
export function sceneKind(w: number, h: number): SceneKind {
  if (!(w > 0 && h > 0)) return null;
  const r = w / h;
  if (r >= HERO_RATIO && w >= HERO_MIN_PX) return 'hero';
  if (r >= SCENE_WIDE_RATIO && w >= SCENE_WIDE_MIN_PX) return 'wide';
  return null;
}
/** Whether a logo may be drawn: decoded, it holds 4 megapixels at most. */
export const logoFits = (w: number, h: number) => w > 0 && h > 0 && w * h <= LOGO_MAX_PX;
/** The box a scene's logo stands in, and how much a small logo may grow to fill it; `tall`: the height a compact logo may take. */
export const LOGO_BOX = { w: 360, h: 72, grow: 3, tall: 96, compact: 2.5 } as const;
/** A logo's drawn size: fitted into LOGO_BOX keeping its shape, grown 3 times at most (a logo of 143 × 30 fills 343 × 72;
 *  one of 40 × 10 grows to 120 × 30, never a blur of 9 times). A compact logo (less than 2.5 times as wide as tall) may stand
 *  96 px high: Resident Evil 4's (2005), 1.66 : 1, stood 120 × 72, minuscule beside a long one (its surface then stays under a
 *  long logo's 360 × 72). */
export function logoBox(w: number, h: number): { w: number; h: number } | null {
  if (!(w > 0 && h > 0)) return null;
  const compact = w / h < LOGO_BOX.compact;
  const k = Math.min(LOGO_BOX.w / w, (compact ? LOGO_BOX.tall : LOGO_BOX.h) / h, LOGO_BOX.grow);
  return { w: Math.round(w * k), h: Math.round(h * k) };
}
/** Whether a cover may stand in the scene (a portrait or nearly square picture, 300 px high at least). */
export const coverForBanner = (w: number, h: number) => w > 0 && h >= 300 && w / h <= 1.2;

/** How long a picture that failed to load is held so: tried again after it (a server that was out, a network cut). */
export const FAILED_MS = 10 * 60_000;
const seen = new Map<string, readonly [number, number] | null>();
const failedAt = new Map<string, number>();
/** A picture's natural size, kept by address once known (null: it failed to load, less than FAILED_MS ago); undefined while
 *  never loaded, or to be tried again. */
export const sizeOf = (url: string, now = Date.now()) => {
  const s = seen.get(url);
  return s === null && now - (failedAt.get(url) ?? 0) >= FAILED_MS ? undefined : s;
};
export function keepSize(url: string, size: readonly [number, number] | null, now = Date.now()) {
  if (!url) return;
  if (seen.size > 2000) { seen.clear(); failedAt.clear(); }
  seen.set(url, size);
  if (size) failedAt.delete(url); else failedAt.set(url, now);
}
/** The pictures that failed forgotten (the network is back): each may be tried again at once. */
export function forgetFailed() { for (const u of failedAt.keys()) seen.delete(u); failedAt.clear(); }

export type Scene = { kind: 'hero' | 'wide' | 'shot' | 'cover'; url: string; w: number; h: number } | { kind: 'ink' };
/** Whether a scene's picture fills its frame to the edge of the screen (a hero, a wide picture), or stands whole in it. */
export const fills = (s: Scene | null | undefined): boolean => s?.kind === 'hero' || s?.kind === 'wide';
/** The scene's picture: the first candidate that fits, each one loaded (and decoded) only once — `load` gives its size, or
 *  null when it fails; `drawn` refuses a drawn tile (drawnTile.ts) once its pixels are read. `wides` are tried as a hero or a
 *  wide picture, `covers` stand sharp at their own size. `alive` stops the search for a game left. */
export async function pickScene(wides: string[], covers: string[], load: (url: string) => Promise<readonly [number, number] | null>,
  drawn: (url: string) => boolean | undefined = () => false, alive: () => boolean = () => true, shots: string[] = []): Promise<Scene | null> {
  const size = async (u: string) => {
    const known = sizeOf(u);
    if (known !== undefined) return known;
    let s: readonly [number, number] | null = null;
    try { s = await load(u); } catch { s = null; }
    keepSize(u, s);
    return s;
  };
  // every candidate is asked at once (an address made up from the app id that answers 404 no longer delays the next one),
  // then judged in the order of preference: a hero first, then a wide picture, then a cover for a composed banner
  const ws = [...new Set(wides)].filter((u) => !!u && drawn(u) !== true);
  const cs = [...new Set(covers)].filter((u) => !!u && drawn(u) !== true);
  const asked = new Map<string, Promise<readonly [number, number] | null>>();
  for (const u of [...ws, ...cs.slice(0, 3)]) if (!asked.has(u)) asked.set(u, size(u));
  const sizeNow = (u: string) => asked.get(u) || size(u);
  const sized: [string, readonly [number, number]][] = [];
  for (const u of ws) {
    const s = await sizeNow(u);
    if (!alive()) return null;
    if (!s || drawn(u) === true) continue;
    if (sceneKind(s[0], s[1]) === 'hero') return { kind: 'hero', url: u, w: s[0], h: s[1] };
    sized.push([u, s]);
  }
  const wide = sized.find(([, s]) => sceneKind(s[0], s[1]) === 'wide');
  if (wide) return { kind: 'wide', url: wide[0], w: wide[1][0], h: wide[1][1] };
  // no wide picture of its own: a screenshot of the game (a console game's, from its source's facts), drawn whole
  for (const u of [...new Set(shots)].filter((x) => !!x && drawn(x) !== true).slice(0, 6)) {
    const s = await size(u);
    if (!alive()) return null;
    if (s && (isSnap(u) ? snapFits(s[0], s[1]) : shotFits(s[0], s[1]))) return { kind: 'shot', url: u, w: s[0], h: s[1] };
  }
  for (const u of cs) {
    const s = await sizeNow(u);
    if (!alive()) return null;
    if (s && drawn(u) !== true && coverForBanner(s[0], s[1])) return { kind: 'cover', url: u, w: s[0], h: s[1] };
  }
  return { kind: 'ink' };
}
