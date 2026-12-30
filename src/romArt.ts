// No empty card in « Derniers jeux joués ». A console game whose Steam pictures are missing or
// drawn by ROMDeck (drawnTile.ts) still has a real picture somewhere, found here in this order:
// 1. its cover as ROMDeck knows it (`cover_url` of its library, from GameSourceHub's scrapper), the game's own box;
// 2. its box in libretro's thumbnails (the No-Intro name ROMDeck keeps as `raw_title`, under the console's playlist);
// 3. for the strip of the fallback card (home.tsx Drawn, between the console's name and the title): its title screen in
// libretro's thumbnails, then in EmuDeck's free homebrew collection (Tourmaline, Old Towers… come from there, with
// their title screen and no box).
// A picture that does not load is passed over (home.tsx Pic): the card at the charter stays the last resort, its words at
// 16 px at least and a console's pictogram where the strip would be — never an empty plate.
// Only a game ROMDeck manages (its Steam shortcut) gets these; nothing is downloaded or written: Steam's web view loads the
// pictures as it loads Steam's own. Nothing here imports Steam or Decky: this file also runs as it is under Node.
import { callLocal, pluginBackend } from './deckyLocal';

export type RomArt = { cover: string[]; band: string[] };

/** ROMDeck's console ids → libretro-thumbnails' repositories (github.com/libretro-thumbnails), only those that exist. */
export const LIBRETRO: Readonly<Record<string, string>> = {
  nes: 'Nintendo - Nintendo Entertainment System', fds: 'Nintendo - Family Computer Disk System',
  snes: 'Nintendo - Super Nintendo Entertainment System', satellaview: 'Nintendo - Satellaview', sufamiturbo: 'Nintendo - Sufami Turbo',
  n64: 'Nintendo - Nintendo 64', gb: 'Nintendo - Game Boy', gbc: 'Nintendo - Game Boy Color', gba: 'Nintendo - Game Boy Advance',
  nds: 'Nintendo - Nintendo DS', '3ds': 'Nintendo - Nintendo 3DS', gc: 'Nintendo - GameCube', wii: 'Nintendo - Wii', wiiu: 'Nintendo - Wii U',
  virtualboy: 'Nintendo - Virtual Boy', pokemini: 'Nintendo - Pokemon Mini',
  genesis: 'Sega - Mega Drive - Genesis', sms: 'Sega - Master System - Mark III', gg: 'Sega - Game Gear', sg1000: 'Sega - SG-1000',
  segacd: 'Sega - Mega-CD - Sega CD', sega32x: 'Sega - 32X', saturn: 'Sega - Saturn', dreamcast: 'Sega - Dreamcast', pico: 'Sega - PICO',
  naomi: 'Sega - Naomi',
  psx: 'Sony - PlayStation', ps2: 'Sony - PlayStation 2', ps3: 'Sony - PlayStation 3', psp: 'Sony - PlayStation Portable', psvita: 'Sony - PlayStation Vita',
  pcengine: 'NEC - PC Engine - TurboGrafx 16', pcenginecd: 'NEC - PC Engine CD - TurboGrafx-CD', supergrafx: 'NEC - PC Engine SuperGrafx',
  pcfx: 'NEC - PC-FX', pc98: 'NEC - PC-98',
  neogeo: 'SNK - Neo Geo', neogeocd: 'SNK - Neo Geo CD', ngp: 'SNK - Neo Geo Pocket', ngpc: 'SNK - Neo Geo Pocket Color',
  atari2600: 'Atari - 2600', atari5200: 'Atari - 5200', atari7800: 'Atari - 7800', atarilynx: 'Atari - Lynx', atarijaguar: 'Atari - Jaguar',
  atarijaguarcd: 'Atari - Jaguar CD', atarist: 'Atari - ST', atari800: 'Atari - 8-bit Family',
  wonderswan: 'Bandai - WonderSwan', wonderswancolor: 'Bandai - WonderSwan Color', colecovision: 'Coleco - ColecoVision',
  intellivision: 'Mattel - Intellivision', vectrex: 'GCE - Vectrex', '3do': 'The 3DO Company - 3DO', msx: 'Microsoft - MSX', msx2: 'Microsoft - MSX2',
  xbox: 'Microsoft - Xbox', xbox360: 'Microsoft - Xbox 360', c64: 'Commodore - 64', amiga: 'Commodore - Amiga', amigacd32: 'Commodore - CD32',
  vic20: 'Commodore - VIC-20', zxspectrum: 'Sinclair - ZX Spectrum', zx81: 'Sinclair - ZX 81',
};
/** ROMDeck's console ids → EmuDeck's homebrew folders (github.com/EmuDeck/emudeck-homebrew), the consoles it has. */
export const EMUDECK_HOMEBREW: Readonly<Record<string, string>> = {
  genesis: 'genesis', nes: 'nes', snes: 'snes', gb: 'gb', gbc: 'gbc', gba: 'gba', gg: 'gamegear', sms: 'mastersystem',
};

const enc = (s: string) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
/** libretro's file name: the playlist's label with & * / : ` < > ? \ | " written as « _ » (libretro's own rule). */
export const libretroName = (title: string) => title.replace(/[&*/:`<>?\\|"]/g, '_');
/** The address of one of libretro's thumbnails ('' for a console it does not cover). */
export function libretroUrl(system: string, kind: 'Named_Boxarts' | 'Named_Titles' | 'Named_Snaps', title: string): string {
  const list = LIBRETRO[system], name = libretroName(title).trim();
  if (!list || !name) return '';
  return `https://raw.githubusercontent.com/libretro-thumbnails/${list.replace(/ /g, '_')}/master/${kind}/${enc(name)}.png`;
}
/** The families the store names otherwise than ROMDeck's folders. */
const STORE_FAMILY: Readonly<Record<string, string>> = { megadrive: 'genesis', vita: 'psvita', mastersystem: 'sms', gamegear: 'gg' };
/** The regions a cartridge is filed under, the likeliest first. */
const REGIONS = ['USA', 'World', 'USA, Europe', 'Europe'] as const;
/** Where a console game's capture may stand in libretro's thumbnails, by its title alone (« The Legend of Zelda » is filed « Legend of
 *  Zelda, The (USA) », a colon « - »): the scene tries them in turn. [] for a console it does not cover. */
export function snapUrls(family: string, title: string): string[] {
  const system = STORE_FAMILY[family] || family, bare = title.replace(/\s*[([][^()[\]]*[)\]]\s*$/, '').replace(/[™®©]/g, '').replace(/\s*:\s+/g, ' - ').trim();
  const the = /^(The|A|An) (.+?)( - .*)?$/.exec(bare), name = the ? `${the[2]}, ${the[1]}${the[3] || ''}` : bare;
  return name ? REGIONS.map((r) => libretroUrl(system, 'Named_Snaps', `${name} (${r})`)).filter(Boolean) : [];
}
/** The title screen of one of EmuDeck's free homebrew games, by its file's name ('' for a console it does not have). */
export function homebrewTitleUrl(system: string, file: string): string {
  const dir = EMUDECK_HOMEBREW[system], name = file.replace(/^.*\//, '').replace(/\.[a-z0-9]{1,4}$/i, '').trim();
  if (!dir || !name) return '';
  return `https://raw.githubusercontent.com/EmuDeck/emudeck-homebrew/main/downloaded_media/${dir}/titlescreens/homebrew/${enc(name)}.png`;
}

const https = (u: unknown) => (typeof u === 'string' && /^https:\/\/[^\s"'<>]+$/.test(u) ? u : '');
const uniq = (l: string[]) => [...new Set(l.filter(Boolean))];

/** The pictures of each game ROMDeck manages, by its Steam shortcut (unsigned app id), from ROMDeck's library rows. */
export function artOf(rows: unknown): Map<number, RomArt> {
  const out = new Map<number, RomArt>();
  if (!Array.isArray(rows)) return out;
  for (const row of rows) {
    const raw = Number(row?.steam_app_id), id = raw >>> 0;
    if (!Number.isInteger(raw) || raw === 0 || id < 0x80000000) continue;
    const system = typeof row?.system === 'string' ? row.system.trim().toLowerCase() : '';
    const names = uniq([row?.raw_title, row?.title].map((t) => (typeof t === 'string' ? t.replace(/\s+/g, ' ').trim() : '')));
    const file = typeof row?.path === 'string' ? row.path : '';
    const cover = uniq([https(row?.cover_url), ...names.map((n) => libretroUrl(system, 'Named_Boxarts', n))]);
    const band = uniq([...names.map((n) => libretroUrl(system, 'Named_Titles', n)), homebrewTitleUrl(system, file)]);
    if (cover.length || band.length) out.set(id, { cover, band });
  }
  return out;
}

const NONE: RomArt = { cover: [], band: [] };
let snapshot = new Map<number, RomArt>(), loadedAt = 0;
let pending: Promise<Map<number, RomArt>> | undefined;
export const currentRomArt = () => snapshot;
/** The pictures known for a shortcut; the same empty object when none (memo of the tiles kept). */
export const romArtFor = (map: Map<number, RomArt>, appid: number) => map.get(appid >>> 0) || NONE;

/** ROMDeck's recently played games (its library rows, `cover_url` included); read again after five minutes at most. */
export async function readRomArt(scope: any = globalThis, limit = 40): Promise<Map<number, RomArt>> {
  const backend = pluginBackend('ROMDeck', scope);
  if (!backend) { snapshot = new Map(); loadedAt = 0; return snapshot; }
  if (pending) return pending;
  if (loadedAt && Date.now() - loadedAt < 300_000) return snapshot;
  pending = callLocal(backend, 'ROMDeck', 'get_recent_games', limit)
    .then((rows) => { if (Array.isArray(rows)) { snapshot = artOf(rows); loadedAt = Date.now(); } return snapshot; })
    .catch(() => snapshot).finally(() => { pending = undefined; });
  return pending;
}

// A picture searched elsewhere (libretro, EmuDeck) is often missing: one that failed once is passed over at once afterwards,
// while Steam runs, instead of being asked again each time a tile is drawn. Only these addresses: Steam's own pictures can
// appear later (a cover chosen by hand) and are always asked again.
const SEARCHED = ['https://raw.githubusercontent.com/libretro-thumbnails/', 'https://raw.githubusercontent.com/EmuDeck/emudeck-homebrew/'];
const missing = new Set<string>();
export const searched = (url: string) => typeof url === 'string' && SEARCHED.some((p) => url.startsWith(p));
/** A searched picture failed to load: never asked again while Steam runs. */
export function noteMissing(url: string) { if (!searched(url)) return; if (missing.size > 2000) missing.clear(); missing.add(url); }
export const knownMissing = (url: string) => missing.has(url);
