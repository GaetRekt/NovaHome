// NovaHome's plugin: it takes Steam's home route while switched on (quick access menu), and gives it back otherwise.
// A route of its own, the Friends page (friendsPage.tsx), reached from the home's Friends button and from the panel.
// A second one, the chat page (chatPage.tsx, /novahome/chat/<SteamID64>), reached from the Friends page and from
// the « call in progress » pill of the home.
// A third one, the Settings page (settingsPage.tsx, /novahome/settings: my status, calls, notifications), reached
// from the Friends page and the chat page.
import { startMenuEntry } from './steamMenu';
import { startGameDeckTransfers } from './gamedeckTransfers';
import { useEffect, useLayoutEffect, useRef, useState, type ComponentType } from 'react';
import { ButtonItem, DropdownItem, Navigation, PanelSection, PanelSectionRow, Router, ToggleField, Field, gamepadDialogClasses, staticClasses } from '@decky/ui';
import { callable, definePlugin, routerHook } from '@decky/api';
import { FaHome } from 'react-icons/fa';
import { NovaHome } from './home';
import { french, tr, unwatchClockSetting, watchClockSetting } from './i18n';
import { controls, pad } from './tileButtons';
import { hasSteamcord, names, offered, watchPlugins } from './apps';
import { Prefs, prefs, save } from './prefs';
import { COUNTS, count } from './resume';
import { IDLE_CHOICES, idleMinutes } from './idleSky';
import { DISCOVER, DiscoverPage, openDiscover, openDiscoverOptions } from './discover';
import { preferChoices } from './sheetModel';
import { startStores } from './stores';
import { collectionChoices, overview, recent } from './steam';
import { onAppStart, onAppStop, onGameActivity, playing, startGameWatch } from './game';
import * as sessionReturn from './sessionReturn';
import { forget as forgetFacts, fromGameDeck } from './gameinfo';
import * as trialPlays from './trialPlays';
import * as playTimes from './playTimes';
import { stateShown } from './panelState';
import { FriendsPage } from './friendsPage';
import { ROUTE as FRIENDS } from './roster';
import { ChatPage } from './chatPage';
import { DiscordPage } from './discordPage';
import * as discord from './discord';
import * as discordCall from './discordCall';
import { DiscordCard } from './discordCard';
import * as voice from './voice';
import { PATTERN as CHAT } from './chat';
import { SettingsPage, openSettingsAt } from './settingsPage';
import { ROUTE as SETTINGS } from './settings';
import { UpdatesPanelSection, startUpdates } from './ui/updates';
import * as matrix from './matrix/load';
import { CallBadge } from './callBadge';
import { startBubble } from './bubble';
import { CallBubble } from './bubbleView';
import { startCallSheet } from './callSheet';
import { guard as makeGuard } from './guard';
import { HomeGuard } from './homeGuard';
import { keepLast } from './homePatch';
import { novaToast, playUiWith } from './toast';
import * as backNav from './back';
import { LOOK_ID, readLook, takeOverOldChoices } from './consoleLook';
import { CxErrorBoundary, CxQamPanel, cx, cxLookJoin, cxPlayUiSound } from './ui/console';
import { consoleDeck } from './power';
import { steamClass } from './ui/steamInternals';
import { PANEL_TITLE, PAGE_NAME } from './panelTitle';
import * as readyToPlay from './readyToPlay';
import { observe } from './observe';

// NovaHome's own toasts (without ConsoleDeck) play an error's sound file through Steam's playback
playUiWith(cxPlayUiSound);

const discordState = callable<[boolean], discordCall.Said>('discord_call');
const discordMute = callable<[boolean], boolean>('discord_mute');
const discordMicBack = callable<[], boolean>('discord_mic_back');

const HOME = '/library/home';
type Patch = Parameters<typeof routerHook.addPatch>[1];
let patch: Patch | undefined;

// An error while the home draws gives the route back to Steam for this session (guard.ts), with one short
// notification; the choice saved is left as it is, so the next start of the plugin tries NovaHome again.
let stopLast: (() => void) | undefined;   // homePatch.ts: ours stays the last patch of Steam's home
const release = () => { stopLast?.(); stopLast = undefined; if (patch) { routerHook.removePatch(HOME, patch); patch = undefined; } };
const homeGuard = makeGuard(release, (s) => { novaToast({ title: s.title, body: s.body, level: 'error' }); }, french,
  (line) => { try { console.error('[NovaHome] home error:', line); } catch { /* no console */ } });

function apply(on: boolean) {
  if (on && !patch) {
    homeGuard.reset();
    const ours: Patch = (props: any) => ({ ...props, children: <HomeGuard guard={homeGuard}><NovaHome /></HomeGuard>, component: undefined, render: undefined });
    patch = routerHook.addPatch(HOME, ours);
    stopLast = keepLast((window as any).DeckyPluginLoader?.routerHook?.routerState, HOME, () => patch, () => { routerHook.removePatch(HOME, ours); patch = routerHook.addPatch(HOME, ours); });
  } else if (!on && patch) release();
}

// The state of NovaHome in one line, with a dot of the charter's colors (its tokens, Steam's colors when no theme sets
// them): on, resting during a game, or off. The panel follows a game starting or ending while it is open.
function State({ on }: { on: boolean }) {
  const [game, setGame] = useState(playing);
  useEffect(() => onGameActivity(setGame), []);
  const [tone, text, hint] = on && homeGuard.down() ? [cx.error, tr('Arrêté après une erreur', 'Stopped after an error'), tr('L’accueil de Steam est affiché jusqu’au prochain démarrage. Désactiver puis réactiver l’accueil de la console pour réessayer.', 'Steam’s home is shown until the next start. Turn the console’s home off and on again to try again.')]
    : !on ? [cx.dim, tr('Désactivé', 'Off'), tr('L’accueil d’avant est affiché.', 'The previous home is shown.')]
    : game ? [cx.accent, tr('En pause pendant le jeu', 'Resting during the game'), tr('Rien n’est relu tant que le jeu tourne.', 'Nothing is loaded while a game is running.')]
      : [cx.ok, tr('Actif', 'On'), tr('Amis en jeu et succès relus seulement quand l’accueil est affiché.', 'Friends in game and achievements are only loaded while the home is on screen.')];
  // « Actif » / « Désactivé » are the switch's own words — said by it, never above it;
  // only what it cannot say stays (« En pause pendant le jeu », « Arrêté après une erreur »)
  if (!stateShown(on, homeGuard.down(), !!game)) return null;
  return <PanelSectionRow><Field label={<span style={{ display: 'flex', alignItems: 'center', gap: '0.5em' }}>
    <span style={{ width: '0.6em', height: '0.6em', borderRadius: 999, background: tone, flex: '0 0 auto' }} />{text}</span>} description={hint} /></PanelSectionRow>;
}

/** A row whose switch or list has the focus is marked by
 *  Steam with `gpfocuswithin` only (its grey ground), which neither the charter's panel (CxQamPanel: `.gpfocus` rows) nor
 *  the theme (its `.gpfocus` rows) reach — the console's mint edge on it, with and without the theme. NovaHome's panel only. */
function qamWithinCss(field: string, rail = '', words: string[] = []): string {
  // A switch that is on wears the accent on its rail without the theme too (Steam's
  // blue otherwise), inside the panel's box only — as the console's theme does for every switch
  const lit = /^[\w-]+$/.test(rail) ? `.cx-qam .${rail}::before{background:${cx.accent} !important;}` : '';
  if (!/^[\w-]+$/.test(field)) return lit;
  return `.cx-qam .${field}.gpfocuswithin{box-shadow:inset 0 0 0 2px ${cx.accent} !important;background:${cx.surfaceFocus} !important;}`
    // its words in our colour too: a theme that writes them for a focus ground of its own would leave them dark on ours
    + words.filter((c) => /^[\w-]+$/.test(c)).map((c) => `.cx-qam .${field}.gpfocuswithin .${c}{color:${cx.text} !important;}`).join('') + lit;
}
function Panel() {
  const [p, setP] = useState<Prefs>(prefs());
  const set = (patch: Partial<Prefs>) => { const next = save(patch); setP(next); if ('on' in patch) apply(next.on); };
  // Pages the installed plugins declared to Decky, not among the apps yet: any of them can be added.
  const offer = p.plugins ? offered().filter((o) => !p.extra.includes(o.route)) : [];
  // Names only, never a route
  const named = names([...offer.map((o) => o.route), ...p.extra]);
  // The collections that can make a row under the strip; one chosen and since deleted stays named as such
  const shelves = collectionChoices();
  // Or « Découvrir », the merged store's row (discover.tsx)
  const shelfOptions = [{ data: '', label: tr('Aucune', 'None') }, { data: 'discover', label: tr('Découvrir', 'Discover') }, ...shelves.map((c) => ({ data: c.id, label: `${c.name} · ${c.count}` })),
    ...(p.collection && p.collection !== 'discover' && !shelves.some((c) => c.id === p.collection) ? [{ data: p.collection, label: tr('Collection introuvable', 'Collection not found') }] : [])];
  return (<>
    <style>{qamWithinCss(typeof (gamepadDialogClasses as any)?.Field === 'string' ? (gamepadDialogClasses as any).Field : '',
      typeof (gamepadDialogClasses as any)?.ToggleRail === 'string' ? (gamepadDialogClasses as any).ToggleRail : '',
      ['FieldLabel', 'FieldDescription'].map((k) => String((gamepadDialogClasses as any)?.[k] || '')))}</style>
    <DiscordCard />
    {/* Five groups, each under its own title: what the home is, its games, Découvrir, what it says around the game, the buttons */}
    <PanelSection title={tr('Général', 'General')}>
      <State on={p.on} />
      <PanelSectionRow><ToggleField label={tr('Accueil de la console', 'Console home screen')} description={tr('À la place de l’accueil de Steam, qui revient quand on l’éteint.', 'In place of Steam’s home, which comes back when it is turned off.')}
        checked={p.on} onChange={(v) => set({ on: v })} /></PanelSectionRow>
      {/* The palette, the game's colours, the text's size, reduced motion and the density: Settings › Appearance (the
          console's look, or NovaHome's own), the same section in every console plugin, NovaHome alone too */}
      <PanelSectionRow><ButtonItem layout="below" label={tr('Apparence', 'Appearance')}
        description={tr('Palette, couleurs du jeu, taille du texte, animations et densité : pour toute la console ou l’accueil seul.', 'Palette, game colors, text size, motion and density: for the whole console or the home only.')}
        onClick={() => { openSettingsAt('look'); Navigation.CloseSideMenus(); }}>{tr('Ouvrir', 'Open')}</ButtonItem></PanelSectionRow>
      {/* « Ciel des jeux », the home's rest (idleSky.ts) */}
      <PanelSectionRow><DropdownItem layout="below" label={tr('Écran de repos de l’accueil', 'Home rest screen')}
        description={tr('Vos jeux récents deviennent un ciel, l’heure en grand. Un appui réveille l’accueil sans rien lancer ; les boutons Steam et … ouvrent leur menu.',
          'Your recent games drift across the screen under a large clock. Any button brings the home back without launching anything; the Steam and … buttons open their menus.')}
        rgOptions={IDLE_CHOICES.map((n) => ({ data: n, label: n ? tr(`Après ${n} min`, `After ${n} min`) : tr('Jamais', 'Never') }))}
        selectedOption={idleMinutes(p.idle)} onChange={(o) => set({ idle: o.data })} /></PanelSectionRow>
      <PanelSectionRow><ButtonItem layout="below" label={tr('Amis', 'Friends')} description={tr('Amis Steam et contacts des Salons, une seule liste.', 'Steam friends and Rooms contacts, one list.')}
        onClick={() => { backNav.unmark(FRIENDS); Navigation.Navigate(FRIENDS); Navigation.CloseSideMenus(); }}>{tr('Ouvrir', 'Open')}</ButtonItem></PanelSectionRow>
    </PanelSection>
    <PanelSection title={tr('Jeux', 'Games')}>
      <PanelSectionRow><DropdownItem label={tr('Jeux sur l’accueil', 'Games on the home screen')} rgOptions={[8, 12, 16, 20].map((n) => ({ data: n, label: String(n) }))}
        selectedOption={p.games} onChange={(o) => set({ games: o.data })} /></PanelSectionRow>
      <PanelSectionRow><DropdownItem label={tr('Taille des jaquettes', 'Cover size')}
        rgOptions={[{ data: 'normal', label: tr('Normale', 'Normal') }, { data: 'large', label: tr('Grande', 'Large') }]}
        selectedOption={p.covers} onChange={(o) => set({ covers: o.data })} /></PanelSectionRow>
      <PanelSectionRow><ToggleField label={tr('Derniers jeux joués', 'Recently played')}
        description={p.aPlays ? tr('En tête de l’accueil, le plus récent d’abord ; A lance le jeu.', 'First on the home, most recent first; A plays the game.')
          : tr('En tête de l’accueil, le plus récent d’abord ; X lance le jeu.', 'First on the home, most recent first; X plays the game.')}
        checked={p.resume} onChange={(v) => set({ resume: v })} /></PanelSectionRow>
      {p.resume && <PanelSectionRow><DropdownItem label={tr('Jeux mis en avant', 'Featured games')} rgOptions={COUNTS.map((n) => ({ data: n, label: String(n) }))}
        selectedOption={count(p.resumeN)} onChange={(o) => set({ resumeN: o.data })} /></PanelSectionRow>}
      <PanelSectionRow><ToggleField label={tr('Prêt à jouer', 'Ready to play')}
        description={tr('Un jeu qui vient de s’installer arrive en tête de l’accueil avec cette pastille, jusqu’à son premier lancement.', 'A game that has just installed comes first on the home with this badge, until it is first played.')}
        checked={p.ready} onChange={(v) => set({ ready: v })} /></PanelSectionRow>
      <PanelSectionRow><DropdownItem label={tr('Rangée sous les jeux', 'Row under the games')}
        description={tr('Découvrir ou une collection Steam.', 'Discover or a Steam collection.')}
        rgOptions={shelfOptions} selectedOption={p.collection} onChange={(o) => set({ collection: o.data })} /></PanelSectionRow>
      {p.collection && <PanelSectionRow><DropdownItem label={tr('Affichage de la rangée', 'Row display')}
        description={tr('En descendant : l’accueil reste sur les jeux, la rangée arrive avec ▼.', '“When you go down”: the home stays on the games until ▼ brings the row up.')}
        rgOptions={[{ data: 'down', label: tr('En descendant', 'When you go down') }, { data: 'always', label: tr('Toujours visible', 'Always visible') }]}
        selectedOption={p.rowShow} onChange={(o) => set({ rowShow: o.data })} /></PanelSectionRow>}
      <PanelSectionRow><ButtonItem layout="below" label={tr('Jeux masqués de l’accueil', 'Games hidden from Home')} disabled={!p.hidden.length}
        description={p.hidden.length ? tr(`${p.hidden.length} jeu${p.hidden.length > 1 ? 'x' : ''} masqué${p.hidden.length > 1 ? 's' : ''} par ≡ › « Masquer de l’accueil ». Ils restent dans la bibliothèque.`, `${p.hidden.length} game${p.hidden.length > 1 ? 's' : ''} hidden with ≡ › “Hide from Home”. They stay in the library.`)
          : tr('≡ › « Masquer de l’accueil » retire un jeu de l’accueil.', '≡ › “Hide from Home” takes a game off Home.')}
        onClick={() => set({ hidden: [] })}>{tr('Tout réafficher', 'Show everything again')}</ButtonItem></PanelSectionRow>
    </PanelSection>
    <PanelSection title={tr('Découvrir', 'Discover')}>
      {/* The merged store's page, and Free Loader's free games in it (off). Places and
          natures on screen, never a plugin's name (« Salons », « Accueil de la console », « Consoles ») */}
      <PanelSectionRow><ButtonItem layout="below" label={tr('Découvrir', 'Discover')} description={tr('Steam, le Catalogue, les jeux de console et vos jeux des autres boutiques, au même endroit. Rien ne s’installe sans la question de la source.', 'Steam, the Catalog, console games and your games from other stores, in one place. Nothing installs without the source’s own question.')}
        onClick={() => { openDiscover(); Navigation.CloseSideMenus(); }}>{tr('Ouvrir', 'Open')}</ButtonItem></PanelSectionRow>
      <PanelSectionRow><ToggleField label={tr('Dans le menu Steam', 'In the Steam menu')}
        description={tr('« Découvrir » figure dans le menu du bouton Steam, avec la Bibliothèque et le Catalogue.', '“Discover” is in the Steam button’s menu, with the Library and the Catalog.')}
        checked={p.steamMenu} onChange={(v) => set({ steamMenu: v })} /></PanelSectionRow>
      {/* The source offered first when a game is in several places (the same choice as Découvrir › Options › Source préférée) */}
      <PanelSectionRow><DropdownItem label={tr('Source préférée', 'Preferred source')}
        description={tr('Dans Découvrir, proposée d’abord quand un jeu est disponible à plusieurs endroits.', 'In Discover, offered first when a game is available in several places.')}
        rgOptions={preferChoices(french).map((c) => ({ data: c.id, label: c.label }))} selectedOption={p.discoverPrefer} onChange={(o) => set({ discoverPrefer: o.data })} /></PanelSectionRow>
      <PanelSectionRow><ToggleField label={tr('Jeux offerts dans Découvrir', 'Free games in Discover')}
        description={tr('Les jeux offerts en ce moment dans les autres boutiques, avec leur date de fin, quand leur source est installée ; la page de l’offre s’ouvre dans le navigateur de Steam.', 'The games free right now in other stores, with their end date, when their source is installed; the offer’s page opens in Steam’s browser.')}
        checked={p.discoverFree} onChange={(v) => set({ discoverFree: v })} /></PanelSectionRow>
      <PanelSectionRow><ToggleField label={tr('Prix et promotions', 'Prices and deals')}
        description={tr('Les prix du Magasin Steam et la rangée « En promotion » de Découvrir.', 'The Steam Store’s prices and the “On sale” row of Discover.')}
        checked={p.discoverPrices} onChange={(v) => set({ discoverPrices: v })} /></PanelSectionRow>
      {/* Adult content out of Découvrir unless chosen here */}
      <PanelSectionRow><ToggleField label={tr('Montrer les jeux pour adultes', 'Show adult games')}
        description={tr('Les jeux que Steam ou leur source marquent pour adultes apparaissent aussi dans Découvrir.', 'The games Steam or their source mark as adult show in Discover too.')}
        checked={p.adult} onChange={(v) => set({ adult: v })} /></PanelSectionRow>
      {/* The places shown and the games hidden there: lists, on the page itself */}
      <PanelSectionRow><ButtonItem layout="below" label={tr('Lieux montrés et jeux masqués', 'Places shown and hidden games')}
        description={[p.discoverOff.length ? tr(`${p.discoverOff.length} lieu${p.discoverOff.length > 1 ? 'x désactivés' : ' désactivé'}`, `${p.discoverOff.length} place${p.discoverOff.length > 1 ? 's' : ''} turned off`) : tr('Tous les lieux montrés', 'Every place shown'),
          p.hiddenStore.length ? tr(`${p.hiddenStore.length} jeu${p.hiddenStore.length > 1 ? 'x' : ''} masqué${p.hiddenStore.length > 1 ? 's' : ''} de Découvrir`, `${p.hiddenStore.length} game${p.hiddenStore.length > 1 ? 's' : ''} hidden from Discover`) : tr('aucun jeu masqué de Découvrir', 'no game hidden from Discover')].join(' · ')}
        onClick={() => { openDiscoverOptions(); Navigation.CloseSideMenus(); }}>{tr('Ouvrir les options', 'Open the options')}</ButtonItem></PanelSectionRow>
    </PanelSection>
    <PanelSection title={tr('Informations et fond', 'Details and backdrop')}>
      {/* The nature, « Temps pour finir », not the service's name in the panel */}
      <PanelSectionRow><ToggleField label={tr('Temps pour finir', 'Time to beat')}
        description={tr('Sous le jeu choisi (« 6 h jouées, environ 12\u00a0h pour finir ») et dans « Ce soir », la durée que la console garde déjà ; aucun serveur n’est contacté. Sans durée connue, rien ne s’affiche.', 'Under the game in focus (“6 h played, about 12\u00a0h to beat”) and in “Tonight”, the length the console already keeps; no server is contacted. Without one, nothing shows.')}
        checked={p.hltb} onChange={(v) => set({ hltb: v })} /></PanelSectionRow>
      <PanelSectionRow><ToggleField label={tr('Nombre d’amis en jeu', 'Friends in game count')}
        description={tr('Affiche le nombre sur le raccourci Amis de l’accueil.', 'Shows the count on the home’s Friends shortcut.')}
        checked={p.mates} onChange={(v) => set({ mates: v })} /></PanelSectionRow>
      <PanelSectionRow><ButtonItem layout="below" label={tr('Météo sur l’accueil', 'Weather on the home')}
        description={p.weather ? (p.weatherPlace ? p.weatherPlace.name : tr('Aucun lieu choisi', 'No place chosen')) : tr('Désactivée. Elle contacte Open-Meteo quand on l’active.', 'Off. It contacts Open-Meteo when turned on.')}
        onClick={() => openSettingsAt('weather')}>{tr('Régler dans les paramètres', 'Set in the settings')}</ButtonItem></PanelSectionRow>
      <PanelSectionRow><ButtonItem layout="below" label={tr('Nouveautés sur l’accueil', 'What’s new on the home')}
        description={p.news ? tr(`Activées : actualités Steam des 10 derniers jeux joués${p.feeds.length ? ` et ${p.feeds.length} flux` : ''}.`, `On: Steam news of your 10 last games${p.feeds.length ? ` and ${p.feeds.length} feed${p.feeds.length > 1 ? 's' : ''}` : ''}.`)
          : tr('Désactivées. Elles contactent Steam et les flux choisis quand on les active.', 'Off. They contact Steam and the chosen feeds when turned on.')}
        onClick={() => openSettingsAt('news')}>{tr('Régler dans les paramètres', 'Set in the settings')}</ButtonItem></PanelSectionRow>
      <PanelSectionRow><ToggleField label={tr('Onglet « Ce jour-là »', '“On this day” tab')}
        description={tr('Sous les jeux, un onglet qui liste les jeux joués il y a un an jour pour jour (leur dernière session) ou sortis ce jour-là ; seulement s’il y en a. Données de la console seulement.', 'Under the games, a tab listing the games played a year ago to the day (their last session) or released on this day; only when there are some. Console data only.')}
        checked={p.onThisDay} onChange={(v) => set({ onThisDay: v })} /></PanelSectionRow>
      <PanelSectionRow><ToggleField label={tr('Bande-annonce en fond', 'Trailer in the background')}
        description={tr('Après 4 s sur un jeu Steam, sa bande-annonce joue sans le son à la place de l’illustration, si Steam l’a déjà en mémoire ; elle s’arrête dès qu’on bouge. Jamais avec « Animations réduites ».', 'After 4 s on a Steam game, its trailer plays muted in place of the art, if Steam already holds it; it stops as soon as you move. Never with “Reduced animations”.')}
        checked={p.trailer} onChange={(v) => set({ trailer: v })} /></PanelSectionRow>
      <PanelSectionRow><ToggleField label={tr('Mouvement lent de l’illustration', 'Slow drift of the art')} checked={p.motion} onChange={(v) => set({ motion: v })} /></PanelSectionRow>
    </PanelSection>
    <PanelSection title={tr('Boutons et raccourcis', 'Buttons and shortcuts')}>
      <PanelSectionRow><ToggleField label={tr('A = Jouer', 'A = Play')}
        description={p.aPlays ? tr('A lance le jeu de la tuile, ≡ ouvre sa fiche, X ses options.', 'A plays the tile’s game, ≡ opens its details, X its options.')
          : tr('A ouvre la fiche du jeu, X le lance, ≡ ouvre ses options.', 'A opens the game’s details, X plays it, ≡ opens its options.')}
        checked={p.aPlays} onChange={(v) => set({ aPlays: v })} /></PanelSectionRow>
      <PanelSectionRow><ToggleField label={tr('Pages des plugins dans les applications', 'Plugin pages among the apps')} description={tr('Catalogue, Consoles, Jeu à plusieurs, Vidéos et directs…', 'Catalog, Consoles, Play together, Videos & live…')}
        checked={p.plugins} onChange={(v) => set({ plugins: v })} /></PanelSectionRow>
      {p.plugins && <PanelSectionRow><DropdownItem label={tr('Ajouter une application', 'Add an app')}
        description={tr('Une page déclarée par un plugin installé.', 'A page declared by an installed plugin.')}
        rgOptions={offer.map((o) => ({ data: o.route, label: named.get(o.route) || o.label }))} selectedOption={null} disabled={!offer.length}
        strDefaultLabel={offer.length ? tr('Choisir…', 'Choose…') : tr('Aucune autre page', 'No other page')}
        onChange={(o) => set({ extra: [...p.extra, o.data] })} /></PanelSectionRow>}
      {p.plugins && p.extra.map((r) => <PanelSectionRow key={r}><ButtonItem layout="below" label={named.get(r)}
        onClick={() => set({ extra: p.extra.filter((x) => x !== r) })}>{tr('Retirer des applications', 'Remove from the apps')}</ButtonItem></PanelSectionRow>)}
      <PanelSectionRow><ToggleField label={tr('Fiche Alimentation de l’accueil', 'The home’s Power sheet')}
        description={p.powerSheet ? tr('Le bouton Alimentation propose Repos, Éteindre et Redémarrer, jamais la mise en veille ; « Plus d’options » ouvre le menu de Steam.', 'The Power button offers Rest, Turn off and Restart, never Sleep; “More options” opens Steam’s menu.')
          : tr('Le bouton Alimentation ouvre le menu de Steam, mise en veille comprise.', 'The Power button opens Steam’s menu, Sleep included.')}
        checked={p.powerSheet} onChange={(v) => set({ powerSheet: v })} /></PanelSectionRow>
      <PanelSectionRow><Field label={tr('Manette', 'Controller')} description={pad(french)} /></PanelSectionRow>
      <PanelSectionRow><Field label={tr('Commandes', 'Controls')} description={controls(p.aPlays, french)} /></PanelSectionRow>
    </PanelSection>
    {/* NovaHome updating itself (ui/updates.tsx); the source and the mode are set on the Settings page */}
    <UpdatesPanelSection onSettings={() => openSettingsAt('updates')} />
  </>);
}

const playsAsk = callable<[launches: [number, number][]], playTimes.Answer>('plays_ask');
const playsTold = callable<[appid: number, start: number, end: number], playTimes.Answer>('plays_told');

// « Prêt à jouer »: Steam's finished transfers (its Downloads store, listened to when it can be, read again by the home when it
// opens anyway), GameDeck's finished installs from its feed, and the game's start that drops the badge.
function startReady(): () => void {
  const store = () => (window as any).downloadsStore;
  const stops: Array<() => void> = [];
  return readyToPlay.watch({
    ...readyToPlay.steamEnv(),
    onStart: onAppStart,
    listen: (told) => {
      const s = store();
      const whole = observe(s, (c: any) => { if (!c?.name || /RecentlyCompleted/.test(String(c.name))) told(); });
      const list = observe(s?.m_rgRecentlyCompleted, told);
      for (const f of [whole, list]) if (f) stops.push(f);
      return stops.length ? () => { for (const f of stops.splice(0)) f(); } : null;
    },
  });
}

/** The panel's title is the place it sets, « Accueil » (never the plugin's name, as
 *  MediaDeck's « Vidéos et directs »), in Steam's class for a quick access title found through steamInternals on both clients
 *  (DFL's staticClasses.Title otherwise, then no class: the words stay). */
function QamTitle() {
  const ref = useRef<HTMLDivElement>(null);
  const [cls, setCls] = useState('');
  useLayoutEffect(() => { const found = steamClass('quickaccessmenu_Title', ref.current?.ownerDocument); if (found) setCls(found); }, []);
  let fallback = '';
  try { fallback = typeof staticClasses?.Title === 'string' ? staticClasses.Title : ''; } catch { fallback = ''; }
  return <div ref={ref} className={cls || fallback || undefined}>{PANEL_TITLE()}</div>;
}

/** A route's page in the charter's net (CxErrorBoundary), the place it names read each time the page is drawn
 *  (panelTitle.ts) — not once when the plugin loads. */
function safePage<P extends object>(Page: ComponentType<P>): ComponentType<P> {
  return (props: P) => <CxErrorBoundary name={PAGE_NAME()}><Page {...props} /></CxErrorBoundary>;
}

export default definePlugin(() => {
  apply(prefs().on);
  // The console's look (Settings › Appearance), shared with the other plugins without a host (ui/console.tsx cxLookJoin)
  const leaveLook = cxLookJoin(LOOK_ID);
  readLook();   // The look's text size, for what draws before any page reads it (the call badge)
  // Once, NovaHome's own choices of before (« Animations réduites » alone, « Couleur du jeu » off) come into the look; late
  // enough for ConsoleDeck, which ruled the console's motion, to be counted
  const takeOver = setTimeout(() => takeOverOldChoices(consoleDeck()), 8000);
  routerHook.addRoute(FRIENDS, safePage(FriendsPage), { exact: true });   // a page that breaks: the charter's short page, not Decky's red one
  routerHook.addRoute(CHAT, safePage(ChatPage), { exact: true });
  routerHook.addRoute(discord.ROUTE, safePage(DiscordPage), { exact: true });
  routerHook.addRoute(SETTINGS, safePage(SettingsPage), { exact: true });
  routerHook.addRoute(DISCOVER, safePage(DiscoverPage), { exact: true });   // The merged store
  const stopMenu = startMenuEntry();   // « Découvrir » in Steam's main menu (steamMenu.ts)
  const stopStores = startStores();   // Steam's source in nova.stores (ui/novaStores.ts)
  watchClockSetting();
  const stopTransfers = startGameDeckTransfers();   // GameDeck's downloads on the home's ring
  const stopGame = startGameWatch({ router: Router });   // A game running, from Steam's events (game.ts)
  // A game launched under a plugin's trial mark is never put forward on the home (trialPlays.ts)
  // « Prêt à jouer »: the installs that finish, from Steam and from GameDeck when it is there (readyToPlay.ts)
  const stopReady = startReady();
  const stopTrialPlays = onAppStart((id) => { let t = 0; try { t = Number((window as any).appStore?.GetAppOverviewByAppID?.(id)?.rt_last_time_played) || 0; } catch { /* unknown */ } trialPlays.onStart(id, t); });
  // When a game without Steam was left, and the minutes played while its launcher had Steam stopped (playTimes.ts, plays.py)
  const stopPlayTimes = playTimes.watch({ ask: playsAsk, told: playsTold, games: () => recent(60), app: overview, onStop: onAppStop });
  playTimes.onChange(forgetFacts);   // the time played kept of a game is read again
  // The session of the game just left, for the home (sessionReturn.ts): Steam's starts and stops, the achievements it tells one
  // by one, GameDeck's count before (a game without Steam). Two subscriptions, nothing read while a game runs
  const stopSession = sessionReturn.watch((id) => fromGameDeck().get(id >>> 0)?.unlocked);
  // A call on Discord's page: asked of the backend only while Discord is open; Steam's own and Matrix's calls are theirs
  const stopDiscord = discordCall.start({ state: discordState, mute: discordMute, restore: discordMicBack },
    () => voice.current().state !== 'none' || (!!matrix.current().call && matrix.current().call?.state !== 'ended'), undefined, hasSteamcord);
  const stopSteamcord = watchPlugins(discordCall.again);   // Steamcord may load after NovaHome, or be removed
  void matrix.boot();   // Only when Matrix is on and signed in (matrix/load.ts)
  routerHook.addGlobalComponent('NovaHomeCall', CallBadge);   // The call in progress, on every page
  const stopBubble = startBubble();   // The call bubble over a game
  const stopCallSheet = startCallSheet();   // A Matrix call out of a game: its sheet and its ring
  const stopBack = backNav.track();   // Where the page stands in Steam's history, for B (back.ts)
  routerHook.addGlobalComponent('NovaHomeBubble', CallBubble);   // Drawn over the game in a BrowserView of Steam's window
  const stopUpdates = startUpdates({ name: 'NovaHome', label: PANEL_TITLE, icon: FaHome, settings: () => openSettingsAt('updates') });
  return {
    name: 'NovaHome',
    titleView: <QamTitle />,
    // The console's focus (mint on ink) and sentence-case titles in the panel without a theme (ui/console.tsx)
    content: <CxQamPanel><Panel /></CxQamPanel>,
    icon: <FaHome />,
    onDismount() { clearTimeout(takeOver); leaveLook(); release(); routerHook.removeRoute(FRIENDS); routerHook.removeRoute(CHAT); routerHook.removeRoute(discord.ROUTE); discord.close(); stopSteamcord(); stopDiscord(); routerHook.removeRoute(SETTINGS); routerHook.removeRoute(DISCOVER); stopMenu(); stopStores(); unwatchClockSetting(); stopUpdates(); stopSession(); stopTrialPlays(); stopPlayTimes(); stopReady(); stopGame(); stopTransfers(); matrix.shutdown(); routerHook.removeGlobalComponent('NovaHomeCall'); routerHook.removeGlobalComponent('NovaHomeBubble'); stopBubble(); stopCallSheet(); stopBack(); },
  };
});
