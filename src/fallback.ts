// The card and the scene of a game without any picture (a console game without art in Steam, a shortcut without a grid).
// No blur is computed for it, and the look of each game is made once and kept (the same string to the browser, which
// caches the painted gradient).
// The console has ONE fallback card, the same as GameDeck's: the hue of the place on the ink of the look (the console's
// palette, ui/palettes.ts; Escales' amber at home by default) — never a colour drawn from the game's name or system, so that
// one rule has one look. The system's short name in the accent at the top, the title at the bottom (home.tsx's Drawn, at
// 16 px at least); the scene of the home's top has no text. A source that gives Steam a capsule, a hero and a logo replaces
// it with real art. No halo: the hue lies in straight washes.
// Nothing here imports Steam or Decky: this file also runs as it is under Node.
import { cxAccentTokens } from './ui/charter';

export type Look = { card: string; scene: string; tag: string; tint: string };

const TOKENS = cxAccentTokens('home');
const INK = TOKENS.ink;
/** The one colour of a card without picture: the place's hue (--cx-place). */
export const TINT = TOKENS.place;
const mix = (pc: number) => `color-mix(in srgb, ${TINT} ${pc}%, ${INK})`;
// the card: the ink, lit by the hue at the top, darker at the foot where the title stands
const CARD = `linear-gradient(165deg, ${mix(16)} 0%, ${mix(6)} 55%, ${INK} 100%)`;
// the scene: the hue washing in from the right, where the art would be, into the ink of the page
const SCENE = `linear-gradient(255deg, ${mix(14)} 0%, ${mix(5)} 45%, ${INK} 100%)`;
const kept = new Map<string, Look>();

/** The short name shown above the title: the system (« Mega Drive »), else where the game comes from, else nothing.
 *  Never a word cut (« Nintendo Entertainment Syste »): 40 characters at most, cut between two words. */
export function tagOf(system?: string, origin?: string): string {
  const t = String(system || origin || '').replace(/\s+/g, ' ').trim();
  if (t.length <= 40) return t;
  const cut = t.slice(0, 41).replace(/\s+\S*$/, '');
  return cut || t.slice(0, 40);
}

/** The look of a game without picture; the same object for the same game and system. Only the tag differs from one game to
 *  the next: the colours are the console's. */
export function look(name: string, system?: string, origin?: string): Look {
  const tag = tagOf(system, origin), key = `${tag}\n${name}`;
  const was = kept.get(key);
  if (was) return was;
  const made: Look = { tag, tint: TINT, card: CARD, scene: SCENE };
  if (kept.size > 400) kept.clear();
  kept.set(key, made);
  return made;
}
