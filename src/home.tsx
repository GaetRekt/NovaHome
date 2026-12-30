// NovaHome: the game in focus supplies the artwork and the tint of the backdrop, with its title and facts above the games.
// The app dock leads to the library, plugins and the store.
// A compact status bar holds the clock and system actions
// (downloads, with a ring for the one in progress, settings, power).
// A opens the game's page, X plays it (or resumes the
// game running), ≡ its menu; up reaches the round buttons, down the apps. « A = Play » (off) makes A play, ≡ open
// the page and X the menu (tileButtons.ts).
// While MediaDeck plays something (in its corner of the screen), « Now playing » stands left of the round buttons: A
// on it opens the player again, Y stops it from anywhere on the home (Y is used by nothing else here).
// A GameDeck game that is not installed says so on its tile; A opens its page, where it can be installed, and X does
// nothing.
// Under the logo of the game in focus, a second quiet line from what Steam already keeps (gameinfo.ts):
// achievements, genre and studio, size on the disk, Steam Deck compatibility; read when the game takes the focus, kept
// per game, never during a game.
// Back from a game (sessionReturn.ts): the focus on the game just left, and one quiet line under its facts, « Partie de 1 h 12 ·
// 2 nouveaux succès ». RB goes to the shortcuts at the foot from anywhere on the home, LB back to the games.
// How many friends play now, on the round Friends button, and how many play the game in focus, under its logo
// (counts only, never a name or an avatar; friends.ts); a quiet mark on the tile of a game whose achievements are all
// unlocked (platinum.ts). Both read only while the home is shown, never during a game.
// The round Friends button opens NovaHome's own Friends page (friendsPage.tsx: Steam and DeckLink in one list)
// instead of Steam's; B there comes back here, on that button.
// During a voice call (voice.ts), « Call in progress » stands next to « Now playing », in the same row and look:
// A opens the chat page of the person, X hangs up (X is otherwise only used on the game tiles; Y stays MediaDeck's). A
// call coming in shows the same way (A: the chat page, where it can be answered; X declines). Followed only while the
// home is shown and no game runs.
//
// A row of a Steam collection under the strip (chosen in the quick access menu, off by default; shelf.ts); ≡ ›
// « Hide from Home » per game (hidden.ts); an optional HowLongToBeat estimate; a band of
// text tabs under the rows — « What's new » (with a dot while something is unread) and « On this day » — each
// opening a panel (homePanels.tsx) instead of adding cards to the strip. The rows below the strip fit in the room of the
// apps, whole above Steam's legend of buttons (layout.ts: the collection's capsules a little lower, then the strip a little
// higher, when the room lacks); with the focus on the apps, everything slides up together, the top fading out.
//
// Sizes: drawn for 1080 lines and scaled down with the height of the screen (1280 × 800 of a Steam Deck, 720p of a
// TV), never up. The clock, the date and the game's logo and facts stand in one column on the left that ends where the
// strip of games begins, so they never cover each other.
import { CSSProperties, ReactNode, Ref, RefObject, memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ConfirmModal, Focusable, GamepadButton, Menu, MenuItem, NavEntryPositionPreferences, Navigation, findSP, showContextMenu, showModal } from '@decky/ui';
import { steamFocus, strayedOnRoot } from './focus';
import { FaBook, FaCamera, FaChevronRight, FaClock, FaCog, FaCompass, FaDownload, FaEllipsisH, FaExclamationCircle, FaFlagCheckered, FaGamepad, FaHdd, FaHourglassHalf, FaNewspaper, FaPhone, FaPlay, FaPowerOff, FaSearch, FaSteam, FaTrophy, FaUserCircle, FaUserFriends } from 'react-icons/fa';
import * as steam from './steam';
import { App } from './steam';
import { ago, clock, day, french, pct as pcent, tr, twelveHours } from './i18n';
import { ambient } from './ambient';
import * as fallback from './fallback';
import { titleOf } from './title';
import { shortSystem } from './systemName';
import * as heroFacts from './heroFacts';
import * as origins from './origin';
import * as backNav from './back';
import * as gdTransfers from './gamedeckTransfers';
import * as installs from './installs';
import * as resume from './resume';
import * as readyToPlay from './readyToPlay';
import * as sessionReturn from './sessionReturn';
import * as hltb from './hltb';
import { Dock, openConsoleSettings, openDiscord, pluginPages, watchPlugins } from './apps';
import { CHANGED, Prefs, prefs, save } from './prefs';
import * as motion from './motion';
import * as mediadeck from './mediadeck';
import { onGameActivity, playing as gameKnown, refresh as gameNow } from './game';
import * as friends from './friends';
import * as platinum from './platinum';
import { ROUTE as FRIENDS } from './roster';
import * as roster from './roster';
import * as trailer from './trailer';
import * as wx from './weather';
import * as onThisDay from './onThisDay';
import * as hidden from './hidden';
import * as news from './news';
import { useNews, useNewsFeed } from './newsFeed';
import { Day, openDay, openNews } from './homePanels';
import { callable } from '@decky/api';
import { novaToast } from './toast';
import { CARD_PAD_BLOCK, CARD_PAD_INLINE, DOCK_LEVELS, SHELF_RING_LIFT, Size, Zone, coverRail, dockGap, dockScroll, dockTile, fontOf, homeLayout, layout, legendOf, lowerPage, posterAt, posterBox, restPage, safeSide, scaleOf, sizes, textScale, wholeRowTile } from './layout';
import { cardFit, measurer } from './cardFit';
import * as voice from './voice';
import * as decklink from './decklink';
import * as chat from './chat';
import * as gameinfo from './gameinfo';
import * as gdLibrary from './gameDeckLibrary';
import * as romDeck from './romDeckPlatforms';
import * as trialPlays from './trialPlays';
import * as playTimes from './playTimes';
import { RomArt, currentRomArt, knownMissing, noteMissing, readRomArt, romArtFor } from './romArt';
import * as mx from './matrix/load';
import { useDiscordCall } from './discordCard';
import { current as discordCall, mute as muteDiscord, type Call as DiscordCall } from './discordCall';
import type { CallView } from './matrix/engine';
import * as profile from './profile';
import { openProfileSheet } from './profileSheet';
import { openPowerSheet } from './powerSheet';
import { libraryTarget } from './playable';
import { useConsoleLook, usePlaceLook } from './consoleLook';
import { PLACE } from './accent';
import { Do, holdsTop, quickAccessName, tileButtons } from './tileButtons';
import { LOGO_LIFT, decodedSmall, wordmarkAsync } from './wordmark';
import { FitText, LineWords } from './fitText';
import { DIALOG_CLASS, DialogLook } from './dialogLook';
import { CX_CSS, cx, cxDur, cxFmt, cxFont, cxLegend, cxMix } from './ui/console';
import { appCache, steamClass } from './ui/steamInternals';
import { GRID, drawnTile, knownDrawn, mayBeDrawn } from './drawnTile';
import { judgeLoaded, knownBanner, knownNarrow } from './wideFrame';
import { INK as DARK, LOGO_LIGHT, type RGB, edgeTint, knownTone, logoTurned, rgbOf, toneOf } from './pictureTone';
import * as idleSky from './idleSky';
import { IdleSky, skyTimes } from './idleView';
import { cardTag, cardShort, doFromRow, lookOf, openDiscover, openDiscoverSearch, openFromRow, rowName, rowNames, rowBack, rowMenu, rowPlace, takeRowBack, useDiscoverRow, useRowFacts } from './discover';
import { type GameCard, GamesRow, Hint, LowerWords, StoreRow } from './homeLower';
import { SHELF as STORE_SHELF, TILE as STORE_TILE, columnsOf, wordsHeight } from './shared/storeLayout';
import { GlareVeil, type StageLook, toneSoon } from './discoverStage';
import { type Doors, captionOf, judgeBroken, picturesKey, picturesOf } from './discoverTiles';
import { homeMeasure, textOf } from './storeMeasure';
import { nameTypo } from './shared/storeText';
import { type Merged, consoleSaid, family, hiddenIn, steamCapsule } from './storeMerge';
import { hidesOf } from './storeHidden';

// Every colour of the home is a token of the charter (`cx.*`, or a shade of one by
// cxMix), so that a theme that sets them paints the home as every other screen; Steam's own colours
// stand behind each token. The game's colour (`--ac`, ambient.ts) tints the backdrop only.
const INK = cx.ink, FG = cx.text, SOFT = cxMix(cx.text, 64);
// The tabs' words in the text's own colour,
// over a darker shadow — the band is told quiet by its size and weight, never by a contrast under 4.5 : 1
export const TAB_FG = FG;
const SHADE = (n: number) => cxMix(cx.shade, n);
const SCRIM = cxMix(cx.ink, 78), EDGE = cxMix(cx.text, 14);
const EMPTY_ART = new Map<number, RomArt>();
// the ground of a picture that has not loaded yet: the ink, a touch lighter
const TILE = `color-mix(in srgb, ${cx.text} 5%, ${cx.ink})`;

// A picture taken from the first address that loads; nothing (or `fallback`) when none does.
// A custom picture DRAWN by a plugin (ROMDeck's tile of a game without art: bordeaux, its words about 10 px here) is
// passed over like a picture that fails, down to the console's one fallback card (drawnTile.ts). Hidden until told, the
// first time only (the answer is kept per address): no flash of the drawn tile.
// `wide` — a frame wider than tall (the backdrop, the open card) takes only a wide picture
// (wideFrame.ts): a cover or a title screen there is passed over like a picture that fails, hidden until its size is known.
function Pic({ srcs, style, fallback, onUrl, wide }: { srcs: string[]; style?: CSSProperties; fallback?: ReactNode; onUrl?: (u: string) => void; wide?: boolean | 'banner' }) {
  const [i, setI] = useState(0);
  const [, told] = useState(0);   // an answer given: drawn again, visible
  useEffect(() => setI(0), [srcs.join('|')]);
  let at = i;
  // A picture searched elsewhere that failed once is passed over at once (romArt.ts)
  while (at < srcs.length && (knownDrawn(srcs[at]) === true || knownMissing(srcs[at]) || (wide && knownNarrow(srcs[at]) === true) || (wide === 'banner' && knownBanner(srcs[at]) === false))) at++;
  if (at >= srcs.length) return <>{fallback ?? null}</>;
  const src = srcs[at], unknown = knownDrawn(src) === undefined || (!!wide && knownNarrow(src) === undefined);
  const loaded = (img: HTMLImageElement) => {
    if (wide) {
      if (!judgeLoaded(src, img.naturalWidth, img.naturalHeight) || (wide === 'banner' && !knownBanner(src))) { setI(at + 1); return; }
      if (knownDrawn(src) !== undefined) told((n) => n + 1);
    }
    if (!mayBeDrawn(src) || knownDrawn(src) === false) { onUrl?.(src); return; }
    void drawnTile(src, () => sampleGrid(img)).then((drawn) => { if (drawn) setI(at + 1); else { told((n) => n + 1); onUrl?.(src); } });
  };
  return <img key={src} src={src} decoding="async" onError={() => { noteMissing(src); setI(at + 1); }} onLoad={(e) => loaded(e.currentTarget)}
    style={unknown ? { ...style, visibility: 'hidden' } : style} draggable={false} />;
}

// The 16 × 16 sample of a loaded picture (drawnTile.ts), decoded off Steam's main thread first.
async function sampleGrid(img: HTMLImageElement): Promise<ArrayLike<number> | null> {
  const n = GRID, small = await decodedSmall(img, n / Math.max(1, img.naturalWidth, img.naturalHeight));
  try {
    const c = img.ownerDocument.createElement('canvas'); c.width = n; c.height = n;
    const g = c.getContext('2d', { willReadFrequently: true }); if (!g) return null;
    g.drawImage(small || img, 0, 0, n, n);
    return g.getImageData(0, 0, n, n).data;
  } catch { return null; } finally { try { small?.close(); } catch { /* gone */ } }
}

// The logo measured once per game: back on a game, its logo shows at once instead of its name for a frame
type Mark = { index: number; crop?: NonNullable<Awaited<ReturnType<typeof wordmarkAsync>>> };
const marks = new Map<string, Mark>();
/** A dark logo of one plain colour is drawn light. */
const turned = (c: NonNullable<Mark['crop']>) => !!c.flat && logoTurned({ mean: c.flat, opaque: 0.5, flat: true }, DARK);
function GameTitle({ name, logos, sz }: { name: string; logos: string[]; sz: Size }) {
  const id = logos.join('\n');
  const [image, setImage] = useState<Mark>(() => marks.get(id) || { index: 0 });
  useEffect(() => { if (image.crop) marks.set(id, image); }, [image]);
  const src = logos[image.index];
  const crop = image.crop;
  const next = () => setImage({ index: image.index + 1 });
  const nameFont = Math.min(Math.round(sz.name * 1.22), Math.floor(sz.logoH / 2.08));
  return <h1 className="nh-game-title" aria-label={name} style={{ color: FG, margin: 0 }}>
    {/* A word never cut between two letters — smaller, then broken at a syllable (fitText.tsx) */}
    {!crop && <FitText as="span" text={name} font={nameFont} floor={Math.max(fontOf(16, 1), Math.round(nameFont * 0.62))} weight={800}
      style={{ fontWeight: 800, lineHeight: 1.04, letterSpacing: '-0.025em', textWrap: 'balance', display: '-webkit-box',
      WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' } as CSSProperties} />}
    {src && <span className="nh-game-logo" style={crop ? {
      display: 'block', position: 'relative', width: `min(440px, 100%, ${sz.logoH * crop.ratio}px)`, aspectRatio: crop.ratio,
      overflow: 'hidden', filter: `${turned(crop) ? `${LOGO_LIGHT} ` : crop.faint ? `${LOGO_LIFT} ` : ''}drop-shadow(0 3px 8px ${SHADE(42)})`,
    } : { display: 'none' }}>
      <img key={src} src={src} alt="" draggable={false} decoding="async" onError={next}
        onLoad={({ currentTarget }) => {
          if (crop) return;
          // Measured off the main thread (wordmark.ts wordmarkAsync); a step meanwhile is left as it is
          const at = image.index;
          void wordmarkAsync(currentTarget).then((measured) => setImage((was) => (was.index !== at || was.crop ? was
            // a logo whose name is lost on the dark page (Counter-Strike 2) leaves its place to the name, as in the store
            : measured && (!measured.lost || turned(measured)) ? { index: at, crop: measured } : { index: at + 1 })));
        }}
        style={crop ? { position: 'absolute', width: `${100 / crop.width}%`, height: 'auto', maxWidth: 'none',
          left: `${-100 * crop.x / crop.width}%`, top: `${-100 * crop.y / crop.height}%` } : undefined} />
    </span>}
  </h1>;
}

// The home is shown: Steam's window is visible and the page is not hidden behind another route.
function shownIn(root: HTMLElement | null): boolean {
  try { return !!root && root.isConnected && root.ownerDocument.visibilityState !== 'hidden' && root.getClientRects().length > 0; } catch { return true; }
}

// The height of Steam's window, read on the page itself (NovaHome's code runs in another window of Steam).
function useScale(root: RefObject<HTMLDivElement>) {
  const [viewport, setViewport] = useState(() => {
    try { const view = findSP(); return { w: view?.innerWidth || 1500, h: view?.innerHeight || 1080 }; }
    catch { return { w: 1500, h: 1080 }; }
  });
  useLayoutEffect(() => {
    const el = root.current, view = el?.ownerDocument?.defaultView;
    const measure = () => {
      const w = el?.clientWidth || view?.innerWidth, h = el?.clientHeight || view?.innerHeight;
      if (w && h) setViewport((old) => old.w === w && old.h === h ? old : { w, h });
    };
    measure();
    view?.addEventListener('resize', measure);
    return () => view?.removeEventListener('resize', measure);
  }, []);
  return { ...viewport, k: scaleOf(viewport.h) };
}

// The room of Steam's legend at the bottom of the screen (layout.legendOf): read from the page when the home opens, when
// Steam's window changes size and each time the focus changes row (Steam may draw its legend after the home); 56 px when
// Steam does not say.
function useLegend(root: RefObject<HTMLDivElement>, zone: Zone, h: number): number {
  const [v, setV] = useState(() => legendOf('', h));
  useLayoutEffect(() => {
    const el = root.current, view = el?.ownerDocument?.defaultView;
    const look = () => {
      let n = legendOf('', h);
      try { if (el && view) n = legendOf(view.getComputedStyle(el).getPropertyValue('--gamepadui-current-footer-height'), h); } catch { /* 56 px */ }
      setV((was) => (was === n ? was : n));
    };
    look();
    view?.addEventListener('resize', look);
    return () => view?.removeEventListener('resize', look);
  }, [zone, h]);
  return v;
}

// A game runs, as Steam tells it (game.ts, one subscription for the plugin). Steam's window stays « visible »
// during a game (visibilityState), so the home could not tell it was under a game.
// Steam's word is read again when the home is looked at during a game (the focus moving on it), should an end of game
// have gone unheard.
function useGame(root: RefObject<HTMLDivElement>): boolean {
  const [g, setG] = useState(gameKnown);
  useEffect(() => { setG(gameNow()); return onGameActivity(setG); }, []);
  useEffect(() => {
    const el = root.current, look = () => { gameNow(); };
    if (!g || !el) return;
    el.addEventListener('focusin', look);
    return () => el.removeEventListener('focusin', look);
  }, [g]);
  return g;
}

// What changes without a button being pressed, read again every few seconds while the home is shown: the download in
// progress (a dot, and a ring when its size is known) and the game running (its tile then resumes it).
// Not during a game — read when it starts (and twice more, while Steam names it) and as soon as it ends.
// Under the sky (`still`), only what may keep it away or send it (a game, the home hidden) draws the home again: the steps of
// a download's percentage wait for the wake, which reads everything again at once.
function useSystem(root: RefObject<HTMLDivElement>, gaming: boolean, still = false) {
  // GameDeck's downloads count too (gamedeckTransfers.ts); Steam's own progress first when both run
  const read = () => {
    const sb = steam.downloading(), gb = gdTransfers.busy();
    return { busy: sb || gb, gd: !sb && gb, pct: sb ? steam.progress() : gb ? gdTransfers.progress() : undefined, run: steam.running(), shown: true };
  };
  const [now, setNow] = useState(read);
  const born = useRef(true);
  useEffect(() => {
    const tick = () => {
      const shown = shownIn(root.current);
      const n = shown ? read() : undefined;
      setNow((was) => !n ? (was.shown ? { ...was, shown: false } : was)
        : n.run === was.run && was.shown && (still || (n.busy === was.busy && n.gd === was.gd && Math.round((n.pct ?? -1) * 100) === Math.round((was.pct ?? -1) * 100))) ? was : n);
    };
    if (!born.current) tick();
    born.current = false;
    const doc = root.current?.ownerDocument;
    doc?.addEventListener('visibilitychange', tick);
    const ids = gaming ? [setTimeout(tick, 1500), setTimeout(tick, 5000)] : [];
    const id = gaming ? 0 : setInterval(tick, 3000);
    return () => { clearInterval(id); ids.forEach(clearTimeout); doc?.removeEventListener('visibilitychange', tick); };
  }, [gaming, still]);
  return now;
}

// The home is on screen, as the page itself tells it at once (an IntersectionObserver of Steam's window: another
// page over the home, the home put away) and when Steam's window is hidden. Only the drift of the art follows it: a
// reading wrong here would at worst hold the art still, never the clock or the rest.
function useSeen(root: RefObject<HTMLDivElement>): boolean {
  const [seen, setSeen] = useState(true);
  useEffect(() => {
    const el = root.current, doc = el?.ownerDocument, view: any = doc?.defaultView;
    if (!el || !doc) return;
    let box = true;
    const tell = () => setSeen(box && doc.visibilityState !== 'hidden');
    let io: any;
    try {
      io = new view.IntersectionObserver((es: any[]) => { const e = es[es.length - 1]; if (e) { box = !!e.isIntersecting; tell(); } });
      io.observe(el);
    } catch { io = undefined; }
    doc.addEventListener('visibilitychange', tell);
    return () => { try { io?.disconnect(); } catch { /* gone */ } doc.removeEventListener('visibilitychange', tell); };
  }, []);
  return seen;
}

// Nobody has pressed anything on the home for a minute (motion.restWatch): the drift pauses until the next press.
function useInputIdle(root: RefObject<HTMLDivElement>): boolean {
  const [resting, setResting] = useState(false);
  useEffect(() => {
    const el = root.current, doc = el?.ownerDocument;
    if (!el || !doc) return;
    const w = motion.restWatch(motion.REST_MS, setResting);
    const poke = () => w.poke();
    el.addEventListener('focusin', poke);
    el.addEventListener('vgp_onbuttondown', poke, true);
    el.addEventListener('pointerdown', poke, true);
    doc.addEventListener('keydown', poke, true);
    return () => {
      w.stop();
      el.removeEventListener('focusin', poke); el.removeEventListener('vgp_onbuttondown', poke, true);
      el.removeEventListener('pointerdown', poke, true); doc.removeEventListener('keydown', poke, true);
    };
  }, []);
  return resting;
}

// « Ciel des jeux » (idleSky.ts, idleView.tsx): after `minutes` without a press on the home, while it may rest (seen,
// no game, no call), the sky comes over it. A press on the home re-arms the delay; the sky's own wake gives the home back.
function useIdleSky(root: RefObject<HTMLDivElement>, minutes: number, may: boolean): [boolean, () => HTMLElement | null] {
  const [asleep, setAsleep] = useState(false);
  // the watch keeps the button that had Steam's focus when the sky came (the sky takes the focus: the tile loses its
  // mark), given back at the wake; what happens in the sky never re-arms it (idleSky.watchHomeRest)
  const watch = useRef<{ wake: () => HTMLElement | null } | null>(null);
  useEffect(() => {
    if (!may) { setAsleep(false); return; }
    const el = root.current;
    if (!el || !el.ownerDocument) return;
    const w = idleSky.watchHomeRest(el, minutes * 60000, () => setAsleep(true));
    watch.current = w;
    return () => { w.stop(); if (watch.current === w) watch.current = null; };
  }, [may, minutes]);
  const wake = useCallback(() => { setAsleep(false); return watch.current?.wake() || null; }, []);
  return [asleep && may, wake];
}

// The system asks for less motion (`prefers-reduced-motion`, when Steam's browser exposes it), in Steam's own
// window: read when the home opens, then told by the media query when it changes.
function useSystemReduced(root: RefObject<HTMLDivElement>): boolean {
  const [r, setR] = useState(() => { try { return motion.systemReduced(findSP()); } catch { return false; } });
  useEffect(() => {
    const view = root.current?.ownerDocument?.defaultView;
    setR(motion.systemReduced(view));
    return motion.watchSystemReduced(view, setR);
  }, []);
  return r;
}

// NovaHome's choices, followed while the home is shown (a change from the quick access menu applies at once).
function usePrefs(): Prefs {
  const [p, setP] = useState(prefs);
  useEffect(() => {
    const again = () => setP(prefs());
    window.addEventListener(CHANGED, again);
    return () => window.removeEventListener(CHANGED, again);
  }, []);
  return p;
}

// The games of the strip being installed or updated (installs.ts), for a bar and a percentage on their tile.
// Read when the home is shown, then every 2 s at most and only while something installs: Steam's download in progress
// or a transfer of GameDeck (`busy`, the reading of the ring), and GameDeck's own feed when it names a transfer. Nothing
// runs when nothing installs, nothing is read while a game runs or the home is hidden (`live`).
function useInstalls(games: App[], live: boolean, busy: boolean): Map<number, installs.Progress> {
  const [seen, setSeen] = useState<Map<number, installs.Progress>>(() => new Map());
  const shown = useRef(seen), exes = useRef(new Map<number, string>()), asked = useRef(false);
  useEffect(() => {
    if (!live) return;
    let alive = true;
    const own = games.filter((a) => a.app_type !== steam.SHORTCUT).map((a) => a.appid);
    const shortcuts = games.filter((a) => a.app_type === steam.SHORTCUT);
    const read = () => {
      if (!alive) return;
      const items = shortcuts.length ? gdTransfers.current() : [];
      if (items.length && !asked.current) {   // the launchers of GameDeck's games, asked of Steam once, then read again
        asked.current = true;
        void Promise.all(shortcuts.map((a) => steam.shortcutExe(a).then((e) => { if (e) exes.current.set(a.appid, e); }))).then(() => t.told());
      }
      const gd = items.length ? installs.gameDeckProgress(shortcuts.map((a) => ({ appid: a.appid, display_name: a.display_name, exe: exes.current.get(a.appid) })), items) : new Map();
      const n = new Map<number, installs.Progress>([...installs.steamProgress(own), ...gd]);
      const keep = installs.same(shown.current, n) ? shown.current : n;
      shown.current = keep; setSeen(keep);
    };
    const t = installs.throttle(read, 2000);
    t.told();
    const onFeed = (e: any) => {
      const named = Number(e?.detail?.feed?.items?.length || 0) > 0;
      if (named || Array.from(shown.current.values()).some((x) => x.from === 'gamedeck')) t.told();
    };
    window.addEventListener(gdTransfers.EVENT, onFeed);
    const id = busy ? setInterval(t.told, 2000) : 0;
    return () => { alive = false; t.stop(); clearInterval(id); window.removeEventListener(gdTransfers.EVENT, onFeed); };
  }, [live, busy]);
  return seen;
}

// The time (and whether Steam shows it on 12 or 24 hours), read again right after each minute changes while the home is
// shown, a game running under it too: the home brought over a game with the Steam button shows the right time (a timer
// set on the minute, one reading a minute, no polling). Not under the sky (it has its own clock) nor while the home is
// hidden (`ticking` false): the focus moving on it sets the time right then, and it is read at once when it ticks again.
function useClock(ticking: boolean, root: RefObject<HTMLDivElement>, bar: string) {
  const doc = () => { try { return root.current?.ownerDocument ?? findSP()?.document; } catch { return undefined; } };
  const read = () => ({ now: new Date(), h12: twelveHours(doc(), bar) });
  const [c, setC] = useState(read);
  useEffect(() => {
    // A new state only when the minute (or the 12/24 h choice) changes
    const look = () => { const n = read(); setC((was) => (Math.floor(+was.now / 60000) === Math.floor(+n.now / 60000) && was.h12 === n.h12 ? was : n)); };
    if (!ticking) {
      const el = root.current;
      el?.addEventListener('focusin', look);
      return () => el?.removeEventListener('focusin', look);
    }
    look();
    let id: any = null, over = false;
    const arm = () => { id = setTimeout(() => { if (over) return; look(); arm(); }, 60000 - (Date.now() % 60000) + 200); };
    arm();
    return () => { over = true; clearTimeout(id); };
  }, [ticking]);
  return c;
}

// The time and the date in the home's corner, on their own: their minute draws only them, never the whole home.
const StatusClock = memo(function StatusClock({ ticking, root, bar, size, track, dateSize, dated, temp, away }: {
  ticking: boolean; root: RefObject<HTMLDivElement>; bar: string; size: number; track: string | number; dateSize: number; dated: boolean; temp: string; away: boolean }) {
  const { now, h12 } = useClock(ticking, root, bar);
  const date = useMemo(() => day(now), [now]);
  const time = useMemo(() => clock(now, h12), [now, h12]);
  return (
    <div className="nh-top nh-status" style={{ flex: '0 0 auto', opacity: away ? 0 : 1 }}>
      <div style={{ color: FG, fontSize: size, fontWeight: 650, lineHeight: 1, letterSpacing: track, fontVariantNumeric: 'tabular-nums' }}>
        {time.time}{time.period && <span style={{ fontSize: 'max(16px, 0.3em)', fontWeight: 400, letterSpacing: 0, marginLeft: '0.3em' }}>{time.period}</span>}</div>
      {/* The console's brand motif, the short mint stroke of the boot video, marks the home's corner */}
      {dated && <span className="nh-status-date" style={{ color: cxMix(cx.text, 78), fontSize: dateSize }}>
        <span className="nh-brand" aria-hidden="true" style={{ display: 'inline-block', width: 26, height: 3, borderRadius: 2, background: 'var(--ac)', verticalAlign: 'middle', marginRight: 12 }} />{date}{temp ? ` · ${temp}` : ''}</span>}
    </div>
  );
});

// GameDeck's games of the strip that are not installed: read when the home opens, again when GameDeck says its
// catalogue changed (a game installed or removed) and every 20 s while the home is shown.
// `shown` is false while a game runs — no reading, no call to Steam or to the backend — and true again, with one
// reading at once, as soon as it ends.
function useNotInstalled(games: App[], shown: boolean): Set<number> {
  const [absent, setAbsent] = useState<Set<number>>(() => new Set());
  useEffect(() => {
    if (!shown || !games.some((a) => a.app_type === steam.SHORTCUT)) return;
    let alive = true, soon: any;
    const same = (a: Set<number>, b: Set<number>) => a.size === b.size && [...a].every((x) => b.has(x));
    const read = () => { void steam.notInstalled(games).then((n) => { if (alive) setAbsent((was) => (same(was, n) ? was : n)); }); };
    const again = () => { clearTimeout(soon); soon = setTimeout(read, 500); };
    read();
    const id = setInterval(read, 20000);
    window.addEventListener('gamedeck-catalog-changed', again);
    return () => { alive = false; clearInterval(id); clearTimeout(soon); window.removeEventListener('gamedeck-catalog-changed', again); };
  }, [shown]);
  return absent;
}

const sameSet = (a: Set<number>, b: Set<number>) => a.size === b.size && [...a].every((x) => b.has(x));

// Friends in game (friends.ts): read when the home is shown, then each time Steam says a friend changed game
// (gathered, once a second at most). `live` false — the home hidden or a game running — unsubscribes, and nothing is
// shown then (a count from before the game could be wrong).
// `keep`: not read, but what was read stays (under the sky: nothing to draw, the same count at the wake).
function useFriends(live: boolean, keep = false): friends.InGame | null {
  const [seen, setSeen] = useState<friends.InGame | null>(null);
  useEffect(() => {
    if (!live) { if (!keep) setSeen(null); return; }
    const s = friends.store();
    const read = () => { const n = friends.inGame(s, roster.inGameCount); setSeen((was) => (friends.same(was, n) ? was : n)); };
    read();
    return friends.watch(read, s);
  }, [live]);
  return seen;
}

// The games of the strip whose achievements are all unlocked (platinum.ts): what this session already saw at
// once, then Steam's map read again each time the home is shown (after a game, say), never while a game runs.
// GameDeck's games without Steam too, from what GameDeck read (gameinfo.fromGameDeck), again when it says so.
function usePlatinum(games: App[], live: boolean): Set<number> {
  const ids = useMemo(() => games.filter((a) => a.app_type !== steam.SHORTCUT).map((a) => a.appid), []);
  const shortcuts = useMemo(() => games.filter((a) => a.app_type === steam.SHORTCUT).map((a) => a.appid), []);
  const withGameDeck = (steamDone: Set<number>): Set<number> => {
    const gd = gameinfo.fromGameDeck();
    return gd.size ? new Set([...steamDone, ...shortcuts.filter((id) => gd.get(id >>> 0)?.all)]) : steamDone;
  };
  const [done, setDone] = useState<Set<number>>(() => withGameDeck(platinum.known(ids)));
  useEffect(() => {
    if (!live || !(ids.length || shortcuts.length)) return;
    let alive = true;
    const look = () => { const r = platinum.read(ids), all = withGameDeck(r.done); setDone((was) => (sameSet(was, all) ? was : all)); return r; };
    const { ask } = look();
    if (ask.length) void platinum.fill(ask, () => alive, look);
    const again = () => { if (alive) look(); };
    window.addEventListener(gameinfo.GAMEDECK_EVENT, again);
    return () => { alive = false; window.removeEventListener(gameinfo.GAMEDECK_EVENT, again); };
  }, [live]);
  return done;
}

// A GameDeck game that keeps the focus a moment, and that GameDeck has not read yet this session: GameDeck is
// asked once for its achievements (`load`: it reads its Steam emulator's files; its event then refreshes the home).
// Once per game and per session, after 800 ms of focus, only while the home is shown (never during a game).
const gameDeckAsked = new Set<number>();
function useGameDeckAchievements(app: App | undefined, live: boolean) {
  useEffect(() => {
    if (!live || !app || app.app_type !== steam.SHORTCUT) return;
    const id = app.appid >>> 0, face = (globalThis as any).GameDeckAchievements;
    if (!id || gameDeckAsked.has(id) || typeof face?.load !== 'function' || gameinfo.fromGameDeck().has(id)) return;
    const later = setTimeout(() => { gameDeckAsked.add(id); void Promise.resolve().then(() => face.load(id)).catch(() => undefined); }, 800);
    return () => clearTimeout(later);
  }, [app?.appid, live]);
}

// HowLongToBeat, when chosen (off by default): only what HLTB for Deck already keeps on the console (hltb.ts),
// read 400 ms after a game takes the focus, kept per game; never while a game runs; no server asked.
function useHowLong(app: App | undefined, live: boolean, on: boolean): hltb.Length | null {
  const id = app?.appid;
  const [, refresh] = useState(0);
  useEffect(() => {
    if (!on || !id || !live || hltb.seen(id) !== undefined) return;
    let alive = true;
    const later = setTimeout(() => { void hltb.lookup(id).then(() => { if (alive) refresh((n) => n + 1); }).catch(() => undefined); }, 400);
    return () => { alive = false; clearTimeout(later); };
  }, [id, live, on]);
  return on && id ? hltb.seen(id) ?? null : null;
}

function useShortcutLibraries(live: boolean, visibleShortcuts: boolean) {
  const [installed, setInstalled] = useState(gdLibrary.currentLibrary);
  const [platforms, setPlatforms] = useState(romDeck.currentPlatforms);
  const [romArt, setRomArt] = useState(currentRomArt);   // A console game's real pictures (romArt.ts)
  useEffect(() => {
    if (!live || !visibleShortcuts) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const update = (force = false) => { void gdLibrary.readLibrary(force).then((value) => { if (active) setInstalled(value); }); };
    const changed = () => { clearTimeout(timer); timer = setTimeout(() => update(true), 250); };
    update();
    void romDeck.readPlatforms().then((value) => { if (active) setPlatforms(value); });
    void readRomArt().then((value) => { if (active) setRomArt(value); });
    window.addEventListener(gdLibrary.LIBRARY_CHANGED, changed);
    return () => { active = false; clearTimeout(timer); window.removeEventListener(gdLibrary.LIBRARY_CHANGED, changed); };
  }, [live, visibleShortcuts]);
  return { installed, platforms, romArt };
}

// Where a game without Steam comes from, once Steam has given its target (origin.ts); '' for a Steam game or not known yet.
const originFor = (a: App): string => { if (a.app_type !== steam.SHORTCUT) return ''; const t = steam.knownTarget(a); return t ? origins.origin(t.exe, t.options) : ''; };
// The target of the shortcut in focus, asked of Steam once if the home does not know it yet (never during a game).
function useTarget(app: App | undefined, live: boolean) {
  const [, bump] = useState(0);
  useEffect(() => {
    if (!live || !app || app.app_type !== steam.SHORTCUT || steam.knownTarget(app)) return;
    let alive = true;
    void steam.shortcutTarget(app).then(() => { if (alive) bump((n) => n + 1); });
    return () => { alive = false; };
  }, [app?.appid, live]);
}

function gameDeckWarning(entry?: gdLibrary.Entry): string {
  switch (entry?.state) {
    case 'offline': return tr('Stockage hors ligne', 'Storage offline');
    case 'missing': return tr('Installation introuvable', 'Install not found');
    case 'degraded': return tr('Installation à vérifier', 'Check installation');
    default: return '';
  }
}

// The trailer of the game in focus (trailer.ts), when chosen: looked up in Steam's store-item cache after 4 s on
// the same game with nothing moving (`moved` counts every move of the focus on the home), only while it may play
// (trailer.allowed); '' again at once on any move, when the home is hidden or left, or a game starts.
let storeCache: any;
function steamStoreCache(): any {
  // By steamInternals (the export on the old client, the module's scope on the new one), kept for the load
  if (!storeCache) { try { storeCache = trailer.cacheOf(appCache((e: any) => !!trailer.cacheOf(e))) || null; } catch { storeCache = null; } }
  return storeCache;
}
function useTrailer(app: App | undefined, may: boolean, moved: number): string {
  const [url, setUrl] = useState('');
  useEffect(() => {
    setUrl('');
    if (!may || !app || app.app_type === steam.SHORTCUT) return;
    const id = app.appid, later = setTimeout(() => setUrl(trailer.lookup(steamStoreCache(), id)), trailer.DELAY);
    return () => clearTimeout(later);
  }, [app?.appid, may, moved]);
  return url;
}

// The trailer over the art: muted, never looping, shown (a fade of its opacity) only once it really plays; at its end the
// art comes back. Its file is let go when it stops (no download left running).
function Trailer({ url }: { url: string }) {
  const v = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = v.current;
    if (!el) return;
    el.muted = true; el.volume = 0;
    void el.play?.()?.catch?.(() => undefined);
    return () => { try { el.pause(); el.removeAttribute('src'); el.load(); } catch { /* gone */ } };
  }, [url]);
  return <video ref={v} src={url} muted playsInline preload="auto" disablePictureInPicture onPlaying={() => setOn(true)} onEnded={() => setOn(false)} onError={() => setOn(false)}
    className="nh-trailer" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 30%', opacity: on ? 1 : 0, pointerEvents: 'none' }} />;
}

// The weather, when chosen with a place (weather.ts; the backend asks Open-Meteo). What is kept shows at once; a
// new reading only while the home is shown and no game runs, 30 minutes after the last one (or the last attempt) at
// least. An error shows nothing new and is not retried before 30 minutes.
const weatherNow = callable<[number, number, string], any>('weather_now');
let weatherTried = 0;
function useWeather(live: boolean, p: Prefs): wx.Reading | null {
  const key = p.weather ? wx.keyOf(p.weatherPlace, p.weatherUnit) : '';
  const [r, setR] = useState<wx.Reading | null>(() => wx.shown(wx.load(), key, Date.now()));
  useEffect(() => {
    const look = () => setR((was) => { const n = wx.shown(wx.load(), key, Date.now()); return was && n && was.temp === n.temp && was.code === n.code && was.day === n.day ? was : n; });
    look();
    if (!key || !live || !p.weatherPlace) return;
    const at = p.weatherPlace, unit = p.weatherUnit;
    let alive = true, timer: any;
    const step = async () => {
      if (wx.due(wx.load(), key, Date.now(), weatherTried)) {
        weatherTried = Date.now();
        const n = wx.valid(await weatherNow(at.lat, at.lon, unit).catch(() => null));
        if (!alive) return;
        if (n) wx.keep(n, key, Date.now());
      }
      look();
      timer = setTimeout(() => void step(), wx.wait(wx.load(), key, Date.now(), weatherTried));
    };
    void step();
    return () => { alive = false; clearTimeout(timer); };
  }, [live, key]);
  return r;
}

// When NovaHome was loaded: the dock looks for plugins loading after it during the next minute only (useApps).
const PLUGIN_BORN = Date.now();

// The apps: the library, the pages of the plugins, the store. Decky loads the plugins one after the other when Steam
// starts: the row is made again when it says a plugin or a route came (or every 2 s during the first minute, in case it
// does not say), and when a choice of the panel changes.
export function dockApps(): Dock[] {
  const p = prefs();
  return [
    // The library's « Jouables » tab when TabMaster has one (playable.ts), the library otherwise
    { key: 'lib', label: tr('Bibliothèque', 'Library'), icon: <FaBook />, run: () => { void libraryTarget().then((to) => { try { Navigation.Navigate(to); } catch { /* stays */ } }); }, about: tr('vos jeux, installés ou non', 'your games, installed or not') },
    // « Découvrir », the merged store, a place of its own in the dock
    { key: 'discover', label: tr('Découvrir', 'Discover'), icon: <FaCompass />, run: () => openDiscover(), about: tr('tous les magasins réunis', 'every store in one place') },
    // lexicon of « Magasin Steam », as Steam says it in French
    { key: 'store', label: tr('Magasin Steam', 'Steam Store'), icon: <FaSteam />, run: () => Navigation.NavigateToSteamWeb('https://store.steampowered.com/'), about: tr('la boutique de Steam', 'Steam’s own shop') },
    ...(p.plugins ? pluginPages(p.extra) : []),
    // Steam's captures, by the name of the place in Steam's main menu under the console's theme
    { key: 'captures', label: tr('Captures', 'Captures'), icon: <FaCamera />, run: () => Navigation.Navigate('/media/grid'), about: tr('vos images et vidéos de jeu', 'your game screenshots and clips') },
  ];
}
function useApps(): Dock[] {
  const make = dockApps;
  const [apps, setApps] = useState(make);
  useEffect(() => {
    const keys = (l: Dock[]) => l.map((d) => d.key).join('|');
    let was = keys(apps), soon: any;
    const check = () => { const n = make(); if (keys(n) !== was) { was = keys(n); setApps(n); } };
    const again = () => { clearTimeout(soon); soon = setTimeout(check, 50); };
    const off = watchPlugins(again);
    window.addEventListener(CHANGED, again);
    // only in the plugin's first minute (Decky loads the other plugins then), not again at each opening of the home
    const id = Date.now() - PLUGIN_BORN < 60000 ? setInterval(() => { if (Date.now() - PLUGIN_BORN > 60000) clearInterval(id); else check(); }, 2000) : 0;
    return () => { off(); window.removeEventListener(CHANGED, again); clearInterval(id); clearTimeout(soon); };
  }, []);
  return apps;
}

// What MediaDeck plays (mediadeck.ts): read when the home opens, then each time MediaDeck says it changed.
function useMediaDeck(): mediadeck.Playing | null {
  const [p, setP] = useState(() => mediadeck.read());
  useEffect(() => {
    const take = (n: mediadeck.Playing | null) => setP((was) => (mediadeck.same(was, n) ? was : n));
    const off = mediadeck.watch(take);
    take(mediadeck.read());
    return off;
  }, []);
  return p;
}

// What MediaDeck can resume (mediadeck.ts), read when the home opens and each time MediaDeck says something changed.
function useRecent(): mediadeck.Recent | null {
  const [r, setR] = useState(() => mediadeck.recent());
  useEffect(() => {
    const take = () => { const n = mediadeck.recent(); setR((was) => (mediadeck.sameRecent(was, n) ? was : n)); };
    const off = mediadeck.watch(take);
    take();
    return off;
  }, []);
  return r;
}

// A side menu of Steam (main menu, quick access) is open: the focus is left to it.
// A voice call: read when the home opens, then each time Steam's voice store changes, while the home is shown.
type Calling = { partner: number; state: voice.State; name: string; steamid64: string };
function readCall(was: Calling | null): Calling | null {
  const cur = voice.current();
  if (cur.state === 'none') return null;
  if (was && was.partner === cur.partner && was.state === cur.state) return was;
  const p = (roster.steamPeople() || []).find((x) => x.steam?.accountid === cur.partner);
  return { partner: cur.partner, state: cur.state, name: p?.name || '', steamid64: p?.steam?.steamid64 || '' };
}
function useCall(live: boolean): Calling | null {
  const [c, setC] = useState<Calling | null>(() => readCall(null));
  useEffect(() => {
    if (!live) return;
    const again = () => setC((was) => readCall(was));
    again();
    return voice.watch(again, voice.store(), 250, false).stop;
  }, [live]);
  return c;
}

// DeckLink's invitations to play waiting for an answer (decklink.invites), read when the home opens, then each time DeckLink
// says something changed (its `decklink-friends` event: no polling), while the home is shown. While one waits — 15 minutes
// at most (decklink.INVITE_SKY_MS) — the sky stays away (decklink.holdsSky); one timer draws the home again when that time
// ends, so the sky may come. 0 when DeckLink does not give them. Each reading tells the focus memory (inviteFocus).
const inviteSince = decklink.inviteClock();
export function useInvites(live: boolean): decklink.Invites {
  const [s, setS] = useState<decklink.Invites>(() => { const count = decklink.invites() ?? 0; return { count, since: inviteSince(count) }; });
  useEffect(() => {
    if (!live) return;
    const again = () => { const count = decklink.invites() ?? 0; inviteFocus.seen(count); const since = inviteSince(count); setS((was) => (was.count === count && was.since === since ? was : { count, since })); };
    again();
    return decklink.watch(again);
  }, [live]);
  const [, ended] = useState(0);
  useEffect(() => {
    const end = decklink.skyHoldEnds(s);
    if (!live || end === null) return undefined;
    const id = setTimeout(() => ended((n) => n + 1), Math.max(0, end - Date.now()) + 50);
    return () => clearTimeout(id);
  }, [live, s.count, s.since]);
  return s;
}

// « Ciel des jeux » and the invitations together, as the home runs them: the sky may come (idleSky.mayRest) only with no call,
// no video and no invitation waiting for less than 15 minutes (decklink.holdsSky: one that comes sends it away), and a new
// invitation takes the focus to its pill when the player is not moving on the home (useInviteFocus).
export function useRestAndInvites(root: RefObject<HTMLDivElement>, minutes: number,
  o: { seen: boolean; idle: boolean; call: boolean; media: boolean; invites: decklink.Invites }, give: (to: HTMLElement) => void): [boolean, () => HTMLElement | null] {
  const rest = useIdleSky(root, minutes, idleSky.mayRest({ minutes, seen: o.seen, idle: o.idle, call: o.call, invite: decklink.holdsSky(o.invites), media: o.media }));
  useInviteFocus(root, o.invites.count, rest[0], !o.idle, give);
  return rest;
}

// Whether a pill of the top mounts with the focus (its `autoFocus`): only the pill the home opened with (`opened`, its
// start), never one that comes back later — 24/12 on the console: the pill gone (answered) then back (a new invitation)
// took the focus from a game the player had just moved to. A new invitation takes the focus through useInviteFocus alone.
// The same for « Reprendre » / « En cours » and the call's pill (`count`: 1 while the pill is there, 0 once it went):
// their autoFocus held for the home's whole life, so a pill that left and came back took the focus (24/12/2026).
export function usePillStart(opened: boolean, count: number): boolean {
  const first = useRef(opened);
  if (count === 0) first.current = false;
  return first.current;
}

// The home opens with `invited` invitations waiting: true when the focus starts on their pill (one the focus was never brought
// to: the home opened by the Rest's end, after a game, by B…), and then it is counted as brought.
export function inviteStart(invited: number): boolean {
  inviteFocus.seen(invited);
  if (!(invited > 0 && inviteFocus.want(invited, Infinity))) return false;
  inviteFocus.gave(invited);
  return true;
}

// The focus to the invitation pill (decklink.inviteFocusMemory), so that A answers it from the couch: when the home opens
// with one waiting it starts there (Home's `start`); when one comes while the sky is there (the sky goes, the pill takes the
// focus once it has gone) or while the player leaves the home alone (no press on it for NAV_QUIET_MS) — never while they
// move on it, and once per invitation. `give` puts the focus on the pill. `live`: the home shown (counted again as just
// opened when it comes back: its presses before were on another page).
export function useInviteFocus(root: RefObject<HTMLDivElement>, count: number, asleep: boolean, live: boolean, give: (to: HTMLElement) => void) {
  const pressAt = useRef(-Infinity);
  const wasLive = useRef(live);
  if (live && !wasLive.current) pressAt.current = -Infinity;
  wasLive.current = live;
  // the sky comes only while no invitation waits: what it was when the count was last 0
  const skyWas = useRef(false);
  if (count === 0) skyWas.current = asleep;
  useEffect(() => {
    const el = root.current, doc = el?.ownerDocument;
    if (!el || !doc) return;
    const press = () => { pressAt.current = Date.now(); };
    el.addEventListener('vgp_onbuttondown', press, true);
    el.addEventListener('pointerdown', press, true);
    doc.addEventListener('keydown', press, true);
    return () => { el.removeEventListener('vgp_onbuttondown', press, true); el.removeEventListener('pointerdown', press, true); doc.removeEventListener('keydown', press, true); };
  }, []);
  const was = useRef(count);
  useEffect(() => {
    const before = was.current; was.current = count;
    if (count <= before) return;
    const slept = skyWas.current;
    skyWas.current = false;
    if (!inviteFocus.want(count, slept ? Infinity : Date.now() - pressAt.current)) return;
    const id = setTimeout(() => {
      const to = root.current?.querySelector('.nh-invite') as HTMLElement | null;
      if (!to || !shownIn(root.current)) return;
      inviteFocus.gave(count);
      give(to);
    }, idleSky.SWALLOW_MS);
    return () => clearTimeout(id);
  }, [count]);
}

function sideMenuOpen(): boolean {
  try { const v = (window as any).SteamUIStore?.WindowStore?.GamepadUIMainWindowInstance?.MenuStore?.m_eOpenSideMenu; return typeof v === 'number' && v !== 0; } catch { return false; }
}
// Steam's own gamepad focus (focus.ts, shared with the chat page).

// When Steam starts, it may take the focus back after the home gave it to its first tile, or not have its window
// active yet: the tile then wears the home's focus but Steam's own focus (« .gpfocus ») is nowhere, and A does
// nothing. The normal retry leaves any existing focus alone. A return from a dock shortcut can restore that shortcut
// when Steam has given focus to a different home control during the route transition.
// `stray` — Steam's focus was left on the home's root or one of its rows (focus.ts strayedOnRoot): it is taken back
// to the button that had it (else the starting one), even though Steam marks a node as focused.
function grab(root: HTMLDivElement | null, el: HTMLDivElement | null, returning = false, stray = false) {
  try {
    if (!root || !el || !el.isConnected || !shownIn(root)) return;
    const doc = root.ownerDocument;
    const focused = doc.querySelector('.gpfocus');
    // a focus left on the home's root or a row is no focus at all: the retries at the home's start and at a wake take it too
    const lost = strayedOnRoot(focused, root);
    if (stray && !lost) return;
    if (sideMenuOpen() || (focused && !lost && (!returning || !root.contains(focused))) || focused === el) return;
    const a = doc.activeElement as HTMLElement | null;
    if (a && !root.contains(a) && a !== doc.body && a !== doc.documentElement && a.isConnected) {
      const r = a.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        const over = doc.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        if (over && !root.contains(over)) return;
      }
    }
    // the button the home itself shows in focus, if any (the one left last), else the starting one
    const marked = root.querySelector<HTMLElement>('.nh-focus, .nh-app-focus, .nh-round-focus, .nh-now-focus, .nh-shelf-focus, .nh-tab-focus, .nh-low .cx-focus-art');
    const to = returning ? el : marked || el;
    steamFocus(to);
    if (!doc.querySelector('.gpfocus') && doc.activeElement !== to) to.focus({ preventScroll: true });
  } catch { /* left as it is */ }
}

// What forbids switching profile now (profile.ts) — a game, a download of Steam or GameDeck, a call (Steam or Matrix).
function switchBlocker(): profile.Blocker {
  const mc = mx.current().call;
  return profile.blocker({ game: gameNow() || steam.running() !== undefined, downloading: steam.downloading() || gdTransfers.busy(),
    call: voice.current().state !== 'none' || (!!mc && mc.state !== 'ended') || discordCall().call });
}

// ≡ on a game: what Steam's library offers on a game, the few that make sense from the home.
function gameMenu(app: App, running: boolean, absent: boolean, at?: EventTarget | null) {
  const fav = steam.favorite(app);
  const quit = () => showModal(<ConfirmModal className={DIALOG_CLASS} strTitle={app.display_name} strDescription={<>{tr('Quitter le jeu ? Ce qui n’est pas sauvegardé sera perdu.', 'Quit the game? Anything unsaved will be lost.')}<DialogLook /></>}
    strOKButtonText={tr('Quitter le jeu', 'Quit game')} strCancelButtonText={tr('Annuler', 'Cancel')} onOK={() => steam.quit(app)} />);
  showContextMenu(
    <Menu label={app.display_name}>
      {!absent && <MenuItem onSelected={() => void steam.start(app)}>{running ? tr('Reprendre', 'Resume') : tr('Jouer', 'Play')}</MenuItem>}
      {running && <MenuItem tone="destructive" onSelected={quit}>{tr('Quitter le jeu', 'Quit game')}</MenuItem>}
      <MenuItem onSelected={() => steam.details(app)}>{tr('Page du jeu', 'Game page')}</MenuItem>
      <MenuItem onSelected={() => steam.setFavorite(app, !fav)}>{fav ? tr('Retirer des favoris', 'Remove from Favorites') : tr('Ajouter aux favoris', 'Add to Favorites')}</MenuItem>
      <MenuItem onSelected={() => hideFromHome(app)}>{tr('Masquer de l’accueil', 'Hide from Home')}</MenuItem>
      <MenuItem onSelected={() => steam.properties(app)}>{tr('Propriétés', 'Properties')}</MenuItem>
    </Menu>, (at as any) || undefined);
}

// ≡ on the home outside a game — the places to find a game: Découvrir, its search, Steam's store.
// Then « Paramètres de la console », the console's settings (ConsoleDeck's hub, Steam's
// own settings without it) — the gear of the dock and the quick menu already open them.
export function homeMenuEntries(): { key: string; label: string; run: () => void }[] {
  return [
    { key: 'discover', label: tr('Découvrir', 'Discover'), run: () => openDiscover() },
    { key: 'search', label: tr('Rechercher un jeu', 'Search for a game'), run: openDiscoverSearch },
    { key: 'store', label: tr('Magasin Steam', 'Steam Store'), run: () => { try { Navigation.NavigateToSteamWeb('https://store.steampowered.com/'); } catch { /* stays */ } } },
    { key: 'settings', label: tr('Paramètres de la console', 'Console settings'), run: () => { try { openConsoleSettings(); } catch { /* stays */ } } },
  ];
}
function homeMenu(at?: EventTarget | null) {
  showContextMenu(
    <Menu label={tr('Accueil', 'Home')}>
      {homeMenuEntries().map((e) => <MenuItem key={e.key} onSelected={e.run}>{e.label}</MenuItem>)}
    </Menu>, (at as any) || undefined);
}

// ≡ › « Hide from Home » (hidden.ts): the game leaves the strip, « Resume » and the row of a collection (the home
// is made again with the choice saved), the focus lands on its neighbour; it stays in Steam's library. Said once by a toast,
// with where to bring it back.
const rows: { g: number[]; c: number[] } = { g: [], c: [] };
export function hideFromHome(app: App) {   // exported for the tests (the toast it gives)
  for (const k of ['g', 'c'] as const) if (last === k + app.appid) last = hidden.neighbour(rows[k], app.appid, k);
  save({ hidden: hidden.hide(prefs().hidden, app.appid) });
  novaToast({ title: tr('Masqué de l’accueil', 'Hidden from Home'), body: tr(`${app.display_name} reste dans la bibliothèque. Pour le réafficher : accès rapide, panneau de l’accueil, « Tout réafficher ».`,
    `${app.display_name} stays in the library. To show it again: Quick Access › Home › “Show everything again”.`) });   // ConsoleDeck's queue when it runs
}

// Steam's own top bar is hidden while this page is shown: the clock here takes its place.
function topBarClass(): string {
  try { return steamClass('header_Header', findSP()?.document); } catch { return ''; }
}

// One gesture of focus for the whole console. An object — a cover, a round button, a
// pill over the art — wears the double ring, light over the art and the covers (cx.ringArt) and the accent on the ink
// (cx.ring: the apps at the bottom); never a white disc, never a glow. A line of a menu (the tabs « What's new », « On this
// day ») takes the accent's fill. The marks (progress, badges, the icons of the facts) wear the place's hue (`--ac`).
// Only transform, opacity and the ring move.
const CSS = `${CX_CSS}
.nh-root{--ac:${cx.place};--nh-focus-ring:${cx.ringArt};}
.nh-xfade{animation:nh-in .3s ease both;}
.nh-rail[data-more-left],.nh-rail[data-more-right]{mask-image:linear-gradient(to right,
  var(--nh-rail-start,#000),#000 var(--nh-rail-fade),#000 calc(100% - var(--nh-rail-fade)),var(--nh-rail-end,#000));}
.nh-rail[data-more-left]{--nh-rail-start:transparent;}
.nh-rail[data-more-right]{--nh-rail-end:transparent;}
.nh-tile{transition:width .28s ${cx.ease};}
.nh-tile .nh-art{transition:opacity .28s ${cx.ease};}
.nh-frame{transition:box-shadow .18s ${cx.ease}, transform .18s ${cx.ease};}
.nh-focus .nh-frame{box-shadow:var(--nh-focus-ring);transform:translateY(-4px);}
.nh-dock{scrollbar-width:none;overscroll-behavior-x:contain;}
.nh-dock::-webkit-scrollbar{display:none;}
/* the apps lie on the ink: the accent's ring, lifted 3 px */
.nh-app{transition:box-shadow .18s ${cx.ease}, transform .18s ${cx.ease};}
.nh-app-focus{box-shadow:${cx.ring};transform:translateY(-3px);}
.nh-lb{opacity:0;transform:translate(-50%,-4px);transition:opacity .18s ${cx.ease}, transform .18s ${cx.ease};}
.nh-round-focus .nh-lb{opacity:1;transform:translate(-50%,0);}
.nh-app .nh-ic svg{width:var(--nh-ic,26px);height:var(--nh-ic,26px);}
.nh-status{display:flex;align-items:baseline;gap:var(--nh-date-gap);white-space:nowrap;line-height:1;}
.nh-system{max-width:calc(100% - var(--nh-side) * 2 - 200px);}
/* the round buttons and the pills stand over the art: the light ring, grown a little; their ground stays the ink */
.nh-round,.nh-now{transition:box-shadow .18s ${cx.ease}, transform .18s ${cx.ease};}
.nh-round .nh-ic svg{width:21px;height:21px;}
.nh-round-focus,.nh-now-focus{box-shadow:var(--nh-focus-ring);transform:scale(1.04);}
.nh-trailer{transition:opacity .6s ease;}
/* The row of a collection, the tabs, the slide of the rows: transform and opacity only */
.nh-sf{transition:transform .18s ${cx.ease};}
.nh-shelf-focus .nh-sf{box-shadow:var(--nh-focus-ring);transform:translateY(-${SHELF_RING_LIFT}px);}
.nh-tab-focus{background-color:${cx.accent} !important;border-color:${cx.accent} !important;color:${cx.onAccent} !important;text-shadow:none !important;}
.nh-tab-focus .nh-dot{background:currentColor !important;}
.nh-lift{transition:transform .28s ${cx.ease};}
.nh-top{transition:opacity .28s ${cx.ease};}
/* Proton Pulse pins its ProtonDB tier (« PLATINUM », « ? ») on every game picture it finds, ours included: not on
   the home, where it read as a broken platinum mark; it stays in Steam's library and game pages. */
.nh-root [data-pp-lib-badge],.nh-root [data-pp-game-badge]{display:none !important;}
${motion.MOTION_CSS}`;

// Where the focus was when the home was left (a game's page, the library, a plugin, a game started): back on the home,
// it starts there again instead of on the first game. Kept while Steam runs, by the game's id (the strip reorders when a
// game is played) or the button's key.
let last = '', lastGame = '';   // the button left last, the game left last (the home in two pages opens on it)
let dockReturn = '';
// How long after it opens the home keeps the focus on its start against a focus nobody asked for
const OPENING_MS = 10000;
// The invitations the home has already brought the focus to (decklink.inviteFocusMemory), kept like `last`
const inviteFocus = decklink.inviteFocusMemory();
// How many accounts Steam remembers (null until read once; GetLoginUsers reads Steam's own file)
let accountsKnown: number | null = null;
// The row's list whose first covers were asked while the home rested
let coversAsked = '';
// Told each time the focus lands on a button of the home (the trailer stops on any move); set by the home shown.
let onMove: () => void = () => undefined;
// Told the row of each focus (the rows slide up when the focus goes below the strip).
let onZone: (key: string) => void = () => undefined;
const markAt = (key: string) => { if (key.startsWith('g')) lastGame = key; if (key !== last) { last = key; onMove(); } onZone(key); };
// The button the home's focus starts on (`keys`: those shown): the pill of an invitation waiting that the focus was never
// brought to (the home opened by the Rest's end, after a game, by B… — inviteStart), else the dock shortcut it came back
// from, else the one left last, else `fallback` (the first game). `played`: the game whose session just ended (sessionReturn.ts),
// before any button left earlier.
export function homeStart(keys: Set<string>, ownReturn: string, fallback: string, invited: number, played = '', back?: string): string {
  if (inviteStart(invited)) return 'i';
  if (played && keys.has(played)) return played;
  // the home in two pages (`back` given, '' for none): the row's tile whose sheet was closed, else the games — the button left last
  // when it stands with them, never the page under them
  if (back !== undefined) return back && keys.has(back) ? back : keys.has(last) && zoneOf(last) === 'top' ? last : keys.has(lastGame) ? lastGame : fallback;
  if (ownReturn && keys.has(ownReturn)) return ownReturn;
  return keys.has(last) ? last : fallback;
}
// The home never scrolls (its rows slide with transforms); a focus given to a row still under the bottom edge could
// make the browser scroll it into view: put back at once.
const unscroll = (e: any) => { const t = e?.currentTarget; if (t && (t.scrollTop || t.scrollLeft)) { t.scrollTop = 0; t.scrollLeft = 0; } };
// The row of a key: the rows under the strip make the page slide up.
const zoneOf = (key: string): Zone => (key.startsWith('a:') ? 'apps' : key.startsWith('t:') ? 'tabs' : /^c-?\d/.test(key) ? 'shelf' : 'top');
// The Friends page sends the focus back to the round Friends button when B brings the home back.
export function returnOnFriends() { last = 'r:chat'; }

// A game with no picture at all (a ROMDeck game without art, a shortcut without a grid): the card ROMDeck draws —
// the ink tinted with a colour of its system, the system's short name in the accent, the title (fallback.ts). No blur.
// A game with a wide picture but no cover
// shows that picture whole in its card (`band`), between its system and its title; the card stays the console's one.
// The strip takes the game's title screen
// when Steam has no wide picture (romArt.ts: libretro, EmuDeck's homebrew), in its own 4 : 3; with no picture at all, the
// console's pictogram stands there in the accent, so the card reads as a game's card, never as an empty plate.
function Drawn({ app, wide, k, tag, band, screens }: { app: App; wide?: boolean; k: number; tag?: string; band?: string[]; screens?: string[] }) {
  const l = fallback.look(app.display_name, tag);
  // the space between the console's name and the title: the picture keeps its own shape and fits that space (never pushes the
  // title out of the card), the pictogram stands in its middle
  const glyph = <span className="nh-drawn-glyph" aria-hidden style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center', color: cxMix(cx.accent, 55) }}>
    <FaGamepad style={{ width: wide ? '22%' : '46%', height: 'auto', maxHeight: '100%' }} /></span>;
  // the open card (wide): the picture stands at the right, the card's full height, the words at the left, as a game's card
  const pad = Math.round((wide ? 20 : 12) * Math.max(k, 0.75)), shot = !!screens && screens.length > 0;
  const picture = shot ? <Pic srcs={screens!} style={{ display: 'block', width: 'auto', height: 'auto', maxWidth: '100%', maxHeight: '100%', borderRadius: 6 }} fallback={glyph} /> : null;
  const screen = wide && shot ? <div style={{ flex: '1 1 0', minHeight: 0 }} />
    : <div className="nh-drawn-screen" style={{ flex: '1 1 0', minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{picture || glyph}</div>;
  return (
    <div className="nh-drawn" style={{ position: 'absolute', inset: 0, background: l.card, display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
      gap: 8, padding: pad, paddingRight: wide && shot ? '48%' : pad, boxSizing: 'border-box', textAlign: 'left' }}>
      {wide && shot && <div className="nh-drawn-screen" style={{ position: 'absolute', top: pad, bottom: pad, right: pad, width: `calc(48% - ${pad}px)`, display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>{picture}</div>}
      {/* The system's short name, on two lines when the card is narrow — never cut with an ellipsis at rest */}
      <FitText as="span" className="nh-drawn-tag" text={l.tag} font={fontOf(16, 1, 16, 1)} floor={fontOf(16, 1, 16, 1)}
        style={{ color: cx.accent, fontWeight: 700, lineHeight: 1.2, flex: '0 0 auto' }} />
      {band && band.length > 0 ? <Pic srcs={band} style={{ width: '100%', height: 'auto', aspectRatio: '2 / 1', objectFit: 'cover', borderRadius: 6, flex: '0 0 auto' }} fallback={screen} /> : screen}
      {/* « Tourma-line », never cut between two letters (fitText.tsx) */}
      <FitText className="nh-drawn-title" text={titleOf(app.display_name, app.app_type === steam.SHORTCUT).title} font={fontOf(wide ? 28 : 20, k, 16, 1)} floor={fontOf(16, 1, 16, 1)}
        style={{ color: FG, fontWeight: 700, lineHeight: 1.15, display: '-webkit-box', WebkitLineClamp: wide ? 2 : 4, WebkitBoxOrient: 'vertical', overflow: 'hidden' } as CSSProperties} />
    </div>
  );
}

// The top of the screen for a game with no picture at all: the same tinted ink rising from the right. The colour of
// the page is the tint. No text and no line in it, as the console's fallback card: the title is the page's, and the
// brand's mint line is the corner's alone.
function Scene({ app, tag, onColor }: { app: App; tag?: string; onColor: (c: string) => void }) {
  const l = fallback.look(app.display_name, tag);
  useEffect(() => { onColor(l.tint); }, [app.appid, l.tint]);
  return <div className="nh-scene" style={{ position: 'absolute', inset: 0, background: l.scene }} />;
}

// A game without wide art (hero or header): its cover, sharp and whole at the left of the open tile, its name beside it on one plain
// tint of the cover's own edge (pictureTone.ts) — never a blurred copy of it. No cover either: the drawn card.
function Poster({ app, k, tag, art }: { app: App; k: number; tag?: string; art: RomArt }) {
  const [url, setUrl] = useState<string>();
  const box = useRef<HTMLDivElement>(null);
  const [tone, setTone] = useState(() => (url ? knownTone(url) : undefined));
  useEffect(() => {
    if (!url) return undefined;
    let alive = true;
    void toneOf(url, box.current?.ownerDocument || null).then((v) => { if (alive) setTone(v); });
    return () => { alive = false; };
  }, [url]);
  const { title } = titleOf(app.display_name, app.app_type === steam.SHORTCUT);
  return (
    <div ref={box} style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: tone ? edgeTint(tone, rgbOf(null, [13, 12, 10])) : cx.raised }}>
      <Pic srcs={[...steam.portrait(app), ...art.cover]} onUrl={setUrl} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, height: '100%', width: 'auto', objectFit: 'contain' }}
        fallback={<Drawn app={app} wide k={k} tag={tag} screens={art.band} />} />
      {url && <div className="nh-poster-words" style={{ position: 'absolute', top: 0, bottom: 0, right: 0, left: '36%', padding: '0 18px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 6 }}>
        <FitText text={title} font={fontOf(24, k, 18, 1)} floor={fontOf(16, 1, 16, 1)} weight={600} style={{ color: FG, fontWeight: 600, lineHeight: 1.2, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' } as CSSProperties} />
        {tag && <span style={{ color: SOFT, fontSize: fontOf(16, 1), whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{tag}</span>}
      </div>}
    </div>
  );
}

// The art of the game behind the home. The picture of the game left stays under the new one until the new one has
// loaded, which then fades in over it in 0.3 s (never through black); the older layer goes once covered. The art is
// masked into the screen's right and drifts as one layer, mask included: the compositor moves it, nothing is repainted.
const MASK: CSSProperties = { WebkitMaskImage: 'linear-gradient(to right, transparent 0%, #000 43%), linear-gradient(to bottom, #000 49%, transparent 100%)', WebkitMaskComposite: 'source-in' as any };
// The backdrop of a game without a wide picture — the ink, and a wash of its colour from where its art would stand
// (`--amb`, set on the backdrop's box; the place's hue when there is none). Straight, never a halo.
const HALO: CSSProperties = { position: 'absolute', inset: 0, background: `linear-gradient(250deg, color-mix(in srgb, var(--amb, ${cx.place}) 30%, transparent) 0%, transparent 70%)` };
type Layer = { app: App; ready: boolean; at?: number };
const FADE_MS = 300;
// a layer whose fade-in is over (opaque): what may stay alone under the next one
const settled = (l: Layer, now: number) => l.ready && now - (l.at || 0) >= FADE_MS;
// the cover's place on a 1080-line screen, until the home has measured its own
const POSTER_1080 = posterBox(layout(sizes(1, 1080), 1080, { shelf: true }), 1080);
/** The wide pictures behind the home for a game: its hero, else its wide capsule — none for a console game that has a cover
 *  unless it has a true banner (`rom`: a shortcut of a console's game, its console known): the very picture « Ce soir » shows of it
 *  (Bubble Bobble). Its 16 : 9 pictures are captures blown up: its cover is drawn instead, sharp, staged on the right over a wash
 *  of its colour. */
export function backdropWides(app: App, rom: boolean | undefined, covers: string[]): string[] {
  if (app.app_type === steam.SHORTCUT && !!rom && covers.length > 0) return steam.hero(app).filter((u) => knownBanner(u) !== false && !knownMissing(u));
  return [...steam.hero(app), ...steam.landscape(app)];
}
export function Backdrop({ app, tag, rom, art, shown, drift, poster = POSTER_1080, onArt, onGlow, onReady }: { app: App; tag?: string; rom?: boolean; art: RomArt; shown: boolean; drift: string; poster?: { top: number; height: number; up?: number }; onArt: (id: number, u: string) => void; onGlow: (id: number, c: string) => void; onReady: (id: number) => void }) {
  const wideArt = backdropWides(app, rom, [...steam.portrait(app), ...art.cover]);
  const kind = rom && app.app_type === steam.SHORTCUT && (steam.portrait(app).length > 0 || art.cover.length > 0) ? 'banner' as const : true;
  const loaded = (u: string) => { onArt(app.appid, u); onReady(app.appid); };
  return (
    <div className={shown ? 'nh-xfade' : undefined} style={{ position: 'absolute', inset: 0, opacity: shown ? undefined : 0 }}>
      {/* the blurred layer is drawn small and scaled up: the same look for a fraction of the work */}
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: '-5%', top: '-5%', width: '27.5%', height: '27.5%', transform: 'scale(4)', transformOrigin: '0 0', filter: 'blur(10px) saturate(1.3) brightness(.4)' }}>
          {/* No picture at all, nothing under the blur (the scene below is the game's). Only a
              wide picture here — a cover or a title screen stretched over the screen is never the backdrop; without one, the
              ink and a halo of the game's colour (`--amb`, taken from the cover shown sharp on the right) */}
          <Pic wide={kind} srcs={wideArt} style={{ width: '100%', height: '100%', objectFit: 'cover' }} fallback={<div className="nh-halo" style={HALO} />} />
        </div>
      </div>
      <div className={drift} style={{ position: 'absolute', top: 0, right: 0, width: '77%', height: '80%', overflow: 'hidden', ...MASK }}>
        <Pic wide={kind} srcs={wideArt} onUrl={loaded} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 30%' }}
          fallback={/* No wide art, the cover itself, sharp, between the top bar and the strip's caption (posterBox);
              no picture at all, the drawn glow */
            <Pic srcs={[...steam.portrait(app), ...art.cover]} onUrl={loaded}
              style={{ position: 'absolute', right: '26%', top: poster.top, height: poster.height, width: 'auto', borderRadius: cx.radius, boxShadow: `0 18px 60px ${SHADE(55)}`,
                // up with the rows when the focus goes to the dock (layout.posterAt), at the rows' own pace
                transform: poster.up ? `translateY(-${poster.up}px)` : 'none', transition: `transform .28s ${cx.ease}` }}
              fallback={<Scene app={app} tag={tag} onColor={(c) => { onGlow(app.appid, c); onReady(app.appid); }} />} />} />
      </div>
    </div>
  );
}

/** Steam's logo of a game by its app id (its CDN's fixed path): tried first, the title when it fails (GameTitle). */
const steamLogo = (appid: number) => `https://cdn.akamai.steamstatic.com/steam/apps/${appid}/logo.png`;
/** The words over the rows for a game of « Découvrir »: where it comes from, then its state (« Magasin Steam », « −50 % » or
 *  « À acheter »), each once. */
export function storeFacts(d: Merged): string[] {
  const place = rowPlace(d), state = captionOf(d);
  return [place, state].filter((x, n, all) => !!x && all.indexOf(x) === n);
}
/** The big picture of a game of « Découvrir » in focus on the home (the store's mode), drawn as a game of the library is
 *  (Backdrop): its wide picture in the screen's right, masked into the ink; a game with only a cover: the cover sharp between
 *  the top bar and the rows (posterBox), on the ink. Over the library's backdrop (the ink under it: the game left never shows
 *  through), fading in once loaded. */
export function StoreBackdrop({ d, poster = POSTER_1080, low, shots }: { d: Merged; poster?: { top: number; height: number; up?: number }; /** the home's second page: the picture stands above the row */ low?: boolean; /** captures of a game without a wide picture: one stands whole before its cover */ shots?: string[] }) {
  // its own wide pictures, then Steam's hero of its app id for a PC game (the store's fixed path: a source's « wide » picture
  // may turn out a poster); a picture that fails or turns out narrow is passed over (Pic)
  const wides = [...new Set([d.art?.hero, d.art?.landscape, d.steam && family(d.platform) === 'pc' ? steamCapsule(d.steam, 'hero') : ''])]
    .filter((u): u is string => !!u && knownDrawn(u) !== true && knownNarrow(u) !== true);
  const covers = [d.art?.portrait].filter((u): u is string => !!u && knownDrawn(u) !== true);
  const [shown, setShown] = useState(false);
  const loaded = () => setShown(true);
  // a picture nearly white comes under its veil of ink (the page is dark, the room too)
  const [wideUrl, setWideUrl] = useState('');
  const loadedWide = (u: string) => { void toneSoon(u).then(() => { setWideUrl(u); setShown(true); }); };
  if (!wides.length && !covers.length) return null;
  const small = { position: 'absolute', top: poster.top, height: poster.height, width: 'auto', borderRadius: cx.radius, boxShadow: `0 18px 60px ${SHADE(55)}` } as CSSProperties;
  const cover = <Pic srcs={covers} onUrl={loaded} style={{ ...small, right: '26%' }} />;
  return <div className={shown ? 'nh-xfade' : undefined} data-nh-store-bg={d.key} style={{ position: 'absolute', inset: 0, background: INK, opacity: shown ? undefined : 0 }}>
    <div style={{ position: 'absolute', top: 0, right: 0, width: low ? '62%' : '77%', height: low ? '50%' : '80%', overflow: 'hidden', ...MASK }}>
      <Pic wide srcs={wides} onUrl={loadedWide} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 30%' }}
        fallback={shots?.length ? <Pic srcs={shots} onUrl={loaded} style={{ ...small, right: 'var(--nh-side)', maxWidth: '70%', objectFit: 'cover' }} fallback={cover} /> : cover} />
      {wideUrl ? <GlareVeil url={wideUrl} /> : null}
    </div>
  </div>;
}

const Backdrops = memo(function Backdrops({ app, tagOf, romOf, artOf, drift, poster, onArt, onGlow }: { app: App; tagOf: (a: App) => string; romOf: (a: App) => boolean; artOf: (a: App) => RomArt; drift: string; poster: { top: number; height: number; up?: number }; onArt: (id: number, u: string) => void; onGlow: (id: number, c: string) => void }) {
  const [layers, setLayers] = useState<Layer[]>(() => [{ app, ready: false }]);
  const ready = useCallback((id: number) => setLayers((was) => (was.some((l) => l.app.appid === id && !l.ready)
    ? was.map((l) => (l.app.appid === id && !l.ready ? { ...l, ready: true, at: Date.now() } : l)) : was)), []);
  useEffect(() => {
    setLayers((was) => {
      if (was[was.length - 1].app.appid === app.appid) return was;
      // what is on screen now stays under the new picture: from the last opaque layer on, with any still fading in above it
      const now = Date.now(), shown = was.filter((l) => l.ready), from = Math.max(0, shown.map((l) => settled(l, now)).lastIndexOf(true));
      const under = shown.slice(from).filter((l) => l.app.appid !== app.appid);
      const back = shown.find((l) => l.app.appid === app.appid);
      return [...under, back ? { ...back, at: now } : { app, ready: false }];
    });
  }, [app.appid]);
  const top = layers[layers.length - 1];
  useEffect(() => {
    if (!top.ready) {   // a slow picture (or none at all) does not hold the old one on screen for ever
      const id = setTimeout(() => ready(top.app.appid), 700);
      return () => clearTimeout(id);
    }
    if (layers.length < 2) return;
    // once the new one is opaque, the layers under it go
    const id = setTimeout(() => setLayers((was) => { const now = Date.now(), n = was.map((l) => settled(l, now)).lastIndexOf(true); return n > 0 ? was.slice(n) : was; }), FADE_MS + 20);
    return () => clearTimeout(id);
  }, [top.app.appid, top.ready, layers.length]);
  return <>{layers.map((l) => <Backdrop key={l.app.appid} app={l.app} tag={tagOf(l.app)} rom={romOf(l.app)} art={artOf(l.app)} shown={l.ready} drift={drift} poster={poster} onArt={onArt} onGlow={onGlow} onReady={ready} />)}</>;
});

// « Not installed » on the tile of a GameDeck game without its files: a quiet label in a corner, as the running dot.
function NotInstalled({ warning }: { warning?: string }) {
  return <span style={{ position: 'absolute', left: 8, bottom: 8, maxWidth: 'calc(100% - 16px)', boxSizing: 'border-box', padding: '3px 9px', borderRadius: 999,
    background: cxMix(cx.ink, 72), border: `1px solid ${EDGE}`, color: cxMix(cx.text, 86), fontSize: fontOf(16, 1), fontWeight: 700,
    lineHeight: 1.25, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', pointerEvents: 'none' }}>{warning || tr('Non installé', 'Not installed')}</span>;
}

// « Prêt à jouer » on the tile of a game whose install has just finished, until it is first played (readyToPlay.ts): the quiet
// label of « Not installed », with a dot in the page's colour; the colour alone never says it. On a narrow tile, the short
// form (« Prêt », « Ready »): the whole words were cut into « Prêt à jou… »; the open tile says them in full.
// `width`: the tile's. What the text has: the tile less the pill's 8 px each side, its padding (18), border (2), dot (9) and gap (7);
// a tile so narrow that even the short form would not hold beside the dot (a small screen, the largest text) gives the dot's room
// to the word: the word says it, the dot only adds the colour.
export function ReadyPill({ width }: { width: number }) {
  const px = fontOf(16, 1), room = width - 16 - 36, said = readyToPlay.words(french, room, px), dot = readyToPlay.holds(said, room, px);
  return <span className="nh-ready" style={{ position: 'absolute', left: 8, bottom: 8, maxWidth: 'calc(100% - 16px)', boxSizing: 'border-box', padding: dot ? '3px 10px 3px 8px' : '3px 9px', borderRadius: 999,
    display: 'inline-flex', alignItems: 'center', gap: dot ? 7 : 0, background: cxMix(cx.ink, 78), border: `1px solid ${EDGE}`, color: FG, fontSize: px, fontWeight: 700,
    lineHeight: 1.25, whiteSpace: 'nowrap', overflow: 'hidden', pointerEvents: 'none' }}>
    {dot && <span className="nh-ready-dot" style={{ flex: '0 0 auto', width: 9, height: 9, borderRadius: 99, background: 'var(--ac)' }} />}
    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{said}</span>
  </span>;
}

// A game being installed or updated: a bar in the page's color and how far, at the foot of its tile (the
// percentage alone on a narrow tile, the phase too on the open one). A queued or paused one keeps a grey bar; no
// animation of its own, the bar only follows the readings.
function Installing({ p, open }: { p: installs.Progress; open: boolean }) {
  const held = p.phase === 'queued' || p.phase === 'paused';
  return (
    <div className="nh-install" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '22px 10px 10px', boxSizing: 'border-box',
      background: `linear-gradient(180deg, transparent 0%, ${cxMix(cx.ink, 86)} 55%)`, pointerEvents: 'none' }}>
      <div style={{ color: FG, fontSize: fontOf(16, 1), fontWeight: 700, lineHeight: 1.2, marginBottom: 6, whiteSpace: 'nowrap', overflow: 'hidden',
        textOverflow: 'ellipsis', fontVariantNumeric: 'tabular-nums', textShadow: `0 1px 6px ${SHADE(60)}` }}>{open ? installs.label(p, french) : installs.short(p, french)}</div>
      <div style={{ height: 6, borderRadius: 999, background: cxMix(cx.text, 18), overflow: 'hidden' }}>
        {p.pct !== undefined && <div style={{ width: `${Math.max(2, Math.round(p.pct * 100))}%`, height: '100%', borderRadius: 999,
          background: held ? cxMix(cx.text, 55) : 'var(--ac)', transition: 'width .6s ease' }} />}
      </div>
    </div>
  );
}

// The open card shows the same play action as Steam's controller legend.
// The heading spans the recently played games and moves with the strip. No line under it any more (it stopped at
// the 4th cover and read as a gauge half full): the group ends with a double gap before the next cover.
function ResumeTitle({ width, sz, left = 0 }: { width: number; sz: Size; left?: number }) {
  return <div className="nh-resume" style={{ position: 'absolute', left: left ? `calc(var(--nh-side) + ${left}px)` : 'var(--nh-side)', bottom: '100%', marginBottom: 10, width, display: 'flex', alignItems: 'center', gap: 12,
    pointerEvents: 'none', transition: 'width .28s cubic-bezier(.2,.8,.2,1)' }}>
    <span style={{ color: FG, fontSize: sz.capFont, fontWeight: 700, lineHeight: 1.2, whiteSpace: 'nowrap', textShadow: `0 2px 10px ${SHADE(70)}` }}>{tr('Derniers jeux joués', 'Recently played')}</span>
  </div>;
}

// The platinum of the charter: the text colour, cooling to the dim one.
const METAL = `linear-gradient(145deg, ${cx.text} 0%, color-mix(in srgb, ${cx.text} 72%, ${cx.dim}) 45%, color-mix(in srgb, ${cx.dim} 85%, ${cx.ink}) 100%)`;
// All the game's achievements unlocked: a small trophy in the top corner, as quiet as « Not installed ».
// The platinum mark looks like platinum (a pale metal disc, a dark trophy), not like a grey dot.
function Platinum({ k }: { k: number }) {
  const d = Math.max(24, Math.round(30 * k));
  return <span title={tr('Tous les succès débloqués', 'All achievements unlocked')} style={{ position: 'absolute', top: 8, right: 8, width: d, height: d, borderRadius: 999,
    display: 'grid', placeItems: 'center', background: METAL, boxShadow: `0 4px 14px ${SHADE(45)}, inset 0 1px 0 ${cxMix(cx.text, 80)}`,
    boxSizing: 'border-box', color: INK, pointerEvents: 'none' }}>
    <FaTrophy style={{ width: Math.round(d * 0.5), height: Math.round(d * 0.5) }} /></span>;
}

// One fact with its icon, as a chip on the art; `ac` in the page's color, `warn` amber, `ok` green, `off` dim.
const tone = (c: string) => ({ bg: `color-mix(in srgb, ${c} 22%, ${cxMix(cx.ink, 55)})`, fg: `color-mix(in srgb, ${c} 40%, ${cx.text})`, ic: c, line: cxMix(c, 45) });
const TONES: Record<string, { bg: string; fg: string; ic: string; line: string }> = {
  plain: { bg: cxMix(cx.ink, 46), fg: FG, ic: cxMix(cx.text, 72), line: EDGE },
  ac: { bg: `color-mix(in srgb, var(--ac) 24%, ${cxMix(cx.ink, 50)})`, fg: FG, ic: 'var(--ac)', line: 'color-mix(in srgb, var(--ac) 55%, transparent)' },
  warn: tone(cx.warn),
  ok: tone(cx.ok),
};
const STATE_ICONS: Record<heroFacts.StateKey, ReactNode> = { running: <FaPlay />, installing: <FaDownload />, warning: <FaExclamationCircle /> };
const FACT_ICONS: Record<heroFacts.FactKey, ReactNode> = { here: <FaUserFriends />, origin: <FaGamepad />, compat: <FaGamepad />, hltb: <FaFlagCheckered />,
  last: <FaClock />, hours: <FaHourglassHalf />, size: <FaHdd /> };
function Chip({ icon, tone = 'plain', children }: { icon?: ReactNode; tone?: string; children: ReactNode }) {
  const c = TONES[tone] || TONES.plain;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45em', padding: '0.32em 0.8em', borderRadius: 999, background: c.bg, color: c.fg,
      border: `1px solid ${c.line}`, fontWeight: 600, fontSize: '1em', lineHeight: 1.2, whiteSpace: 'nowrap', textShadow: 'none' }}>
      {icon && <span style={{ display: 'grid', placeItems: 'center', color: c.ic, fontSize: '0.95em' }}>{icon}</span>}{children}
    </span>
  );
}

// The achievements as a gauge: a trophy, « 7 / 20 », a bar in the page's color, the share; platinum when all.
function Trophies({ unlocked, total, pct, all, size }: { unlocked: number; total: number; pct: number; all: boolean; size: number }) {
  const metal = METAL;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, textShadow: 'none' }}>
      <span style={{ display: 'grid', placeItems: 'center', width: Math.round(size * 1.9), height: Math.round(size * 1.9), borderRadius: 999,
        background: all ? METAL : `color-mix(in srgb, var(--ac) 22%, ${cxMix(cx.ink, 60)})`,
        border: all ? 'none' : '1px solid color-mix(in srgb, var(--ac) 50%, transparent)', color: all ? INK : 'var(--ac)' }}>
        <FaTrophy style={{ width: Math.round(size * 0.9), height: Math.round(size * 0.9) }} /></span>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: Math.round(size * 13) }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <span style={{ color: FG, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{unlocked}<span style={{ color: SOFT, fontWeight: 600 }}> / {total}</span></span>
          <span style={{ color: SOFT, fontSize: '0.82em', fontWeight: 600 }}>{all ? tr('Platine', 'Platinum') : tr(`Succès · ${pct}\u202f%`, `Achievements · ${pct}%`)}</span>
        </div>
        <div style={{ height: 6, borderRadius: 999, background: cxMix(cx.text, 16), overflow: 'hidden' }}>
          <div style={{ width: `${Math.max(pct, unlocked ? 2 : 0)}%`, height: '100%', borderRadius: 999, background: all ? metal : 'var(--ac)', transition: 'width .5s ease' }} />
        </div>
      </div>
    </div>
  );
}

// What A, X and ≡ do on a game's tile and what Steam's legend says of them (tileButtons.ts): by default A the game's details, X
// plays (never a game marked « Not installed »: steam.start checks it again too), ≡ its menu; with « A = Play »: A
// plays, ≡ the details, X the menu.
function buttons(app: App, running: boolean, absent: boolean, aPlays: boolean) {
  const b = tileButtons({ aPlays, absent, again: running }, french);
  const act = (d: Do | null) => (d === 'details' ? () => steam.details(app) : d === 'play' ? () => void steam.start(app)
    : d === 'menu' ? (e: any) => gameMenu(app, running, absent, e?.currentTarget) : undefined);
  return { onActivate: act(b.a), onSecondaryButton: act(b.x), onMenuButton: act(b.menu),
    onOKActionDescription: b.words.a, onSecondaryActionDescription: b.x ? b.words.x : undefined, onMenuActionDescription: b.words.menu };
}

// Drawn again only when one of its own props changes (its place `n` and the stable `onPick`): a step of the cross
// redraws the two tiles that open and close, not the whole strip
export const Tile = memo(function Tile({ app, n, open, near, onPick, before, start, running, absent, warning, done, install, ready, aPlays, sz, k, fref, tag, art }: { art: RomArt; app: App; n: number; open: boolean; near: boolean; onPick: (n: number, appid: number) => void; before?: number; start?: boolean; running: boolean; absent: boolean; warning?: string; done?: boolean; install?: installs.Progress; ready?: boolean; aPlays: boolean; sz: Size; k: number; fref?: Ref<HTMLDivElement>; tag?: string }) {
  const onFocus = () => onPick(n, app.appid);
  return (
    <Focusable ref={fref} className="nh-tile" data-nh-game={app.appid >>> 0} aria-label={app.display_name} focusClassName="nh-focus" noFocusRing autoFocus={start} onGamepadFocus={onFocus} onFocus={onFocus}
      {...buttons(app, running, !running && (absent || !!warning), aPlays)}
      style={{ width: open ? sz.openW : sz.tileW, height: sz.tileH, flex: '0 0 auto', position: 'relative', marginLeft: before || undefined }}>
      <div className="nh-frame" style={{ position: 'absolute', inset: 0, borderRadius: sz.radius, overflow: 'hidden', background: TILE }}>
        <div className="nh-art" style={{ position: 'absolute', inset: 0 }}>
          <Pic srcs={[...steam.portrait(app), ...art.cover]} style={{ width: '100%', height: '100%', objectFit: 'cover' }} fallback={<Drawn app={app} k={k} tag={tag} band={[...steam.landscape(app), ...steam.hero(app)]} screens={art.band} />} />
        </div>
        {near && <div className="nh-art" style={{ position: 'absolute', inset: 0, opacity: open ? 1 : 0 }}>
          <Pic wide srcs={[...steam.landscape(app), ...steam.hero(app)]} style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            fallback={<Poster app={app} k={k} tag={tag} art={art} />} />
        </div>}
        {(absent || warning) && !running && !install && <NotInstalled warning={warning} />}
        {install && <Installing p={install} open={open} />}
        {ready && !running && !install && !absent && !warning && <ReadyPill width={open ? sz.openW : sz.tileW} />}
        {done && <Platinum k={k} />}
        {running && <span style={{ position: 'absolute', left: 10, bottom: 10, width: 12, height: 12, borderRadius: 99, background: 'var(--ac)', boxShadow: `0 0 0 3px ${INK}` }} />}
      </div>
    </Focusable>
  );
});

// A game of the row of a collection: its landscape capsule (the art Steam's library shelves show), smaller than
// the strip's tiles. A its page, X plays, ≡ its menu, as on the strip.
function ShelfTile({ app, onFocus, start, running, absent, warning, aPlays, sz, fref, tag, art }: { art: RomArt; app: App; onFocus: () => void; start?: boolean; running: boolean; absent: boolean; warning?: string; aPlays: boolean; sz: Size; fref?: Ref<HTMLDivElement>; tag?: string }) {
  return (
    <Focusable ref={fref} className="nh-shelf" aria-label={app.display_name} focusClassName="nh-shelf-focus" noFocusRing autoFocus={start} onGamepadFocus={onFocus} onFocus={onFocus}
      {...buttons(app, running, !running && (absent || !!warning), aPlays)}
      style={{ width: sz.shelfW, height: sz.shelfH, flex: '0 0 auto', position: 'relative' }}>
      <div className="nh-sf" style={{ position: 'absolute', inset: 0, borderRadius: Math.max(8, sz.radius - 4), overflow: 'hidden', background: TILE }}>
        <Pic srcs={[...steam.landscape(app), ...steam.hero(app), ...art.band]} style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          fallback={<FitCard title={titleOf(app.display_name, app.app_type === steam.SHORTCUT).title} tag={tag || ''} short={tag || ''} w={sz.shelfW} h={sz.shelfH} />} />
        {(absent || warning) && !running && <NotInstalled warning={warning} />}
        {running && <span style={{ position: 'absolute', left: 8, bottom: 8, width: 10, height: 10, borderRadius: 99, background: 'var(--ac)', boxShadow: `0 0 0 3px ${INK}` }} />}
      </div>
    </Focusable>
  );
}

const NOTHING: App[] = [];
// The row of a collection, under the strip: its name, then its games; it slides like the strip so that the game in
// focus stays whole on screen.
function ShelfRow({ name, list, rail, start, fref, onPick, run, absent, library, aPlays, sz, tagOf, artOf }: { artOf: (a: App) => RomArt; name: string; list: App[]; rail: ReturnType<typeof coverRail>; start: string; fref: (key: string) => Ref<HTMLDivElement> | undefined;
  onPick: (n: number, a: App) => void; run?: number; absent: Set<number>; library: Map<number, gdLibrary.Entry>; aPlays: boolean; sz: Size; tagOf: (a: App) => string }) {
  return (
    <div className="nh-shelf-row nh-rail" data-more-left={rail.moreLeft || undefined} data-more-right={rail.moreRight || undefined}
      style={{ overflow: 'hidden', boxSizing: 'border-box', height: sz.shelfCap + sz.shelfRing + sz.shelfH + 2 * sz.shelfPad, padding: `${sz.shelfPad}px 0` }}>
      <div className="nh-cap" style={{ height: sz.shelfCap, marginBottom: sz.shelfRing, display: 'flex', alignItems: 'flex-start', gap: 10, paddingInline: 'var(--nh-side)', pointerEvents: 'none', textShadow: `0 2px 10px ${SHADE(70)}` }}>
        <span style={{ color: FG, fontSize: sz.capFont, fontWeight: 700, lineHeight: 1.2, whiteSpace: 'nowrap' }}>{name}</span>
        <span style={{ color: SOFT, fontSize: sz.capFont, lineHeight: 1.2, fontVariantNumeric: 'tabular-nums' }}>{list.length}</span>
      </div>
      <Focusable flow-children="row" style={{ display: 'flex', gap: sz.gap, paddingInline: 'var(--nh-side)', height: sz.shelfH,
        transform: `translateX(-${rail.offset}px)`, transition: 'transform .28s cubic-bezier(.2,.8,.2,1)' }}>
        {list.map((a, n) => <ShelfTile key={a.appid} app={a} start={start === 'c' + a.appid} fref={fref('c' + a.appid)} running={run === a.appid} absent={absent.has(a.appid)} warning={gameDeckWarning(library.get(a.appid >>> 0))} aPlays={aPlays}
          sz={sz} tag={tagOf(a)} art={artOf(a)} onFocus={() => { onPick(n, a); markAt('c' + a.appid); }} />)}
      </Focusable>
    </div>
  );
}

// The row « Découvrir » (the merged store, discover.tsx) in the place of a collection's row: 10 games at most taken in
// turn from each source, without what is installed or hidden, then « Tout afficher » (as the Catalogue says it). Its caption says the game in focus and where
// it comes from (« Magasin Steam », « Consoles »). A opens the game's sheet in Découvrir (or its source when
// there is one offer): nothing installs from the home.
function DiscoverRow({ list, rail, at, onPick, sz, named = true, tiles = true }: { list: Merged[]; rail: ReturnType<typeof coverRail>; at: number; onPick: (n: number) => void; sz: Size;
  /** its tiles drawn (a home that opens draws them once the strip is painted; their room is kept) */ tiles?: boolean;
  /** the caption says the game in focus (not when the words above the rows say it already: the store's mode) */ named?: boolean }) {
  const t = named ? list[at] : undefined;
  const notes = useMemo(() => rowNames(list), [list]);
  return (
    <div className="nh-shelf-row nh-rail" data-more-left={rail.moreLeft || undefined} data-more-right={rail.moreRight || undefined}
      style={{ overflow: 'hidden', boxSizing: 'border-box', height: sz.shelfCap + sz.shelfRing + sz.shelfH + 2 * sz.shelfPad, padding: `${sz.shelfPad}px 0` }}>
      <div className="nh-cap" style={{ height: sz.shelfCap, marginBottom: sz.shelfRing, display: 'flex', alignItems: 'flex-start', gap: 10, paddingInline: 'var(--nh-side)', pointerEvents: 'none', textShadow: `0 2px 10px ${SHADE(70)}`, whiteSpace: 'nowrap', overflow: 'hidden' }}>
        <span style={{ color: FG, fontSize: sz.capFont, fontWeight: 700, lineHeight: 1.2 }}>{tr('Découvrir', 'Discover')}</span>
        {t && <span style={{ color: SOFT, fontSize: sz.capFont, lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis' }}>{nameTypo(rowName(t, notes.get(t.key)), french)} · {rowPlace(t)}</span>}
        {!t && <span style={{ color: SOFT, fontSize: sz.capFont, lineHeight: 1.2 }}>{tr('Tous les magasins de la console', 'Every store on the console')}</span>}
      </div>
      <Focusable flow-children="row" style={{ display: 'flex', gap: sz.gap, paddingInline: 'var(--nh-side)', height: sz.shelfH,
        transform: `translateX(-${rail.offset}px)`, transition: 'transform .28s cubic-bezier(.2,.8,.2,1)' }}>
        {tiles && list.map((d, n) => <Focusable key={d.key} className="nh-shelf" aria-label={rowName(d, notes.get(d.key))} focusClassName="nh-shelf-focus" noFocusRing
          onGamepadFocus={() => { onPick(n); markAt('c-' + n); }} onFocus={() => { onPick(n); markAt('c-' + n); }} onActivate={() => openFromRow(d)}
          onMenuButton={(e: any) => { e?.stopPropagation?.(); rowMenu(d, e?.currentTarget); }} onMenuActionDescription={tr('Options du jeu', 'Game options')}
          onOKActionDescription={tr('Voir la fiche', 'View game')}
          style={{ width: sz.shelfW, height: sz.shelfH, flex: '0 0 auto', position: 'relative' }}>
          <div className="nh-sf" style={{ position: 'absolute', inset: 0, borderRadius: Math.max(8, sz.radius - 4), overflow: 'hidden', background: TILE }}>
            <DiscoverArt key={picturesKey(d)} d={d} sz={sz} />
          </div>
        </Focusable>)}
        {tiles && <Focusable className="nh-shelf" aria-label={tr('Tout afficher', 'Show all')} focusClassName="nh-shelf-focus" noFocusRing
          onGamepadFocus={() => { onPick(list.length); markAt('c-' + list.length); }} onActivate={() => openDiscover()} onOKActionDescription={tr('Ouvrir', 'Open')}
          style={{ width: sz.shelfW, height: sz.shelfH, flex: '0 0 auto', position: 'relative' }}>
          <div className="nh-sf" style={{ position: 'absolute', inset: 0, borderRadius: Math.max(8, sz.radius - 4), overflow: 'hidden', background: TILE,
            display: 'flex', alignItems: 'center', justifyContent: 'center', color: FG, fontSize: fontOf(16, 1), fontWeight: 500 }}>{tr('Tout afficher', 'Show all')}</div>
        </Focusable>}
      </Focusable>
    </div>
  );
}
// Every tile of the row is a picture, so that the row reads as one: a WIDE picture fills its tile (wideFrame.ts: at least
// 3 : 2 — a hero, a header; a capture of the game never is one, screenArt.ts); a cover, or a « wide » picture that turns
// out narrow once loaded (a poster of 300 × 450), stands whole at the tile's left edge on a plain tint of its own edge
// (CoverCard). Only a game without any picture gets the
// console's card with words (FitCard). Every picture failed: the tile leaves the row.
export function DiscoverArt({ d, sz }: { d: Merged; sz: Size }) {
  const picks = useMemo(() => {
    const ok = (u: string | undefined): u is string => !!u && knownDrawn(u) !== true;
    // its source's wide pictures, then Steam's header of its app id for a PC game (a source's « wide » picture may turn out a
    // poster: Elden Ring's, a cover alone in a wide tile), then its cover on a clean frame (CoverCard)
    const wides = [...new Set([d.art?.landscape, d.art?.hero, d.steam && family(d.platform) === 'pc' ? steamCapsule(d.steam, 'landscape') : ''])].filter(ok);
    return [...wides.map((u) => ({ u, wide: true })), ...[d.art?.portrait].filter(ok).filter((u) => !wides.includes(u)).map((u) => ({ u, wide: false }))];
  }, [d.key]);
  const [i, setI] = useState(0);
  const [, told] = useState(0);   // a wide picture's size known: drawn again
  // Every picture failed — the tile leaves the row (useDiscoverRow), never a fallback card here
  // — once its picture's server says it is missing; the network out, the tile stays and tries again when it is back
  useEffect(() => {
    if (!picks.length || i < picks.length) return undefined;
    return judgeBroken(picturesKey(d), picks[picks.length - 1].u, () => setI(0));
  }, [i, picks]);
  // a « wide » picture found narrow gives way to the next wide one (Steam's header); the last stands as a cover on its frame
  let at = i;
  while (at < picks.length && picks[at].wide && knownNarrow(picks[at].u) === true && picks.slice(at + 1).some((x) => x.wide)) at++;
  const pick = picks[at];
  if (!pick) return <FitCard title={d.title} tag={cardTag(d, french)} short={cardShort(d, french)} w={sz.shelfW} h={sz.shelfH} />;
  const narrow = pick.wide ? knownNarrow(pick.u) : true;
  if (narrow === true) return <CoverCard pic={pick.u} onFail={() => setI(at + 1)} />;
  return <img key={pick.u} src={pick.u} alt="" draggable={false} decoding="async" onError={() => setI(at + 1)}
    onLoad={(e) => { judgeLoaded(pick.u, e.currentTarget.naturalWidth, e.currentTarget.naturalHeight); told((n) => n + 1); }}
    style={{ width: '100%', height: '100%', objectFit: 'cover', ...(narrow === undefined ? { visibility: 'hidden' } : {}) }} />;
}
// A cover on a wide tile of a row (24/12/2026: it floated, small, in the middle of a blurred copy of itself): the cover's
// full height, sharp, never cut nor stretched, CENTRED on ONE plain tint of its own bottom edge mixed into the ink
// (pictureTone.ts, the scene's composed banner) — a cover on its mat, the tint even on both sides (against the left edge, it left
// half the tile an empty band: Super Mario Bros. 3 looked unfinished); no blur, no shadow, no words (the row's caption says the
// title and the place). The ink while the tint is read.
export function CoverCard({ pic, onFail }: { pic: string; onFail?: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [tone, setTone] = useState(() => knownTone(pic));
  useEffect(() => {
    if (tone !== undefined) return undefined;
    let alive = true;
    void toneOf(pic, box.current?.ownerDocument || null).then((t) => { if (alive) setTone(t); });
    return () => { alive = false; };
  }, [pic]);
  const ink = (): RGB => { try { const el = box.current; return rgbOf(el?.parentElement ? el.ownerDocument.defaultView?.getComputedStyle(el.parentElement).backgroundColor : null, [13, 12, 10]); } catch { return [13, 12, 10]; } };
  // the tint lifted by a little of the text's colour, and a hairline inside: a dark cover (Elden Ring's black) keeps a tile that
  // reads as one on the page, never a cover floating on the page's own ink
  const ground = tone ? `color-mix(in srgb, ${edgeTint(tone, ink())} 90%, ${FG})` : cxMix(cx.text, 8);
  return <div ref={box} className="nh-cover-card" style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: ground, boxShadow: `inset 0 0 0 1px ${cxMix(cx.text, 10)}` }}>
    <img key={pic} className="nh-card-cover" src={pic} alt="" draggable={false} decoding="async" onError={onFail}
      style={{ position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)', height: '100%', width: 'auto', maxWidth: '100%', objectFit: 'contain', objectPosition: 'center' }} />
  </div>;
}

// The console's card of a game without any picture: its console on ONE line at the top in the accent (« NES » when the
// full name is wider than the card), the title at the foot on the lines left, on whole words (cardFit.ts, measured in the
// page's own font), smaller when no whole word fits. The row is tall enough for both (layout.ts cardNeed), with and
// without the theme; the row's caption says the whole title of the tile in focus. The row of a collection's capsules
// draws the same card.
let cardFamily = '';
function FitCard({ title, tag, short, w, h }: { title: string; tag: string; short: string; w: number; h: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [family, setFamily] = useState(cardFamily);
  const font = fontOf(16, 1);
  useLayoutEffect(() => {
    const el = ref.current, view = el?.ownerDocument?.defaultView;
    const st = view ? view.getComputedStyle(el!) : null;
    // the page's font and letter spacing (a theme may change both)
    const f = st ? `${st.fontFamily}|${parseFloat(st.letterSpacing) || 0}` : '';
    if (f && f !== family) { cardFamily = f; setFamily(f); }
  });
  const fit = useMemo(() => {
    const [fam, sp] = family.split('|');
    return cardFit({ w, h, font, floor: fontOf(16, 1, 16, 1), tag, short, title,
      measure: measurer(ref.current?.ownerDocument || (typeof document !== 'undefined' ? document : null), fam || '', font, 700, parseFloat(sp) || 0) });
  }, [title, tag, short, w, h, font, family]);
  const l = fallback.look(title, tag);
  return <div ref={ref} className="nh-drawn" style={{ position: 'absolute', inset: 0, background: l.card, display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
    padding: `${CARD_PAD_BLOCK}px ${CARD_PAD_INLINE}px`, boxSizing: 'border-box', fontSize: fit.font, fontWeight: 700, lineHeight: `${fit.line}px`, overflow: 'hidden', textAlign: 'left' }}>
    <span className="nh-drawn-tag" style={{ color: l.tint, whiteSpace: 'nowrap', flex: '0 0 auto' }}>{fit.tag}</span>
    <span className="nh-drawn-title" style={{ color: FG, display: 'flex', flexDirection: 'column', flex: '0 0 auto' }}>{fit.lines.map((x, n) => <span key={n} style={{ whiteSpace: 'nowrap' }}>{x}</span>)}</span>
  </div>;
}

// The band of tabs under the rows: « What's new » with a dot in the accent while something is unread, and « On this day »
// when there is a game of the day. A opens its panel. Each is drawn as a control of its own — a plate with its edge, its
// icon and a chevron that says it opens — never as bare words, read as the heading of the shortcuts under them.
export type Tab = 'news' | 'day';
function TabBand({ tabs, unread, start, fref, onOpen, sz, onUp }: { tabs: Tab[]; unread: number; start: string; fref: (key: string) => Ref<HTMLDivElement> | undefined;
  onOpen: (t: Tab) => void; sz: Size; /** ▲ from it (the home in two pages) */ onUp?: () => void }) {
  const words: Record<Tab, string> = { news: tr('Nouveautés', 'What’s new'), day: tr('Ce jour-là', 'On this day') };
  return (
    <Focusable flow-children="row" className="nh-tabs" onGamepadDirection={onUp ? (e: any) => { if (Number(e?.detail?.button) !== Number(GamepadButton.DIR_UP)) return false; onUp(); return true; } : undefined} style={{ display: 'flex', alignItems: 'center', gap: sz.tabGap, boxSizing: 'border-box',
      height: sz.tabH + 2 * sz.tabPad, paddingBlock: sz.tabPad, paddingInline: 'var(--nh-side)' }}>
      {tabs.map((t) => {
        const mark = () => markAt('t:' + t);
        return (
          <Focusable key={t} ref={fref('t:' + t)} className="nh-tab" focusClassName="nh-tab-focus" noFocusRing autoFocus={start === 't:' + t} onGamepadFocus={mark} onFocus={mark}
            onActivate={() => onOpen(t)} onOKActionDescription={tr('Ouvrir', 'Open')}
            data-nh-tab-plate="" style={{ position: 'relative', height: sz.tabH, padding: '0 12px 0 14px', display: 'inline-flex', alignItems: 'center', gap: 8, borderRadius: 999, boxSizing: 'border-box',
              background: TILE, border: `1px solid ${cxMix(cx.text, 16)}`, color: TAB_FG, fontSize: sz.tabFont, fontWeight: 600, whiteSpace: 'nowrap' }}>
            {t === 'news' ? <FaNewspaper aria-hidden="true" style={{ width: 16, height: 16 }} /> : <FaClock aria-hidden="true" style={{ width: 16, height: 16 }} />}{words[t]}
            {t === 'news' && unread > 0 && <span className="nh-dot" title={tr('Non lu', 'Unread')} style={{ width: 8, height: 8, borderRadius: 99, background: cx.place, flex: '0 0 auto' }} />}
            <FaChevronRight aria-hidden="true" style={{ width: 12, height: 12, opacity: 0.7, flex: '0 0 auto' }} />
          </Focusable>
        );
      })}
    </Focusable>
  );
}

// The name shown under a button only while it has the focus: the row stays a quiet line of icons. It stands on a plate of
// the ink (the round buttons' own ground, a hairline of the text), never on the bare picture: « Rechercher » read white on the
// green of a game's hero, with only a shadow (24/12/2026). Readable on any picture, with and without the theme.
export const LABEL_PLATE: CSSProperties = { background: SCRIM, border: `1px solid ${EDGE}`, borderRadius: 999, padding: '3px 12px', boxSizing: 'border-box', lineHeight: 1.25 };
function Label({ text, top }: { text: string; top: number }) {
  return <span className="nh-lb" style={{ position: 'absolute', left: '50%', top, whiteSpace: 'nowrap', color: FG, fontSize: fontOf(18, 1), fontWeight: 700,
    pointerEvents: 'none', ...LABEL_PLATE }}>{text}</span>;
}

// What the place in focus is for, told to its line alone (the home is not drawn again at each step along the dock).
const place = { text: '', at: null as HTMLElement | null, cbs: new Set<() => void>() };
const sayPlace = (text: string, at: HTMLElement | null = null) => { if (place.text !== text) { place.text = text; place.at = at; for (const f of [...place.cbs]) f(); } };
/** One line over the shortcut in focus (« Catalogue : jeux PC à installer »), from its left edge, after the tabs when they stand there.
 *  Empty when the focus is elsewhere: nothing to read at rest. */
export function PlaceLine({ side, bottom, height }: { side: number; bottom: number; height: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [text, set] = useState(place.text), [left, setLeft] = useState(side);
  useEffect(() => { const f = () => set(place.text); place.cbs.add(f); f(); return () => { place.cbs.delete(f); }; }, []);
  useLayoutEffect(() => {
    const el = ref.current, box = el?.offsetParent as HTMLElement | null;
    if (!text || !el || !box || !place.at?.isConnected) return;
    const from = box.getBoundingClientRect().left, tabs = [...box.querySelectorAll('.nh-tab')].map((t) => t.getBoundingClientRect().right - from + 24);
    setLeft(Math.max(side, Math.min(Math.max(place.at.getBoundingClientRect().left - from, ...tabs), box.clientWidth - side - el.scrollWidth)));
  }, [text, side]);
  return text ? <span ref={ref} data-nh-place="" style={{ position: 'absolute', left, bottom, height, lineHeight: `${height}px`, color: cx.dim, fontSize: cxFont('meta'), whiteSpace: 'nowrap', pointerEvents: 'none' }}>{text}</span> : null;
}
function AppTile({ d, start, sz, fref, level }: { d: Dock; start?: boolean; sz: Size; fref?: Ref<HTMLDivElement>; level: number }) {
  const mark = () => markAt('a:' + d.key), what = d.about ? tr(`${d.label}\u00a0: ${d.about}`, `${d.label}: ${d.about}`) : '';
  const open = () => {
    dockReturn = 'a:' + d.key;
    d.run();
  };
  const reveal = (tile: HTMLElement) => {
    mark();
    const dock = tile.closest<HTMLElement>('.nh-dock');
    if (!dock) return;
    dock.scrollLeft += dockScroll(tile.getBoundingClientRect(), dock.getBoundingClientRect());
  };
  const look = dockTile(textScale(), Math.round(sz.appIcon * 0.9), sz.app, Math.round(sz.appRadius * 0.72), level);
  return (
    <Focusable ref={fref} className="nh-app" aria-label={d.sub ? `${d.label} · ${d.sub}` : d.label} focusClassName="nh-app-focus" noFocusRing autoFocus={start} onGamepadFocus={(e: any) => { sayPlace(what, e?.currentTarget); mark(); }} onFocus={(event) => { sayPlace(what, event.currentTarget); reveal(event.currentTarget); }} onBlur={() => sayPlace('')} onGamepadBlur={() => sayPlace('')} onActivate={open} onOKActionDescription={tr('Ouvrir', 'Open')}
      // The tiles widen with « Taille du texte » and never cut a word: a tile is at least as wide as its
      // words on one line (layout.ts dockTile), the dock scrolls rather than cut (« Vidéos et… » without the theme)
      style={{ ...look.tile, borderColor: cxMix(cx.text, 16), background: TILE }}>
      <span aria-hidden="true" className="nh-ic" style={{ display: 'grid', placeItems: 'center', color: 'var(--ac)', flexShrink: 0 }}>{d.icon}</span>
      <span style={look.words}>
        <span style={{ ...(d.sub ? look.label : d.one ? look.one : look.alone), fontSize: level >= DOCK_LEVELS - 2 ? 16 : fontOf(sz.app * 0.23, 1) }}>{d.label}</span>
        {/* the product, under the place, smaller and paler (the row's color, an opacity, never a fixed gray) */}
        {d.sub && <span style={{ ...look.sub, fontSize: fontOf(16, 1) }}>{d.sub}</span>}
      </span>
    </Focusable>
  );
}

// The ring around the downloads button: how far the download in progress is.
function Ring({ pct }: { pct: number }) {
  const r = 24.5, c = 2 * Math.PI * r;
  return <svg width={52} height={52} style={{ position: 'absolute', inset: -1, transform: 'rotate(-90deg)', pointerEvents: 'none' }}>
    <circle cx={26} cy={26} r={r} fill="none" stroke="var(--ac)" strokeWidth={3} strokeLinecap="round" strokeDasharray={`${c * pct} ${c}`} style={{ transition: 'stroke-dasharray .8s ease' }} />
  </svg>;
}

// A GameDeck job that does not say how far it is: a quarter of the ring turning (one turn in 4 s; motion.ts pauses it
// while nobody looks or presses, and stills it with less motion), instead of a dot that said nothing of what runs.
function Arc() {
  const r = 24.5, c = 2 * Math.PI * r;
  return <svg className="nh-spin" width={52} height={52} style={{ position: 'absolute', inset: -1, pointerEvents: 'none' }}>
    <circle cx={26} cy={26} r={r} fill="none" stroke="var(--ac)" strokeWidth={3} strokeLinecap="round" strokeDasharray={`${c * 0.25} ${c}`} />
  </svg>;
}

// A number on a round button (friends in game), in the color of the page; « 99+ » past 99.
function Count({ n }: { n: number }) {
  return <span style={{ position: 'absolute', top: -6, right: -6, minWidth: 24, height: 24, padding: '0 6px', boxSizing: 'border-box', borderRadius: 999,
    display: 'grid', placeItems: 'center', background: 'var(--ac)', color: INK, fontSize: fontOf(16, 1), fontWeight: 800, lineHeight: 1, fontVariantNumeric: 'tabular-nums',
    boxShadow: `0 0 0 2px ${INK}`, pointerEvents: 'none' }}>{n > 99 ? '99+' : n}</span>;
}

function Round({ d, dot, spin, pct, count, label, start, fref }: { d: Dock; dot?: boolean; spin?: boolean; pct?: number; count?: number; label?: string; start?: boolean; fref?: Ref<HTMLDivElement> }) {
  const mark = () => markAt('r:' + d.key);
  const turning = !!spin && pct === undefined;
  const name = pct !== undefined ? `${d.label} · ${pcent(Math.floor(pct * 100))}` : turning ? `${d.label} · ${tr('Installation en cours', 'Installing')}` : label || d.label;
  return (
    <Focusable ref={fref} className="nh-round" aria-label={name} focusClassName="nh-round-focus" noFocusRing autoFocus={start} onGamepadFocus={mark} onFocus={mark} onActivate={d.run} onOKActionDescription={tr('Ouvrir', 'Open')}
      style={{ width: 52, height: 52, flex: '0 0 auto', position: 'relative', display: 'grid', placeItems: 'center', borderRadius: 999,
        background: SCRIM, border: `1px solid ${EDGE}`, boxSizing: 'border-box' }}>
      <span className="nh-ic" style={{ display: 'grid', placeItems: 'center', color: FG }}>{d.icon}</span>
      {pct !== undefined && <Ring pct={pct} />}
      {turning && <Arc />}
      {dot && pct === undefined && !turning && <span style={{ position: 'absolute', top: 5, right: 5, width: 10, height: 10, borderRadius: 99, background: 'var(--ac)', boxShadow: `0 0 0 2px ${INK}` }} />}
      {!!count && count > 0 && <Count n={count} />}
      <Label text={name} top={64} />
    </Focusable>
  );
}

// « Call in progress »: the person on a voice call, next to « Now playing », in the same look. A opens the chat
// page; X hangs up (or declines a call coming in).
function CallPill({ c, start, sz, fref }: { c: Calling; start?: boolean; sz: Size; fref?: Ref<HTMLDivElement> }) {
  const mark = () => markAt('v');
  const can = voice.can();
  const kicker = c.state === 'incoming' ? tr('Appel entrant', 'Incoming call') : c.state === 'calling' ? tr('Appel…', 'Calling…') : tr('Appel en cours', 'Call in progress');
  const open = () => {
    if (c.steamid64 && chat.can()) { chat.want(c.steamid64); Navigation.Navigate(chat.routeFor(c.steamid64)); }
    else { try { Navigation.NavigateToChat(); } catch { /* left here */ } }
  };
  const end = c.state === 'incoming' ? (can.decline ? () => { voice.decline(c.partner); } : undefined) : can.hangUp ? () => { voice.hangUp(c.partner); } : undefined;
  return (
    <Focusable ref={fref} className="nh-now nh-call" focusClassName="nh-now-focus" noFocusRing autoFocus={start} onGamepadFocus={mark} onFocus={mark}
      onActivate={open} onOKActionDescription={c.state === 'incoming' ? tr('Répondre', 'Answer') : tr('Discussion', 'Chat')}
      onSecondaryButton={end} onSecondaryActionDescription={end ? (c.state === 'incoming' ? tr('Refuser', 'Decline') : tr('Raccrocher', 'Hang up')) : undefined}
      style={{ height: sz.nowH, maxWidth: sz.nowW, minWidth: 0, flex: '0 1 auto', display: 'flex', alignItems: 'center', gap: 12, padding: '0 20px 0 8px', borderRadius: 999,
        background: SCRIM, border: `1px solid ${EDGE}`, boxSizing: 'border-box' }}>
      <span style={{ width: 36, height: 36, borderRadius: 999, background: 'var(--ac)', color: INK, display: 'grid', placeItems: 'center', flex: '0 0 auto' }}>
        <FaPhone style={{ width: 13, height: 13 }} />
      </span>
      <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0, lineHeight: 1.2 }}>
        <span className="nh-now-k" style={{ color: SOFT, fontSize: fontOf(16, 1), fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{kicker}</span>
        <LineWords className="nh-now-t" style={{ color: FG, fontSize: fontOf(18, 1), fontWeight: 700 }} text={c.name || tr('Un ami', 'A friend')} />
      </span>
    </Focusable>
  );
}

// A Matrix call, as the Steam one: A opens its chat (answer there, with or without video), X declines or hangs up.
function MatrixPill({ c, start, sz, fref }: { c: CallView; start?: boolean; sz: Size; fref?: Ref<HTMLDivElement> }) {
  const mark = () => markAt('v');
  const ringing = c.incoming && c.state === 'ringing';
  const kicker = ringing ? tr('Appel Matrix entrant', 'Incoming Matrix call') : c.state === 'connected' ? tr('Appel Matrix en cours', 'Matrix call in progress') : tr('Appel Matrix…', 'Matrix call…');
  const open = () => { chat.wantRoom(c.roomId); Navigation.Navigate(chat.ROUTE); };
  return (
    <Focusable ref={fref} className="nh-now nh-call" focusClassName="nh-now-focus" noFocusRing autoFocus={start} onGamepadFocus={mark} onFocus={mark}
      onActivate={open} onOKActionDescription={ringing ? tr('Répondre', 'Answer') : tr('Discussion', 'Chat')}
      onSecondaryButton={() => mx.hangup()} onSecondaryActionDescription={ringing ? tr('Refuser', 'Decline') : tr('Raccrocher', 'Hang up')}
      style={{ height: sz.nowH, maxWidth: sz.nowW, minWidth: 0, flex: '0 1 auto', display: 'flex', alignItems: 'center', gap: 12, padding: '0 20px 0 8px', borderRadius: 999,
        background: SCRIM, border: `1px solid ${EDGE}`, boxSizing: 'border-box' }}>
      <span style={{ width: 36, height: 36, borderRadius: 999, background: 'var(--ac)', color: INK, display: 'grid', placeItems: 'center', flex: '0 0 auto' }}>
        <FaPhone style={{ width: 13, height: 13 }} />
      </span>
      <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0, lineHeight: 1.2 }}>
        <span className="nh-now-k" style={{ color: SOFT, fontSize: fontOf(16, 1), fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{kicker}</span>
        <LineWords className="nh-now-t" style={{ color: FG, fontSize: fontOf(18, 1), fontWeight: 700 }} text={c.peer || tr('Un ami', 'A friend')} />
      </span>
    </Focusable>
  );
}

// A call on Discord (its page, or Steamcord), in the same pill: A comes back to it, X mutes the microphone. « Close » is on the quick access card.
function DiscordPill({ c, start, sz, fref }: { c: DiscordCall; start?: boolean; sz: Size; fref?: Ref<HTMLDivElement> }) {
  const mark = () => markAt('v');
  return (
    <Focusable ref={fref} className="nh-now nh-call" focusClassName="nh-now-focus" noFocusRing autoFocus={start} onGamepadFocus={mark} onFocus={mark}
      onActivate={openDiscord} onOKActionDescription={tr('Ouvrir', 'Open')}
      onSecondaryButton={c.mic ? () => void muteDiscord(!c.muted) : undefined} onSecondaryActionDescription={c.mic ? (c.muted ? tr('Rétablir le micro', 'Unmute') : tr('Couper le micro', 'Mute')) : undefined}
      style={{ height: sz.nowH, maxWidth: sz.nowW, minWidth: 0, flex: '0 1 auto', display: 'flex', alignItems: 'center', gap: 12, padding: '0 20px 0 8px', borderRadius: 999,
        background: SCRIM, border: `1px solid ${EDGE}`, boxSizing: 'border-box' }}>
      <span style={{ width: 36, height: 36, borderRadius: 999, background: 'var(--ac)', color: INK, display: 'grid', placeItems: 'center', flex: '0 0 auto' }}>
        <FaPhone style={{ width: 13, height: 13 }} />
      </span>
      <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0, lineHeight: 1.2 }}>
        <span className="nh-now-k" style={{ color: SOFT, fontSize: fontOf(16, 1), fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.muted ? tr('Micro coupé', 'Microphone muted') : tr('Appel en cours', 'Call in progress')}</span>
        <LineWords className="nh-now-t" style={{ color: FG, fontSize: fontOf(18, 1), fontWeight: 700 }} text="Discord" />
      </span>
    </Focusable>
  );
}

// DeckLink's invitations to play, as a call is shown: A opens DeckLink's list of invitations (accept or refuse there),
// else its page. Shown while one waits; a new one wakes the sky and takes the focus (see NovaHome).
export function InvitePill({ n, start, sz, fref }: { n: number; start?: boolean; sz: Size; fref?: Ref<HTMLDivElement> }) {
  const mark = () => markAt('i');
  const w = decklink.inviteWords(n, french);
  const open = () => { if (!decklink.openInvites() && !decklink.open()) { try { Navigation.Navigate('/decklink'); } catch { /* left here */ } } };
  return (
    <Focusable ref={fref} className="nh-now nh-invite" focusClassName="nh-now-focus" noFocusRing autoFocus={start} onGamepadFocus={mark} onFocus={mark}
      onActivate={open} onOKActionDescription={w.ok}
      style={{ height: sz.nowH, maxWidth: sz.nowW, minWidth: 0, flex: '0 1 auto', display: 'flex', alignItems: 'center', gap: 12, padding: '0 20px 0 8px', borderRadius: 999,
        background: SCRIM, border: `1px solid ${EDGE}`, boxSizing: 'border-box' }}>
      <span style={{ width: 36, height: 36, borderRadius: 999, background: 'var(--ac)', color: INK, display: 'grid', placeItems: 'center', flex: '0 0 auto' }}>
        <FaUserFriends style={{ width: 15, height: 15 }} />
      </span>
      <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0, lineHeight: 1.2 }}>
        <span className="nh-now-k" style={{ color: SOFT, fontSize: fontOf(16, 1), fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{w.kicker}</span>
        <LineWords className="nh-now-t" style={{ color: FG, fontSize: fontOf(18, 1), fontWeight: 700 }} text={w.title} />
      </span>
    </Focusable>
  );
}

// « Now playing »: what MediaDeck plays in its corner, as quiet as the round buttons it stands next to. A opens the
// player again (Y, stopping it, is the home's: see NovaHome).
function NowPlaying({ p, start, sz, fref }: { p: mediadeck.Playing; start?: boolean; sz: Size; fref?: Ref<HTMLDivElement> }) {
  const mark = () => markAt('n');
  const svc = mediadeck.serviceName(p.service);
  // « En cours · Twitch · the channel »; a live stream wears a red dot on the round icon (MediaDeck's red of « live »).
  const kicker = [tr('En cours', 'Now playing'), svc, p.title ? p.channel : ''].filter(Boolean).join(' · ');
  return (
    <Focusable ref={fref} className="nh-now" focusClassName="nh-now-focus" noFocusRing autoFocus={start} onGamepadFocus={mark} onFocus={mark}
      onActivate={() => { mediadeck.expand(); }} onOKActionDescription={tr('Revenir au lecteur', 'Back to the player')}
      style={{ height: sz.nowH, maxWidth: sz.nowW, minWidth: 0, flex: '0 1 auto', display: 'flex', alignItems: 'center', gap: 12, padding: '0 20px 0 8px', borderRadius: 999,
        background: SCRIM, border: `1px solid ${EDGE}`, boxSizing: 'border-box' }}>
      <span style={{ position: 'relative', width: 36, height: 36, borderRadius: 999, background: 'var(--ac)', color: INK, display: 'grid', placeItems: 'center', flex: '0 0 auto' }}>
        <FaPlay style={{ width: 13, height: 13, marginLeft: 2 }} />
        {p.live && <span style={{ position: 'absolute', top: -1, right: -1, width: 10, height: 10, borderRadius: 99, background: cx.live, boxShadow: `0 0 0 2px ${INK}` }} />}
      </span>
      <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0, lineHeight: 1.2 }}>
        <span className="nh-now-k" style={{ color: SOFT, fontSize: fontOf(16, 1), fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{kicker}</span>
        <LineWords className="nh-now-t" style={{ color: FG, fontSize: fontOf(18, 1), fontWeight: 700 }} text={p.title || p.channel || svc || tr('Vidéo', 'Video')} />
      </span>
    </Focusable>
  );
}

// « Resume »: what was watched last in MediaDeck, in the place of « Now playing » while nothing plays, in one line: what it is and how
// much is left, with its title while it has the focus. A opens its sheet there, « Resume at … » first.
export function ResumePill({ r, start, sz, fref }: { r: mediadeck.Recent; start?: boolean; sz: Size; fref?: Ref<HTMLDivElement> }) {
  const mark = () => markAt('n');
  const rest = mediadeck.left(r);
  // A channel of Twitch or Kick is joined again, not resumed at a time (« Retourner sur la chaîne », not
  // « Revoir », said of a recording)
  const lead = r.live ? tr('Retourner sur la chaîne', 'Back to the channel') : tr('Reprendre la vidéo', 'Resume the video');
  const left = !r.live && rest >= 60 ? cxFmt.duration(rest) : '';
  // Its title only while it has the focus: the home at rest does not tell the whole room what was being watched
  const [on, setOn] = useState(!!start), name = r.live ? r.channel : r.title;
  const words = on && name ? (r.live ? tr(`Retourner sur ${name}`, `Back to ${name}`) : tr(`Reprendre · ${name}`, `Resume · ${name}`)) : lead;
  return (
    <Focusable ref={fref} className="nh-now nh-resume-pill" focusClassName="nh-now-focus" noFocusRing autoFocus={start} onGamepadFocus={() => { setOn(true); mark(); }} onFocus={() => { setOn(true); mark(); }} onGamepadBlur={() => setOn(false)} onBlur={() => setOn(false)}
      aria-label={[lead, r.live && r.channel ? r.channel : r.title, left].filter(Boolean).join(' · ')} onActivate={() => { mediadeck.openRecent(); }} onOKActionDescription={r.live ? tr('Regarder', 'Watch') : tr('Reprendre', 'Resume')}
      style={{ height: 52, maxWidth: on ? Math.round(sz.nowW * 1.6) : sz.nowW, minWidth: 0, flex: '0 1 auto', display: 'flex', alignItems: 'center', gap: 10, padding: '0 20px', borderRadius: 999,
        background: SCRIM, border: `1px solid ${EDGE}`, boxSizing: 'border-box', color: FG, fontSize: fontOf(16, 1), fontWeight: 600, whiteSpace: 'nowrap' }}>
      <FaPlay aria-hidden="true" style={{ width: 13, height: 13, flex: '0 0 auto' }} />
      {/* the time left is never cut: only the words before it give way */}
      <LineWords className="nh-now-t" style={{ minWidth: 0 }} text={words} />{left && <span className="nh-now-left" style={{ flex: '0 0 auto', marginLeft: -4 }}>{'· ' + left}</span>}
    </Focusable>
  );
}

// « 2 amis jouent à ce jeu » / « 2 friends playing »; nothing when none or when it cannot be told.
export const playingHere = (n: number | null) => (!n || n < 1 ? '' : french ? `${n} ${n > 1 ? 'amis jouent' : 'ami joue'} à ce jeu` : `${n} friend${n > 1 ? 's' : ''} playing`);
// « 3 amis en jeu » / « 3 friends in game »: the name of the Friends button and what shows under it in focus.
export const friendsInGame = (n: number) => (french ? `${n} ${n > 1 ? 'amis' : 'ami'} en jeu` : `${n} friend${n > 1 ? 's' : ''} in game`);

// The strip is made when the home opens; a change of its choices (how many games, « Resume » and its count) in
// the quick access menu makes the home again at once, the focus kept where it was (`last`). So does the collection
// of the row, a game hidden or shown again, and « What's new » turned on or off.
// Community panel (NONSTEAM): the shortcuts whose program no longer exists leave the home (origin.ts). Those known from a
// former start are left out at once; the games the home may show are checked once per start of Steam, a moment after the
// home opens, and the home is made again only if the answer changes what it shows.
let deadChecked = false;
type Absent = { /** their program is gone */ dead: Set<number>; /** GameDeck knows them without their files */ gone: Set<number> };
function useDead(): Absent {
  const [absent, setAbsent] = useState<Absent>(() => ({ dead: origins.loadDead(), gone: origins.loadDead(undefined, origins.GONE) }));
  useEffect(() => {
    if (deadChecked) return;
    let alive = true;
    const later = setTimeout(() => {
      deadChecked = true;
      const p = prefs();
      const games = [...steam.recent(POOL), ...steam.collectionGames(p.collection, [])];
      void Promise.all([steam.deadOf(games), steam.filesGone(games)]).then(([checked, without]) => {
        if (!alive || !(checked.size || without.size)) return;
        setAbsent((was) => {
          const dead = origins.merge(was.dead, checked), gone = origins.merge(was.gone, without);
          if (origins.sameSet(was.dead, dead) && origins.sameSet(was.gone, gone)) return was;
          origins.saveDead(dead); origins.saveDead(gone, undefined, origins.GONE);
          return { dead, gone };
        });
      });
    }, 1200);
    return () => { alive = false; clearTimeout(later); };
  }, []);
  return absent;
}

export function NovaHome() {
  const p = usePrefs();
  const { dead, gone } = useDead();
  // a game ended while the home stood under it, and its strip does not have that game first: the home is made again, once
  const [round, setRound] = useState(0);
  const again = useCallback(() => setRound((n) => n + 1), []);
  // an install that finishes while the home is shown: the home is made again with that game first (« Prêt à jouer »); a game
  // no longer ready (first launched, uninstalled): made again without its badge. Nothing is redrawn under a game: a change told
  // during one, or by the start of one, waits for its end (or, the start having come to nothing, for 20 s without a game)
  useEffect(() => {
    if (!p.ready) return;
    let waiting = false, check: any = 0;
    const on = (e: any) => {
      const d = e?.detail || {}, some = (x: any) => Array.isArray(x) && x.length > 0;
      if (!some(d.added) && !some(d.removed)) return;
      if (!d.started && !gameKnown()) { again(); return; }
      waiting = true;
      clearTimeout(check);
      check = setTimeout(() => { if (waiting && !gameNow()) { waiting = false; again(); } }, 20000);
    };
    const stop = onGameActivity((running) => { if (!running && waiting) { waiting = false; clearTimeout(check); again(); } });
    window.addEventListener(readyToPlay.EVENT, on);
    return () => { stop(); clearTimeout(check); window.removeEventListener(readyToPlay.EVENT, on); };
  }, [p.ready]);
  return <Home dead={dead} gone={gone} again={again} key={`${round}|${p.games}|${p.resume}|${p.ready}|${resume.count(p.resumeN)}|${p.onThisDay}|${p.collection}|${p.rowShow}|${p.hidden.join(',')}|${p.news}|${[...dead].join(',')}|${[...gone].join(',')}`} />;
}

// The games read further than the strip holds, so that those played last are all there to lead it.
const POOL = 60;

function Home({ dead, gone, again }: { dead: Set<number>; gone: Set<number>; again: () => void }) {
  const p = usePrefs();
  const root = useRef<HTMLDivElement>(null), first = useRef<HTMLDivElement>(null);
  const apps = useApps();
  // The hidden games, the ones gone, SplitDeck's shortcut even before SplitDeck's page is there (steam.homeExcluded)
  const excluded = useMemo(() => steam.homeExcluded(p.hidden, dead), []);
  // « Resume », the games played last by their last session, lead the strip (resume.ts); not the hidden ones
  // A game launched under a plugin's trial mark (trialPlays.ts) keeps the place it had before the trial, none when it had none: it never
  // comes up for a trial
  const pool = useMemo(() => { const list = hidden.without(steam.recent(Infinity, gone), excluded); trialPlays.rememberTimes(list.slice(0, 200)); return trialPlays.withoutTrials(list, trialPlays.current(), steam.running()).slice(0, POOL); }, []);
  // « Prêt à jouer »: the games whose install has just finished come first, before « Recently played » (readyToPlay.ts); looked at
  // again now, Steam's finished list being as it is when the home opens
  const readyApps = useMemo(() => (p.ready ? readyToPlay.apps<App>(readyToPlay.look({ ...readyToPlay.steamEnv(), target: null }), (id) => steam.overview(id), excluded) : []), []);
  const { games, lead, ready: readyN } = useMemo(() => { const plays = trialPlays.current(); const r = resume.arrange(pool, p.games, p.resumeN, p.resume, (a) => playTimes.lastPlayed(a, plays)); return readyToPlay.first(readyApps, r.games, r.lead, p.games); }, []);
  // The row of a collection, when chosen (read once, the hidden games left out), and the games of the day
  const shelf = useMemo(() => steam.collectionGames(p.collection, excluded), []);
  const shelfName = useMemo(() => steam.collectionName(p.collection), []);
  rows.g = games.map((a) => a.appid); rows.c = shelf.map((a) => a.appid);
  const everyone = useMemo(() => [...games, ...shelf.filter((a) => !games.some((g) => g.appid === a.appid))], []);
  // The home in two pages: at rest the games alone, the row (Découvrir or a collection) one screen lower, brought by ▼
  const discoverOn = p.collection === 'discover', two = p.rowShow !== 'always' && (discoverOn || shelf.length > 0);
  // the row's list: read from memory at once; its stores asked while the home is shown and at rest (rowLive)
  const [rowLive, setRowLive] = useState(false);
  const offered = useDiscoverRow(discoverOn && rowLive);
  // back from the sheet of one of the row's games: that very tile, on the page under the games
  const [rowStart] = useState(() => { if (!two) return ''; const k = takeRowBack(); if (!discoverOn) return /^c\d/.test(k) ? k : ''; const n = k ? offered.findIndex((t) => t.key === k) : -1; return n < 0 ? '' : 'c-' + n; });
  // « Switch profile » only with more than one account remembered on the console (read once per Steam start)
  const [who, setWho] = useState(() => profile.offerSwitch(profile.can(), accountsKnown));
  useEffect(() => {
    if (accountsKnown !== null || !profile.can().list) return;
    let alive = true;
    void profile.remembered().then((l) => { accountsKnown = l.length; if (alive) setWho(profile.offerSwitch(profile.can(), accountsKnown)); });
    return () => { alive = false; };
  }, []);
  const system = useMemo<Dock[]>(() => [
    // B on these pages of Steam brings the home back by Steam's own history (Search,
    // Downloads, Captures at once; the Library after its first B, which goes up to its tabs). The Friends page goes back by
    // history too (back.ts) and puts the focus back on its button when the home opened it.
    // The magnifier searches every source of Découvrir at once (Steam's store among them)
    { key: 'find', label: tr('Rechercher', 'Search'), icon: <FaSearch />, run: openDiscoverSearch },
    { key: 'chat', label: tr('Amis', 'Friends'), icon: <FaUserFriends />, run: () => { backNav.markFromHome(FRIENDS); Navigation.Navigate(FRIENDS); } },
    { key: 'dl', label: tr('Téléchargements', 'Downloads'), icon: <FaDownload />, run: () => Navigation.Navigate('/library/downloads') },
    { key: 'set', label: tr('Paramètres', 'Settings'), icon: <FaCog />, run: openConsoleSettings },
    // Steam's quick access menu, which the Xbox controller has no button of its own for (Xbox + A)
    { key: 'qam', label: quickAccessName(french), icon: <FaEllipsisH />, run: () => { try { Navigation.OpenQuickAccessMenu(); } catch { /* no menu */ } } },
    // Back to Steam's sign-in screen to choose another account (profile.ts), never during a game, a download or a call
    ...(who ? [{ key: 'who', label: tr('Changer de profil', 'Switch profile'), icon: <FaUserCircle />, run: () => openProfileSheet(switchBlocker) }] : []),
    // NovaHome's sheet (Rest, Turn off, Restart; never Sleep), or Steam's menu when the quick access menu says so
    { key: 'pow', label: tr('Alimentation', 'Power'), icon: <FaPowerOff />, run: () => openPowerSheet(prefs().powerSheet) },
  ], [who]);
  // « On this day », when chosen: the library read once when the home opens (local data only); every game of
  // the day, for the panel of its tab
  const days = useMemo<Day[]>(() => {
    if (!p.onThisDay) return [];
    const lib = hidden.without(steam.library(), excluded);
    return onThisDay.all(lib.map((a) => playTimes.timed(a, gameinfo.minutesOf(a))), new Date()).slice(0, 30).map((m) => ({ m, app: lib.find((a) => a.appid === m.appid)! })).filter((d) => !!d.app);
  }, []);
  // « What's new », when chosen: the Steam games played last, whose news are read (news.ts)
  const newsApps = useMemo(() => (p.news ? news.pickApps(steam.library(), excluded) : []), []);
  const tabs = useMemo<Tab[]>(() => [...(p.news ? ['news' as Tab] : []), ...(days.length ? ['day' as Tab] : [])], []);
  // The button the focus starts on: the one left last, if it is still here, else the first game.
  const playing = useMediaDeck();
  const recentWatch = useRecent();
  const [ownReturn] = useState(() => dockReturn);
  const [played] = useState(() => { const id = sessionReturn.toFocus(), a = id ? games.find((x) => x.appid >>> 0 === id) : undefined; return a ? 'g' + a.appid : ''; });
  const start = useMemo(() => {
    const invited = decklink.invites() ?? 0;
    const keys = new Set([...games.map((a) => 'g' + a.appid), ...shelf.map((a) => 'c' + a.appid), ...tabs.map((t) => 't:' + t), ...apps.map((d) => 'a:' + d.key),
      ...system.map((d) => 'r:' + d.key), ...(playing || recentWatch ? ['n'] : []), ...(voice.current().state !== 'none' || discordCall().call ? ['v'] : []), ...(invited ? ['i'] : []), ...(rowStart ? [rowStart] : [])]);
    return homeStart(keys, ownReturn, games[0] ? 'g' + games[0].appid : 'a:lib', invited, played, two ? rowStart : undefined);
  }, []);
  // Steam may put its focus back on another button of the home during the change of page: the shortcut or the game gone back to
  // takes it over (grab)
  const returning = useRef(start !== 'i' && ((!!ownReturn && ownReturn === start) || (!!played && played === start)));
  useEffect(() => { sessionReturn.took(); }, []);
  const at = Math.max(0, games.findIndex((a) => 'g' + a.appid === (start.startsWith('g') ? start : lastGame)));
  const [i, setI] = useState(at);    // the game shown: the last one in focus
  // The game of the collection's row in focus (it fills the screen while it has the focus), and its place in the row
  const [pick, setPick] = useState<App | null>(() => shelf.find((a) => 'c' + a.appid === start) || null);
  const [sf, setSf] = useState(() => Math.max(0, shelf.findIndex((a) => 'c' + a.appid === start)));
  // the focus on a game of « Découvrir »: the big picture and the words above the rows are that game's (the store's mode)
  const [storeOn, setStoreOn] = useState(false);
  const [zone, setZone] = useState(() => zoneOf(start));
  // while the player walks in the row its games keep their places (a store that answers late changes nothing under the focus)
  const inRow = two && zone === 'shelf', [held, setHeld] = useState<Merged[] | null>(null);
  const hides = hidesOf(p);
  const discoverList = useMemo(() => {
    if (!inRow || !held) return offered;
    const now = new Map(offered.map((t) => [t.key, t])), next = held.filter((t) => !hiddenIn(t, hides)).map((t) => now.get(t.key) || t);
    return next.length === held.length && next.every((t, n) => t === held[n]) ? held : next;
  }, [offered, held, inRow, hides]);
  useLayoutEffect(() => { setHeld((h) => (inRow ? h ?? (discoverList.length ? discoverList : null) : null)); }, [inRow, !discoverList.length]);
  const dockLast = useRef(start.startsWith('a:') ? start : ownReturn);   // the shortcut RB goes back to
  // the page under the games is there from the first time the focus goes below them, whatever brought it (▼, RB, Steam): before,
  // nothing of its row is in the page
  const [lower, setLower] = useState(two && zoneOf(start) !== 'top');
  // In two pages the home opens on its start: until the player presses something, a focus Steam puts back by itself under the games
  // (the shortcut that was left, at B) goes to the start, and the page does not move
  const opening = useRef(two);
  const startEl = () => (first.current?.isConnected ? first.current : /^c-?\d/.test(start) ? root.current?.querySelector<HTMLElement>(`[data-nh-low="${discoverOn ? start.slice(2) : shelf.findIndex((a) => 'c' + a.appid === start)}"]`) : null) || null;
  const toStart = (): boolean => {
    const to = startEl();
    if (!to) return false;
    steamFocus(to);
    if (to.ownerDocument.activeElement !== to) to.focus({ preventScroll: true });
    const now = root.current?.querySelector('.gpfocus') || to.ownerDocument.activeElement;
    return !!now && (now === to || to.contains(now));
  };
  useEffect(() => {
    let back: any = 0;
    const go = (key: string) => {
      if (key.startsWith('a:')) dockLast.current = key;
      if (two && zoneOf(key) !== 'top') setLower(true);
      setZone(zoneOf(key));
    };
    const tell = (key: string) => {
      clearTimeout(back);
      if (!opening.current || key === start || zoneOf(key) === 'top' || !startEl()) { go(key); return; }
      back = setTimeout(() => { if (last === key && !(opening.current && toStart())) go(key); }, 0);
    };
    onZone = tell;
    // …the same when Steam puts its focus there without telling the control
    const el = root.current, doc = el?.ownerDocument;
    const stray = () => { if (!opening.current) return; const at = el?.querySelector('.nh-low .gpfocus'), to = startEl(); if (at && to && at !== to && !to.contains(at)) toStart(); };
    const heard = () => { setTimeout(stray, 0); };
    const mine = () => { opening.current = false; }, onPress = (e: Event) => { if ((e as CustomEvent).detail?.button !== Number(GamepadButton.CANCEL)) mine(); };
    const ends = two ? setTimeout(mine, OPENING_MS) : 0;
    if (two) doc?.addEventListener('vgp_onfocus', heard, true);
    el?.addEventListener('vgp_onbuttondown', onPress, true); el?.addEventListener('vgp_ondirection', mine, true); el?.addEventListener('pointerdown', mine, true);
    return () => {
      clearTimeout(back); clearTimeout(ends);
      doc?.removeEventListener('vgp_onfocus', heard, true);
      el?.removeEventListener('vgp_onbuttondown', onPress, true); el?.removeEventListener('vgp_ondirection', mine, true); el?.removeEventListener('pointerdown', mine, true);
      if (onZone === tell) onZone = () => undefined;
    };
  }, []);
  const [ac, setAc] = useState<string | null>(null);
  const bar = useRef(topBarClass()).current;
  const gaming = useGame(root);
  // a game started: what was kept about the games is forgotten (its time played and achievements will have changed)
  useEffect(() => { if (gaming) gameinfo.forget(); }, [gaming]);
  // What HLTB for Deck kept is read again each time the home opens (it may have read a game in the meantime)
  useEffect(() => { hltb.forget(); }, []);
  // GameDeck read new achievements (a session ended): the line under the title is read again
  const [unlocks, setUnlocks] = useState(0);
  useEffect(() => {
    const again = () => { gameinfo.forget(); setUnlocks((n) => n + 1); };
    window.addEventListener(gameinfo.GAMEDECK_EVENT, again);
    // when a game without Steam was left, and the minutes Steam missed (playTimes.ts): asked as the home opens, told once known
    const off = playTimes.onChange(again);
    void playTimes.look();
    return () => { off(); window.removeEventListener(gameinfo.GAMEDECK_EVENT, again); };
  }, []);
  // The session of a game ended while the home is there (it opened before Steam told it): its tile takes the focus, unless an
  // invitation waits, a side menu is open or the home is not on screen
  useEffect(() => {
    let later: any = 0;
    const off = sessionReturn.onSettled((id) => {
      gameinfo.forget(); setUnlocks((n) => n + 1);
      if (rows.g[0] >>> 0 !== id && !excluded.some((x) => x >>> 0 === id)) { again(); return; }
      clearTimeout(later);
      later = setTimeout(() => {
        const el = root.current, to = el?.querySelector<HTMLElement>(`[data-nh-game="${id}"]`);
        if (!to || !shownIn(el) || sideMenuOpen() || !sessionReturn.toFocus()) return;
        const waiting = decklink.invites() ?? 0;
        if (waiting > 0 && (last === 'i' || inviteFocus.want(waiting, Infinity))) return;
        sessionReturn.took();
        steamFocus(to);
        if (to.ownerDocument.activeElement !== to) to.focus({ preventScroll: true });
      }, 120);
    });
    return () => { off(); clearTimeout(later); };
  }, []);
  // Under the sky's opaque veil (`skyDown`, told by the rest below, once it came) the home reads nothing for itself: no
  // backend asked every 20 s, no install or library read, no friends, no achievements, no clock of its own; it all comes
  // back, read at once, at the wake. What may wake the sky stays awake: a game (useSystem), a call of Steam or Matrix, an
  // invitation.
  const [skyDown, setSkyDown] = useState(false);
  const { busy, gd, pct, run, shown } = useSystem(root, gaming, skyDown);
  // the same rule as the drift of the art below: nothing moves on its own while nobody sees it or a game runs
  const idle = !shown || run !== undefined || gaming;
  const quiet = idle || skyDown;
  const absent = useNotInstalled(everyone, !quiet);
  const installing = useInstalls(everyone, !quiet, busy);
  const { installed: gameDeckLibrary, platforms, romArt } = useShortcutLibraries(!quiet, everyone.some((a) => a.app_type === steam.SHORTCUT));
  const mates = useFriends(!quiet, !idle);
  const done = usePlatinum(games, !quiet);
  const call = useCall(!idle);
  const mcall = mx.useMatrixCall();
  const dcall = useDiscordCall().call;
  const invites = useInvites(!idle);
  const sky = useWeather(!idle, p);   // The weather, when chosen   // A Matrix call wears the same pill
  const seen = useSeen(root);
  const resting = useInputIdle(root);
  const sysCalm = useSystemReduced(root);
  const look = useConsoleLook();   // The look's « Taille du texte », « Animations réduites » and « Couleurs du jeu »
  const lookVars = usePlaceLook(PLACE.home);   // the look of the home's place, inline on its root
  const { k, h, w } = useScale(root);
  const side = safeSide(w, look.d);
  // The home that opens on a game paints its strip first; what stands under it (the row's tiles, the apps) comes at the next
  // frame, each in its room kept — unless the focus starts there
  const [whole, setWhole] = useState(() => !start.startsWith('g'));
  useEffect(() => {
    if (whole) return undefined;
    const view = root.current?.ownerDocument?.defaultView;
    let f = view?.requestAnimationFrame?.(() => { f = view.requestAnimationFrame(() => setWhole(true)); });
    const t = setTimeout(() => setWhole(true), 200);   // a window that draws no frame
    return () => { clearTimeout(t); if (f) view?.cancelAnimationFrame?.(f); };
  }, []);
  // The dock drawn tighter, one level at a time, while its tiles are wider than the screen (layout.ts DOCK_LEVELS):
  // 8 or 9 tiles hold on the console's 1500 × 844 without one cut at the edge; past the last level it scrolls (focus brings
  // the tile in). Started again from level 0 when the tiles, the width or « Taille du texte » change.
  const dockKey = `${apps.map((d) => `${d.key}:${d.label}`).join('|')}/${look.t}/${w}/${k}`;
  const [dockFit, setDockFit] = useState({ key: dockKey, level: 0 });
  const dockLevel = dockFit.key === dockKey ? dockFit.level : 0;
  useLayoutEffect(() => {
    const dock = root.current?.querySelector<HTMLElement>('.nh-dock');
    if (!dock) return;
    const check = () => {
      const over = dock.scrollWidth > dock.clientWidth + 1;
      if (over && dockLevel < DOCK_LEVELS - 1) setDockFit({ key: dockKey, level: dockLevel + 1 });
      else if (dockFit.key !== dockKey) setDockFit({ key: dockKey, level: dockLevel });
    };
    check();
    // the words may widen later (a theme's font turned on or off, a font loaded late): checked again when a tile changes size
    const View = dock.ownerDocument?.defaultView as any;
    if (!View?.ResizeObserver) return;
    const watch = new View.ResizeObserver(() => check());
    dock.querySelectorAll('.nh-app').forEach((t) => watch.observe(t));
    return () => watch.disconnect();
  }, [dockKey, dockLevel, whole]);
  // The sizes fitted so that the rows under the strip stay whole above Steam's legend (layout.ts)
  const legend = useLegend(root, zone, h);
  // The row « Découvrir » takes the place of a collection's row (its room in layout.ts); in two pages, each page has its own measures
  const fit = useMemo(() => homeLayout(k, h, { t: look.t, d: look.d, large: p.covers === 'large' }, { shelf: !two && (shelf.length > 0 || discoverOn), tabs: tabs.length > 0, legend }), [k, h, legend, look.t, look.d, p.covers]);
  const st = textOf(look.t, h), columns = columnsOf(w).home;
  const rest = useMemo(() => (two ? restPage(sizes(k, h, look.t, look.d), w, h, { side, legend: legend - 8, large: p.covers === 'large', t: look.t }) : null), [two, k, w, h, side, legend, look.t, look.d, p.covers]);
  const low = useMemo(() => (two ? lowerPage(sizes(k, h, look.t, look.d), w, h, { side, legend: legend - 8, tabs: tabs.length > 0, columns, gap: STORE_TILE.gap, title: STORE_SHELF.title * st, toCovers: STORE_SHELF.toCovers, words: wordsHeight(st) }) : null), [two, k, w, h, side, legend, look.t, look.d]);
  const sz = rest ? rest.sz : fit.sz;
  const poster = useMemo(() => {
    if (!rest) return posterAt(fit, h, zone);
    const top = rest.sz.roundTop + rest.sz.nowH + 12;
    return { top, height: Math.max(0, h - rest.foot - rest.sz.tileH - 18 - rest.cap - 12 - top), up: 0 };
  }, [fit, rest, h, zone]);
  // « Taille du texte » changed with the focus on the dock: the focused tile is brought back to its middle
  // once the new sizes are drawn (it stayed off the screen until the next move)
  const scaleSeen = useRef(look.t);
  useEffect(() => {
    if (scaleSeen.current === look.t) return;
    scaleSeen.current = look.t;
    const el = root.current, view = el?.ownerDocument?.defaultView;
    if (!el || !view) return;
    const f = view.requestAnimationFrame(() => {
      const dock = el.querySelector<HTMLElement>('.nh-dock'), now = el.ownerDocument.activeElement as HTMLElement | null;
      const tile = dock?.querySelector<HTMLElement>('.nh-app-focus') || (now && dock?.contains(now) ? now.closest<HTMLElement>('.nh-app') : null);
      if (dock && tile) dock.scrollLeft += dockScroll(tile.getBoundingClientRect(), dock.getBoundingClientRect(), true);
    });
    return () => view.cancelAnimationFrame(f);
  }, [look.t, fit]);
  // The focus at Steam's start: given to the starting tile again after Steam settles, up to 10 s later, and each
  // time Steam's window comes to the front or is shown again (Steam may make its window active only then).
  useEffect(() => {
    const later: any[] = [];
    const el = root.current;
    if (dockReturn === ownReturn) dockReturn = '';
    const cancelReturn = () => { returning.current = false; };
    const onPad = (event: Event) => { if ((event as CustomEvent).detail?.button !== 2) cancelReturn(); };
    const again = (ms: number) => { later.push(setTimeout(() => grab(root.current, first.current, returning.current), ms)); };
    if (returning.current) {
      again(100);
      later.push(setTimeout(cancelReturn, 550));
    }
    [0, 300, 1000, 2500, 5000, 10000].forEach(again);
    const doc = root.current?.ownerDocument, view = doc?.defaultView;
    const woke = () => { if (doc?.visibilityState !== 'hidden') { again(100); again(600); } };
    // A focus that lands on the home's root or a row (its button gone) goes back to a button at once. Steam's own
    // focus moves without the browser's when its window is not the focused one (gamescope): its « vgp_onfocus » event on
    // the node that takes it (the event Decky's Focusable listens to) says it either way; the browser's focusin too.
    // The button that had it last is the one given back (when still there), else the starting one.
    let strayLater: any = 0, lastButton: HTMLDivElement | null = null;
    const strayed = (event: Event) => {
      const at = event.target as HTMLDivElement | null, home = root.current;
      if (!strayedOnRoot(at, home)) {
        if (at && home?.contains(at) && event.type === 'vgp_onfocus' && !idleSky.inSkyNode(at)) lastButton = at;
        return;
      }
      clearTimeout(strayLater);
      strayLater = setTimeout(() => grab(root.current, lastButton?.isConnected ? lastButton : first.current, false, true), 60);
    };
    doc?.addEventListener('focusin', strayed, true);
    doc?.addEventListener('vgp_onfocus', strayed, true);
    view?.addEventListener('focus', woke);
    doc?.addEventListener('visibilitychange', woke);
    el?.addEventListener('vgp_onbuttondown', onPad, true);
    el?.addEventListener('pointerdown', cancelReturn, true);
    return () => {
      later.forEach(clearTimeout); clearTimeout(strayLater);
      doc?.removeEventListener('focusin', strayed, true);
      doc?.removeEventListener('vgp_onfocus', strayed, true);
      view?.removeEventListener('focus', woke); doc?.removeEventListener('visibilitychange', woke);
      el?.removeEventListener('vgp_onbuttondown', onPad, true);
      el?.removeEventListener('pointerdown', cancelReturn, true);
    };
  }, []);
  const ref = (key: string) => (start === key ? first : undefined);
  // « Now playing » or « Resume » gone or swapped (Y, MediaDeck stopped by itself, a video resumed) while it had the
  // focus: the focus goes to the pill now in its place, else to its neighbour, the first round button, instead of nowhere
  const nowKind = playing ? 'play' : recentWatch ? 'resume' : '';
  const wasNow = useRef(nowKind);
  useEffect(() => {
    const was = wasNow.current; wasNow.current = nowKind;
    if (!was || was === nowKind || last !== 'n') return;
    const id = setTimeout(() => {
      const to = root.current?.querySelector(nowKind ? '.nh-now:not(.nh-call):not(.nh-invite)' : '.nh-round') as HTMLElement | null;
      if (!to || !shownIn(root.current)) return;
      if (!nowKind) last = 'r:' + system[0].key;
      steamFocus(to);
      if (to.ownerDocument.activeElement !== to) to.focus({ preventScroll: true });
    }, 50);
    return () => clearTimeout(id);
  }, [nowKind]);
  // the same for « Call in progress » when the call ends
  const wasCalling = useRef(!!call);
  useEffect(() => {
    const was = wasCalling.current; wasCalling.current = !!call;
    if (call || !was || last !== 'v') return;
    const id = setTimeout(() => {
      const to = root.current?.querySelector('.nh-round') as HTMLElement | null;
      if (!to || !shownIn(root.current)) return;
      last = 'r:' + system[0].key;
      steamFocus(to);
      if (to.ownerDocument.activeElement !== to) to.focus({ preventScroll: true });
    }, 50);
    return () => clearTimeout(id);
  }, [!!call]);
  // the same for the invitation pill when no invitation waits any more (accepted or refused in DeckLink); and « Reprendre »,
  // which the pill replaces, gives it the focus it had
  const wasInvited = useRef(invites.count > 0);
  useEffect(() => {
    const was = wasInvited.current; wasInvited.current = invites.count > 0;
    const gone = !invites.count && was && last === 'i', replaced = invites.count > 0 && !was && last === 'n' && !playing;
    if (!gone && !replaced) return;
    const id = setTimeout(() => {
      const to = root.current?.querySelector(replaced ? '.nh-invite' : '.nh-round') as HTMLElement | null;
      if (!to || !shownIn(root.current)) return;
      last = replaced ? 'i' : 'r:' + system[0].key;
      steamFocus(to);
      if (to.ownerDocument.activeElement !== to) to.focus({ preventScroll: true });
    }, 50);
    return () => clearTimeout(id);
  }, [invites.count > 0]);
  const stopPlaying = () => { mediadeck.stop(); };
  // Every move of the focus on the home, counted only when the trailer is chosen (it stops it)
  const [moved, setMoved] = useState(0);
  useEffect(() => {
    const el = root.current;
    if (!p.trailer || !el) return;
    const bump = () => setMoved((n) => n + 1);
    onMove = bump;
    el.addEventListener('focusin', bump);
    return () => { if (onMove === bump) onMove = () => undefined; el.removeEventListener('focusin', bump); };
  }, [p.trailer]);

  const app = pick || games[i];
  const gameDeckEntry = app ? gameDeckLibrary.get(app.appid >>> 0) : undefined;
  const platform = app ? platforms.get(app.appid >>> 0) : undefined;
  useTarget(app, !idle);
  // The short name over a game without picture: its console (ROMDeck), else where it comes from
  // A nature or a store, never a tool's or a plugin's name — a
  // GameDeck client's edition (« OldUnreal ») leaves the title but never stands on the card: « PC » then
  const tagOf = useCallback((a: App) => shortSystem(platforms.get(a.appid >>> 0))
    || origins.placeOf(originFor(a), french).replace(/^(Catalogue|Catalog)$/, '') || 'PC', [platforms, gameDeckLibrary]);
  const artOf = useCallback((a: App) => (a.app_type === steam.SHORTCUT ? romArtFor(romArt, a.appid) : romArtFor(EMPTY_ART, 0)), [romArt]);
  // a console's game (its console known by Consoles or EmuDeck): its cover staged behind the home, never its blown-up hero
  const romOf = useCallback((a: App) => a.app_type === steam.SHORTCUT && !!platforms.get(a.appid >>> 0), [platforms]);
  const installWarning = gameDeckWarning(gameDeckEntry) || (app && absent.has(app.appid) ? tr('Non installé', 'Not installed') : '');
  // The backdrop follows the focus once it has stayed 150 ms on a game: holding the cross does not load every art
  const [bg, setBg] = useState(app);
  useEffect(() => {
    if (!app || app === bg) return;
    if (!bg) { setBg(app); return; }
    const id = setTimeout(() => setBg(app), 150);
    return () => clearTimeout(id);
  }, [app?.appid]);
  const activeArt = useRef(bg?.appid);
  activeArt.current = bg?.appid;
  // What Steam already keeps about the game in focus, read when it takes the focus (gameinfo.ts), never in game
  const about = useMemo(() => gameinfo.info(app, !idle), [app?.appid, idle, unlocks]);
  useGameDeckAchievements(app, !idle);
  const howLong = useHowLong(app, !idle, p.hltb);
  // The facts as chips with their icon, the achievements as a gauge, then genre, size and Steam Deck (« trop fade »)
  const hours = app ? gameinfo.playtime(gameinfo.minutesFrom(about, app), french) : '', playedAt = playTimes.lastPlayed(app) * 1000;
  const lastPlayed = playedAt ? tr(`Joué ${ago(playedAt)}`, `Played ${ago(playedAt)}`)
    : app && !hours ? tr('Jamais lancé', 'Never played') : '';
  const here = app ? playingHere(friends.playing(mates, app.appid)) : '';
  const bits = gameinfo.parts(about, french);
  // The session just ended, in one line (its achievements: Steam's own count, or what GameDeck counts more than before)
  const session = app && run !== app.appid ? sessionReturn.lineOf(app.appid, app.app_type === steam.SHORTCUT ? about?.unlocked : undefined) : null;
  // « 6 h jouées, environ 12 h pour finir » once both are known, instead of the length and the time played apart
  const minutes = app ? gameinfo.minutesFrom(about, app) : 0;
  const sofar = howLong ? hltb.sofar(minutes, howLong, french) : '';
  const inGame = p.mates ? mates?.total || 0 : 0;
  // What stands under the logo (heroFacts.ts); where a game without Steam comes from (origin.ts)
  // A place or a store, never a plugin's or a tool's name (« Catalogue », « Epic »; origin.placeOf)
  const where = app ? ((platform && consoleSaid(platform.system, platform.label)) || origins.placeOf(gameDeckEntry ? 'GameDeck' : originFor(app), french)) : '';
  const heroKnown: heroFacts.Known = app ? {
    running: run === app.appid ? tr('En cours', 'Running') : '',
    installing: installing.has(app.appid) ? installs.label(installing.get(app.appid)!, french) : '',
    warning: installWarning, here, origin: where, compat: bits.deck,
    hltb: sofar || (howLong && !playedAt ? hltb.text(howLong, french) : ''), length: howLong ? hltb.text(howLong, french) : '', last: session ? '' : lastPlayed, hours: sofar ? '' : hours, size: bits.size,
  } : {};
  const heroState = heroFacts.stateOf(heroKnown), heroList = heroFacts.facts(heroKnown);
  // a console's game whose cover stands on the right already: its name in letters, never the same drawing three times
  const logos = app && backdropWides(app, romOf(app), [...steam.portrait(app), ...artOf(app).cover]).length ? steam.logo(app) : [];
  // « Couleurs du jeu »: the bounded hue of the game tints the backdrop only (`--amb`); everything drawn in the accent stays
  // the place's, as on every other screen. Off, or a grey picture: the place's own hue
  const amb = look.scene && ac ? ac : cx.place;
  // The hue is read only while « Couleurs du jeu » is on (a second load of the picture, a canvas and a redraw of the home
  // for nothing otherwise); the last picture told is kept, read when the choice is turned on again
  const scene = useRef(look.scene), lastArt = useRef<{ id: number; u?: string; c?: string } | null>(null);
  scene.current = look.scene;
  const toAc = useCallback((id: number, u: string) => {
    lastArt.current = { id, u };
    if (scene.current) void ambient(u).then((next) => { if (activeArt.current === id && scene.current) setAc(next); });
  }, []);
  const glowAc = useCallback((id: number, c: string) => { lastArt.current = { id, c }; if (activeArt.current === id && scene.current) setAc(c); }, []);
  useEffect(() => {
    const a = lastArt.current;
    if (!look.scene || !a) return;
    if (a.c) glowAc(a.id, a.c);
    else if (a.u) toAc(a.id, a.u);
  }, [look.scene]);
  // One callback for every tile, so that a step of the cross redraws only the tiles whose props change
  const pickTile = useCallback((n: number, appid: number) => { setI(n); setPick(null); setStoreOn(false); markAt('g' + appid); }, []);
  // The title and facts change in place (no new block fading in from nothing at each step), with a short fade
  const info = useRef<HTMLDivElement>(null);
  const recentRail = coverRail(w, side, games.length, i, sz.tileW, sz.openW, sz.gap, two || !lead ? 0 : readyN + lead, sz.gap);
  // The art stops drifting while nobody sees it: Steam's window hidden, another page over the home, a game running.
  // Told at once by the page (useSeen), not only by the reading of every 3 s; and never drifts with less motion.
  // And after a minute without a press (useInputIdle), until the next one
  const less = motion.reduced(look.still, sysCalm);
  // « Ciel des jeux »; a call (Steam, Matrix) wakes it so that its pill shows. So does
  // MediaDeck playing (its mini-player stays on top of a home without a sky: the sky never covers a video being watched)
  const calling = !!call || (!!mcall && mcall.state !== 'ended');
  // A mini-player in pause no longer keeps the sky away; it steps aside while the sky stays
  const pillStart = usePillStart(start === 'i', invites.count);
  const callStart = usePillStart(start === 'v', calling ? 1 : 0);
  const nowStart = usePillStart(start === 'n', playing || (!invites.count && recentWatch) ? 1 : 0);
  const [asleep, wakeSky] = useRestAndInvites(root, idleSky.idleMinutes(p.idle), { seen, idle, call: calling, invites, media: mediadeck.keepsAwake(playing) },
    (to) => { markAt('i'); steamFocus(to); if (to.ownerDocument.activeElement !== to) to.focus({ preventScroll: true }); });
  useEffect(() => (asleep && playing ? mediadeck.stepAside('NovaHome') : undefined), [asleep, !!playing]);
  useEffect(() => { setSkyDown(asleep); }, [asleep]);
  // Steam's 12 or 24 hours, for the sky's own clock: read when it comes
  const h12 = useMemo(() => { let d: Document | undefined; try { d = root.current?.ownerDocument ?? findSP()?.document; } catch { d = undefined; } return twelveHours(d, bar); }, [asleep]);
  // Under the sky's opaque veil nothing of the home moves (the sky's focus re-armed the drift for 60 s)
  const still = motion.stillOf({ idle, seen, resting, asleep });
  // The sky's games: « Récents » completed with the library's games that have time played (read when the sky comes)
  // (none: « Récents » as they are, and the rest shows the time with the latest game, its clean fallback)
  const skyPool = useMemo(() => { if (!asleep) return pool; const g = idleSky.skyGames(pool, steam.library(), excluded, skyTimes); return g.length ? g : pool; }, [asleep]);
  const woke = () => {
    const was = wakeSky();
    // the focus back on the button it was on, once the sky is gone (the press that woke is not taken by the home)
    setTimeout(() => {
      const el = root.current;
      const to = (was && was.isConnected && el?.contains(was) ? was : null)
        || el?.querySelector<HTMLElement>('.nh-focus, .nh-app-focus, .nh-round-focus, .nh-now-focus, .nh-shelf-focus, .nh-tab-focus, .nh-low .cx-focus-art') || first.current;
      if (to && shownIn(el)) { steamFocus(to); if (to.ownerDocument.activeElement !== to) to.focus({ preventScroll: true }); }
    }, idleSky.SWALLOW_MS - idleSky.WAKE_MS);
  };
  useLayoutEffect(() => {
    const el = info.current;
    if (!el || less) return;
    try { el.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 150, easing: 'ease-out' }); } catch { /* shown as it is */ }
  }, [app?.appid]);
  const clip = useTrailer(app, trailer.allowed({ on: p.trailer && !asleep && (two ? zone === 'top' : !storeOn), less, seen, idle }), moved);
  // « What's new », read only while the home is shown and no game runs; its unread items light the tab's dot
  useNewsFeed(!idle && p.news, newsApps, p.feeds);
  const newsState = useNews();
  const unread = p.news ? news.unread(newsState.items, newsState.read) : 0;
  const openTab = (t: Tab) => { if (t === 'news') openNews(less); else openDay(days, less); };
  // The rows under the strip take the room of the apps (the apps go lower), whole above Steam's legend whatever row
  // has the focus (layout.ts); the app labels are inside their cards, so the dock only lifts when a collection is shown.
  // the rows under the strip (one page): a whole number of tiles between the margins (layout.ts wholeRowTile)
  const rowSz = { ...sz, shelfW: wholeRowTile(w - 2 * side, sz.shelfW, sz.gap) };
  const shelfRail = coverRail(w, side, shelf.length, sf, rowSz.shelfW, rowSz.shelfW, sz.gap);
  const [df, setDf] = useState(() => (/^c-\d/.test(start) ? Number(start.slice(2)) : 0));
  // in two pages the stores are asked once the home has been at rest for a moment, or as soon as the row is wanted
  const [rested, setRested] = useState(false);
  useEffect(() => { if (!two || idle || resting) return undefined; const id = setTimeout(() => setRested(true), 1500); return () => clearTimeout(id); }, [two, idle, resting, i]);
  useEffect(() => { setRowLive(!idle && (!two || lower || rested)); }, [idle, two, lower, rested]);
  const rowFacts = useRowFacts(discoverList, two && lower && !idle);
  const discoverRail = coverRail(w, side, discoverList.length + 1, df, rowSz.shelfW, rowSz.shelfW, sz.gap);
  // the store's mode: the game of « Découvrir » in focus (« Tout afficher » keeps the last one), its picture after 150 ms
  const storeTile = (two ? zone !== 'top' : storeOn) && discoverOn && discoverList.length ? discoverList[Math.min(df, discoverList.length - 1)] : undefined;
  const storeNotes = useMemo(() => rowNames(discoverList), [discoverList]);
  const [storeBg, setStoreBg] = useState<Merged | undefined>(undefined);
  useEffect(() => {
    if (!storeTile) { setStoreBg(undefined); return undefined; }
    if (storeBg?.key === storeTile.key) return undefined;
    const id = setTimeout(() => setStoreBg(storeTile), 150);
    return () => clearTimeout(id);
  }, [storeTile?.key]);
  // the covers of the row's first page, asked once per list while the home rests: at ▼ they are there
  useEffect(() => {
    if (!two || !discoverOn || lower || !rested || idle || !discoverList.length) return;
    const key = discoverList.map((t) => t.key).join('\n');
    if (key === coversAsked) return;
    coversAsked = key;
    for (const t of discoverList.slice(0, columns)) { const u = picturesOf(t)[0]; if (u) try { const im = new Image(); im.decoding = 'async'; im.src = u; } catch { /* asked by the row */ } }
  }, [two, lower, rested, idle, discoverList]);
  const give = (to: HTMLElement | null | undefined) => { if (!to) return false; steamFocus(to); if (to.ownerDocument.activeElement !== to) to.focus({ preventScroll: true }); return true; };
  const toGames = () => give(games[i] ? root.current?.querySelector<HTMLElement>(`[data-nh-game="${games[i].appid >>> 0}"]`) : null);
  // ▼ from the games: the page under them, on the row's tile left last (else what stands under it), in the very frame it is drawn
  const [want, setWant] = useState(two && start.startsWith('c') ? 1 : 0);
  const toRow = () => { opening.current = false; setLower(true); setWant((n) => n + 1); };
  const rowAt = discoverOn ? df : sf, meanwhile = useRef('');
  const toldRow = (to: HTMLElement) => {
    if (to.hasAttribute('data-nh-low-all')) { setDf(discoverList.length); setStoreOn(true); markAt('c-' + discoverList.length); return; }
    const n = to.dataset.nhLow === undefined ? NaN : Number(to.dataset.nhLow);
    if (Number.isNaN(n)) return;
    if (discoverOn) { setDf(n); setStoreOn(true); markAt('c-' + n); } else if (shelf[n]) { setSf(n); setPick(shelf[n]); markAt('c' + shelf[n].appid); }
  };
  const intoRow = () => {
    const el = root.current;
    const to = el?.querySelector<HTMLElement>(`[data-nh-low="${rowAt}"]`) || el?.querySelector<HTMLElement>('[data-nh-low], [data-nh-low-all]') || el?.querySelector<HTMLElement>('.nh-tab, .nh-app');
    if (to && !to.classList.contains('gpfocus')) give(to);
    // Steam tells a control of its focus once it listens: a tile drawn in this very frame is not told, and the page would not slide
    if (to) toldRow(to);
    // the row still empty: what stands under it holds the focus meanwhile
    meanwhile.current = to && !to.matches('[data-nh-low], [data-nh-low-all]') ? last : '';
  };
  // …and the row's first game takes it as soon as the stores answer, unless the player went on
  useLayoutEffect(() => { if (two && lower && discoverList.length && meanwhile.current && meanwhile.current === last) intoRow(); }, [!discoverList.length]);
  useLayoutEffect(() => {
    if (!want) return undefined;
    intoRow();
    const ids = [30, 120, 300].map((ms) => setTimeout(() => { if (!root.current?.querySelector('.nh-low .gpfocus')) intoRow(); }, ms));
    return () => ids.forEach(clearTimeout);
  }, [want]);
  const DOWN = Number(GamepadButton.DIR_DOWN), UP = Number(GamepadButton.DIR_UP), isDir = (e: any, b: number) => Number(e?.detail?.button) === b;
  const doors = useMemo<Doors>(() => ({ sheet: openFromRow, go: doFromRow, options: (at, t) => (t ? rowMenu(t, at, () => afterHide.current()) : homeMenu(at)), menu: (t) => (t ? tr('Options du jeu', 'Game options') : tr('Menu', 'Menu')) }), []);
  // a game hidden from the row: the one that took its place has the focus
  const afterHide = useRef(() => undefined as void);
  afterHide.current = () => [60, 200, 400].forEach((ms) => setTimeout(() => { if (root.current && !root.current.querySelector('.nh-low .gpfocus')) intoRow(); }, ms));
  const lowLook = useMemo<StageLook | null>(() => {
    if (storeTile) return lookOf(storeTile);
    const a = two && zone !== 'top' && !discoverOn ? pick || shelf[Math.min(sf, shelf.length - 1)] : null;
    if (!a) return null;
    const gone = absent.has(a.appid) && run !== a.appid, at = playTimes.lastPlayed(a) * 1000;
    return { key: 'g' + a.appid, title: titleOf(a.display_name, a.app_type === steam.SHORTCUT).title, wides: [], covers: [], logos: steam.logo(a), lines: () => ({ title: titleOf(a.display_name, a.app_type === steam.SHORTCUT).title,
      facts: [[gameinfo.playtime(gameinfo.minutesFrom(gameinfo.info(a, !idle), a), french), at ? tr(`Joué ${ago(at)}`, `Played ${ago(at)}`) : tr('Jamais lancé', 'Never played')].filter(Boolean)],
      deal: { verb: gone ? '' : run === a.appid ? tr('Reprendre', 'Resume') : tr('Jouer', 'Play'), offers: [gone ? { source: 'library', place: tr('Bibliothèque', 'Library'), figure: tr('Non installé', 'Not installed') } : { source: 'library', place: tr('Sur la console', 'On this console'), figure: tr('Installé', 'Installed'), check: true as const }] } }) };
  }, [storeTile, zone === 'top', pick, sf, absent, run]);
  // a collection's games as the row's cards: the same tile as the store's, the game's state under its cover
  const cards: GameCard[] = !two || discoverOn || !lower ? [] : shelf.map((a) => {
    const on = run === a.appid, gone = !on && absent.has(a.appid), going = installing.get(a.appid), b = buttons(a, on, gone, p.aPlays), played1 = gameinfo.playtime(gameinfo.minutesOf(a), french), at = playTimes.lastPlayed(a) * 1000;
    return { key: String(a.appid), name: titleOf(a.display_name, a.app_type === steam.SHORTCUT).title, press: { ...b, onActivate: () => { rowBack.key = 'c' + a.appid; rowBack.at = Date.now(); b.onActivate?.(undefined as any); } },
      line: on ? { text: tr('En cours', 'Running'), tone: 'accent' } : going ? { text: installs.short(going, french), tone: 'accent' } : gone ? { text: tr('Non installé', 'Not installed'), tone: 'dim' } : { text: played1 || (at ? tr(`Joué ${ago(at)}`, `Played ${ago(at)}`) : tr('Jamais lancé', 'Never played')), tone: 'dim' },
      cover: <Pic srcs={[...steam.portrait(a), ...artOf(a).cover]} style={{ width: '100%', height: '100%', objectFit: 'cover' }} fallback={<Drawn app={a} k={k} tag={tagOf(a)} band={[...steam.landscape(a), ...steam.hero(a)]} screens={artOf(a).band} />} /> };
  });
  // the row's tiles measure their lines in this page's own text size, never in the one another page left
  if (two && lower) homeMeasure(root.current, w, h, look.t);
  const rowTitle = discoverOn ? tr('Découvrir', 'Discover') : shelfName || tr('Collection', 'Collection');
  // the same object while the row stays the same: Steam draws its bar of buttons again at each new one
  const inApps = zone === 'apps', under = two && zone !== 'top';
  const legendKeys = useMemo(() => cxLegend(inApps ? { lb: tr('Jeux', 'Games') } : { ...(under ? { lb: tr('Jeux', 'Games') } : {}), rb: tr('Raccourcis', 'Shortcuts') }), [inApps, under]);
  // RB: the shortcuts (the one used last, else the first); LB there: back to the game left. Nothing else on the home takes them.
  const bumpers = (e: any) => {
    const b = Number(e?.detail?.button), right = b === Number(GamepadButton.BUMPER_RIGHT);
    if (!right && b !== Number(GamepadButton.BUMPER_LEFT)) return;
    if (!right && !(two ? zone !== 'top' : zone === 'apps')) return;
    try { e.preventDefault?.(); e.stopPropagation?.(); } catch { /* a plain event */ }
    opening.current = false;
    if (right && zone === 'apps') return;
    if (right && two) setLower(true);
    const el = root.current;
    const to = right ? el?.querySelectorAll<HTMLElement>('.nh-app')[Math.max(0, apps.findIndex((d) => 'a:' + d.key === dockLast.current))]
      : games[i] ? el?.querySelector<HTMLElement>(`[data-nh-game="${games[i].appid >>> 0}"]`) : null;
    if (!to) return;
    steamFocus(to);
    if (to.ownerDocument.activeElement !== to) to.focus({ preventScroll: true });
  };
  const upToGames = (e: any) => { if (!isDir(e, UP)) return false; toGames(); return true; };
  const lift = two ? (zone === 'top' ? 0 : h) : fit.lift[zone];
  const away = lift > sz.top;

  return (
    <div ref={root} className={motion.rootClass(still, less)} style={{ position: 'fixed', inset: 0, background: INK, overflow: 'hidden', zIndex: 5, ...lookVars,
      ['--nh-ic' as any]: Math.round(sz.appIcon * 0.9) + 'px', ['--nh-side' as any]: side + 'px',
      ['--nh-rail-fade' as any]: Math.max(14, side - 16) + 'px', ['--nh-date-gap' as any]: sz.dateGap + 'px' }}
      onScroll={unscroll}>
      <style>{CSS + (bar ? `.${bar}{display:none !important;}` : '')}</style>
      {/* What comes and goes at each step (the backdrop's layers, the trailer) and at the wake
          (the sky) lives in a box of its own that never leaves the root — an element added to or taken from the root's own
          children made Steam restyle every sibling (the whole home, ~300 elements; 36 to 44 ms each time with the theme's
          rules, which Steam checks on every element): 3 frames over 33 ms per step of « Derniers jeux joués » */}
      <div className="nh-bgs" style={{ position: 'absolute', inset: 0, ['--amb' as any]: amb }}>
        {bg && <Backdrops app={bg} tagOf={tagOf} romOf={romOf} artOf={artOf} drift={motion.driftClass(p.motion, less)} poster={poster} onArt={toAc} onGlow={glowAc} />}
        {clip && app && <div key={'t' + app.appid} style={{ position: 'absolute', top: 0, right: 0, width: '77%', height: '80%', overflow: 'hidden', ...MASK }}><Trailer key={clip} url={clip} /></div>}
        {storeBg && storeTile && <StoreBackdrop key={storeBg.key} d={storeBg} low={two} shots={two ? lookOf(storeBg).shots : undefined} poster={low ? { top: 56, height: Math.max(0, h - low.rowTop - 80) } : poster} />}
      </div>
      {/* The tint of the game's color, on its own layer (`--amb`, not inherited by the rest). Not animated: a
          transition of it (@property) repainted the whole screen at each frame for 0.4 s, +15 % of CPU while moving; the art's cross-fade already softens the change. */}
      <div className="nh-tint" style={{ position: 'absolute', inset: 0, ['--amb' as any]: amb,
        background: `${under ? '' : 'linear-gradient(90deg, color-mix(in srgb, var(--amb) 14%, transparent) 0%, transparent 55%), '}linear-gradient(180deg, transparent 42%, ${cxMix(cx.ink, 90)} 80%, ${INK} 100%)` }} />

      {/* Everything over the art slides up together when the focus goes below the strip */}
      <div className="nh-lift" style={{ position: 'absolute', inset: 0, transform: lift ? `translateY(-${lift}px)` : 'none', ...(two ? { transition: `transform ${cxDur('slow')} ${cx.ease}` } : {}) }}>
      {/* The time is the left edge of the system bar. The game heading stays just above its cards. */}
      <div style={{ position: 'absolute', left: side, right: side, top: sz.top, bottom: sz.infoBottom, display: 'flex', flexDirection: 'column',
        textShadow: `0 2px 18px ${SHADE(45)}`, pointerEvents: 'none' }}>
        <StatusClock ticking={shown && !skyDown} root={root} bar={bar} size={sz.clock} track={sz.clockTrack} dateSize={sz.date} dated={w / look.t >= 1120}
          temp={sky ? wx.degrees(sky.temp) : ''} away={away} />
        {storeTile && !two && <div className="nh-info nh-store-info" data-nh-store-info={storeTile.key} style={{ marginTop: 'auto', paddingTop: 16, maxWidth: 'min(780px, 62vw)' }}>
          <GameTitle key={'s' + storeTile.key} name={nameTypo(rowName(storeTile, storeNotes.get(storeTile.key)), french)} logos={storeTile.steam ? [steamLogo(storeTile.steam)] : []} sz={sz} />
          <div className="nh-facts" style={{ marginTop: sz.factsGap, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', fontSize: sz.facts }}>
            {storeFacts(storeTile).map((f, n) => <Chip key={f} tone={n ? 'plain' : 'ac'}>{f}</Chip>)}
          </div>
        </div>}
        {app && (two || !storeTile) && <div ref={info} className="nh-info" style={{ marginTop: 'auto', paddingTop: 16, maxWidth: 'min(780px, 62vw)' }}>
          <GameTitle key={logos.join('\n')} name={titleOf(romDeck.gameTitle(app.display_name, platform), app.app_type === steam.SHORTCUT).title} logos={logos} sz={sz} />
          <div className="nh-facts" style={{ marginTop: sz.factsGap, display: 'flex', flexDirection: 'column', gap: Math.round(sz.facts * 0.7), fontSize: sz.facts }}>
            {/* One state at most, then two facts at most (heroFacts.ts); the achievements keep their gauge */}
            {(heroState || heroList.length > 0) && <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              {heroState && <Chip tone={heroState.key === 'warning' ? 'warn' : 'ac'} icon={STATE_ICONS[heroState.key]}>{heroState.text}</Chip>}
              {heroList.map((f) => <Chip key={f.key} tone={f.tone} icon={FACT_ICONS[f.key]}>{f.text}</Chip>)}
            </div>}
            {session && <div className="nh-session" style={{ color: cxMix(FG, 86), fontWeight: 500, lineHeight: 1.25 }}>{sessionReturn.words(session, french)}</div>}
            {bits.achievements && <Trophies {...bits.achievements} size={sz.facts} />}
          </div>
        </div>}
      </div>

      {/* B does nothing on the home: no « Back » in Steam's bottom bar. Y stops what MediaDeck plays, from anywhere. */}
      {/* ≡ anywhere but on a game (which has its own menu): the home's menu, Découvrir first */}
      <Focusable flow-children="column" onCancelActionDescription="" style={{ position: 'absolute', inset: 0 }}
        onMenuButton={(e: any) => homeMenu(e?.currentTarget)} onMenuActionDescription={tr('Menu', 'Menu')}
        onOptionsButton={playing ? stopPlaying : undefined} onOptionsActionDescription={playing ? tr('Arrêter la lecture', 'Stop playback') : undefined}
        onButtonDown={bumpers} {...legendKeys}>
        <Focusable flow-children="row" navEntryPreferPosition={NavEntryPositionPreferences.FIRST} onGamepadDirection={(e: any) => holdsTop(e?.detail?.button)} style={{ position: 'absolute', top: sz.roundTop, right: side, display: 'flex', gap: 14, alignItems: 'center', opacity: away ? 0 : 1 }} className="nh-top nh-system">
          {call && <CallPill c={call} sz={sz} start={callStart} fref={ref('v')} />}
          {!call && mcall && mcall.state !== 'ended' && <MatrixPill c={mcall} sz={sz} start={callStart} fref={ref('v')} />}
          {!call && !(mcall && mcall.state !== 'ended') && dcall.call && <DiscordPill c={dcall} sz={sz} start={callStart} fref={ref('v')} />}
          {invites.count > 0 && <InvitePill n={invites.count} sz={sz} start={pillStart} fref={ref('i')} />}
          {playing && <NowPlaying p={playing} sz={sz} start={nowStart} fref={ref('n')} />}
          {/* an invitation waiting takes the place of « Reprendre » (the row keeps its width) */}
          {!playing && !invites.count && recentWatch && <ResumePill r={recentWatch} sz={sz} start={nowStart} fref={ref('n')} />}
          {system.map((d) => <Round key={d.key} d={d} start={start === 'r:' + d.key} fref={ref('r:' + d.key)} dot={d.key === 'dl' && busy} spin={d.key === 'dl' && busy && gd} pct={d.key === 'dl' ? pct : undefined}
            count={d.key === 'chat' ? inGame : undefined} label={d.key === 'chat' && inGame ? friendsInGame(inGame) : undefined} />)}
        </Focusable>
        {/* the strip slides so that the tile in focus always stays whole on screen; in two pages it stands alone, by whole tiles */}
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: rest ? rest.foot - 14 : fit.foot }}>
          {games.length > 0 && <div className={two ? undefined : 'nh-rail'} data-more-left={recentRail.moreLeft || undefined} data-more-right={recentRail.moreRight || undefined}
            style={{ overflow: 'hidden', padding: lead ? `${14 + sz.cap}px 0 14px` : '14px 0', ...(two ? { marginInline: side - 14, paddingInline: 14, ['--nh-side' as any]: '0px' } : {}) }}>
            <Focusable flow-children="row" onGamepadDirection={two ? (e: any) => { if (!isDir(e, DOWN)) return false; toRow(); return true; } : undefined} style={{ display: 'flex', gap: sz.gap, paddingInline: two ? 0 : side, alignItems: 'flex-end', position: 'relative',
              transform: `translateX(-${recentRail.offset}px)`, transition: 'transform .28s cubic-bezier(.2,.8,.2,1)' }}>
              {lead > 0 && <ResumeTitle width={resume.span(lead, i - readyN, sz.tileW, sz.openW, sz.gap)} sz={sz} left={readyToPlay.before(readyN, i, sz.tileW, sz.openW, sz.gap)} />}
              {games.map((a, n) => <Tile key={a.appid} app={a} n={n} before={!two && lead > 0 && n === readyN + lead ? sz.gap : 0} open={n === i} near={Math.abs(n - i) <= 1} start={start === 'g' + a.appid} fref={ref('g' + a.appid)} running={run === a.appid} absent={absent.has(a.appid)} warning={gameDeckWarning(gameDeckLibrary.get(a.appid >>> 0))} done={done.has(a.appid)} install={installing.get(a.appid)} ready={n < readyN} aPlays={p.aPlays} sz={sz} k={k}
                onPick={pickTile} tag={tagOf(a)} art={artOf(a)} />)}
            </Focusable>
          </div>}
          {!two && <>
          {shelf.length > 0 && <ShelfRow name={shelfName || tr('Collection', 'Collection')} list={whole ? shelf : NOTHING} rail={shelfRail} start={start} fref={ref} run={run} absent={absent} library={gameDeckLibrary} aPlays={p.aPlays} tagOf={tagOf} artOf={artOf}
            sz={rowSz} onPick={(n, a) => { setSf(n); setPick(a); setStoreOn(false); }} />}
          {discoverOn && <DiscoverRow tiles={whole} list={discoverList} rail={discoverRail} at={df} named={!storeTile} sz={rowSz}
            onPick={(n) => { setDf(n); if (n < discoverList.length) setStoreOn(true); }} />}
          {tabs.length > 0 && <TabBand tabs={tabs} unread={unread} start={start} fref={ref} onOpen={openTab} sz={sz} />}
          {/* the air kept above Steam's legend for the rows (layout.ts LEGEND_AIR): the dock waits under the legend, never peeking */}
          {fit.air > 0 && <div aria-hidden="true" style={{ height: fit.air }} />}
          <Focusable flow-children="row" className="nh-dock" style={{ display: 'flex', gap: dockGap(dockLevel, sz.appGap), marginInline: side - 4,
            padding: `${sz.appTop}px 4px 6px`, height: fit.appsBlock, boxSizing: 'border-box', overflowX: 'auto', overflowY: 'hidden' }}>
            {whole && apps.map((d) => <AppTile key={d.key} d={d} sz={sz} level={dockLevel} start={start === 'a:' + d.key} fref={ref('a:' + d.key)} />)}
          </Focusable>
          </>}
        </div>
        {rest && <Hint words={rowTitle} side={side} bottom={legend + 8} onPress={toRow} />}
        {low && <Focusable className="nh-low" flow-children="column" onCancelButton={() => { toGames(); }} onCancelActionDescription={tr('Retour aux jeux', 'Back to the games')} style={{ position: 'absolute', left: 0, right: 0, top: '100%', height: '100%' }}>
          <LowerWords look={lowLook} s={st} side={side} narrow={w < 1400} big={look.t >= 1.25} bottom={low.info} room={low.room} version={rowFacts}
            onX={() => { if (storeTile) doFromRow(storeTile); else if (pick) void steam.start(pick); }} />
          {lower && <div style={{ position: 'absolute', left: 0, right: 0, bottom: low.row }}>
            {discoverOn ? <StoreRow title={rowTitle} list={discoverList} at={df} w={low.tileW} s={st} side={side} shown={columns} doors={doors} version={rowFacts} onAll={() => openDiscover()}
              onY={playing ? stopPlaying : undefined} yWords={playing ? tr('Arrêter la lecture', 'Stop playback') : undefined} onDirection={upToGames} onPick={(n) => { setDf(n); setStoreOn(true); markAt('c-' + n); }} />
              : <GamesRow title={rowTitle} list={cards} count={cards.length} at={sf} w={low.tileW} s={st} side={side} shown={columns} onDirection={upToGames} onPick={(n) => { setSf(n); setPick(shelf[n]); setStoreOn(false); markAt('c' + shelf[n].appid); }} />}
          </div>}
          {tabs.length > 0 && <div style={{ position: 'absolute', left: 0, right: 0, bottom: low.tabs - sz.tabPad }} ><TabBand tabs={tabs} unread={unread} start={start} fref={ref} onOpen={openTab} sz={sz} onUp={toRow} /></div>}
          <PlaceLine side={side} bottom={tabs.length ? low.tabs : low.tabs - 4} height={tabs.length ? sz.tabH : 22} />
          <Focusable flow-children="row" className="nh-dock" onGamepadDirection={(e: any) => { if (tabs.length || !isDir(e, UP)) return false; toRow(); return true; }} style={{ position: 'absolute', left: 0, right: 0, bottom: low.dock - 8, display: 'flex', gap: dockGap(dockLevel, sz.appGap), marginInline: side - 6,
            padding: '8px 6px', boxSizing: 'border-box', overflowX: 'auto', overflowY: 'hidden' }}>
            {whole && apps.map((d) => <AppTile key={d.key} d={d} sz={sz} level={dockLevel} start={start === 'a:' + d.key} fref={ref('a:' + d.key)} />)}
          </Focusable>
        </Focusable>}
      </Focusable>
      </div>
      {/* The sky's own box, always there (see .nh-bgs): its coming and going restyles only itself */}
      <div className="nh-sky-slot" style={{ display: 'contents' }}>{asleep && <IdleSky games={skyPool} h12={h12} k={k} less={less} onWake={woke} />}</div>
    </div>
  );
}
