// Discord's own site in a view of Steam's window (discordPage.tsx draws the page around it). NovaHome opens the view,
// places it, closes it and hands it the buttons of the controller as keys: Discord has a complete keyboard navigation. It
// reads nothing of the site: no message, no name, no title, no cookie, no token; only whether its address is the sign-in
// page (to say « scan the code ») and whether it loaded. Nothing exists before the page is opened. Leaving
// the page hides the view, so that a call goes on during a game; « Close Discord » destroys it (some 570 MB given back), and so
// does leaving the page when « Keep Discord open » was turned off and nobody is in a call (discordCall.ts).
//
// The view: `CreateBrowserView` of Steam's main window, the class Steam's own web pages use — its request callbacks, its
// browser's events (`load-error`, `history-changed`, `focus-changed`), and the on-screen keyboard, which Steam opens by itself
// when a field of the site takes the focus. It is drawn over Steam's page, under the quick access menu and the notifications.
// The keys: `SteamClient.Input.ControllerKeyboardSetKeyState`, the way of that keyboard. It drops Ctrl and Shift before the
// next key, so the three chords (search, the section before, the item before) and the wheel go through the backend
// (py_modules/novahome/pagekeys.py), with nothing lost but those when it does not answer.
//
// Nothing here imports Steam or Decky: this file also runs as it is under Node.

export const ROUTE = '/novahome/discord';
export const SITE = 'https://discord.com/channels/@me';   // signed out, the site goes on to its sign-in page by itself

/** 'closed' — no view; 'loading'; 'in' — the site is signed in; 'out' — its sign-in page; 'error' — it did not load. */
export type State = 'closed' | 'loading' | 'in' | 'out' | 'error';
export type Box = { x: number; y: number; width: number; height: number };

const call = (o: any, k: string, ...a: any[]): any => { try { return typeof o?.[k] === 'function' ? o[k](...a) : undefined; } catch { return undefined; } };

/** What an address of the site says: signed in, signed out, or nothing (the rest of the address is never kept). */
export function said(url: unknown): 'in' | 'out' | null {
  const m = /^https:\/\/discord\.com\/(channels|login|register)(?:[/?#]|$)/.exec(String(url ?? ''));
  return !m ? null : m[1] === 'channels' ? 'in' : 'out';
}

let view: any = null, browser: any = null, state: State = 'closed', wanted: Box | null = null, placed = '', shown = false, focused = false;
const heard = new Set<() => void>();
const tell = () => { for (const f of [...heard]) { try { f(); } catch { /* its own matter */ } } };
const be = (s: State) => { if (s !== state) { state = s; tell(); } };

export const current = (): State => state;
export function onChange(f: () => void): () => void { heard.add(f); return () => { heard.delete(f); }; }

/** The latest address of the site's history, as Steam gives it. */
const lastAddress = (h: any): unknown => { const e = h?.entries, i = Number(h?.index); return Array.isArray(e) ? e[Number.isInteger(i) && i >= 0 && i < e.length ? i : e.length - 1]?.url : undefined; };

/** The view, made when the page opens; the one kept in the background otherwise. False when Steam gives none. */
export function open(win: any): boolean {
  if (view) return true;
  const v = call(win, 'CreateBrowserView', 'novahome-discord'), b = call(v, 'GetBrowser');
  if (!v || !b) { call(v, 'Destroy'); be('error'); return false; }
  view = v; browser = b; steam = win; placed = ''; shown = false; focused = false;
  const mine = () => view === v;
  holdKeyboard(v);
  const heardAddress = (url: unknown) => { const s = said(url); if (mine() && s) { moved(); be(s); } };
  call(v.FinishedRequestCallbacks, 'Register', (url: unknown) => { if (mine() && state !== 'error') heardAddress(url); });
  call(b, 'on', 'history-changed', (h: any) => heardAddress(lastAddress(h)));
  call(b, 'on', 'focus-changed', (on: unknown) => { if (mine()) focused = on === true; });
  // -3: a request given up for another one, never a failure; a part of the site that fails is the site's own matter
  call(b, 'on', 'load-error', (code: unknown, url: unknown) => { if (mine() && state === 'loading' && Number(code) !== -3 && /^https:\/\/discord\.com[:/]/.test(String(url ?? ''))) be('error'); });
  be('loading');
  load();
  return true;
}
/** A site that neither comes nor fails (a network that swallows everything): said after this long. It may still come: then it shows. */
export const SLOW_MS = 30000;
let slow: any = 0;
function load() { clearTimeout(slow); slow = setTimeout(() => { if (state === 'loading') be('error'); }, SLOW_MS); if (typeof view?.LoadURL === 'function') call(view, 'LoadURL', SITE); else call(browser, 'LoadURL', SITE); }
/** « Try again »: the same view, or a new one. */
export function retry(win: any) { if (!view) { open(win); return; } be('loading'); load(); }

export function close() {
  const v = view;
  clearTimeout(slow); give();
  view = null; browser = null; wanted = null; placed = ''; shown = false; focused = false; layer = false; writing = false; entered = false;
  if (v) { call(v.m_refKeyboard, 'HideVirtualKeyboard'); call(v, 'Destroy'); }
  be('closed');
}

/** Where the view goes, in Steam's CSS pixels; null hides it (a dialog of Steam's, the site not loaded yet, the page left with
 *  Discord kept open). */
export function place(box: Box | null) {
  wanted = box;
  if (!browser) return;
  if (!wanted) { if (shown) { shown = false; give(); call(browser, 'SetVisible', false); } return; }
  const { x, y, width, height } = wanted, key = [x, y, width, height].join();
  if (key !== placed) { placed = key; call(browser, 'SetBounds', x, y, width, height); }
  if (!shown) { shown = true; call(browser, 'SetVisible', true); take(); }
}
/** The site takes the keys (and shows its own focus). The controller stays with NovaHome's page. */
function take() {
  if (focused && !steamHasKeys()) return;   // a dialog or a menu of Steam's took them back without a word to the site
  taken = true; call(keysOf(steam), 'SetKeyFocus', false);   // each time: a menu of Steam's gave them back to its window meanwhile
  call(browser, 'SetFocus', false); call(browser, 'SetFocus', true);
}
// One of the two has the keys, and Steam's window must be told both ways, as Steam does around its own web pages: taken without
// a word to it, they never come back to it — its fields hear nothing any more, until a click.
let steam: any = null, taken = false;
const keysOf = (win: any) => { try { return win?.BrowserWindow?.SteamClient?.Window; } catch { return undefined; } };
const steamHasKeys = (): boolean => { try { return steam?.BrowserWindow?.document?.hasFocus?.() === true; } catch { return false; } };
/** The keys back to Steam. */
function give() {
  if (!browser) return;
  call(browser, 'SetFocus', false); focused = false;
  if (taken) { taken = false; call(keysOf(steam), 'SetKeyFocus', true); }
}

// ---- The controller ------------------------------------------------------------------------------------------------------
/** The keys by their HID number, as Steam's on-screen keyboard names them. */
export const KEY = { enter: 40, escape: 41, tab: 43, section: 63, right: 79, left: 80, down: 81, up: 82 } as const;
export type Key = keyof typeof KEY;
export type Chord = 'search' | 'section-before' | 'item-before';

/** The site opens with nothing selected, and its arrows move nothing then. The focus goes to its third section, the list of
 *  conversations: by itself once the site had time to draw, or at the first arrow — never over what the person chose. */
function begin(scope: any): boolean { if (entered) return false; for (let n = 0; n < 3; n += 1) press('section', scope); return true; }
export function enter(ms = 3500, scope: any = globalThis): () => void {
  let timer: any = 0;
  const go = () => { if (state === 'in' && !entered && !timer) timer = setTimeout(() => begin(scope), ms); };
  const off = onChange(go);
  go();
  return () => { off(); clearTimeout(timer); };
}
/** ▲ ▼ ◀ ▶. */
export function arrow(key: 'up' | 'down' | 'left' | 'right', scope: any = globalThis): boolean { return (state === 'in' && shown && begin(scope)) || press(key, scope); }
let entered = false;

/** A key pressed on the site; false when there is no site on the screen. */
export function press(key: Key, scope: any = globalThis): boolean {
  if (!browser || !shown) return false;
  take();
  entered = true;
  const input = scope?.SteamClient?.Input;
  if (typeof input?.ControllerKeyboardSetKeyState !== 'function') return false;
  call(browser, 'NotifyUserActivation');
  call(input, 'ControllerKeyboardSetKeyState', KEY[key], true);
  call(input, 'ControllerKeyboardSetKeyState', KEY[key], false);
  return true;
}
/** A chord, by the backend (`send`). */
export function chord(name: Chord, send: (name: string) => Promise<unknown>): boolean {
  if (!browser || !shown) return false;
  take();
  entered = true;
  void send(name).catch(() => undefined);
  return true;
}

// B. A window, a menu or the search may be open on the site after A or X: B closes it (Escape), and the next B leaves the page.
// The site is not asked: A that went to another place of the site opened no window. B therefore always leaves in two presses
// at most, whatever the site does — even when it no longer answers.
let layer = false;
const setLayer = (on: boolean) => { if (layer !== on) { layer = on; tell(); } };
const moved = () => setLayer(false);
export const mayClose = () => layer;
export function ok(scope?: any) { if (press('enter', scope)) setLayer(true); }
export function search(send: (name: string) => Promise<unknown>) { if (chord('search', send)) setLayer(true); }
/** True when B was for the site; false: the page is left. */
export function back(scope?: any): boolean {
  if (!layer) return false;
  setLayer(false);
  return press('escape', scope);
}

/** Whether Steam's focus stands elsewhere than on the page `el`, in the same window: a dialog is over it, and the view would cover
 *  it. `keyboard`: Steam's on-screen keyboard is open; the view is above it, not under. */
export function elsewhere(el: any, keyboard: boolean): boolean {
  const doc = el?.ownerDocument;
  if (!doc || keyboard || el.isConnected === false) return false;
  const out = (x: any) => !!x && x !== doc.body && !el.contains(x);
  return out(doc.activeElement) || out(doc.querySelector('.gpfocus'));
}

/** « Write »: Steam's on-screen keyboard; the site puts what is typed in the message box of the conversation shown. */
export function write(): boolean { if (!browser || !shown) return false; take(); writing = true; call(view?.m_refKeyboard, 'ShowVirtualKeyboard'); return true; }
// Steam closes its keyboard each time the focus of a site goes to anything but a plain field. The message box is none for it,
// and the first letter typed moves the focus there: the keyboard « Write » opened would close after one letter. For this view
// alone, it stays until the person closes it (watchKeyboard).
let writing = false;
function holdKeyboard(v: any) {
  const ref = v?.m_refKeyboard;
  if (typeof ref?.HideVirtualKeyboard !== 'function') return;
  try { v.m_refKeyboard = { ...ref, HideVirtualKeyboard: () => { if (!writing) ref.HideVirtualKeyboard(); } }; } catch { /* as Steam does it */ }
}

/** Steam's on-screen keyboard, open or not: told now and at each change (nothing is looked at on a clock). */
const keyboardOf = (win: any) => { try { return (win?.VirtualKeyboardManager ?? win?.m_VirtualKeyboardManager ?? view?.m_VirtualKeyboardManager)?.IsShowingVirtualKeyboard; } catch { return undefined; } };
export const keyboardOpen = (win?: any): boolean => keyboardOf(win)?.Value === true;
export function watchKeyboard(win: any, f: (open: boolean) => void): () => void {
  const v = keyboardOf(win);
  f(v?.Value === true);
  const sub = call(v, 'Subscribe', (on: unknown) => { if (on !== true) writing = false; f(on === true); });
  return () => { if (typeof sub === 'function') { try { sub(); } catch { /* gone */ } } else { call(sub, 'Unsubscribe'); call(sub, 'unregister'); } };
}

// The right stick scrolls. Steam adds its moves up (message 47: x, y grow as long as it is held), a few milliseconds apart;
// what it moved since the last send goes to the site's wheel, at most every WHEEL_MS.
const SCROLL = 47, WHEEL_MS = 50, WHEEL = 0.5;   // held right down: some 2 200 pixels a second
export function watchStick(send: (dy: number) => Promise<unknown>, scope: any = globalThis): () => void {
  const input = scope?.SteamClient?.Input;
  if (typeof input?.RegisterForControllerAnalogInputMessages !== 'function' || typeof input?.EnableControllerAnalogInputMessages !== 'function') return () => undefined;
  let last: number | null = null, sum = 0, timer: any = 0, dead = false;
  const flush = () => { timer = 0; const dy = Math.round(sum); sum = 0; if (dy && !dead && shown) void send(dy).catch(() => undefined); };
  const reg = call(input, 'RegisterForControllerAnalogInputMessages', (_pad: number, kind: number, _on: unknown, _x: number, y: number) => {
    if (dead || kind !== SCROLL || !Number.isFinite(y)) return;
    // the first message after a rest only says where the count stands
    if (last !== null && Math.abs(y - last) < 200) sum += (y - last) * WHEEL;
    last = y;
    if (sum && !timer) timer = setTimeout(flush, WHEEL_MS);
  });
  call(input, 'EnableControllerAnalogInputMessages', true);
  return () => { dead = true; clearTimeout(timer); call(reg, 'unregister'); call(input, 'EnableControllerAnalogInputMessages', false); };
}
