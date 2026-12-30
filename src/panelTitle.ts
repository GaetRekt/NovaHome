// The words NovaHome is known by on screen — a place, never the plugin's name:
// the quick access panel's title and its updates' toasts (« Accueil », as the dock and « Ajouter une application » call it,
// apps.ts), and what a page that breaks says (« L’accueil de la console a rencontré une erreur… », as guard.ts). Read when drawn,
// in Steam's language. Nothing here imports Steam or Decky: this file also runs as it is under Node.
import { tr } from './i18n';

export const PANEL_TITLE = () => tr('Accueil', 'Home');
export const PAGE_NAME = () => tr('L’accueil de la console', 'The console’s home');
