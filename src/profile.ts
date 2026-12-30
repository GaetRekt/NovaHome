// « Switch profile », from the round buttons of the home. Steam in Game Mode has one account signed in at a time;
// switching means going back to Steam's own sign-in screen, where every account remembered on the console is offered.
// What Steam's interface exposes for it (types: @decky/ui 4.12.1, globals/steam-client/User.d.ts):
// - `SteamClient.User.ChangeUser()`: what Steam's « Change account… » runs — Steam restarts on its sign-in screen and
// the account stays remembered (its password is never asked again by NovaHome, nor written anywhere);
// - `SteamClient.User.GetLoginUsers()`: the accounts remembered on the console (persona name, avatar, and their login
// name — that one is never kept, shown nor logged here: only compared, in memory, to tell the current account);
// - `SignOutAndRestart()` is NOT used: it signs the account out (its remembered login is lost).
// No `ChangeUser`: the sheet only explains how to do it with Steam's own settings. Refused while a game runs, while
// something downloads (Steam or GameDeck) or during a call: Steam's restart would end them.
// Nothing here imports Steam or Decky: this file also runs as it is under Node.

export type Account = { name: string; avatar: string; current: boolean };
export type Blocker = 'game' | 'download' | 'call' | null;
export type Can = { change: boolean; list: boolean };

const get = (o: any, k: string): any => { try { return o?.[k]; } catch { return undefined; } };
const user = (scope: any): any => get(get(scope, 'SteamClient'), 'User');

/** Which of Steam's functions are there (none is called). */
export function can(scope: any = globalThis): Can {
  const u = user(scope);
  return { change: typeof get(u, 'ChangeUser') === 'function', list: typeof get(u, 'GetLoginUsers') === 'function' };
}

/** Whether the home offers « Switch profile »: not with one account remembered on the console (there is nothing
 *  to switch to); offered when there are several, or when Steam cannot list them (the sheet then explains how to do it
 *  from Steam's settings). `count` null: not read yet — not offered until it is. */
export function offerSwitch(c: Can, count: number | null): boolean {
  if (!c.list) return true;
  return count !== null && count > 1;
}

/** What forbids the switch now, the first that applies; null when nothing does. */
export function blocker(s: { game: boolean; downloading: boolean; call: boolean }): Blocker {
  return s.game ? 'game' : s.downloading ? 'download' : s.call ? 'call' : null;
}

/** The words of a refusal, FR or EN. */
export function refusal(b: Blocker, fr: boolean): string {
  if (b === 'game') return fr ? 'Un jeu est en cours. Le quitter d’abord : Steam doit redémarrer pour changer de profil.' : 'A game is running. Quit it first: Steam has to restart to switch profiles.';
  if (b === 'download') return fr ? 'Un téléchargement est en cours. Attendre qu’il finisse ou le mettre en pause : Steam doit redémarrer pour changer de profil.' : 'A download is in progress. Wait for it to finish or pause it: Steam has to restart to switch profiles.';
  if (b === 'call') return fr ? 'Un appel est en cours. Raccrocher d’abord : Steam doit redémarrer pour changer de profil.' : 'A call is in progress. Hang up first: Steam has to restart to switch profiles.';
  return '';
}

const AVATAR = /^(https:\/\/[a-z0-9.-]+\.steamstatic\.com\/|https:\/\/steamcdn-a\.akamaihd\.net\/|\/)/i;

/** The accounts remembered on the console, as shown: persona name and avatar only, the current one marked. The login
 *  name is only compared with the current one, then dropped. Unreadable or empty: []. */
export function accounts(list: any, currentLogin = ''): Account[] {
  let all: any[] = [];
  try { all = list && typeof list.length === 'number' ? Array.from(list as ArrayLike<any>) : []; } catch { return []; }
  const out: Account[] = [];
  for (const u of all.slice(0, 12)) {
    const name = typeof get(u, 'personaName') === 'string' ? String(get(u, 'personaName')).replace(/\s+/g, ' ').trim().slice(0, 40) : '';
    if (!name) continue;
    const av = get(u, 'avatarUrl');
    const login = get(u, 'accountName');
    out.push({ name, avatar: typeof av === 'string' && AVATAR.test(av) ? av : '', current: !!currentLogin && typeof login === 'string' && login === currentLogin });
  }
  return out;
}

/** The login name of the account signed in, for the comparison above only ('' when Steam does not tell). */
export function currentLogin(scope: any = globalThis): string {
  const v = get(get(get(scope, 'App'), 'm_CurrentUser'), 'strAccountName');
  return typeof v === 'string' ? v : '';
}

/** Steam's remembered accounts, asked once when the sheet opens (no network: Steam reads its own file). */
export async function remembered(scope: any = globalThis): Promise<Account[]> {
  try {
    const u = user(scope);
    if (typeof get(u, 'GetLoginUsers') !== 'function') return [];
    return accounts(await u.GetLoginUsers(), currentLogin(scope));
  } catch { return []; }
}

/** Steam goes back to its sign-in screen (it restarts). The blocker is checked again at the press. False when it cannot. */
export function switchNow(now: Blocker, scope: any = globalThis): boolean {
  if (now) return false;
  try {
    const u = user(scope);
    if (typeof get(u, 'ChangeUser') !== 'function') return false;
    u.ChangeUser();
    return true;
  } catch { return false; }
}

/** The initial of a name, for an account without an avatar. */
export const initial = (name: string) => (Array.from(String(name || '').trim())[0] || '?').toLocaleUpperCase();
