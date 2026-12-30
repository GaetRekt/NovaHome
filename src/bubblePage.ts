// The call bubble's page and place (bubbleView.tsx draws it over the game). The page is a small self-contained
// document handed to a BrowserView of Steam's main window as a `data:` address — no server, no file, nothing on the
// network: its state (who, which network, speaking, my microphone muted, the language, the look's colours, less motion)
// rides in the fragment of the address (`#…`, JSON), read when the page loads and each time the fragment changes. Text is
// set with `textContent` only; each colour is checked here and again in the page.
// The colours are the look's, those of Friends and Chats (accent.ts bubbleTokens: the console's palette, or NovaHome's own),
// handed at each change: the page writes none of its own. Before any is handed, the default palette's.
// Nothing here imports Steam or Decky: this file also runs as it is under Node.
import { CX_LOOK_DEFAULT } from './ui/palettes';
import { bubbleTokens, type BubbleTokens } from './accent';

export type Corner = 'tl' | 'tr' | 'bl' | 'br';
export type Look = { name: string; network: string; speaking: boolean; muted: boolean; lang: 'fr' | 'en'; tokens?: Partial<BubbleTokens>; calm: boolean };

// The bubble's size and its margin to the edges, in CSS pixels of Steam's main window (1500 × 844 on a 1080p screen:
// SetBounds takes these, not the screen's pixels).
export const W = 340, H = 72, MARGIN = 24;
/** The default palette's colours of Friends and Chats: what the page shows before it is handed the look's. */
export const DEFAULT_TOKENS: BubbleTokens = bubbleTokens(CX_LOOK_DEFAULT);
const NAMES = Object.keys(DEFAULT_TOKENS) as (keyof BubbleTokens)[];
const COLOR = /^(#[0-9a-f]{3}|#[0-9a-f]{6}|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(,\s*(0|1|0?\.\d+)\s*)?\))$/i;
/** A colour, when it is a plain one (#rgb, #rrggbb, rgb(…), rgba(…)); '' otherwise. */
export const colour = (v: unknown) => { const s = String(v ?? '').trim(); return COLOR.test(s) ? s : ''; };
/** The look's colours, each one checked: a missing or strange one is the default palette's. */
export const tokensOf = (t: Partial<BubbleTokens> | undefined): BubbleTokens =>
  Object.fromEntries(NAMES.map((k) => [k, colour(t?.[k]) || DEFAULT_TOKENS[k]])) as BubbleTokens;

/** Where the bubble stands: its corner of the window, `MARGIN` from the edges (the top ones under Steam's own bar). */
export function rect(corner: string, screen: { width: number; height: number }): { x: number; y: number; width: number; height: number } {
  const sw = Math.max(W + 2 * MARGIN, Math.round(Number(screen.width) || 1280)), sh = Math.max(H + 2 * MARGIN, Math.round(Number(screen.height) || 800));
  const c = (['tl', 'tr', 'bl', 'br'].includes(corner) ? corner : 'tr') as Corner;
  const top = MARGIN + 16;   // under the notch of Steam's top bar, should it show over the game
  return { x: c.endsWith('l') ? MARGIN : sw - W - MARGIN, y: c.startsWith('t') ? top : sh - H - MARGIN, width: W, height: H };
}

/** The fragment carrying the state (only what the page draws, cut to its size). */
export function fragment(l: Look): string {
  const st = { n: String(l.name || '').slice(0, 60), w: String(l.network || '').slice(0, 20), s: !!l.speaking, m: !!l.muted, l: l.lang === 'fr' ? 'fr' : 'en', c: !!l.calm, t: tokensOf(l.tokens) };
  return encodeURIComponent(JSON.stringify(st));
}

// The page: the raised ink of the look, a bar of the place's hue on its left edge (the home's dash by the date, upright),
// the initial on a disc with a ring of the hue while someone speaks (its opacity only), the name, the network, my
// microphone when it is muted. It fills the whole view (no transparency asked of Steam's view).
const rootVars = (t: BubbleTokens) => NAMES.map((k) => `--${k}:${t[k]};`).join('');
const PAGE = `<!doctype html><html><head><meta charset="utf-8"><style>
:root{${rootVars(DEFAULT_TOKENS)}}
html,body{margin:0;width:100%;height:100%;overflow:hidden;background:var(--ink);color:var(--text);font-family:"Motiva Sans","Noto Sans",Arial,sans-serif;}
body{display:flex;align-items:center;gap:14px;padding:0 20px 0 18px;box-sizing:border-box;border:1px solid var(--line);}
body::before{content:"";position:fixed;left:0;top:0;bottom:0;width:4px;background:var(--accent);}
#d{position:relative;flex:0 0 auto;width:44px;height:44px;border-radius:12px;display:grid;place-items:center;background:var(--surface);font-size:19px;font-weight:600;}
#r{position:absolute;inset:-5px;border-radius:16px;border:2px solid var(--accent);opacity:0;transition:opacity .15s ease;}
.s #r{opacity:1;}
.c #r{transition:none;}
#t{display:flex;flex-direction:column;min-width:0;line-height:1.25;}
#n{font-size:18px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
#k{display:flex;align-items:center;gap:8px;font-size:16px;color:var(--dim);white-space:nowrap;}
#m{display:none;align-items:center;gap:6px;color:var(--warn);}
.m #m{display:inline-flex;}
svg{width:14px;height:14px;fill:currentColor;}
</style></head><body><div id="d"><span id="i"></span><span id="r"></span></div><div id="t"><span id="n"></span><span id="k"><span id="w"></span><span id="m"><svg viewBox="0 0 16 16"><path d="M8 1a2.5 2.5 0 0 0-2.5 2.5v.4l5 5V3.5A2.5 2.5 0 0 0 8 1zM2.2 1.5 1 2.7l3.5 3.5v1.3A3.5 3.5 0 0 0 9.6 10.6l1.1 1.1A5 5 0 0 1 3 7.5H1.5a6.5 6.5 0 0 0 5.8 6.4V16h1.4v-2.1a6.4 6.4 0 0 0 3-1.2l2.6 2.6 1.2-1.2zM14.5 7.5H13a5 5 0 0 1-.5 2.1l1.1 1.1a6.4 6.4 0 0 0 .9-3.2z"/></svg><span id="mt"></span></span></span></div>
<script>
function draw(){var s={};try{s=JSON.parse(decodeURIComponent(location.hash.slice(1)))||{};}catch(e){s={};}
var fr=s.l==='fr',n=String(s.n||'')||(fr?'Un ami':'Your friend'),c=[...n.trim()].find(function(x){return /[\\p{L}\\p{N}]/u.test(x);})||'?';
document.getElementById('i').textContent=c.toLocaleUpperCase();document.getElementById('n').textContent=n;
document.getElementById('w').textContent=String(s.w||'');document.getElementById('mt').textContent=fr?'Micro coupé':'Mic muted';
var t=s.t&&typeof s.t==='object'?s.t:{};for(var k in t){var v=String(t[k]||'');if(/^[a-z]+$/.test(k)&&/^(#[0-9a-f]{3}|#[0-9a-f]{6}|rgba?\\(\\s*\\d{1,3}\\s*,\\s*\\d{1,3}\\s*,\\s*\\d{1,3}\\s*(,\\s*(0|1|0?\\.\\d+)\\s*)?\\))$/i.test(v))document.documentElement.style.setProperty('--'+k,v);}
document.body.className=(s.s?'s ':'')+(s.m?'m ':'')+(s.c?'c':'');}
addEventListener('hashchange',draw);draw();
</script></body></html>`;

export const page = () => PAGE;
/** The address without its fragment (the same for the whole call: a change of state changes the fragment only). */
export const base = () => 'data:text/html;charset=utf-8,' + encodeURIComponent(PAGE);
export const url = (l: Look) => base() + '#' + fragment(l);
