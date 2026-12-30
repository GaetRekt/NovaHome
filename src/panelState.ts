// The panel's state line above « Accueil de la console »
// says only what the switch cannot say — stopped after an error, or resting during a game; « Actif » / « Désactivé » are
// the switch's own words, never written above it.
export const stateShown = (on: boolean, down: boolean, game: boolean) => on && (down || game);
