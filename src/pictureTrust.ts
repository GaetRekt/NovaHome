// Whether a picture that did not load is really missing, or the network is: a game loses its place for a missing picture only
// (discoverTiles.tsx). An <img> says neither; one small question to the picture's own server does: any answer (404 too) — the
// picture is missing; none — Steam's picture server is asked (one question for every picture of the moment): it answers, that
// server is gone; it does not, the network is out and nothing is held against the game. While the network is out and a tile
// waits for its pictures, it is tried again 15 s, 60 s, then every 5 minutes, and at once when the system says it is back.
// Nothing here imports Steam, Decky or React.
import { playing } from './game';

export const CONTROL = 'https://shared.akamai.steamstatic.com/store_item_assets/';
const TRY_AGAIN = [15_000, 60_000, 300_000], SHARED_MS = 3000, ANSWER_MS = 6000;

export function makePictureTrust(o: { fetch?: (url: string, init: any) => Promise<unknown>; online?: () => boolean; now?: () => number;
  later?: (f: () => void, ms: number) => unknown; clear?: (h: any) => void; may?: () => boolean } = {}) {
  const now = o.now || (() => Date.now()), later = o.later || ((f: () => void, ms: number) => setTimeout(f, ms)), clear = o.clear || ((h: any) => clearTimeout(h));
  const ask = () => o.fetch || (globalThis as any).fetch?.bind(globalThis);
  const online = o.online || (() => (globalThis as any).navigator?.onLine !== false);
  const waiting = new Set<() => void>();
  let up: Promise<boolean> | null = null, upAt = -Infinity, timer: any = null, tries = 0;
  const reach = (url: string): Promise<boolean> => new Promise((done) => {
    const t = setTimeout(() => done(false), ANSWER_MS);
    const say = (v: boolean) => { clearTimeout(t); done(v); };
    try { Promise.resolve(ask()(url, { method: 'HEAD', mode: 'no-cors', cache: 'no-store', credentials: 'omit' })).then(() => say(true), () => say(false)); } catch { say(false); }
  });
  const network = (): Promise<boolean> => {
    if (!online()) return Promise.resolve(false);
    if (!up || now() - upAt > SHARED_MS) { up = reach(CONTROL); upAt = now(); }
    return up;
  };
  const back = () => { if (timer !== null) clear(timer); timer = null; tries = 0; const l = [...waiting]; waiting.clear(); for (const f of l) { try { f(); } catch { /* a tile gone */ } } };
  const plan = () => {
    if (timer !== null || !waiting.size) return;
    timer = later(() => {
      timer = null; tries++;
      if (!waiting.size) { tries = 0; return; }
      if (o.may && !o.may()) { plan(); return; }
      void network().then((ok) => { if (ok) back(); else plan(); });
    }, TRY_AGAIN[Math.min(tries, TRY_AGAIN.length - 1)]);
  };
  return {
    /** Whether the picture is missing (false: the network is out, nothing is known of it). */
    async missing(url: string): Promise<boolean> {
      if (!url || typeof ask() !== 'function') return true;
      if (!online() || (o.may && !o.may())) return false;   // out, or a game running: judged later (wait)
      return (await reach(url)) || network();
    },
    /** `again` once the network is back (once); returns its stop. */
    wait(again: () => void): () => void { waiting.add(again); plan(); return () => { waiting.delete(again); if (!waiting.size && timer !== null) { clear(timer); timer = null; tries = 0; } }; },
    /** The network is back (the system said it, « Try again »). */
    back,
    waiting: () => waiting.size,
  };
}
/** The page's own (nothing asked while a game runs). */
export const pictures = makePictureTrust({ may: () => !playing() });
