// Découvrir's tiles, shelves and page of results (discover.tsx draws the pages). A tile is a cover, bare — no pill, no rank, no place
// on the picture —, then ONE line of the same kind on every tile, « PC · 2019 », « Super Nintendo · 1994 », with its figure apart at
// its end (« ✓ Installé », « −75 % 14,99 € », « Gratuit », « 23 févr. »; never a size: storeOffers.underOf), then its title on two lines. The scene at the top of the
// page says the rest when the tile has the focus (discoverStage.tsx, stageFocus.ts).
// « À la une » opens on a shelf of large tiles (Shelf `large`): 16 : 9, three across, the game's wide picture filling them, else its cover
// whole on a ground of its own colour (LargeCover); the same line under them, the title on one line.
// Every size is the store's one layout (storeMeasure.ts): the first shelf stands whole under the scene as soon as a rubric opens, the
// next shelf's title under it; after ▼ the next shelf takes exactly the first one's place (keepRow).
// Pictures (widePicture.ts coverFit): a 2 : 3 cover, or a 3 : 4 one, fills its frame; a square box and a wide picture stand whole on
// the raised ground, never blurred nor stretched. A drawn tile is no picture. A game without any: a quiet card that holds its
// title (never written twice: none under it).
// A press of ◀ ▶ never draws the shelves again: each shelf is memoised, the tile's focus goes to the scene only (stageFocus).
import { nameTypo } from './shared/storeText';
import { type Line, LIST, NARROW, PAGE, RAIL, SHELF, TILE, wordsHeight } from './shared/storeLayout';
import { nameWith, namesApart } from './sameNames';
import { onTwoLines, ownParts } from './seriesNames';
import { CSSProperties, ReactNode, memo, useEffect, useMemo, useState } from 'react';
import { GAP, makeArrivals, restOf, rowsStep, warmRubrics } from './rubricMemo';
import { onGameActivity, playing } from './game';
import { Focusable, GamepadButton } from '@decky/ui';
import { FaCheck, FaDice, FaDownload, FaFileAlt, FaSyncAlt, FaTh } from 'react-icons/fa';
import { cx, cxDur, cxFont, cxLegend, cxMix, cxTakeFocus } from './ui/console';
import { type Merged, type Offer, captionWords, offerVerb, pictured, placeWords, spread, steamCapsule, tilePress, type Prefer } from './storeMerge';
import type { Details } from './storeDetails';
import { type Pill, type SizeOf, fitUnder, platformOf, quietOf, rowForm, rowSize, underOf } from './storeOffers';
import { makeStage } from './stageFocus';
import { lineWidth, storeMeasure } from './storeMeasure';
import { french, locale, tr } from './i18n';
import { knownDrawn } from './drawnTile';
import { FitText } from './fitText';
import { coverFit, forgetFailed, keepSize, largeCandidates, largeFits, sizeOf, type CoverFit } from './widePicture';
import { forgetUnread, groundOf, knownTone, toneOf } from './pictureTone';
import { pictures } from './pictureTrust';
import { jobs, onJobs } from './gamedeckTransfers';
import { screenOf } from './screenArt';

/** `list`: the page of a category (« Tout voir » at a shelf's end), over the rubric it was opened from; never a line of the rail. */
export type Rubric = 'tonight' | 'featured' | 'search' | 'pc' | 'genres' | 'retro' | 'elsewhere' | 'list' | 'options';
// Where the page stood, kept while Steam runs: B from a source's page comes back to the same rubric, query, sheet and tile;
// `tiles`: the tile left in each rubric (▶ from the rail goes back to it); `before`: the rubric open before « Options » (the page never
// opens again on Options: it opens on that one). `list`: the category open, the rubric and the shelf it came from; `all`: the shelf whose
// « Tout voir » takes the focus back.
export const kept = { rubric: 'featured' as Rubric, q: '', sheet: '', tile: '', fromHome: false, tiles: {} as Partial<Record<Rubric, string>>, before: 'featured' as Rubric, list: null as { from: Rubric; id: string; row: number } | null, all: '',
  /** the cell of « Genres » left */ genre: '' };
/** Where the focus was last, for the page's door (discover.tsx): a line of the rail, the search field, a button of the bar (sort,
 *  filters), or a tile (and its row). */
export const nav = { last: '' as '' | 'rail' | 'field' | 'bar' | 'tile', row: -1 };
/** The game the scene shows (stageFocus.ts), shared by the page and its sheet. */
export const stage = makeStage<Merged>();
/** What a tile's buttons do — set by the page at each drawing, read at the press (the shelves stay memoised). `sheet`: its sheet;
 *  `go`: the main offer's verb, straight away (its source asks its own question); `find`: the search; `options`: the menu of a
 *  game (« Masquer ce jeu »…), the page's without one. */
export const acts = { sheet: (_t: Merged) => undefined as void, go: (_t: Merged) => undefined as void, find: () => undefined as void, options: (_at?: EventTarget | null, _t?: Merged) => undefined as void,
  /** « Tout voir » at the end of shelf `id` (its row): the category's page */ all: (_id: string, _row: number) => undefined as void,
  /** ≡'s words on a tile, on what is no game */ menu: (t?: Merged) => (t ? tr('Options du jeu', 'Game options') : tr('Options du magasin', 'Store options')),
  /** « A = Jouer » (the panel's choice), followed here as on the home */ aPlays: () => false, /** the player's preferred source */ prefer: (): Prefer => 'auto',
  details: (_t: Merged) => undefined as Details | undefined, prices: () => true, want: (_ids: (number | undefined)[]) => undefined as void,
  /** the size a source told of an offer (the Catalogue's), when known */
  size: ((_o: Offer) => undefined) as SizeOf,
  /** the tile with every way to have its game known now, in the store's one order: what its line, the scene, X and the sheet read */
  offered: (t: Merged) => t, /** told when another way of a tile's game was found (its key) */ found: (_key: string, _f: () => void) => () => undefined as void,
  /** the time played of a game of the library (« Ce soir »: its line) */ played: (_t: Merged) => '', /** the same in fewer letters, '' for none */ playedShort: (_t: Merged) => '',
  /** the facts of a shelf's games without a Steam id, asked of their own sources (the Catalogue, Consoles: storeFacts.ts) */
  wantSources: (_tiles: Merged[]) => undefined as void,
  /** the scene's picture of a tile asked ahead (its neighbours, at rest): the scene then shows it at once */
  preload: (_t: Merged) => undefined as void,
  /** the focus is on a shelf: the one below it is drawn at once, never at the page's rest */
  reach: (_row: number) => undefined as void,
  /** the year of a tile's first release, when sure (two games of one name on a shelf: sameNames.ts) */
  year: (t: Merged): number | undefined => t.year,
  /** its place in Steam's chart, when it is there: its own, a game before it hidden or not */ rank: (_t: Merged): number | undefined => undefined,
  /** the year its scene says */ dated: (t: Merged): number | undefined => t.year,
  /** its name as every door says it (storeDetails.shownName) */
  name: (t: Merged): string => t.title,
  /** a sheet's tile completed by what every source finds under its title (discover.tsx: one sheet whatever the door) */
  complete: (t: Merged) => t };
// The neighbours of the tile in focus (± 1), their scene's picture asked when the console is at rest (§ 6.4)
const idle = (f: () => void) => { const w: any = typeof window !== 'undefined' ? window : null; if (w?.requestIdleCallback) w.requestIdleCallback(f, { timeout: 600 }); else setTimeout(f, 200); };
const preloadAround = (list: Merged[], n: number) => idle(() => { for (const k of [n + 1, n - 1]) { const t = list[k]; if (t) { try { acts.preload(t); } catch { /* a guess */ } } } });

// The facts of a shelf's games (prices, reviews…: storeDetails.ts) are asked for its first 24 tiles once it is drawn — the
// first two shelves at once (every result of a search), the next one when the focus enters a shelf. A press never asks for
// its own tile, but a shelf never asked is asked once when the focus reaches it.
const drawn = new Map<string, Merged[]>();
const asked = new Set<string>();
export function askRow(rubric: string, row: number) {
  const list = drawn.get(`${rubric}:${row}`);
  if (!list?.length) return;
  const k = `${rubric}:${row}:${list[0].key}:${list.length}`;
  if (asked.has(k)) return;
  asked.add(k);
  if (asked.size > 400) asked.clear();
  acts.want(list.slice(0, 24).map((t) => t.steam));
  acts.wantSources(list);
}
/** The facts of the open rubric's shelves on screen asked again (the network back, a game's end, « Refresh the stores »): the
 *  first two and the two at the focus; what is known already is not. */
export function askRowsAgain() {
  asked.clear();
  for (const n of new Set([0, 1, Math.max(0, nav.row), Math.max(0, nav.row) + 1])) askRow(kept.rubric, n);
}
const focusRow = (rubric: string, row: number) => { acts.reach(row); askRow(rubric, row); askRow(rubric, row + 1); };

/** A tile's pictures, the best first: its cover, else its wide picture (a game new on Steam has no library cover yet), then
 *  Steam's own cover by its app id; a drawn tile is none. None left: the console's fallback card. */
export const picturesOf = (t: Merged, wide = false) => [...new Set([wide ? t.art?.landscape : t.art?.portrait, wide ? t.art?.hero : t.art?.landscape, t.art?.portrait, t.art?.hero,
  ...(!wide && t.steam ? [steamCapsule(t.steam, 'portrait').replace('library_600x900.jpg', 'library_600x900_2x.jpg')] : [])])]
  .filter((u): u is string => !!u && knownDrawn(u) !== true);
export const coverOf = (t: Merged, wide = false) => picturesOf(t, wide)[0] || '';

// The tiles whose every picture failed (a ROM's cover that answers 404): cards without picture once they fail, so that the
// row spreads them (storeMerge.spread). Told to the page once per burst of failures. Held BROKEN_MS at most, and never for a
// network that is out (judgeBroken, pictureTrust.ts): the tile then keeps its place and tries its pictures again.
export const BROKEN_MS = 10 * 60_000;
const broken = new Map<string, number>();
let brokenN = 0;
export const brokenTold = { cbs: new Set<() => void>(), at: 0 as any };
/** How many tiles were found without any picture so far: a rubric's tiles are computed again when it changes. */
export const brokenVersion = () => brokenN;
/** A tile and the pictures it has now: those of a source that answers later are not held for the first ones, which failed. */
export const picturesKey = (t: Merged) => [t.key, t.art?.portrait, t.art?.landscape, t.art?.hero].join('\n');
export function tellBroken(key: string) {
  if (broken.has(key)) return;
  brokenN++;
  broken.set(key, Date.now()); if (broken.size > 800) broken.clear();
  clearTimeout(brokenTold.at); brokenTold.at = setTimeout(() => brokenTold.cbs.forEach((f) => f()), 250);
}
/** A cover was found for a tile shown (coverSearch.ts): the rubrics are computed again, once per burst. */
export function tellCovers() { brokenN++; clearTimeout(brokenTold.at); brokenTold.at = setTimeout(() => brokenTold.cbs.forEach((f) => f()), 250); }
/** Every picture of a tile failed, `url` the last: told broken once its server says it is missing; the network out, `again`
 *  once it is back. Returns its stop (the tile went). */
export function judgeBroken(key: string, url: string, again: () => void): () => void {
  let stop: (() => void) | null = null, gone = false;
  void pictures.missing(url).then((missing) => { if (missing) tellBroken(key); else if (!gone) stop = pictures.wait(() => { forgetFailed(); forgetUnread(); again(); }); });
  return () => { gone = true; stop?.(); };
}
/** The tiles found broken `older` ms ago or more get another chance (a page opened; all of them when the network is back). */
export function forgetBroken(older = BROKEN_MS, now = Date.now()): boolean {
  let some = false;
  for (const [k, at] of broken) if (now - at >= older) { broken.delete(k); some = true; }
  if (some) brokenN++;
  return some;
}
export const hasPicture = (t: Merged) => pictured(t) && !broken.has(picturesKey(t));
/** The captures of a tile's offers (ROMDeck's title screens kept apart by stores.ts). */
const screensOf = (t: Merged) => t.offers.map((o) => screenOf(o.item.source, o.item.id)).filter(Boolean);

/** The card of a game without any cover: the raised ground, a hairline, the title in it (never repeated under it); `band`: its wide
 *  picture, whole across the card's top, over the title. */
export function Card({ name, band, onFail }: { name: string; band?: string; onFail?: () => void }) {
  return <div data-nd-card="" style={{ position: 'absolute', inset: 0, background: cx.raised, border: `1px solid ${cx.line}`, borderRadius: 'inherit', boxSizing: 'border-box',
    display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
    {band ? <img src={band} alt="" draggable={false} decoding="async" onError={onFail} style={{ display: 'block', width: '100%', height: 'auto', flex: '0 0 auto' }} /> : null}
    <FitText data={{ 'data-nd-card-title': '' }} text={name} font={cxFont('body')} weight={500} style={{ margin: 14, color: cx.text, fontWeight: 500, lineHeight: 1.25, display: '-webkit-box',
      WebkitLineClamp: band ? 4 : 6, WebkitBoxOrient: 'vertical', overflow: 'hidden' } as CSSProperties} />
  </div>;
}

/** A tile's pictures, in the order it tries them: its covers (the source's portrait, Steam's), then — a cover failing (a Steam
 *  portrait at its fixed path answering 404: Black Ops 6) — what is wide: the source's wide picture, Steam's own header, a
 *  capture, each standing whole on the game's card. A card of text only when every one of them failed. */
export function tilePictures(t: Merged): { covers: string[]; bands: string[] } {
  // (Steam's own word last: a source that knew the fixed address of a cover moved since — Resident Evil Requiem — then shows it all the same)
  const covers = [...new Set([...picturesOf(t).filter((u) => u !== t.art?.landscape && u !== t.art?.hero), acts.details(t)?.cover || ''])].filter(Boolean);
  const bands = [...new Set([...picturesOf(t, true).filter((u) => !covers.includes(u)), ...(t.steam ? [steamCapsule(t.steam, 'landscape')] : []), ...screensOf(t)])].filter((u) => knownDrawn(u) !== true);
  return { covers, bands };
}
/** The tile's picture; each one that fails (or that has the wrong shape for the frame) gives way to the next, then to the card.
 *  `onCard`: whether the card stands there (its title is then not written again under it). */
export function Cover({ t, name, onCard }: { t: Merged; name: string; onCard?: (card: boolean) => void }) {
  const { covers, bands } = useMemo(() => tilePictures(t), [t.key, t.art?.portrait, t.art?.landscape, t.art?.hero, t.steam, acts.details(t)?.cover]);
  const [i, setI] = useState(0);
  const [, told] = useState(0);
  const url = covers[i] || '';
  const band = url ? '' : bands[i - covers.length] || '';
  const fail = () => setI(i + 1);
  // every picture tried in vain: the tile is told broken, or tries again from the first when the network is back
  const last = !url && !band ? bands[bands.length - 1] || covers[covers.length - 1] || '' : '';
  useEffect(() => (last ? judgeBroken(picturesKey(t), last, () => setI(0)) : undefined), [last, covers, bands]);
  useEffect(() => { onCard?.(!url); }, [!url]);
  const size = url ? sizeOf(url) : undefined;
  const fit: CoverFit | undefined = !size ? undefined : coverFit(size[0], size[1]);
  const loaded = (e: any) => {
    const w = e.currentTarget.naturalWidth, h = e.currentTarget.naturalHeight;
    keepSize(url, w > 0 && h > 0 ? [w, h] : null);
    if (coverFit(w, h) === 'wide') { fail(); return; }
    told((n) => n + 1);
  };
  const skip = !!url && fit === 'wide';
  useEffect(() => { if (skip) fail(); }, [skip, url]);
  return <div style={{ position: 'absolute', inset: 0, borderRadius: TILE.radius, overflow: 'hidden', background: cx.raised }}>
    {url ? <img key={url} src={url} alt="" draggable={false} decoding="async" onError={fail} onLoad={fit ? undefined : loaded}
      style={{ display: 'block', width: '100%', height: '100%', objectFit: fit === 'centre' || fit === 'top' ? 'contain' : 'cover', visibility: fit ? undefined : 'hidden' }} />
      : <Card key={band} name={name} band={band || undefined} onFail={fail} />}
  </div>;
}

/** The pictures of a large tile, in the order it tries them: the wide ones, which fill it; else the game's cover, or whatever picture it
 *  has, whole. */
export function largePictures(t: Merged): { url: string; fill: boolean }[] {
  const wide = largeCandidates(t, knownDrawn), { covers, bands } = tilePictures(t);
  return [...wide.map((url) => ({ url, fill: true })), ...[...covers, ...bands].map((url) => ({ url, fill: false }))];
}
/** A large tile's picture: the game's wide one, cut to 16 : 9; one too small for it never (largeFits: the next is tried). None: its cover
 *  whole, like a box on a ground of its own colour; the card when every picture failed. */
export function LargeCover({ t, name, onCard }: { t: Merged; name: string; onCard?: (card: boolean) => void }) {
  const list = useMemo(() => largePictures(t), [t.key, t.art?.portrait, t.art?.landscape, t.art?.hero, t.steam, acts.details(t)?.cover]);
  const [i, setI] = useState(0), [, told] = useState(0);
  const p = list[i], size = p ? sizeOf(p.url) : undefined, small = !!p?.fill && !!size && !largeFits(size[0], size[1]);
  useEffect(() => { if (small) setI(i + 1); }, [small, i]);
  const last = !p && list.length ? list[list.length - 1].url : '';
  useEffect(() => (last ? judgeBroken(picturesKey(t), last, () => setI(0)) : undefined), [last]);
  useEffect(() => { onCard?.(!p); }, [!p]);
  const box = p && !p.fill ? p.url : '';
  useEffect(() => { if (!box || knownTone(box) !== undefined) return undefined; let on = true; void toneOf(box).then(() => { if (on) told((n) => n + 1); }); return () => { on = false; }; }, [box]);
  const ground = box ? groundOf(knownTone(box)) : null;
  const loaded = (e: any) => { const w = e.currentTarget.naturalWidth, h = e.currentTarget.naturalHeight; keepSize(p!.url, w > 0 && h > 0 ? [w, h] : null); told((n) => n + 1); };
  return <div data-nd-large={!p ? 'card' : p.fill ? 'fill' : 'whole'} style={{ position: 'absolute', inset: 0, borderRadius: TILE.radius, overflow: 'hidden', background: ground ? `rgb(${ground.join(', ')})` : cx.raised }}>
    {!p ? <Card name={name} /> : <img key={p.url} src={p.url} alt="" draggable={false} decoding="async" onError={() => setI(i + 1)} onLoad={size ? undefined : loaded}
      style={p.fill ? { display: 'block', width: '100%', height: '100%', objectFit: 'cover', visibility: size && !small ? undefined : 'hidden' }
        : { position: 'absolute', top: 14, left: '50%', transform: 'translateX(-50%)', height: 'calc(100% - 28px)', width: 'auto', maxWidth: '100%', borderRadius: 6 }} />}
  </div>;
}

/** The place of an offer, in words (« Magasin Steam », « Consoles », « Dans votre bibliothèque »). */
export const placeOf = (o: Offer | undefined) => placeWords(o, french);
/** A tile's state in words (storeMerge.captionWords): a screen reader's, the lists'. */
export const captionOf = (t: Merged | undefined) => captionWords(t, french);

/** The room the ring of a focused tile takes around it, kept inside the row that clips: it grows from its foot (the kit's
 *  cx-focus-art: 4 % and a ring of 5 px), 15 px over its top at most, 5 px under it — never on the line under it. */
export const RING = 14, RING_TOP = 16;
export const TILE_GROWS_FROM = '50% 100%';
/** The tiles a shelf mounts in its first frame (what the column shows: six, and the next one), then as many per frame
 *  (0.39.0: twelve at a time made LB / RB into « Possédés » a frame of 67 ms with the theme). */
const TILES_FIRST = 7, TILES_NEXT = 8;

/** The line of decision under a cover (its height is kept when nothing is known), `rank` at its end. The Catalogue's install on the
 *  way redraws this line alone at each step of 5 %, never its shelf. */
export function LineView({ line, rank, s, w }: { line: Line | null; rank?: number; s: number; /** its cover's width: a line a few px too long is drawn smaller, never cut nor under 16 px */ w?: number }) {
  const at = Math.round(TILE.line * s), full = w && line ? widthOf(line, rank) : 0, px = 16 * s;
  return <div data-nd-line="" style={{ marginTop: TILE.under, height: TILE.line * s, lineHeight: `${at}px`, display: 'flex', alignItems: 'center', gap: 7, whiteSpace: 'nowrap', overflow: 'hidden', fontSize: full > w! ? `${Math.max(16, Math.floor((px * w! * 10) / full) / 10)}px` : cxFont('meta'), fontWeight: 500,
    fontVariantNumeric: 'tabular-nums', color: line?.tone === 'accent' ? cx.accent : line?.tone === 'dim' ? cx.dim : cx.text }}>
    {line?.check ? <FaCheck aria-hidden="true" style={{ flex: '0 0 auto', width: '0.9em', height: '0.9em', color: cx.ok }} /> : null}
    {line?.tag ? <Tag>{line.tag}</Tag> : null}
    {line ? <span>{line.text}</span> : null}
    {rank ? <span data-nd-rank={rank} aria-hidden="true" style={{ marginLeft: 'auto', paddingLeft: 6, fontWeight: 400, color: cx.dim }}>{rank}</span> : null}
  </div>;
}
/** A discount: ink on chalk, never the accent (kept for what is pressed). */
export const Tag = ({ children, inline }: { children: ReactNode; /** at the size of its line */ inline?: boolean }) => <span data-nd-tag="" style={{ flex: '0 0 auto', padding: inline ? '0 5px' : '0 7px', borderRadius: 5, background: cx.text, color: cx.ink, fontSize: inline ? 'inherit' : cxFont('meta'), fontWeight: 500,
  lineHeight: 1.375, whiteSpace: 'nowrap' }}>{children}</span>;
export type LineRules = { /** its shelf's source */ place?: string; /** its shelf mixes places */ mixed?: boolean; /** said by the shelf's title */ quiet?: ReturnType<typeof quietOf>; /** « Ce soir »: the time played */ evening?: boolean; /** the form of the row's lines (formOfRow) */ form?: number; /** the size of its lines, a share of the text's own (sizeOfPage) */ size?: number; /** false: the chart's places are not drawn (they do not hold under every cover) */ ranks?: boolean };
/** How wide a line is, its check, its discount and its rank with it. */
const widthOf = (l: Line, rank?: number) => (l.check ? 22 : 0) + (l.tag ? lineWidth(l.tag) + 21 : 0) + lineWidth(l.text) + (rank ? lineWidth(String(rank), 400) + 13 : 0);
/** What is written under a tile now (read again when Steam's facts or a source's come: the shelf's `version`): « PC · 2019 », its
 *  figure apart (storeOffers.underOf), as the cover's width holds them (fitUnder). */
const measured = (x: string, weight?: number) => lineWidth(x, weight ?? 500);
export const underOfTile = (t: Merged, r: LineRules = {}) => underOf(t, acts.details(t), french, { prices: acts.prices(), locale, size: acts.size, place: r.place, mixed: r.mixed, quiet: r.quiet,
  year: acts.year(t) ?? acts.dated(t), prefer: acts.prefer(), ...(r.evening ? { played: acts.played(t) || undefined, playedShort: acts.playedShort(t) || undefined } : {}) });
/** The form of the lines of a row (or a page of results): the shortest one of its tiles needs (storeOffers.rowForm). */
export const formOfRow = (list: readonly Merged[], w: number, r: LineRules = {}) => rowForm(list.map((t) => underOfTile(acts.offered(t), r)), w, sized(r));
/** The widths of a row's lines at its own size. */
const sized = (r: LineRules) => (r.size && r.size < 1 ? (x: string, weight?: number) => measured(x, weight) * r.size! : measured);
/** How large a page of results says its lines: at a large text, small enough for « PC · 2019 » to stand beside a price, 16 px at least;
 *  under that, a little closer letters (CLOSER: Steam’s own letters are wider than the theme’s: the price took the year of every line). */
const sizeOfPage = (list: readonly Merged[], w: number, r: LineRules) => rowSize(list.map((t) => underOfTile(acts.offered(t), r)), w, measured, Math.min(1, 1 / storeMeasure().s) * CLOSER);
const CLOSER = 0.9;
/** The letters' own part of a size below 16 px, in em (0 above it): a letter and its space are some 0.55 em wide. */
export const closer = (size: number | undefined, s: number) => (size && size * s < 0.999 ? Number(((size * s - 1) * 0.56).toFixed(4)) : 0);
export function underFor(t: Merged, w: number, r: LineRules = {}, rank?: number) {
  return fitUnder(underOfTile(t, r), w, sized(r), rank && !storeMeasure().big ? rank : undefined, r.form ?? 0);
}
/** The line under a cover: its platform and year on the left, quiet, the same on every tile; its figure at its end (a price, a
 *  discount ink on chalk, a check and a state, a day to come), its rank in Steam's chart last. Its height is kept when nothing is
 *  known. The Catalogue's install on the way redraws this line alone at each step of 5 %, never its shelf. */
export function UnderView({ line, pill, rank, s, size, tight = 1 }: { line: string; pill: Pill | null; rank?: number; s: number; size?: number; /** its letters closer still (fitUnder) */ tight?: number }) {
  const at = Math.round(TILE.line * s), near = closer(size, s) + (tight < 1 ? (tight - 1) * 0.56 : 0);
  return <div data-nd-line="" style={{ marginTop: TILE.under, height: TILE.line * s, lineHeight: `${at}px`, display: 'flex', alignItems: 'center', gap: 7, whiteSpace: 'nowrap', overflow: 'hidden', fontSize: size && size < 1 ? `max(16px, calc(${cxFont('meta')} * ${size.toFixed(3)}))` : cxFont('meta'), ...(near ? { letterSpacing: `${near.toFixed(4)}em` } : {}), fontWeight: 500,
    fontVariantNumeric: 'tabular-nums' }}>
    <span data-nd-plat="" style={{ flex: '0 1 auto', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', color: cx.dim }}>{line}</span>
    {pill ? <span data-nd-pill={pill.place ? 'place' : pill.sale || pill.tag ? 'sale' : pill.check ? 'have' : pill.tone} aria-label={pill.words} style={{ flex: '0 0 auto', marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 7,
      color: pill.tone === 'accent' ? cx.accent : pill.tone === 'dim' ? cx.dim : cx.text, fontWeight: pill.place ? 400 : 500 }}>
      {pill.mark ? <span aria-hidden="true" data-nd-mark={pill.mark} style={{ display: 'flex' }}>{pill.mark === 'update' ? <FaSyncAlt style={{ width: '0.95em', height: '0.95em' }} /> : <FaDownload style={{ width: '0.95em', height: '0.95em' }} />}</span> : null}
      {pill.check ? <FaCheck aria-hidden="true" style={{ flex: '0 0 auto', width: '0.9em', height: '0.9em', color: cx.ok }} /> : null}
      {pill.tag ? <Tag inline>{pill.tag}</Tag> : null}
      {pill.sale ? <Tag inline>{pill.text}</Tag> : pill.text ? <span>{pill.text}</span> : null}
    </span> : null}
    {rank ? <span data-nd-rank={rank} aria-hidden="true" style={{ flex: '0 0 auto', marginLeft: pill ? 0 : 'auto', paddingLeft: 6, fontWeight: 400, color: cx.dim }}>{rank}</span> : null}
  </div>;
}
function TileLine({ t, w, rules, rank, s }: { t: Merged; w: number; rules: LineRules; rank?: number; s: number }) {
  const job = t.offers.find((o) => o.item.source === 'gamedeck')?.item.id || '';
  const step = () => (job && jobs().has(job) ? Math.floor((jobs().get(job) ?? -5) / 5) : -9);
  const [, redraw] = useState(step);
  useEffect(() => (job ? onJobs(() => redraw(step())) : undefined), [job]);
  // an install that just started, before the shelf's own tiles say so
  const going = job && jobs().has(job), now = !going ? t : { ...t, offers: t.offers.map((o) => (o.item.id === job && o.item.source === 'gamedeck' && !t.offers.some((x) => x !== o && x.item.source === 'gamedeck' && x.item.state === 'installing')
    ? { ...o, item: { ...o.item, state: 'installing' as const, progress: jobs().get(job) } } : o)) };
  const fit = underFor(now, w, rules, rules.ranks === false ? undefined : rank);
  return <UnderView line={fit.line} pill={fit.pill} rank={fit.rank} s={s} size={rules.size} tight={fit.tight} />;
}

export type TileProps = { t: Merged; /** its cover's width */ w: number; /** a large tile (LargeCover): its picture's height, how many lines its title takes */ large?: Large; row?: number; rubric?: Rubric; rules?: LineRules; /** its place in Steam's chart */ rank?: number; /** what tells it from another game of its name (sameNames.ts) */ note?: string; /** what is written under its cover when its row says its series already (seriesNames.ts) */ own?: string;
  onFocusTile?: () => void; /** A, when it is not the page's own (a sheet's row) */ onOpen?: (t: Merged) => void;
  /** Y's own action and word (« Ce soir »: « Terminé »), else the search */ onY?: (t: Merged, at: HTMLElement | null) => void; yWords?: string;
  /** a page of its own (a sheet, the home): the scene of Découvrir does not follow it */ apart?: boolean;
  /** ≡ works but is not said (pages of results on a narrow window: Steam's legend holds one line, and says both pages there) */ quietMenu?: boolean;
  /** the home's own doors, in place of the page's */ doors?: Doors; data?: Record<string, string> };
/** What the buttons of a tile open. */
export type Doors = Pick<typeof acts, 'sheet' | 'go' | 'options' | 'menu'> & { /** none: Y does nothing there */ find?: () => void };
/** What A, X and Y do on a tile, with the words Steam's legend says before the press. */
export function pressOf(t: Merged, p: Pick<TileProps, 'onOpen' | 'onY' | 'yWords' | 'doors' | 'quietMenu'> = {}) {
  const at: Doors = p.doors || acts, k = tilePress(acts.offered(t), acts.aPlays()), view = tr('Voir la fiche', 'View game'), verb = verbOfTile(t);
  const sheet = () => (p.onOpen || at.sheet)(t), go = () => at.go(t);
  return { onActivate: k.a === 'play' ? go : sheet, onSecondaryButton: k.x === 'do' && verb ? go : k.x === 'sheet' ? sheet : undefined,
    onOptionsButton: p.onY ? (e: any) => p.onY!(t, (e?.currentTarget as HTMLElement) || null) : at.find ? () => at.find!() : undefined, onMenuButton: (e: any) => at.options(e?.currentTarget, t),
    ...cxLegend({ ok: k.a === 'play' ? verb : view, ...(k.x === 'do' && verb ? { x: verb } : k.x === 'sheet' ? { x: view } : {}), ...(p.yWords || at.find ? { y: p.yWords || tr('Rechercher', 'Search') } : {}), menu: p.quietMenu ? '' : at.menu(t) }) };
}
/** The main offer's verb, as the scene's button and the legend say it. */
export const verbOfTile = (t: Merged) => offerVerb(acts.offered(t).offers[0], french);

/** The titles of a row (or a page) that say their own part alone, by tile, for covers `w` px wide. */
export const ownNames = (list: readonly Merged[], notes: ReadonlyMap<string, string>, w: number) => {
  const m = storeMeasure();
  return ownParts(list.map((t) => ({ key: t.key, name: nameWith(nameTypo(acts.name(t), french), notes.get(t.key)) })), (name) => onTwoLines(name, w, (x) => lineWidth(x, 400, m)));
};
/** A tile: its cover (the only stop of the focus), its line, its title. */
export function Tile({ t, w, large, row = 0, rubric, rules = {}, rank, note, own, onFocusTile, onOpen, onY, yWords, apart, doors, quietMenu, data }: TileProps) {
  const [, redraw] = useState(0);
  useEffect(() => acts.found(t.key, () => redraw((n) => n + 1)), [t.key]);
  const now = acts.offered(t), name = nameWith(nameTypo(acts.name(t), french), note), { s } = storeMeasure();
  // « Resident Evil (PlayStation) » over « PlayStation »: what the line says already is not written again beside the name
  const line = note ? platformOf(now, french).platform : '', told = !!line && ` ${note}`.endsWith(` ${line}`), shown = told ? nameTypo(acts.name(t), french) : name;
  const [card, setCard] = useState(() => (large ? !largePictures(t).length : !tilePictures(t).covers.length));
  return <div style={{ width: w, flex: '0 0 auto' }}>
    <Focusable data-nd-tile={t.key} className="cx-item" focusClassName={large ? 'nd-focus-large' : 'cx-focus-art'} noFocusRing {...(data || {})} {...pressOf(t, { onOpen, onY, yWords, doors, quietMenu })}
      onGamepadFocus={(e: any) => { if (!apart) { nav.last = 'tile'; nav.row = row; kept.tile = t.key; kept.tiles[rubric || kept.rubric] = t.key; stage.focus(t.key, t); focusRow(rubric || kept.rubric, row); keepRow(e?.currentTarget); } onFocusTile?.(); }}
      aria-label={[name, rank ? tr(`n° ${rank} des ventes`, `#${rank} best seller`) : ''].filter(Boolean).join(' · ')} style={{ position: 'relative', width: w, height: large?.h ?? w * TILE.ratio, borderRadius: TILE.radius, transformOrigin: TILE_GROWS_FROM,
        ...(apart ? { scrollMarginTop: 72, scrollMarginBottom: wordsHeight(s) + 16 } : {}) }}>
      {large ? <LargeCover key={picturesKey(t)} t={t} name={shown} onCard={setCard} /> : <Cover key={picturesKey(t)} t={t} name={shown} onCard={setCard} />}
    </Focusable>
    <TileLine t={now} w={w} rules={rules} rank={rank} s={s} />
    <TileTitle text={card ? '' : own ? (told ? own.slice(0, -` (${note})`.length) : own) : shown} s={s} lines={large?.lines} />
  </div>;
}
/** A large tile: its picture's height, the lines its title takes. */
export type Large = { h: number; lines: 1 | 2 };
/** The focus of a large tile: the ring of a picture (the kit's), its growth in pixels that of a cover. */
const LARGE_CSS = `.nd-focus-large{box-shadow:${cx.ringArt} !important;transform:scale(1.02);}`;
/** The title on two lines kept for every tile (the row stands even; one line for the large tiles when each of theirs holds on it), never cut between two letters; two lines at most (a
 *  compilation's long name ends with « … »: the scene and the sheet say it whole). */
export const TileTitle = ({ text, s, lines = 2 }: { text: string; s: number; lines?: 1 | 2 }) => <div data-nd-name="" style={{ marginTop: TILE.between, height: (TILE.title * s * lines) / 2, overflow: 'hidden' }}>{text ? <FitText text={text} font={cxFont('meta')} weight={400}
  style={{ fontWeight: 400, color: cx.text, lineHeight: `${(TILE.title * s) / 2}px`, textWrap: 'balance', display: '-webkit-box', WebkitLineClamp: lines, WebkitBoxOrient: 'vertical', overflow: 'hidden' } as CSSProperties} /> : null}</div>;

/** A tile that is no game — « Au hasard » at the head of « Ce soir », « Tout voir » at a row's end: its icon and its words on the ink. */
export function PlainTile({ w, large, icon, words, note, said, rows, onPress, ok, data, id = '', onFocusTile, off }: { w: number; /** on a shelf of large tiles */ large?: Large; icon: 'draw' | 'all' | 'files'; words: string; note?: string; /** what a screen reader says */ said?: string; /** ≡ goes to another row, as on a tile */ rows?: boolean; onPress: () => void; ok: string; data: string; /** its attribute's value */ id?: string; onFocusTile?: (el: HTMLElement | null) => void; off?: boolean }) {
  const { s } = storeMeasure(), Icon = icon === 'draw' ? FaDice : icon === 'files' ? FaFileAlt : FaTh;
  return <div style={{ width: w, flex: '0 0 auto' }}>
    <Focusable {...{ [data]: id }} className="cx-item" focusClassName="cx-focus-art" noFocusRing onActivate={off ? () => undefined : onPress} {...(rows ? { onMenuButton: (e: any) => acts.options(e?.currentTarget) } : {})} {...cxLegend({ ok: off ? '' : ok, ...(rows ? { menu: acts.menu() } : {}) })}
      onGamepadFocus={(e: any) => onFocusTile?.(e?.currentTarget || null)} aria-label={said || words}
      style={{ position: 'relative', width: w, height: large?.h ?? w * TILE.ratio, boxSizing: 'border-box', borderRadius: TILE.radius, transformOrigin: TILE_GROWS_FROM, border: `1px solid ${cxMix(cx.text, 22)}`, background: cx.ink, color: off ? cx.dim : cx.text,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 12, textAlign: 'center', fontSize: cxFont('meta'), fontWeight: 500, lineHeight: 1.3 }}>
      <Icon aria-hidden="true" style={{ width: 24, height: 24 }} />{words}
    </Focusable>
    <div aria-hidden="true" style={{ marginTop: TILE.under, height: (TILE.line + (TILE.title * (large?.lines ?? 2)) / 2) * s + TILE.between, overflow: 'hidden', fontSize: cxFont('meta'), lineHeight: `${TILE.line * s}px`, color: cx.dim }}>{note}</div>
  </div>;
}

/** The shelf of a focused tile takes the first shelf's place under the scene, whole, the next one's title under it: the column
 *  goes there at once with the focus (Steam's own scroll may stop a few px away), and is set right once it has settled — again a
 *  moment later: on a busy machine the slide is still under way then, and goes on past its place. A page of
 *  results never scrolls. `opening`: the page was just opened — Steam's bar comes in during the first second and moves the column
 *  under it: placed at once, without a slide, and set right again then, while the same tile holds the focus.
 *  The row does the same sideways. A slide starts slowly, and each press starts it again: with a button held (one press every 50 ms) Steam's
 *  never left its place while the focus went on, 940 px out of the screen (30/12/2026). Presses that close together move the row, or the
 *  column, at once. */
export function keepRow(el: HTMLElement | null, opening = false) {
  const now = Date.now(), here = el?.closest('[data-nd-shelf]') || null, same = settling.shelf === here, held = now - settling.at < QUICK_MS;
  const quick = held && same, quickDown = held && !same && !settling.same;
  Object.assign(settling, { at: now, shelf: here, same });
  const aside = (smooth: boolean) => {
    try {
      const box = el?.parentElement, row = box?.closest('.cx-scroll') as HTMLElement | null;
      if (!el?.isConnected || !box || !row || row.hasAttribute('data-cx-main') || !row.closest('[data-nd-shelf]')) return;
      const v = row.getBoundingClientRect(), r = box.getBoundingClientRect(), at = row.scrollLeft, left = r.left - v.left + at - RING, right = r.right - v.left + at + RING - row.clientWidth;
      const to = Math.max(0, Math.min(left, Math.max(right, at), row.scrollWidth - row.clientWidth));
      if (Math.abs(at - to) < 1) return;
      if (smooth && !quick) row.scrollTo({ left: to, behavior: 'smooth' }); else row.scrollLeft = to;
    } catch { /* stays */ }
  };
  const go = (smooth: boolean) => {
    try {
      const col = el?.closest('[data-cx-main]') as HTMLElement | null, shelf = el?.closest('[data-nd-shelf]') as HTMLElement | null;
      if (!el?.isConnected || !col || !shelf) return;
      const m = storeMeasure().shelf, grid = !!shelf.closest('[data-nd-grid]');
      const to = grid ? 0 : Math.max(0, Math.round(col.scrollTop + shelf.getBoundingClientRect().top - col.getBoundingClientRect().top - m.scene - SHELF.above));
      if (Math.abs(col.scrollTop - to) < 0.6) return;   // (a screen's own fraction of a pixel; a whole one is put right)
      if (!smooth) { col.scrollTop = to; return; }
      // on a busy console the corrections below fall during the smooth scroll and the browser adds them to it (it ended a whole row too
      // far): for a few seconds, where the column stops is looked at too
      const asked = Date.now(), end = () => { if (Date.now() - asked > 5000) settling.off?.(); else if (el.classList.contains('gpfocus')) go(false); };
      col.addEventListener('scrollend', end); settling.off = () => { col.removeEventListener('scrollend', end); settling.off = undefined; };
      col.scrollTo({ top: to, behavior: 'smooth' });
    } catch { /* stays */ }
  };
  const view = el?.ownerDocument?.defaultView, calm = (() => { try { return parseFloat(view!.getComputedStyle(el!).getPropertyValue('--cx-motion')) === 0; } catch { return false; } })();
  if (opening) go(false);
  settling.off?.(); settling.late?.forEach(clearTimeout);
  settling.late = opening ? [800, 1400, 2200].map((ms) => setTimeout(() => { if (el?.classList.contains('gpfocus')) go(false); }, ms)) : [];
  clearTimeout(settling.a); clearTimeout(settling.b); clearTimeout(settling.c);
  settling.a = setTimeout(() => { go(!calm && !opening && !quickDown); aside(!calm && !opening); }, 0); settling.b = setTimeout(() => { go(false); aside(false); }, 420);
  settling.c = setTimeout(() => { if (el?.classList.contains('gpfocus')) { go(false); aside(false); } }, 1000);
}
/** Two presses closer than this: a button held, or pressed as fast as one can. */
const QUICK_MS = 250;
const settling: { /** the last focus: when, on which shelf, and whether the one before was on it too */ at: number; shelf?: Element | null; same?: boolean; a?: ReturnType<typeof setTimeout>; b?: ReturnType<typeof setTimeout>; c?: ReturnType<typeof setTimeout>; late?: ReturnType<typeof setTimeout>[]; off?: () => void } = { at: 0 };

/** Of `list`, the element nearest to the column of `at`. */
export function nearest(list: readonly HTMLElement[], at: HTMLElement): HTMLElement | null {
  const r = at.getBoundingClientRect(), x = r.left + r.width / 2;
  let best: HTMLElement | null = null, gap = Infinity;
  for (const t of list) { const q = t.getBoundingClientRect(), d = Math.abs(q.left + q.width / 2 - x); if (d < gap) { gap = d; best = t; } }
  return best;
}
/** The tile of the next (`step` 1) or previous (-1) shelf of tiles nearest to the column of `at` (a tile, a row's « Tout voir »), null when there is
 *  none (the last shelf, a list of lines, the top: Steam or the page's edge decide). */
export function rowNeighbour(at: HTMLElement | null, step: 1 | -1): HTMLElement | null {
  try {
    const tile = (at?.closest('[data-nd-tile]') || at?.closest('[data-nd-all]') || null) as HTMLElement | null;
    const shelf = tile?.closest('[data-nd-shelf]');
    if (!tile || !shelf || tile.hasAttribute('data-cx-row')) return null;
    const all = [...(shelf.parentElement?.querySelectorAll(':scope > [data-nd-shelf]') || [])];
    const next = all[all.indexOf(shelf) + step];
    if (!next) return null;
    const tiles = [...next.querySelectorAll('[data-nd-tile]')] as HTMLElement[];
    if (!tiles.length || tiles[0].hasAttribute('data-cx-row')) return null;
    return nearest(tiles, tile);
  } catch { return null; }
}

// ▲ ▼ from a tile to the next row of tiles: the tile under the same column (rows scroll apart; Steam's own guess went to the
// row's first tile, or to the last one focused there). Taken by the row itself, before Steam moves between rows.
const UP = Number((GamepadButton as any)?.DIR_UP ?? 9), DOWN = Number((GamepadButton as any)?.DIR_DOWN ?? 10);
function sameColumn(e: any): boolean {
  const b = Number(e?.detail?.button);
  if (b !== UP && b !== DOWN) return false;
  const at = (e?.target?.ownerDocument || (typeof document !== 'undefined' ? document : null))?.activeElement as HTMLElement | null;
  const to = rowNeighbour(at, b === DOWN ? 1 : -1);
  if (!to) return false;
  cxTakeFocus(to, '');
  return true;
}

/** Whether a shelf's tiles come from more than one place (their pills say where each one is). */
export const mixedPlaces = (list: Merged[]) => new Set(list.map((t) => placeWords(t.offers[0], true))).size > 1;

/** The height of a shelf: its title, its covers, their two lines of title (storeLayout.shelfPage); of large tiles, theirs. */
export const shelfHeight = (large?: Large) => { const { shelf: m, s } = storeMeasure(); return large ? m.covers - m.shelf + large.h + wordsHeight(s) - (TILE.title * s * (2 - large.lines)) / 2 : m.foot - m.shelf; };
/** A shelf below the first two is skipped by the browser while it is off the screen (content-visibility): its style and layout
 *  are not computed again at each change of the page (a rubric opened by LB / RB, Steam's own invalidations of the whole
 *  window). A shelf the focus enters is drawn at once (the browser draws what holds the focus). Such a box cuts what leaves it: it
 *  reaches RING px further on each side, for the ring of its first and last tiles. Its height is known whatever it holds. */
export function offScreen(row: number): CSSProperties {
  return row < 2 ? {} : { marginInline: -RING, paddingInline: RING, contentVisibility: 'auto', containIntrinsicSize: `auto ${Math.round(shelfHeight())}px` } as CSSProperties;
}
/** What the page answers to a press of the player's (« Ajouté à À suivre », « Jeu masqué »), said on the line it is about, in place of its count:
 *  never a notification, never over anything. `short`: where the line has no room for the rest. */
export type Note = { text: string; short: string };
const SAID_CSS = '@keyframes nd-said{from{opacity:0}to{opacity:1}}';
export const SaidLine = ({ words }: { words: string }) => <span role="status" data-nd-said-now="" style={{ display: 'inline-flex', alignItems: 'baseline', gap: 8, minWidth: 0, maxWidth: '100%', color: cx.text, fontWeight: 500, animation: `nd-said ${cxDur('base')} ${cx.ease} both` }}>
  <style>{SAID_CSS}</style><FaCheck aria-hidden="true" style={{ flex: '0 0 auto', alignSelf: 'center', width: '0.85em', height: '0.85em', color: cx.ok }} /><span style={{ minWidth: 0 }}>{words}</span></span>;
/** The words of a note that hold on a line of `room` px beside its title. */
export const saidIn = (note: Note, title: string, room: number) => (lineWidth(title) * 1.375 + lineWidth(note.text) + 110 <= room ? note.text : note.short);
/** « 24 jeux », beside a shelf's title. */
export const countWords = (n: number) => tr(`${n} ${n > 1 ? 'jeux' : 'jeu'}`, `${n} ${n === 1 ? 'game' : 'games'}`);
/** « 2 / 9 »: where a shelf stands in a page of `of` shelves (said from three shelves on, never alone). */
export const whereWords = (row: number, of: number) => (of >= 3 && row >= 0 && row < of ? `${row + 1} / ${of}` : '');
type ShelfProps = { title: string; list: Merged[]; /** how many games its title says, when the shelf holds only the first ones */ count?: number; row: number; rubric: Rubric; version?: string; /** how many shelves the page has (« 2 / 9 ») */ of?: number; /** its source's id, when it has one (the lines say that offer's facts) */ place?: string; mixed?: boolean; noSpread?: boolean;
  onY?: TileProps['onY']; yWords?: string; /** Steam's chart: each tile says its place among the games shown */ ranked?: boolean; /** a tile that is no game, before the first */ lead?: ReactNode; evening?: boolean; /** its category, whole: « Tout voir » after its last tile */ all?: { id: string; n: number }; /** said quietly after its count (« sur Steam »): never in its title */ note?: string; /** the store's window: large tiles, three across */ large?: boolean; /** what the page answers to a press on one of its games */ said?: Note };
/** A shelf: its title and how many games it holds, then its tiles in a row that scrolls sideways. */
function ShelfView({ title, list, row, rubric, place, mixed, noSpread, onY, yWords, ranked, lead, evening, all, note, said, of = 0, count: total, large: broad }: ShelfProps) {
  const shown = noSpread ? list : spread(list, hasPicture);
  const { s, shelf: m, large: big } = storeMeasure(), w = broad ? big.w : m.tile.w;
  // the tiles mount eight by eight: those the screen shows and one batch more in the frames after LB / RB, the rest at the
  // page's rest, one batch per moment of rest, never sooner than 700 ms after the shelf came (a shelf of 60 owned games never
  // draws in the frames of a press), one by one a second later on a page that never rests; the tile the focus comes back to is
  // always in the first batch, and a focus near the last tile mounted brings the next batch at once
  const [count, setCount] = useState(() => (all && kept.all === all.id ? shown.length : Math.max(TILES_FIRST, shown.findIndex((t) => t.key === kept.tile) + 1)));
  const [arrivals] = useState(() => { const a = makeArrivals(); a.press(); return a; });
  useEffect(() => {
    const step = rowsStep(count, shown.length, TILES_FIRST + TILES_NEXT);
    if (step !== 'idle') arrivals.whole();
    if (step === 'none') return undefined;
    if (step === 'frame') { const f = requestAnimationFrame(() => setCount((n) => n + TILES_NEXT)); return () => cancelAnimationFrame(f); }
    return warmRubrics(['tiles'], () => { arrivals.came(); setCount((n) => n + TILES_NEXT); }, { playing, activity: onGameActivity, gap: GAP,
      ...arrivals.next(), ...restOf(typeof window !== 'undefined' ? window : undefined) });
  }, [count, shown.length]);
  useEffect(() => {
    if (!shown.length) return;
    drawn.set(`${rubric}:${row}`, shown);
    if (row <= 1) askRow(rubric, row);
  }, [rubric, row, shown[0]?.key, shown.length]);
  if (!list.length && !lead) return null;
  // one number a shelf: the one its « Tout voir » says (« 104 jeux », fourteen of them on the shelf)
  const number = all?.n ?? total ?? list.length;
  // what every tile would say alike (« Possédé » in « Possédés ») is said by the shelf's title, never under each cover
  const base: LineRules = { place, mixed: mixed ?? mixedPlaces(shown), quiet: quietOf(shown), evening }, sizes: LineRules = evening ? { ...base, size: sizeOfPage(shown, w, base) } : base, rules: LineRules = { ...sizes, form: formOfRow(shown, w, sizes) };
  // Steam's chart says its places on every tile or on none (a place said under one cover alone reads as a mistake)
  const rankAt = (t: Merged, n: number) => acts.rank(t) ?? n + 1;
  if (ranked) rules.ranks = shown.every((t, n) => !!underFor(acts.offered(t), w, rules, rankAt(t, n)).rank);
  // two games of one name: each says its console, its year or its place (read again with the facts: `version`)
  const notes = namesApart(shown, acts.year, french, acts.name), owns = ownNames(shown, notes, w);
  const large: Large | undefined = broad ? { h: big.h, lines: shown.some((t) => lineWidth(nameWith(nameTypo(acts.name(t), french), notes.get(t.key)), 400) > w) ? 2 : 1 } : undefined;
  return <section data-nd-shelf={row} data-nd-broad={broad ? '' : undefined} style={{ height: shelfHeight(large), flex: '0 0 auto', ...offScreen(row) }}>
    {large ? <style>{LARGE_CSS}</style> : null}
    <h2 style={{ margin: 0, height: SHELF.title * s, lineHeight: `${SHELF.title * s}px`, display: 'flex', alignItems: 'baseline', gap: 12, fontSize: cxFont('title'), fontWeight: 500, color: cx.text, whiteSpace: 'nowrap', overflow: 'hidden' }}>
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{title}</span>
      {said ? <span style={{ flex: '0 1 auto', minWidth: 0, overflow: 'hidden', fontSize: cxFont('meta') }}><SaidLine words={saidIn(said, title, storeMeasure().w - RAIL - 2 * PAGE)} /></span>
        : number > 1 || note ? <span data-nd-count="" style={{ flex: '0 0 auto', fontSize: cxFont('meta'), fontWeight: 400, color: cx.dim }}>{[number > 1 ? countWords(number) : '', note || ''].filter(Boolean).join(' · ')}</span> : null}
      {whereWords(row, of) ? <span data-nd-where="" aria-hidden="true" style={{ flex: '0 0 auto', marginLeft: 'auto', fontSize: cxFont('meta'), fontWeight: 400, color: cx.dim, fontVariantNumeric: 'tabular-nums' }}>{whereWords(row, of)}</span> : null}</h2>
    {/* The row scrolls sideways, so it clips its content on every side — RING px of room around the tiles (taken back by a
        negative margin: the row stays aligned with its title) keep the focused tile's ring and its growth whole; the tile
        that follows the last one shown starts past the column's edge */}
    <Focusable flow-children="row" onGamepadDirection={sameColumn} className="cx-scroll" style={{ display: 'flex', gap: TILE.gap, overflowX: 'auto', alignItems: 'flex-start',
      padding: `${RING_TOP}px ${RING}px 0`, margin: `${SHELF.toCovers - RING_TOP}px -${RING}px 0`, scrollPaddingInline: RING }}>
      {lead}
      {shown.slice(0, count).map((t, n) => <Tile key={t.key} t={t} w={w} large={large} rules={rules} row={row} rubric={rubric} onY={onY} yWords={yWords} note={notes.get(t.key)} own={owns.get(t.key)} rank={ranked ? rankAt(t, n) : undefined}
        onFocusTile={() => { preloadAround(shown, n); if (n + 3 >= count) setCount((c) => Math.max(c, n + 1 + TILES_NEXT)); }} />)}
      {all && count >= shown.length ? <PlainTile key="all" w={m.tile.w} large={large} icon="all" data="data-nd-all" rows id={all.id} words={tr('Tout voir', 'See all')} note={countWords(all.n)} said={tr(`Tout voir · ${countWords(all.n)}`, `See all · ${countWords(all.n)}`)}
        ok={tr('Tout voir', 'See all')} onPress={() => acts.all(all.id, row)} onFocusTile={(el) => { nav.last = 'tile'; nav.row = row; kept.all = ''; focusRow(rubric, row); keepRow(el); }} /> : null}
    </Focusable>
  </section>;
}

// ---- a page of results ----------------------------------------------------------------------------------------------------

/** What stands in a page of results: the genre the words name, before the first game; the games; the tile of the files after the last one (alone
 *  on its page when the others are full). */
export const LISTED = '[data-nd-tile],[data-nd-files],[data-nd-lead]';
/** One page of results: two whole rows, no scroll (storeLayout.listPage). ▼ from the second row turns to the next page, ▲ from the
 *  first one goes back to the page before (the field, on the first page: Steam's own way), each in the same column; a button held
 *  stops at the edge. LT / RT turn the page from anywhere on it. `rules`: what the lines leave out or say of the places (as their shelf
 *  does), `ranked`: Steam's chart in its order, `onTop`: ▲ from the first row of the first page (a bar above it). `last`: a tile that is no game after the last result (« Voir aussi 11
 *  fichiers »); `lead`: one before the first result, on the first page (« Genre : Course »). */
export function Results({ list, page, pages, onPage, rubric, last, lead, rules: base = { mixed: true }, ranked, onTop, version: _v }: { list: Merged[]; rules?: LineRules; ranked?: boolean; onTop?: (at: HTMLElement | null) => void; page: number; pages: number; onPage: (page: number, row: number, col: number) => void; rubric: Rubric; last?: ReactNode; lead?: ReactNode; version?: string }) {
  const { list: m, w, h, legend } = storeMeasure(), one = lead ? 1 : 0, first = page ? 0 : one, at = list.slice(Math.max(0, page * m.size - one), (page + 1) * m.size - one), total = one + list.length + (last ? 1 : 0);
  const cells = Math.min(m.size, total - page * m.size);
  useEffect(() => { if (at.length) { drawn.set(`${rubric}:0`, at); askRow(rubric, 0); } }, [at[0]?.key, at.length, page]);
  const notes = namesApart(at, acts.year, french, acts.name), owns = ownNames(at, notes, m.tile.w), sizes: LineRules = { ...base, size: sizeOfPage(at, m.tile.w, base) }, rules: LineRules = { ...sizes, form: formOfRow(at, m.tile.w, sizes) };
  const rankAt = (t: Merged, n: number) => acts.rank(t) ?? page * m.size + n + 1;
  if (ranked) rules.ranks = at.every((t, n) => !!underFor(acts.offered(t), m.tile.w, rules, rankAt(t, n)).rank);
  const LT = Number((GamepadButton as any)?.TRIGGER_LEFT ?? 7), RT = Number((GamepadButton as any)?.TRIGGER_RIGHT ?? 8);
  const turn = (e: any, row: number) => {
    const b = Number(e?.detail?.button), down = b === DOWN, col = colOf(e, m.columns);
    if (sameColumn(e)) return true;
    if (down && row === LIST.rows - 1 || down && cells <= m.columns) { if (page + 1 < pages && !e?.detail?.is_repeat) onPage(page + 1, 0, col); return true; }
    if (b === UP && row === 0 && page === 0 && onTop) { onTop((e?.target?.ownerDocument?.activeElement as HTMLElement | null) || null); return true; }
    if (b === UP && row === 0 && page > 0) { if (!e?.detail?.is_repeat) onPage(page - 1, LIST.rows - 1, col); return true; }
    return false;
  };
  const words = pages > 1 ? { actionDescriptionMap: { ...(page > 0 ? { [LT]: tr('Page', 'Page') } : {}), ...(page + 1 < pages ? { [RT]: tr('Page', 'Page') } : {}) } } : {};
  return <Focusable data-nd-grid={page} flow-children="column" {...words} onButtonDown={(e: any) => {
    const b = Number(e?.detail?.button), to = b === LT ? page - 1 : b === RT ? page + 1 : -1;
    if (pages < 2 || (b !== LT && b !== RT)) return;
    try { e.preventDefault?.(); e.stopPropagation?.(); } catch { /* a plain event */ }
    // the same row and column on the next page (bounded by onPage when it holds fewer)
    if (to >= 0 && to < pages && !e?.detail?.is_repeat) onPage(to, rowOfFocus(e), colOf(e, m.columns));
  }} style={{ position: 'relative', height: h - legend - LIST.top, flex: '0 0 auto' }}>
    {Array.from({ length: Math.ceil(cells / m.columns) }, (_, r) => <div key={r} data-nd-shelf={r} style={{ position: 'absolute', left: 0, right: 0, top: r * m.row }}>
      <Focusable flow-children="row" onGamepadDirection={(e: any) => turn(e, r)} style={{ display: 'flex', gap: LIST.gap }}>
        {first && !r ? lead : null}
        {at.slice(Math.max(0, r * m.columns - first), (r + 1) * m.columns - first).map((t, n) => <Tile key={t.key} t={t} w={m.tile.w} rules={rules} row={r} rubric={rubric} rank={ranked ? rankAt(t, r * m.columns + n) : undefined} note={notes.get(t.key)} own={owns.get(t.key)} quietMenu={pages > 1 && w < NARROW} />)}
        {last && cells > at.length + first && r === Math.floor((at.length + first) / m.columns) ? last : null}
      </Focusable></div>)}
  </Focusable>;
}
const rowOfFocus = (e: any): number => {
  try {
    const a = (e?.target?.ownerDocument || document).activeElement as HTMLElement | null, row = a?.closest(LISTED)?.closest('[data-nd-shelf]');
    return Math.max(0, Number(row?.getAttribute('data-nd-shelf')) || 0);
  } catch { return 0; }
};
const colOf = (e: any, columns: number): number => {
  try {
    const a = (e?.target?.ownerDocument || document).activeElement as HTMLElement | null, tile = a?.closest(LISTED), row = tile?.closest('[data-nd-shelf]');
    return Math.max(0, Math.min(columns - 1, [...(row?.querySelectorAll(LISTED) || [])].indexOf(tile as Element)));
  } catch { return 0; }
};
// What a shelf draws of a tile and does with it: the same words, pictures, offers and their states — a shelf made again from the
// same answers (a source that spoke for nothing, another source's shelf changed) is not drawn again
const sameArt = (a: Merged['art'], b: Merged['art']) => a === b || (a?.portrait === b?.portrait && a?.landscape === b?.landscape && a?.hero === b?.hero);
const sameOffer = (a: Offer, b: Offer) => a === b || (a.verb === b.verb && a.item.source === b.item.source && a.item.id === b.item.id && a.item.state === b.item.state
  && a.item.progress === b.item.progress && a.item.form === b.item.form && (a.item.facts || []).join('\n') === (b.item.facts || []).join('\n'));
export const sameTile = (a: Merged, b: Merged): boolean => a === b || (a.key === b.key && a.title === b.title && a.platform === b.platform && a.year === b.year && a.steam === b.steam
  && a.form === b.form && a.here === b.here && a.pc === b.pc && sameArt(a.art, b.art) && a.offers.length === b.offers.length && a.offers.every((o, n) => sameOffer(o, b.offers[n]))
  && (a.consoles || []).join() === (b.consoles || []).join() && (a.linked || []).map((l) => l.key).join('\n') === (b.linked || []).map((l) => l.key).join('\n')
  && (a.addons || []).map((l) => l.key).join('\n') === (b.addons || []).map((l) => l.key).join('\n'));
const sameList = (a: Merged[], b: Merged[]) => a.length === b.length && a.every((t, n) => sameTile(t, b[n]));
export const Shelf = memo(ShelfView, (a, b) => a.title === b.title && a.row === b.row && a.of === b.of && a.rubric === b.rubric && a.version === b.version && a.mixed === b.mixed && a.place === b.place
  && a.noSpread === b.noSpread && a.note === b.note && a.said === b.said && a.ranked === b.ranked && a.onY === b.onY && !a.lead === !b.lead && a.evening === b.evening && a.all?.id === b.all?.id && a.all?.n === b.all?.n && a.count === b.count && a.large === b.large && sameList(a.list, b.list));
