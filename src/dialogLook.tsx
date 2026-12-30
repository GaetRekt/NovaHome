// The look on NovaHome's dialogs (accent.ts dialogCss). Steam's modal layer is outside NovaHome's roots: without this, the
// destructive question of Power, « Quitter le jeu ? », « Changer de profil » and an incoming call were drawn in Steam's
// blue. Each dialog takes the class and the rule — the look of its place (the home's by default), read when it opens.
import { DIALOG_CLASS, LOOK_ID, PLACE, dialogCss, placeVars } from './accent';
import { cxLookOf, type CxPlace } from './ui/console';

export function DialogLook({ place = PLACE.home }: { place?: CxPlace }) {
  return <style>{dialogCss(placeVars(cxLookOf(LOOK_ID), place))}</style>;
}

/** For confirmDestructive (ui/console.tsx): NovaHome's class and rule. */
export const dialogLook = (place: CxPlace = PLACE.home) => ({ className: DIALOG_CLASS, head: <DialogLook place={place} /> });
export { DIALOG_CLASS };
