// « Amis qui possèdent ce jeu »: the same section, the same words and the same Steam data as the Catalogue's sheet, so a game
// of Steam shows the same sections whichever door opened it. Read only: Steam's own lists of the friends who own the game
// (Apps.GetFriendsWhoPlay) and of what they played (Player.GetFriendsGameplayInfo), their personas from the friends' store —
// no profile asked, no invitation, nothing kept but 60 s in memory. Pure: Node runs it with fakes.
export type Friend = { key: string; name: string; avatar: string; playing: boolean; online: boolean };
export type Friends = { total: number; inGame: number | null; recent: number | null; members: Friend[] };

/** A Steam app id Steam itself gives (never a shortcut's), 0 otherwise. */
export const steamAppId = (raw: unknown): number => { const n = Number(raw); return Number.isInteger(n) && n > 0 && n < 0x80000000 ? n : 0; };
const accountOf = (raw: unknown): number => { try { const n = BigInt(String(raw)); return n > 0n ? Number(n & 0xffffffffn) : 0; } catch { return 0; } };
const bounded = async <T>(fn: () => T | Promise<T>, ms = 3000): Promise<T | null> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try { return await Promise.race([Promise.resolve().then(fn), new Promise<null>((_, no) => { timer = setTimeout(() => no(Error('late')), ms); })]); }
  catch { return null; } finally { if (timer) clearTimeout(timer); }
};
const counted = (raw: any, snake: string, camel: string): number | null => {
  const info = raw?.body || raw?.result || raw?.response || raw;
  return Array.isArray(info?.[snake]) ? info[snake].length : Array.isArray(info?.[camel]) ? info[camel].length : null;
};
const kept = new Map<string, { at: number; ids: unknown[] | null; play: unknown }>();

/** The friends who own a game of Steam, those playing it first; null when Steam says nothing or no friend owns it (never a
 *  section that only says it does not know). */
export async function friendsOf(raw: unknown, client: any, store: any, now = Date.now()): Promise<Friends | null> {
  const aid = steamAppId(raw);
  if (!aid || !client || typeof client !== 'object') return null;
  try {
    const key = `${String(store?.m_CMInterface?.m_steamid?.ConvertTo64BitString?.() || '')}:${aid}`;
    let e = kept.get(key);
    if (!e || now - e.at > 60000) {
      const [ids, play] = await Promise.all([bounded(() => client.Apps?.GetFriendsWhoPlay?.(aid)),
        bounded(async () => { const f = client.Player?.GetFriendsGameplayInfo; if (typeof f !== 'function') return null; try { return await f.call(client.Player, { appid: aid, include_family_licenses: true }); } catch { return f.call(client.Player, aid); } })]);
      e = { at: now, ids: Array.isArray(ids) ? ids.slice(0, 2000) : null, play };
      kept.set(key, e);
      while (kept.size > 32) kept.delete(kept.keys().next().value!);
    }
    const members: Friend[] = [], seen = new Set<number>();
    for (const id of e.ids || []) {
      const account = accountOf(id);
      if (!account || seen.has(account)) continue;
      let st: any; try { st = store?.GetFriendState?.(account); } catch { st = undefined; }
      if (st?.is_blocked || st?.is_friend === false) continue;
      seen.add(account);
      const p = st?.is_ready ? st.persona : null, online = Number(p?.m_ePersonaState) > 0 && Number(p?.m_ePersonaState) <= 6;
      const hash = String(p?.m_strAvatarHash || '');
      members.push({ key: String(account), name: String(st?.is_ready ? (st.display_name || p?.m_strPlayerName || '') : '').slice(0, 120),
        avatar: /^[a-f0-9]{40}$/i.test(hash) ? `https://avatars.steamstatic.com/${hash}_medium.jpg` : '', playing: online && Number(p?.m_unGamePlayedAppID) === aid, online });
    }
    if (!seen.size) return null;
    members.sort((a, b) => Number(b.playing) - Number(a.playing) || Number(b.online) - Number(a.online) || a.name.localeCompare(b.name));
    const playing = members.filter((m) => m.playing).length;
    return { total: seen.size, inGame: playing || counted(e.play, 'in_game', 'inGame'), recent: counted(e.play, 'played_recently', 'playedRecently'), members: members.slice(0, 8) };
  } catch { return null; }
}

/** The section's line of counts: « 3 amis le possèdent · 1 en jeu maintenant · 2 ont joué récemment » (the Catalogue's words). */
export function friendsCounts(f: Friends, fr: boolean): string {
  const n = f.total, g = f.inGame || 0, r = f.recent || 0;
  return [fr ? `${n} ${n > 1 ? 'amis le possèdent' : 'ami le possède'}` : `${n} ${n > 1 ? 'friends own it' : 'friend owns it'}`,
    g ? (fr ? `${g} en jeu maintenant` : `${g} in game now`) : '',
    r ? (fr ? `${r} ${r > 1 ? 'ont joué récemment' : 'a joué récemment'}` : `${r} played recently`) : ''].filter(Boolean).join(' · ');
}
