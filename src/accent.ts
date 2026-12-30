// NovaHome's colours (palettes, 23/12/2026). The console's palettes are options (ui/palettes.ts, the same table in every
// console plugin): Escales by default — one hue per place, no glow —, Veillée, Craie, Ardoise, Menthe 2026 or a hue of one's
// own, chosen in Settings › Appearance (ui/console.tsx CxAppearanceSection), for the whole console or for NovaHome only.
// NovaHome's pages are in four places: the home (and its panels, its power sheet, its rest), Découvrir (the stores),
// Friends and Chats (and a call: its badge, its sheet, its bubble over a game), its settings. Each root of the plugin
// carries the look of its place inline (cxLookVars): the same with and without the theme, nothing global; no colour is
// written anywhere else in the plugin.
// Nothing here imports Steam or Decky: this file also runs as it is under Node.
import { CX_PALETTE_DEFAULT, cxLookColours, cxLookVars, type CxLook, type CxPlace } from './ui/palettes';
import { cxAccentTokens } from './ui/charter';

/** NovaHome's name in the console's shared look (`cx.look.v1.NovaHome` when it is set apart from the console). */
export const LOOK_ID = 'NovaHome';

/** The place of each of NovaHome's screens. */
export const PLACE = { home: 'home', discover: 'store', friends: 'social', chat: 'social', call: 'social', settings: 'system' } as const satisfies Record<string, CxPlace>;

/** The custom properties a root of NovaHome takes in its place: every --cx-* colour of the look, the rings without glow, and
 *  the text's size, the motion and the density when the look sets them. */
export const placeVars = (look: CxLook, place: CxPlace): Record<string, string> => cxLookVars(look, place);

/** Steam's dialogs (its destructive question, ConfirmModal) live in its modal layer, outside NovaHome's roots: the class
 *  `nh-dialog` on the dialog and this rule give them the look of their place — the tokens, and Steam's own buttons
 *  (DialogButton) focused in the accent instead of Steam's blue. */
export const DIALOG_CLASS = 'nh-dialog';
export function dialogCss(vars: Record<string, string>): string {
  const t = cxAccentTokens();
  const decl = Object.entries(vars).map(([k, v]) => `${k}:${v};`).join('');
  if (!decl) return '';
  return `.${DIALOG_CLASS}{${decl}}`
    + `.${DIALOG_CLASS} .DialogButton:is(.gpfocus,:focus-visible,:hover){background:${t.accent} !important;color:${t.onAccent} !important;}`
    + `.${DIALOG_CLASS} .DialogButton:is(.gpfocus,:focus-visible,:hover) *{color:${t.onAccent} !important;}`;
}

/** The colours the call bubble's own page is drawn with (bubblePage.ts): a window of its own, outside Steam's pages, so it is
 *  handed the values themselves, those of Friends and Chats. */
export type BubbleTokens = Record<'ink' | 'text' | 'dim' | 'line' | 'surface' | 'accent' | 'warn', string>;
export function bubbleTokens(look: CxLook): BubbleTokens {
  const c = cxLookColours(look, PLACE.call);
  return { ink: c.raised, text: c.text, dim: c.dim, line: c.line, surface: c.surface, accent: c.place, warn: c.warn };
}

/** Once, the choices NovaHome kept before the shared look: its own « Animations réduites » (`calm`, counted only without
 *  ConsoleDeck, which ruled it for the console) and « Couleur du jeu » turned off (`ambient`, now « Couleurs du jeu » of
 *  the look). Null when there is nothing to carry over, or when the console's look is already set (never overwritten). */
export function lookFromPrefs(saved: { calm?: unknown; ambient?: unknown } | null | undefined, withConsoleDeck: boolean, consoleLookSet: boolean): CxLook | null {
  if (consoleLookSet || !saved || typeof saved !== 'object') return null;
  const look: CxLook = { v: 1, palette: CX_PALETTE_DEFAULT };
  if (!withConsoleDeck && saved.calm === true) look.calm = true;
  if (saved.ambient === false) look.game = { scene: false, accent: false };
  return look.calm || look.game ? look : null;
}
