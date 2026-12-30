// The heights of the home, and where its rows stand from the top of the screen to the bottom.
// The texts have floors of their own (16 px CSS and more), whatever the scale: Steam shows 844 lines on a 1080p TV.
// Everything is drawn for 1080 lines and scaled down with the height of the screen (1280 × 800 of a Steam Deck, 720p of a
// TV), never up. Under the strip of games come the row of a collection and the band of tabs: they must stay whole
// above the legend of Steam's buttons at the bottom of the screen (« Open », « Options »…), whose height Steam gives in
// `--gamepadui-current-footer-height`; 56 px when it does not say. When the rows do not fit between the strip and the
// legend, the capsules of the collection get a little lower first (a quarter at most), then the strip, the game's logo and
// facts rise by what is still missing, the logo a little lower if the column would be too short. Nothing is hidden for it.
// When a collection takes the dock's space, focusing an app slides the dock above the legend.
// Nothing here imports Steam or Decky: this file also runs as it is under Node.
export const LEGEND = 56;
/** The fallback card of a row's capsule (cardFit.ts): its text 16 px at least (charter), line height 1.12, 4 px above
 *  and below, 8 px at the sides; the row is never lower than its console's line and two lines of title need. */
export const CARD_LINE = 1.12;
export const CARD_PAD_BLOCK = 4;
export const CARD_PAD_INLINE = 8;
export const cardLine = (font: number) => Math.ceil(font * CARD_LINE);
export const cardNeed = (font: number) => 2 * CARD_PAD_BLOCK + 3 * cardLine(font);
/** The room between a row's caption (« Découvrir · Super Mario Bros. 3 · Nintendo Entertainment System ») and its
 *  capsules. The focused capsule rises 2 px and draws its ring 5 px outside (the charter's ring on a picture, the theme's
 *  --cx-ring-art the same): 7 px over its top. With the caption's box touching the capsules, the ring touched its words, with
 *  and without the theme. The ring's reach and 5 px of air, whatever the size of the text. */
export const SHELF_RING_LIFT = 2;
export const SHELF_RING = 5;
export const SHELF_RING_ROOM = SHELF_RING_LIFT + SHELF_RING + 5;
/** The capsules of the row under the strip at 1080 lines (92 px at 844), and their width for one of height (a hero's 2.14:1,
 *  never stretched: DiscoverArt). */
export const ROW_H = 118;
export const ROW_RATIO = 2.14;
/** Air between the band of tabs and Steam's legend: « Nouveautés » stood on the legend's very edge, its foot under the
 *  legend's shade (24/12/2026). */
export const LEGEND_AIR = 12;

/** How far the dock scrolls so that a tile shows. `centre`: the tile in the middle of the dock — after
 *  « Taille du texte » changed with the focus on the dock (1.3), the tiles widen and the focused one went off the screen
 *  until the next move; otherwise (a move) only what is needed to show it, 4 px from the edge. 0 when it already shows
 *  (a move) or sits in the middle (centre). Boxes as getBoundingClientRect gives them. */
export function dockScroll(tile: { left: number; right: number }, dock: { left: number; right: number }, centre = false): number {
  if (centre) return Math.round((tile.left + tile.right) / 2 - (dock.left + dock.right) / 2);
  if (tile.left < dock.left + 4) return tile.left - dock.left - 4;
  if (tile.right > dock.right - 4) return tile.right - dock.right + 4;
  return 0;
}
// Space between the labelled app surface and the footer.
const DOCK_CLEARANCE = 8;

export type Size = ReturnType<typeof sizes>;
export type Zone = 'top' | 'shelf' | 'tabs' | 'apps';
export type Span = { top: number; bottom: number };

export const scaleOf = (h?: number) => Math.round(Math.min(1, Math.max(0.6, (h || 1080) / 1080)) * 1000) / 1000;
/** The page's margin, tighter with the density as every page's (cxSpace('page')), never under 28 px (a TV's edge). */
export const safeSide = (width: number, d = 1) => Math.max(28, airOf(Math.min(80, Math.max(28, Math.round(width * 0.051))), d));

/** Leave the focus inside the TV margins. Fade only the edges with more covers to show.
 *  `lead` covers lead the strip (« Recently played ») and the gap after them is `extra` px wider (the end of the
 *  group, instead of a line under its title): every cover after them stands that much further right. */
export function coverRail(width: number, side: number, count: number, focus: number, tile: number, selected: number, gap: number, lead = 0, extra = 0) {
  const after = (n: number) => (lead > 0 && n >= lead ? extra : 0);
  const edge = focus * (tile + gap) + selected + after(focus);
  const end = count > 0 ? (count - 1) * (tile + gap) + selected + after(count - 1) : 0;
  const available = width - 2 * side;
  const offset = Math.max(0, edge - available);
  return { offset, moreLeft: offset > side, moreRight: end - offset > available + side };
}

/** The width of a row's landscape tile that puts a whole number of them between the screen's margins (`room`, the width
 *  less both margins): at least `tile`, never narrower. With « Toujours visible » the row « Découvrir » cut its last
 *  tile at the screen's edge (28/12/2026); the next one now waits in the faded margin, and as the rail slides by a
 *  whole tile, the tiles inside the margins stay whole. */
export function wholeRowTile(room: number, tile: number, gap: number): number {
  if (!(room > 0) || !(tile > 0)) return tile;
  const n = Math.max(1, Math.floor((room + gap) / (tile + gap)));
  return Math.max(tile, Math.floor((room - (n - 1) * gap) / n));
}

/** The smallest text of a full-screen page: the charter's `meta` (ui/charter.ts CX_FONT.meta, 16 px), read at 3 m from a TV.
 *  FontOf and the band of tabs stopped at 14 px. */
export const TEXT_MIN = 16;   // = CX_FONT.meta (no import, so that Node runs this file as it is)
/** « Taille du texte » of the console (--cx-text-scale: 1, 1.15 or 1.3), written by ConsoleDeck › Apparence on
 *  the root of every Steam window; 1 without it (no ConsoleDeck, no theme). Never under 1, never over 1.5.
 *  NovaHome's texts follow it, as every page drawn by cxFont does. */
export function textScaleOf(value: unknown): number {
  const v = parseFloat(String(value ?? '').trim());
  return Number.isFinite(v) ? Math.min(1.5, Math.max(1, Math.round(v * 100) / 100)) : 1;
}
let scale = 1;
/** The scale read last (friendsPage.tsx reads it from Steam's window and sets it here). */
export const textScale = () => scale;
export function setTextScale(value: unknown): boolean {
  const next = textScaleOf(value);
  if (next === scale) return false;
  scale = next;
  return true;
}
/** A text size drawn `px` at 1080p, scaled down with the screen like the rest, never under `floor` (TEXT_MIN), then times
 *  « Taille du texte » (`t`, the console's scale by default): the floor grows with it, as cxFont's does.
 *  The small texts of the Friends page, the call badge and the profile sheet were 14 px at every height. */
export const fontOf = (px: number, k: number, floor = TEXT_MIN, t = scale) =>
  Math.round(textScaleOf(t) * Math.max(floor, px * (Number.isFinite(k) && k > 0 ? k : 1)));

/** « Densité » as a number: 1, or 0.85 when compact (never outside those bounds). */
export const densityOf = (v: unknown): number => { const n = parseFloat(String(v ?? '').trim()); return Number.isFinite(n) ? Math.min(1, Math.max(0.85, n)) : 1; };
/** A space of `px` in the density `d` (rounded down once tighter: a pixel less is a pixel of picture more). */
const airOf = (px: number, d: number) => (densityOf(d) < 1 ? Math.floor(px * densityOf(d)) : Math.round(px));
// Every size that follows the height of the screen, from the 1080p ones (k = 1).
// `t` is « Taille du texte » (1 by default): the texts grow by it, and the rows that hold them with them.
// `d` is « Densité » (1 « Aérée », 0.85 « Compacte », the kit's --cx-density): the air between the covers, the rows and the
// apps, never the size of a picture, of a text nor the room a focus ring needs. `covers`: how much larger the strip's covers
// are (« Taille des jaquettes », homeLayout).
export function sizes(k: number, h: number, t = 1, d = 1, covers = 1) {
  const r = (n: number) => Math.round(n * k);
  const air = (n: number) => airOf(n * k, d);
  const f = (floor: number, n: number) => fontOf(n, k, floor, t);
  const tileH = r(200 * covers), app = Math.max(56, r(76));
  const capFont = f(18, 22), tabFont = f(TEXT_MIN, 16), facts = f(17, 22);
  return {
    tileH, tileW: r(134 * covers), openW: Math.round(tileH * 460 / 215), gap: air(16), radius: Math.max(12, r(16)),
    app, appRadius: Math.max(16, r(22)), appIcon: Math.max(24, r(30)), appTop: r(24), appRoom: r(44), appGap: air(18),
    // The pill of « Now playing » / « Resume » widens with « Taille du texte », as its words do (at 1.3 the
    // time left of « Resume » was cut), and grows taller when its two lines need it
    top: r(52), bottom: r(34), roundTop: r(60), nowW: Math.round(Math.max(280, r(440)) * textScaleOf(t)),
    nowH: Math.max(52, Math.ceil((fontOf(16, 1, TEXT_MIN, t) + fontOf(18, 1, TEXT_MIN, t)) * 1.2) + 6),
    // The room over the strip for the title of « Resume »
    cap: Math.max(26, r(32), Math.ceil(capFont * 1.3)), capFont,
    // The row of a collection or of « Découvrir » (landscape capsules) and the band of tabs, under the strip: 196 × 92 on
    // Steam's 844 lines (DECOUVRIR-DESIGN § 2.10, « à taille de rangée »: 0.109 of the height, 2.14 times as wide), no
    // longer the 132 × 62 of a thumbnail (24/12/2026)
    shelfH: Math.max(52, Math.round(ROW_H * k)), shelfW: Math.max(112, Math.round(ROW_H * k * ROW_RATIO)), cardFont: fontOf(16, 1, TEXT_MIN, t), shelfCap: Math.max(22, r(28), Math.ceil(capFont * 1.2)), shelfRing: SHELF_RING_ROOM, shelfPad: Math.max(6, air(10)),
    tabH: Math.max(32, r(40), Math.round(tabFont * 1.9)), tabFont, tabPad: Math.max(2, air(4)), tabGap: air(4),
    clock: Math.max(30, r(43)), clockTrack: -Math.max(1, r(2)), dateGap: Math.max(10, air(16)), date: f(16, 20),
    // the bottom of the game's logo and facts: just above the strip, as at 1080p (TILE_H + 262)
    infoBottom: tileH + r(262), logoH: Math.min(116, Math.round(h * 0.14)), name: f(30, 46), facts, factsGap: air(16),
  };
}

/** The room kept for Steam's legend: its height as Steam gives it ('40px'), with 8 px of air; 56 px when it says nothing
 *  usable (no value, 0, or more than a quarter of the screen). */
export function legendOf(value: unknown, h: number): number {
  const v = parseFloat(String(value ?? '').trim());
  return Number.isFinite(v) && v >= 16 && v <= h / 4 ? Math.round(v) + 8 : LEGEND;
}

/** How tall the status bar and the game heading and facts are with a title up to `logoH` high: the facts on one line of
 *  chips, the achievements' gauge and the line of genre, size and Steam Deck (home.tsx draws them). */
export function infoNeed(sz: Size, logoH = sz.logoH): number {
  const chip = Math.ceil(sz.facts * 1.84) + 2, gap = Math.round(sz.facts * 0.7);
  const gauge = Math.max(Math.round(sz.facts * 1.9), Math.ceil(sz.facts * 1.2) + 12);
  return Math.max(sz.clock, Math.ceil(sz.date * 1.2)) + 16 + logoH + sz.factsGap + chip + gap + gauge + gap + chip;
}

/** The sizes fitted to the screen and to the rows shown, the rise of the strip, the bottom of the rows (`foot`, CSS `bottom`
 *  of their block) and how far everything slides up for each row in focus. */
export function layout(base: Size, h: number, o: { shelf: boolean; tabs?: boolean; legend?: number }) {
  const legend = o.legend ?? LEGEND;
  // the rows that take the dock's room (a row under the strip, then the tabs) stand LEGEND_AIR above the legend; with the dock
  // shown, the dock is the last row (its own clearance)
  const air = o.shelf ? LEGEND_AIR : 0;
  const floorAt = legend + air;
  const tabBlock = o.tabs === false ? 0 : base.tabH + 2 * base.tabPad;
  const appsBlock = base.appTop + base.app + base.appRoom;
  // the foot of the strip above the bottom edge, as drawn before the rows of they take the room of the apps
  const strip0 = base.bottom + appsBlock;
  let shelfH = base.shelfH, shelfW = base.shelfW;
  if (o.shelf) {
    // the row keeps its size: the strip rises instead (before, it shrank to three quarters first: 132 × 62 on the console)
    const floor = Math.max(44, base.shelfH);
    // Never lower than a fallback card needs (cardFit.ts: its console's line and two lines of title at 16 px times
    // « Taille du texte »): 50 px on the console's 1500 × 844 hid the title under the console's name
    shelfH = Math.max(cardNeed(base.cardFont), Math.min(base.shelfH, Math.max(floor, strip0 - floorAt - tabBlock - base.shelfCap - base.shelfRing - 2 * base.shelfPad)));
    shelfW = Math.round(shelfH * base.shelfW / base.shelfH);
  }
  const shelfBlock = o.shelf ? base.shelfCap + base.shelfRing + shelfH + 2 * base.shelfPad : 0;
  const reach = base.appTop + base.app + DOCK_CLEARANCE;
  // Keep the labelled dock above the footer when there is no collection row.
  const dockPeek = o.shelf ? 0 : reach;
  const rise = Math.max(0, floorAt + tabBlock + Math.max(shelfBlock, dockPeek) - strip0);
  const infoBottom = base.infoBottom + rise;
  // the logo gives up what the column lacks, down to 60 % of its height
  const short = infoNeed(base) - (h - infoBottom - base.top);
  const logoH = Math.max(Math.round(base.logoH * 0.6), base.logoH - Math.max(0, short));
  const sz: Size = { ...base, shelfH, shelfW, infoBottom, logoH };
  // the dock stands below that air (home.tsx draws a gap of `air` above it): at rest it stays wholly under the legend
  const stripFoot = strip0 + rise, tabsFoot = stripFoot - shelfBlock - tabBlock, foot = tabsFoot - air - appsBlock;
  const lift: Record<Zone, number> = { top: 0, shelf: 0, tabs: 0, apps: Math.max(0, legend - (foot + appsBlock - reach)) };
  return { sz, legend, air, rise, foot, extra: shelfBlock + tabBlock, lift, stripFoot, tabsFoot, shelfBlock, tabBlock, appsBlock, reach };
}

/** The home's layout with the player's choices: `large` covers (« Taille des jaquettes : Grande », a fifth larger) give up what the
 *  title and the facts of the game need on a low screen or with large texts, down to the normal size: nothing ever overlaps. */
export const COVERS_LARGE = [1.2, 1.15, 1.1, 1.05, 1] as const;
export function homeLayout(k: number, h: number, c: { t?: number; d?: number; large?: boolean }, o: Parameters<typeof layout>[2]): ReturnType<typeof layout> {
  let last: ReturnType<typeof layout> | null = null;
  for (const covers of c.large ? COVERS_LARGE : [1]) {
    last = layout(sizes(k, h, c.t ?? 1, c.d ?? 1, covers), h, o);
    if (infoNeed(last.sz) <= h - last.sz.infoBottom - last.sz.top) break;
  }
  return last!;
}

/** THE HOME IN TWO PAGES (« Affichage de la rangée : En descendant »). At rest: the game in focus, its games, a quiet mark that says
 *  what ▼ brings; nothing else. The strip shows a whole number of tiles whatever the one in focus: the open one and the others end
 *  exactly on the page's margin (the gap between 12 and 24 px; what is left past it widens the open tile). */
export function restPage(base: Size, w: number, h: number, o: { side: number; legend: number; large?: boolean; t?: number }) {
  const tileH = Math.round(h * 0.237 * (o.large ? 1.15 : 1)), tileW = Math.round((tileH * 2) / 3), room = w - 2 * o.side;
  let openW = Math.round(tileH * ROW_RATIO);
  const n = Math.max(1, Math.floor((room - openW) / (tileW + 12)));
  let gap = (room - openW - n * tileW) / n;
  if (gap > 24) { openW += Math.round((gap - 24) * n); gap = (room - openW - n * tileW) / n; }
  const foot = o.legend + 72, cap = Math.round(25 * textScaleOf(o.t ?? 1)), infoBottom = foot + tileH + 18 + cap + 32;
  const short = infoNeed(base) - (h - infoBottom - base.top), logoH = Math.max(Math.round(base.logoH * 0.6), base.logoH - Math.max(0, short));
  return { shown: n + 1, foot, cap, sz: { ...base, tileH, tileW, openW, gap, cap, infoBottom, logoH } as Size };
}
/** The air between the shortcuts' top and the tabs' band in the lower page. At 16 px « Nouveautés » sat on the shortcuts like
 *  their heading (« Nouveautés : Bibliothèque, Découvrir, Magasin Steam… », 28/12/2026): the tab now stands apart. */
export const TABS_AIR = 32;
/** The page under it, one screen lower: the game of the row in focus, the row whole with its titles (the store's own tiles:
 *  shared/storeLayout.ts gives their columns and their words), the tabs, the shortcuts whole. Edges from the page's bottom. */
export function lowerPage(base: Size, w: number, h: number, o: { side: number; legend: number; tabs: boolean; columns: number; gap: number; title: number; toCovers: number; words: number }) {
  const tileW = (w - 2 * o.side - (o.columns - 1) * o.gap) / o.columns, dock = o.legend + 16, dockTop = dock + base.app;
  const tabs = dockTop + TABS_AIR, row = o.tabs ? tabs + base.tabH + 16 : dockTop + 40, rowTop = row + o.words + tileW * 1.5 + o.toCovers + o.title;
  const info = rowTop + 20;
  return { tileW, dock, tabs, row, rowTop, info, /** the room above the row for the game's words, under the screen's top */ room: h - info - 40 };
}

/** Where each row stands on the screen (from its top) with the focus in `zone`: the column of the clock and the game, the
 *  strip's tiles, the row of the collection (null without one), the band of tabs and the labelled app surfaces.
 *  home.tsx draws the same sums. */
export function rows(L: ReturnType<typeof layout>, h: number, zone: Zone) {
  const up = L.lift[zone], y = (foot: number) => h - foot - up, sz = L.sz;
  const tiles = { top: y(L.stripFoot + 14 + sz.tileH), bottom: y(L.stripFoot + 14) };
  const shelf: Span | null = L.shelfBlock ? { top: y(L.stripFoot), bottom: y(L.stripFoot - L.shelfBlock) } : null;
  const tabs = { top: y(L.tabsFoot + L.tabBlock), bottom: y(L.tabsFoot) };
  const apps = { top: y(L.tabsFoot - L.air), bottom: y(L.tabsFoot - L.air) + L.reach };
  const info = { top: sz.top - up, bottom: h - sz.infoBottom - up };
  return { lift: up, info, tiles, shelf, tabs, apps, legendTop: h - L.legend };
}

/** Where the sharp cover of a game without a wide picture stands on the right of the backdrop, in px from the screen's
 *  top: under the top bar (its pills and round buttons, `roundTop` + `nowH`) and above the caption of the strip's row, with
 *  `air` px on each side. Its width follows the cover's own shape. */
export function posterBox(L: ReturnType<typeof layout>, h: number, air = 12): { top: number; height: number } {
  const sz = L.sz, top = sz.roundTop + sz.nowH + air;
  const bottom = rows(L, h, 'top').tiles.top - sz.cap - air;
  return { top, height: Math.max(0, bottom - top) };
}

/** The cover's place while the focus is on a row that slides the home up (`zone`, layout's `lift`): it slides up with the
 *  rows (`up`, a transform), so it never stands behind the strip; the top bar is hidden then (the home is « away »), and
 *  it never goes above the screen's top. */
export function posterAt(L: ReturnType<typeof layout>, h: number, zone: Zone, air = 12): { top: number; height: number; up: number } {
  const p = posterBox(L, h, air);
  return { ...p, up: Math.max(0, Math.min(L.lift[zone] || 0, p.top)) };
}

/** An app's shortcut in the dock. Without the theme, « Vidéos et directs » came out « Vidéos et… » (128 px of
 *  words in Steam's Motiva Sans, 123 px of room): the words of a shortcut are never cut. The tiles share the dock's width
 *  (`flex: 1 1 0`) but none gets narrower than its words on one line (`min-width: min-content` of a line that does not wrap)
 *  — the dock scrolls rather than cut — nor than `floor` (150 px; 200 px × « Taille du texte » above 1). Its words
 *  column holds that floor (the tile's own `min-width` is its content's), so a short name still makes a tile of the floor's
 *  width. `icon` is the icon's width (--nh-ic). Plain objects of CSS properties. */
/** How much tighter the dock is drawn, from 0 (as wide as it likes) to DOCK_LEVELS - 1, when its tiles do not all
 *  fit the screen's width (8 or 9 tiles on the console's 1500 × 844: « Captures Steam » was cut at the right edge). The home
 *  draws level 0, then the next while the dock is wider than the screen (home.tsx); past the last, it scrolls. */
export const DOCK_LEVELS = 7;
const DOCK_STEPS: { pad: number; gap: number; dock: number; floor: boolean; wrap: boolean; both?: boolean }[] = [
  { pad: 12, gap: 10, dock: Infinity, floor: true, wrap: false },
  // no floor of 150 px: a short word (« Découvrir ») no longer keeps the room of a long one; a little less air
  { pad: 10, gap: 8, dock: 12, floor: false, wrap: false },
  // a place's name without a product under it may take two lines, broken between words (« Magasin / Steam »)
  { pad: 10, gap: 8, dock: 10, floor: false, wrap: true },
  { pad: 8, gap: 6, dock: 8, floor: false, wrap: true },
  { pad: 7, gap: 6, dock: 6, floor: false, wrap: true },
  // a small screen at the largest text: the labels at 16 px rather than a place cut at the edge (home.tsx AppTile)
  { pad: 7, gap: 6, dock: 6, floor: false, wrap: true },
  // nine tiles: a plugin's place too on two lines (« Jeu à / plusieurs », « Vidéos / et directs »), rather than the last one past the edge
  { pad: 7, gap: 6, dock: 6, floor: false, wrap: true, both: true },
];
/** The gap between the dock's tiles at `level` (the screen's own, `gap`, at level 0). */
export const dockGap = (level: number, gap: number) => Math.min(gap, DOCK_STEPS[Math.max(0, Math.min(DOCK_LEVELS - 1, level))].dock);
export function dockTile(t: number, icon: number, height: number, radius: number, level = 0) {
  const step = DOCK_STEPS[Math.max(0, Math.min(DOCK_LEVELS - 1, Math.floor(level) || 0))];
  const scale = textScaleOf(t), pad = step.pad, gap = step.gap, border = 1;
  const floor = !step.floor ? 0 : scale > 1 ? Math.round(200 * scale) : 150;
  const line = { lineHeight: 1.18, fontWeight: 650, whiteSpace: 'nowrap' } as Record<string, string | number>;
  // on two lines when the dock is short of room, never a word cut
  const lines = { lineHeight: 1.18, fontWeight: 650, whiteSpace: 'normal', overflowWrap: 'normal', textWrap: 'balance' } as Record<string, string | number>;
  return {
    floor,
    tile: { height, flex: '1 1 0', minWidth: 'min-content', maxWidth: Math.round(260 * scale), display: 'flex', alignItems: 'center',
      gap, paddingInline: pad, boxSizing: 'border-box', borderRadius: radius, borderWidth: border, borderStyle: 'solid' } as Record<string, string | number>,
    words: { minWidth: Math.max(0, floor - 2 * pad - 2 * border - icon - gap), display: 'flex', flexDirection: 'column' } as Record<string, string | number>,
    label: line,
    // a place of Steam or of the home alone (no product under it), then a plugin's (with a larger text, three lines would leave the
    // tile: the dock scrolls, as before)
    alone: step.wrap ? lines : line, one: step.both && scale <= 1 ? lines : line,
    sub: { lineHeight: 1.2, opacity: 0.62, whiteSpace: 'nowrap' } as Record<string, string | number>,
  };
}
