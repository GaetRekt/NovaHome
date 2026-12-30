// The dock: Steam's own places, then every installed plugin that has a page of its own (its store, its app), with the
// icon the plugin gave Decky. A plugin that is not installed simply has no tile; a new one shows up when it registers.
import { ReactNode, createElement } from 'react';
import { Navigation } from '@decky/ui';
import { IconType } from 'react-icons';
import { FaColumns, FaDiscord, FaGamepad, FaMicrochip, FaPlay, FaPuzzlePiece, FaStore } from 'react-icons/fa';
import { tr } from './i18n';

// `sub`: a line under the name of the place, smaller and paler.
// The dock names PLACES only — never a plugin's name under them (« ROMDeck », « GameDeck »…: those are said in « À propos »).
// `one`: a place's name kept on one line — the plugins' places, whose tile was as wide as that line when the
// product stood under it (« Vidéos et directs » never on three lines once the product is gone)
// `about`: what the place is for, in a few words, said beside the dock while its tile has the focus.
export type Dock = { key: string; label: string; about?: string; sub?: string; one?: boolean; icon?: ReactNode; run: () => void };

// Pages shown in the dock when their plugin is loaded, by the name of their place: the same names as
// Steam's main menu under the console's theme, so that the dock and the menu answer each other. Nine tiles at most hold
// on the console's screen without scrolling (layout.ts DOCK_LEVELS): the menu's other places (« Salons », « Boutiques »)
// stay in the menu, and « Salons » is also on the home's « Amis » page.
const PAGES: { route: string; label: string; about?: string; sub: string; plugin: string; icon?: IconType }[] = [
  { route: '/gamedeck-store', label: tr('Catalogue', 'Catalog'), sub: '', plugin: 'GameDeck', about: tr('jeux PC à installer', 'PC games to install'), icon: FaStore },
  { route: '/romdeck', label: tr('Consoles', 'Consoles'), sub: '', plugin: 'ROMDeck', about: tr('jeux de consoles, anciennes et récentes', 'console games, old and recent'), icon: FaGamepad },
  { route: '/splitdeck', label: tr('Jeu à plusieurs', 'Play together'), sub: '', plugin: 'SplitDeck', about: tr('de deux à quatre joueurs, un écran partagé', 'two to four players, one split screen'), icon: FaColumns },
  { route: '/kytyps5-native', label: tr('Jeux natifs', 'Native games'), sub: '', plugin: 'KytyPS5-Native', icon: FaMicrochip },
  { route: '/mediadeck', label: tr('Vidéos et directs', 'Videos & live'), sub: '', plugin: 'MediaDeck', about: tr('YouTube, Twitch, Kick et Jellyfin', 'YouTube, Twitch, Kick and Jellyfin') },
];
const KNOWN = new Set(PAGES.map((p) => p.route));
const INTEGRATED = new Set(['/decklink', '/novahome/friends', '/novahome/chat', '/novahome/settings', '/consoledeck/settings',
  '/settings', '/library', '/library/home', '/library/downloads', '/search', '/steamweb', '/media/grid', '/chat',
  // Not places one opens from the apps — MediaDeck's player (empty without a video) and the console's rest screen
  '/mediadeck/play', '/consoledeck/rest']);
const canAdd = (route: string) => route.startsWith('/') && route.length > 1 && !route.startsWith('/decky')
  && !/[:*?()]/.test(route) && !KNOWN.has(route) && !INTEGRATED.has(route.replace(/\/+$/, ''));

const loader = (): any => (window as any).DeckyPluginLoader;
// The routes the plugins gave Decky. Read from Decky's router (internal: undefined when it cannot be read, and then a
// known page shows as soon as its plugin is installed).
function routes(): Set<string> | undefined {
  try {
    const r = loader()?.routerHook?.routerState?._routes;
    if (!r || typeof r.forEach !== 'function') return undefined;
    const out = new Set<string>();
    r.forEach((_: any, k: any) => { if (typeof k === 'string') out.add(k); });
    return out;
  } catch { return undefined; }
}
export function openConsoleSettings() {
  const hub = '/consoledeck/settings';
  Navigation.Navigate(routes()?.has(hub) ? hub : '/settings');
}
function plugins(): any[] {
  try { const l = loader()?.plugins; return Array.isArray(l) ? l : []; } catch { return []; }
}
const plugin = (name: string) => plugins().find((p) => p?.name === name);
export function hasDeckLinkPage(): boolean {
  const have = routes();
  return !!plugin('DeckLink') && (!have || have.has('/decklink'));
}

// Discord: by Steamcord when that plugin is here (a real Discord client behind Steam, which has the microphone; its route opens
// its full view over the page one is on), else by the site in a page of NovaHome's (discordPage.tsx).
export function hasSteamcord(): boolean {
  const have = routes();
  return !!plugin('Steamcord') && (!have || have.has('/discord'));
}
export const openDiscord = () => Navigation.Navigate(hasSteamcord() ? '/discord' : '/novahome/discord');

// The plugin a route belongs to, guessed from their names (« /gamedeck-store » → GameDeck): the longest match.
const norm = (s: string) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
function pluginOfRoute(route: string): any {
  const r = norm(route.split('/').filter(Boolean)[0] || '');
  if (!r) return undefined;
  return plugins().filter((p) => { const n = norm(p?.name || ''); return n.length > 2 && (r.startsWith(n) || n.startsWith(r)); })
    .sort((a, b) => norm(b.name).length - norm(a.name).length)[0];
}
// « /my-plugin/home » → « My Plugin Home » when no plugin claims it.
const pretty = (route: string) => route.split(/[/\-_]+/).filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') || route;
// A page of one of the console's plugins is named by its PLACE, as its own page titles it
// (« Apparence », « Stockage »…), never by the plugin's name. A page of the console's plugins not listed here takes the
// place of its plugin (« Catalogue », « Consoles », « Paramètres de la console », « Boutiques »); only a plugin whose place
// the console does not know keeps the name it gave Decky (the one Decky's own list shows: nothing else names it).
const PLACES: Record<string, [string, string]> = {
  '/consoledeck/appearance': ['Apparence', 'Appearance'], '/consoledeck/sound': ['Son', 'Sound'], '/consoledeck/tabs': ['Onglets du menu', 'Menu tabs'],
  '/consoledeck/notifications': ['Notifications', 'Notifications'], '/consoledeck/power': ['Alimentation et repos', 'Power and rest'],
  '/consoledeck/connections': ['Connexions', 'Connections'], '/consoledeck/updates': ['Mises à jour', 'Updates'],
  '/consoledeck/curtain': ['Rideau de lancement', 'Launch curtain'], '/consoledeck/log': ['Journal', 'Log'],
  '/consoledeck/restore': ['Restaurer une sauvegarde', 'Restore a save'], '/consoledeck/storage': ['Stockage', 'Storage'],
  '/consoledeck/vpn': ['VPN', 'VPN'],
  '/novahome/discord': ['Discord', 'Discord'], '/discord': ['Discord', 'Discord'],
};
const OWN: Record<string, [string, string]> = {
  ConsoleDeck: ['Paramètres de la console', 'Console settings'], DeckLink: ['Salons', 'Rooms'], NovaHome: ['Accueil', 'Home'],
  SkullKey: ['Boutiques', 'Stores'], 'Free Loader': ['Offerts en ce moment', 'Free right now'],
  ...Object.fromEntries(PAGES.map((p) => [p.plugin, [p.label, p.label]])),
};
function placeOfPage(route: string): string | undefined {
  const r = route.replace(/\/+$/, '');
  const page = PAGES.find((p) => p.route === r);
  if (page) return page.label;
  if (PLACES[r]) return tr(PLACES[r][0], PLACES[r][1]);
  const o = pluginOfRoute(r)?.name, own = typeof o === 'string' ? OWN[o] : undefined;
  return own ? tr(own[0], own[1]) : undefined;
}
export const nameOf = (route: string) => placeOfPage(route) || pluginOfRoute(route)?.name || pretty(route);

// The names the panel shows for pages (never their routes): the place, or the plugin's name for another author's;
// two pages of the same name are told apart by a number (« Catalogue », « Catalogue 2 »), never by the words of a route.
export function names(list: string[]): Map<string, string> {
  const named = list.map((r) => [r, nameOf(r)] as const);
  return new Map(named.map(([r, n], k) => {
    const before = named.slice(0, k).filter(([, m]) => m === n).length;
    return [r, before ? `${n} ${before + 1}` : n];
  }));
}

// The pages other plugins declared that NovaHome does not know: what the panel offers to add.
export function offered(): { route: string; label: string }[] {
  const have = routes();
  if (!have) return [];
  return [...have].filter(canAdd)
    .sort().map((r) => ({ route: r, label: nameOf(r) }));
}

export function pluginPages(extra: string[] = []): Dock[] {
  const have = routes();
  const there = (r: string) => (have ? have.has(r) : true);
  const known = PAGES.filter((p) => plugin(p.plugin) && there(p.route))
    .map((p) => ({ key: p.route, label: p.label, about: p.about, sub: p.sub, one: true, icon: p.icon ? createElement(p.icon) : plugin(p.plugin)?.icon ?? createElement(FaPlay), run: () => Navigation.Navigate(p.route) }));
  const kept = extra.filter((r, k) => typeof r === 'string' && extra.indexOf(r) === k && canAdd(r) && (have ? have.has(r) : !!pluginOfRoute(r)));
  const named = names(kept);
  const added = kept.map((r) => ({ key: r, label: named.get(r) || nameOf(r), icon: r === '/novahome/discord' || r === '/discord' ? createElement(FaDiscord) : pluginOfRoute(r)?.icon ?? createElement(FaPuzzlePiece), run: r === '/novahome/discord' ? openDiscord : () => Navigation.Navigate(r) }));
  return [...known, ...added];
}

// Decky says when a plugin or a route comes or goes (the « update » events of its state and of its router; internal,
// so nothing happens when they are not there): `again` is called then.
export function watchPlugins(again: () => void): () => void {
  const buses: EventTarget[] = [];
  try {
    for (const b of [loader()?.deckyState?.eventBus, loader()?.routerHook?.routerState?.eventBus])
      if (b && typeof b.addEventListener === 'function') { b.addEventListener('update', again); buses.push(b); }
  } catch { /* nothing to listen to */ }
  return () => buses.forEach((b) => { try { b.removeEventListener('update', again); } catch { /* gone */ } });
}
