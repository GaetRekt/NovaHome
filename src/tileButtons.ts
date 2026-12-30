// What the buttons do on a game's tile, and the words Steam's legend shows for them. By default:
// A opens the game's page, X plays (or resumes), ≡ opens its options. The option « A = Play » (quick
// access menu, off) makes it a console's: A plays, ≡ opens the game's page, X its options. A game marked « Not installed »
// keeps A on its page (where it can be installed) and has nothing on X, either way.
// Nothing here imports Steam or Decky: this file also runs as it is under Node.
export type Do = 'details' | 'play' | 'menu';
export type Buttons = { a: Do; x: Do | null; menu: Do; words: { a: string; x: string; menu: string } };

export function tileButtons(o: { aPlays: boolean; absent: boolean; again: boolean }, french: boolean): Buttons {
  const t = (fr: string, en: string) => (french ? fr : en);
  const word: Record<Do, string> = { details: t('Page du jeu', 'Game page'), play: o.again ? t('Reprendre', 'Resume') : t('Jouer', 'Play'), menu: t('Options', 'Options') };
  const pick = (a: Do, x: Do | null, menu: Do): Buttons => ({ a, x, menu, words: { a: word[a], x: x ? word[x] : '', menu: word[menu] } });
  if (o.absent) return pick('details', null, 'menu');
  return o.aPlays ? pick('play', 'menu', 'details') : pick('details', 'play', 'menu');
}

/** The home's controls, as the quick access menu tells them. */
// The controller's own buttons, which nothing on screen shows (the Xbox controller has
// no « … » button): the card « Controller » of the panel, and the name of the round « Quick access » button.
export function pad(french: boolean): string {
  return french
    ? 'Bouton Xbox : menu de Steam, et quitter le jeu en cours · Xbox + A : accès rapide · B : retour · Rond « Accès rapide » en haut de l’accueil.'
    : 'Xbox button: Steam menu, or quit the running game · Xbox + A: quick access · B: back · The round “Quick access” button at the top of the home.';
}
export const quickAccessName = (french: boolean) => (french ? 'Accès rapide · Xbox + A' : 'Quick access · Xbox + A');

export function controls(aPlays: boolean, french: boolean): string {
  const games = aPlays
    ? (french ? 'A : jouer ou reprendre · ≡ : fiche du jeu · X : options (dont « Masquer de l’accueil »)' : 'A: play or resume · ≡: game details · X: options (including “Hide from Home”)')
    : (french ? 'A : fiche du jeu · X : jouer ou reprendre · ≡ : options (dont « Masquer de l’accueil »)' : 'A: game details · X: play or resume · ≡: options (including “Hide from Home”)');
  return games + (french
    ? ' · Y : arrêter la lecture en cours · ▲ : recherche, amis et commandes système · ▼ : la page sous les jeux (Découvrir ou la collection, nouveautés, raccourcis) · RB : raccourcis · ▲, B ou LB : retour au jeu. Page Amis : A actions, X rejoindre, Y inviter, B retour d’où on vient. Discussion : Y écrire, B retour.'
    : ' · Y: stop what is playing · ▲: search, friends and system controls · ▼: the page under the games (Discover or the collection, what’s new, shortcuts) · RB: shortcuts · ▲, B or LB: back to the game. Friends page: A actions, X join, Y invite, B back where you came from. Chat: Y write, B back.');
}

// The row of buttons at the top is the top of the home. Steam's own top bar stays in the page while it is hidden,
// and ▲ from these buttons went into its invisible search field (no focus left on screen). ▲ is consumed there; the other
// directions keep Steam's navigation. `button` is Steam's GamepadButton (DIR_UP = 9).
export const DIR_UP = 9;
export function holdsTop(button: unknown): boolean { return button === DIR_UP; }
