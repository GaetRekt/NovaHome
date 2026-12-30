// The card « On this day » (an option, off by default): a game of the library last played one year ago to the day
// (Steam keeps the date of each game's last launch, `rt_last_time_played`: a game played since does not count), else a
// game released on this day in another year (`rt_original_release_date`, else `rt_steam_release_date`). Local data only:
// Steam's library as its interface holds it; nothing is asked of any server. One card at most, at the end of the strip,
// before « All games »; none when there is nothing to show. Dates are the console's local days.
// The card leaves the strip for the panel « On this day » of the home's tabs, which lists every game of the day.
// Nothing here imports Steam or Decky: this file also runs as it is under Node.

export type Game = { appid: number; display_name: string; rt_last_time_played?: number; rt_original_release_date?: number; rt_steam_release_date?: number; minutes_playtime_forever?: number };
export type Memory = { appid: number; kind: 'played' | 'released'; years: number; others: number };

const sameDay = (a: Date, b: Date) => a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const date = (s: any): Date | null => { const n = Number(s); return Number.isFinite(n) && n > 86400 ? new Date(n * 1000) : null; };

/** Every game of the day (`now`), from the library: those played one year ago to the day first (the most played first),
 *  then those released on this day in another year (the most played, then the oldest first). Listed in the panel
 *  « On this day » of the home. */
export function all(games: Game[] | null | undefined, now: Date): Memory[] {
  const played: Game[] = [], released: { g: Game; years: number }[] = [];
  for (const g of games || []) {
    try {
      if (!g || !(g.appid > 0)) continue;
      const last = date(g.rt_last_time_played);
      if (last && sameDay(last, now) && last.getFullYear() === now.getFullYear() - 1) { played.push(g); continue; }
      const out = date(g.rt_original_release_date) || date(g.rt_steam_release_date);
      if (out && sameDay(out, now) && out.getFullYear() < now.getFullYear()) released.push({ g, years: now.getFullYear() - out.getFullYear() });
    } catch { /* one game unreadable: the others count */ }
  }
  const time = (g: Game) => Number(g.minutes_playtime_forever) || 0;
  played.sort((a, b) => time(b) - time(a) || a.appid - b.appid);
  released.sort((a, b) => time(b.g) - time(a.g) || b.years - a.years || a.g.appid - b.g.appid);
  const n = played.length + released.length;
  return [...played.map((g): Memory => ({ appid: g.appid, kind: 'played', years: 1, others: n - 1 })),
    ...released.map((r): Memory => ({ appid: r.g.appid, kind: 'released', years: r.years, others: n - 1 }))];
}

/** What the card shows today (`now`), from the library; null when nothing matches. */
export function pick(games: Game[] | null | undefined, now: Date): Memory | null {
  return all(games, now)[0] ?? null;
}

/** The line of the card, FR or EN. */
export function line(m: Memory, fr: boolean): string {
  if (m.kind === 'played') return fr ? 'Joué il y a un an' : 'You played it a year ago';
  return fr ? `Sorti il y a ${m.years} an${m.years > 1 ? 's' : ''} jour pour jour` : `Released ${m.years} year${m.years > 1 ? 's' : ''} ago today`;
}

/** The day, as a key: the card is made again when the day changes. */
export const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
