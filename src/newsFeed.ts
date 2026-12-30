// « What's new », the page's side (news.ts for the rules): what the backend gave last, shared by the home's tab
// and its panel, and what was opened. Asked only by useNewsFeed, while the home is shown and no game runs.
import { useEffect, useState } from 'react';
import { callable } from '@decky/api';
import * as news from './news';

const listCall = callable<[news.Wanted[], string[]], any>('news_list');
const readCall = callable<[string], any>('news_read');
const checkCall = callable<[string], any>('news_check');

export type State = { items: news.Item[]; read: Set<string>; busy: boolean; failed: string[]; at: number; asked: boolean };
let state: State = { items: [], read: news.loadRead(), busy: false, failed: [], at: 0, asked: false };
let askedAt = 0, askedKey = '';
const subs = new Set<(s: State) => void>();
const tell = (patch: Partial<State>) => { state = { ...state, ...patch }; subs.forEach((f) => { try { f(state); } catch { /* that view is gone */ } }); };

export const current = () => state;

/** Asks the backend for the list, when `news.due` says so (or `force`); the backend fetches only what is 6 h old. */
export async function refresh(apps: news.Wanted[], feeds: string[], force = false) {
  const key = news.keyOf(apps, feeds), now = Date.now();
  if (state.busy || (!force && !news.due(askedAt, now, key, askedKey))) return;
  askedAt = now; askedKey = key;
  tell({ busy: true });
  try {
    const r = await listCall(apps, feeds);
    tell({ items: news.items(r?.items), failed: Array.isArray(r?.failed) ? r.failed.filter((x: any) => typeof x === 'string').slice(0, 20) : [],
      at: Number(r?.at) || 0, busy: false, asked: true });
  } catch {
    tell({ busy: false, asked: true });
  }
}

/** Marks items as opened (the « unread » dot follows). */
export function markRead(ids: string[]) { tell({ read: news.markRead(state.read, ids) }); }

/** One item in full, from what the backend keeps; null when it is not there any more. */
export async function readItem(id: string): Promise<news.Full | null> {
  try { return news.full(await readCall(id)); } catch { return null; }
}

/** A feed about to be added, read once by the backend. */
export async function checkFeed(url: string): Promise<{ ok: boolean; title?: string; count?: number; why?: string }> {
  try { const r = await checkCall(url); return r && typeof r === 'object' ? r : { ok: false, why: 'network' }; } catch { return { ok: false, why: 'network' }; }
}

/** The state, followed by a view. */
export function useNews(): State {
  const [s, setS] = useState(state);
  useEffect(() => { subs.add(setS); setS(state); return () => { subs.delete(setS); }; }, []);
  return s;
}

/** The home's reading: when `on` (the option chosen, the home shown, no game running), the list is asked at once if it is
 *  due, then looked at every 15 minutes while it stays so. Off: nothing runs. */
export function useNewsFeed(on: boolean, apps: news.Wanted[], feeds: string[]) {
  const key = news.keyOf(apps, feeds);
  useEffect(() => {
    if (!on) return;
    void refresh(apps, feeds);
    const id = setInterval(() => void refresh(apps, feeds), news.ASK_EVERY);
    return () => clearInterval(id);
  }, [on, key]);
}
