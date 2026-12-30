// The sheet of the round Power button (powerSheet.tsx). Steam's own power menu offers « Sleep », and on a console
// where the system sleep never comes back it leaves a black screen that only unplugging ends. The sheet offers
// three choices, each saying what happens and how to come back, never « Sleep »:
// - Rest: ConsoleDeck's rest (black screen, sound off, the console stays on; the first press wakes it). Only when
// ConsoleDeck is loaded. During a game, ConsoleDeck 0.14.0 freezes the game for the rest (its setting `rest_freeze`, on
// by default, read with `get_settings`) and thaws it at the wake; with it off, or an older ConsoleDeck that cannot, it
// refuses: the sheet then says so instead of offering it. Asked of ConsoleDeck's backend (`rest_start`, the same as its
// own « Put to rest » button) through Decky's router (`loader/call_plugin_method`, as SplitDeck asks GameDeck); its
// refusal is shown as it gives it.
// - Turn off: Steam's own shutdown (`SteamClient.System.ShutdownPC`), after a confirmation that says how to turn it on.
// - Restart: `SteamClient.System.RestartPC`, after confirmation.
// « More options » opens Steam's menu; a setting (`powerSheet`) gives the Power button back to Steam's menu.
// Nothing here imports Steam or Decky: this file also runs as it is under Node.
export type Choice = 'rest' | 'off' | 'reboot';
export type Can = { rest: boolean; off: boolean; reboot: boolean };
export type Row = { id: Choice; title: string; body: string; blocked?: string };
export type Ask = { title: string; body: string; verb: string; loss: string[] };

const CONSOLEDECK = 'ConsoleDeck';
const fn = (o: any, name: string) => { try { return typeof o?.[name] === 'function'; } catch { return false; } };

/** ConsoleDeck is loaded by Decky now (its name among Decky's plugins). */
export function consoleDeck(scope: any = globalThis): boolean {
  try {
    const list = scope?.DeckyPluginLoader?.plugins;
    return Array.isArray(list) && list.some((p: any) => p?.name === CONSOLEDECK);
  } catch { return false; }
}

/** What this console offers now. */
export function can(scope: any = globalThis): Can {
  const system = (() => { try { return scope?.SteamClient?.System; } catch { return undefined; } })();
  return { rest: consoleDeck(scope) && fn(scope?.DeckyBackend, 'call'), off: fn(system, 'ShutdownPC'), reboot: fn(system, 'RestartPC') };
}

/** Whether ConsoleDeck freezes a game during its rest: its setting `rest_freeze` (ConsoleDeck 0.14.0). False when it does not
 *  say (an older ConsoleDeck, no answer). */
export async function freezes(scope: any = globalThis): Promise<boolean> {
  try {
    const r = await scope.DeckyBackend.call('loader/call_plugin_method', CONSOLEDECK, 'get_settings');
    return r?.settings?.rest_freeze === true;
  } catch { return false; }
}

/** The choices of the sheet, in their order; Rest is left out without ConsoleDeck; during a game it freezes the game when
 *  ConsoleDeck says it does (`freeze`), and is said unavailable otherwise. */
export function rows(c: Can, gaming: boolean, french: boolean, freeze = false): Row[] {
  const t = (fr: string, en: string) => (french ? fr : en);
  const out: Row[] = [];
  if (c.rest) out.push({ id: 'rest', title: t('Repos', 'Rest'),
    body: gaming && freeze
      ? t('Le jeu est mis en pause, écran noir et son coupé. Une touche de la manette reprend la partie là où elle en était.', 'The game is paused, black screen and sound off. A button on the controller picks up where you left off.')
      : t('Écran noir et son coupé, la console reste allumée. Une touche de la manette rallume l’écran.', 'Black screen and sound off, the console stays on. A button on the controller turns the screen back on.'),
    ...(gaming && !freeze ? { blocked: t('Pas pendant un jeu : le Repos de la console ne met pas le jeu en pause. Quitter d’abord le jeu.', 'Not during a game: the console’s rest does not pause the game. Quit the game first.') } : {}) });
  if (c.off) out.push({ id: 'off', title: t('Éteindre', 'Turn off'),
    body: t('La console s’éteint complètement. Rallumer : bouton de la console.', 'The console shuts down completely. To turn it on again: the console’s power button.') });
  if (c.reboot) out.push({ id: 'reboot', title: t('Redémarrer', 'Restart'),
    body: t('La console s’éteint puis se rallume d’elle-même.', 'The console shuts down, then starts again by itself.') });
  return out;
}

// What turning off or restarting would cut, said first in the confirmation. Read when
// the sheet opens: GameDeck's transfers (its feed, gamedeckTransfers.ts), Steam's download, a system update run by
// ConsoleDeck (`get_status`: the package manager's lock, or its upgrade unit running), an online game (a lobby or a
// server joined), a call (Steam or Matrix) and what MediaDeck plays; what the other plugins hold (`held`).
export type Job = { title: string; status: string; pct?: number };
export type Busy = { gaming: boolean; online?: boolean; call?: boolean; media?: boolean; update?: boolean; steam?: { pct?: number } | null; jobs?: Job[]; held?: Held[] };
/** What the console's other plugins hold, read from logind's locks by NovaHome's backend
 *  (py_modules/novahome/locks.py, read only): a friend's online game going through this console (DeckLink, « Salons »), a
 *  game shared on this console (SplitDeck, « Jeu à plusieurs »), a transfer of « Consoles » (ROMDeck) or of GameDeck. Steam sees none of them:
 *  before, an online game outside Steam was cut by a restart without a word. */
export type Held = 'online' | 'together' | 'retro' | 'gamedeck';
const HELD: readonly Held[] = ['online', 'together', 'retro', 'gamedeck'];
export function heldOf(raw: unknown): Held[] {
  return Array.isArray(raw) ? HELD.filter((k) => raw.includes(k)) : [];
}
/** Asked of NovaHome's own backend when the sheet opens; [] when it does not answer. */
export async function pluginLocks(scope: any = globalThis): Promise<Held[]> {
  try { return heldOf(await scope.DeckyBackend.call('loader/call_plugin_method', 'NovaHome', 'power_locks')); } catch { return []; }
}

const STEP: Record<string, [string, string]> = {
  downloading: ['télécharge', 'is downloading'], queued: ['va télécharger', 'is about to download'], verifying: ['vérifie', 'is checking'],
  extracting: ['décompresse', 'is unpacking'], installing: ['installe', 'is installing'],
};
const pctText = (n: number | undefined, fr: boolean) => (typeof n === 'number' && Number.isFinite(n) ? (fr ? ` (${Math.round(n)}\u00a0%)` : ` (${Math.round(n)}%)`) : '');

/** What would be cut, one line each, the worst first; [] when nothing.
 *  Rest too — the game it pauses may be an online one (the others wait, then drop the console), and the
 *  sound it cuts may be a call's; nothing else stops at a rest. */
export function impact(id: Choice, b: Busy, french: boolean): string[] {
  const t = (fr: string, en: string) => (french ? fr : en);
  if (id === 'rest') {
    const out: string[] = [];
    const held = b.held || [];
    // a game outside Steam is still the game running: frozen by the rest, its online players wait, then drop
    if (b.gaming && (b.online || held.includes('online'))) out.push(t('Partie en ligne : le jeu est mis en pause, les autres joueurs risquent d’être déconnectés.', 'Online game: the game is paused, the other players may be disconnected.'));
    if (b.gaming && held.includes('together')) out.push(t('Jeu à plusieurs en cours : la partie est mise en pause pour tous les joueurs.', 'Play together session: the game is paused for every player.'));
    if (b.call) out.push(t('Appel en cours : le son de la console est coupé pendant le Repos.', 'Call in progress: the console’s sound is off during the rest.'));
    return out;
  }
  const verb = id === 'off' ? t('éteindre l’interrompra', 'turning off will stop it') : t('redémarrer l’interrompra', 'restarting will stop it');
  const out: string[] = [];
  if (b.update) out.push(t('Mise à jour du système en cours : mieux vaut attendre qu’elle finisse.', 'A system update is running: better wait for it to finish.'));
  const held = b.held || [];
  if ((b.gaming && b.online) || held.includes('online')) out.push(t('Partie en ligne : les autres joueurs seront déconnectés.', 'Online game: the other players will be disconnected.'));
  if (held.includes('together')) out.push(t('Jeu à plusieurs en cours : la partie sera fermée pour tous les joueurs.', 'Play together session: the game will close for every player.'));
  if (b.gaming) out.push(t('Le jeu en cours sera fermé : ce qui n’est pas sauvegardé sera perdu.', 'The game running will be closed: anything unsaved will be lost.'));
  if (b.call) out.push(t('L’appel en cours sera coupé.', 'The call in progress will be cut.'));
  const jobs = (b.jobs || []).filter((j) => STEP[j.status] && j.title).slice(0, 3);
  for (const j of jobs) out.push(t(`Le Catalogue ${STEP[j.status][0]} ${j.title}${pctText(j.pct, true)} : ${verb}.`, `The Catalog ${STEP[j.status][1]} ${j.title}${pctText(j.pct, false)}: ${verb}.`));
  const more = (b.jobs || []).filter((j) => STEP[j.status] && j.title).length - jobs.length;
  if (more > 0) out.push(t(`Et ${more} autre${more > 1 ? 's' : ''} transfert${more > 1 ? 's' : ''} du Catalogue.`, `And ${more} other Catalog transfer${more > 1 ? 's' : ''}.`));
  if (held.includes('gamedeck') && !jobs.length) out.push(t(`Transfert du Catalogue en cours : ${verb}.`, `A Catalog transfer is running: ${verb}.`));
  if (held.includes('retro')) out.push(t(`Transfert d’un jeu de console en cours : ${verb}.`, `A console game transfer is running: ${verb}.`));
  if (b.steam) out.push(t(`Steam télécharge${pctText(b.steam.pct, true)} : le téléchargement reprendra au prochain démarrage.`, `Steam is downloading${pctText(b.steam.pct, false)}: the download will carry on at the next start.`));
  if (b.media) out.push(t('La lecture en cours s’arrêtera.', 'What is playing will stop.'));
  return out;
}

/** GameDeck's transfers as its feed gives them (titles, statuses, percentages). */
export function jobsOf(items: any[]): Job[] {
  const out: Job[] = [];
  for (const x of Array.isArray(items) ? items : []) {
    try {
      const status = String(x?.status || ''), title = String(x?.display_title || x?.title || '').replace(/\s+/g, ' ').trim().slice(0, 60);
      if (!STEP[status] || !title) continue;
      const raw = Number(status === 'installing' || status === 'extracting' ? x?.install_progress : x?.progress);
      out.push({ title, status, ...(Number.isFinite(raw) && raw >= 0 && raw <= 100 ? { pct: raw } : {}) });
    } catch { /* one row unreadable */ }
  }
  return out;
}

/** A system update run by ConsoleDeck now, from its `get_status`: the package manager busy, or its upgrade unit running. */
export function updating(status: any): boolean {
  try { return status?.busy === 'package-manager' || ['active', 'activating'].includes(String(status?.unit?.active || '')); } catch { return false; }
}
export async function consoleDeckStatus(scope: any = globalThis): Promise<any> {
  try { return await scope.DeckyBackend.call('loader/call_plugin_method', CONSOLEDECK, 'get_status'); } catch { return null; }
}

/** B on the sheet: on a confirmation (« Éteindre la console ? ») it goes back to the list of choices, as « Annuler »;
 *  on the list it closes the sheet. A turn-off or restart under way keeps the sheet as it is. */
export function onBack(asking: boolean, busy = false): 'choices' | 'close' | 'stay' {
  return busy ? 'stay' : asking ? 'choices' : 'close';
}

/** The confirmation asked before shutdown or restart (what would be cut first, `loss`). Rest goes at once, unless it would
 *  pause an online game or mute a call: then it asks too. Drawn by the charter's one destructive question
 *  (ui/console.tsx confirmDestructive: the safe button first and focused, B = the safe button). */
export function confirmation(id: Choice, gaming: boolean, french: boolean, busy?: Busy): Ask | null {
  const t = (fr: string, en: string) => (french ? fr : en);
  const loss = impact(id, busy || { gaming }, french);
  if (id === 'rest') return loss.length ? { title: t('Mettre la console au repos ?', 'Put the console to rest?'), verb: t('Mettre au repos', 'Rest'), loss,
    body: t('Une touche de la manette rallume l’écran.', 'A button on the controller turns the screen back on.') } : null;
  if (id === 'off') return { title: t('Éteindre la console ?', 'Turn the console off?'), verb: t('Éteindre', 'Turn off'), loss,
    body: t('Pour la rallumer : le bouton d’alimentation de la console.', 'To turn it on again: the console’s power button.') };
  if (id === 'reboot') return { title: t('Redémarrer la console ?', 'Restart the console?'), verb: t('Redémarrer', 'Restart'), loss,
    body: t('La console revient sur l’accueil après le redémarrage.', 'The console comes back to the home screen after the restart.') };
  return null;
}

/** Does the choice. Rest answers ConsoleDeck's refusal (`{ok: false, error}`) as `error`; Steam's calls cannot be read back. */
export async function run(id: Choice, scope: any = globalThis): Promise<{ ok: boolean; error?: string }> {
  try {
    if (id === 'rest') {
      const r = await scope.DeckyBackend.call('loader/call_plugin_method', CONSOLEDECK, 'rest_start');
      return r && typeof r === 'object' && r.ok === false ? { ok: false, error: String(r.error || '').slice(0, 200) } : { ok: true };
    }
    const system = scope?.SteamClient?.System;
    if (id === 'off') { system.ShutdownPC(); return { ok: true }; }
    system.RestartPC();
    return { ok: true };
  } catch (err: any) { return { ok: false, error: String(err?.message || err || '').slice(0, 160) }; }
}
