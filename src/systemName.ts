// The short name of a game's system on the card of a game without picture (fallback.ts, home.tsx's Drawn).
// Nothing here imports Steam or Decky: this file also runs as it is under Node.
// ROMDeck's labels are the full names (« Sega Mega Drive », « Nintendo Entertainment System »): on a narrow card at
// rest (105 px at 844 lines) they were cut with an ellipsis. The short name of a known system, by ROMDeck's id; else the
// label without its maker when what stays is a name of its own (« Sega Saturn » → « Saturn », never « Nintendo 64 » → « 64 »).
const SHORT: Record<string, string> = {
  nes: 'NES', famicom: 'Famicom', fds: 'Famicom Disk', snes: 'Super NES', sfc: 'Super Famicom', n64: 'N64', gc: 'GameCube', gamecube: 'GameCube',
  wii: 'Wii', wiiu: 'Wii U', switch: 'Switch', switch2: 'Switch 2', gb: 'Game Boy', gbc: 'Game Boy Color', gba: 'GBA', nds: 'DS', ds: 'DS', '3ds': '3DS', n3ds: '3DS', virtualboy: 'Virtual Boy',
  genesis: 'Mega Drive', megadrive: 'Mega Drive', md: 'Mega Drive', sms: 'Master System', mastersystem: 'Master System', gamegear: 'Game Gear', gg: 'Game Gear',
  segacd: 'Mega-CD', megacd: 'Mega-CD', sega32x: '32X', '32x': '32X', saturn: 'Saturn', dreamcast: 'Dreamcast', dc: 'Dreamcast',
  psx: 'PlayStation', ps1: 'PlayStation', ps2: 'PS2', ps3: 'PS3', ps4: 'PS4', ps5: 'PS5', psp: 'PSP', psvita: 'PS Vita', vita: 'PS Vita',
  xbox: 'Xbox', xbox360: 'Xbox 360', xboxone: 'Xbox One', xboxseries: 'Xbox Series', pce: 'PC Engine', pcengine: 'PC Engine', tg16: 'PC Engine', pcfx: 'PC-FX', neogeo: 'Neo Geo', ngp: 'Neo Geo Pocket',
  ngpc: 'Neo Geo Pocket', atari2600: 'Atari 2600', atari7800: 'Atari 7800', lynx: 'Lynx', jaguar: 'Jaguar', wonderswan: 'WonderSwan', wsc: 'WonderSwan',
  arcade: 'Arcade', mame: 'Arcade', fbneo: 'Arcade', dos: 'DOS', scummvm: 'ScummVM', '3do': '3DO', msx: 'MSX', c64: 'C64', amiga: 'Amiga',
};
const MAKERS = /^(?:sega|nintendo|sony|microsoft|snk|nec|bandai|atari)\s+(?=\p{L})/iu;
export function shortSystem(platform?: { system?: string; label?: string }): string {
  if (!platform) return '';
  const id = String(platform.system || '').trim().toLowerCase();
  if (SHORT[id]) return SHORT[id];
  const full = String(platform.label || '').replace(/\s+/g, ' ').trim().slice(0, 28);
  const rest = full.replace(MAKERS, '');
  return rest.length >= 3 ? rest : full;
}
