// A game's sheet in Découvrir (sheetModel.ts says what; this draws it), on the kit's sheet (CxSheet: the top bar, the legend, B, Y, ≡, the
// focus given to `data-cx-sheet-main` and given back at the end). Its first screen says everything that decides (shared/storeLayout.ts
// sheetPage: the same measures in the Catalogue): the scene, four cells, four captures, the next section's title.
//  - the scene: the picture to the edge of the screen, the logo or the title, what the player has already, two lines of facts, the
//    description. A game without any wide picture: its cover on the left, a capture whole on the right — never one stretched, never
//    the same capture twice. A game of which only a cover is known: the cover, the cells beside it, then more games of its console.
//  - the cells: the ways to get the game (the recommended one first: it has the focus), then sure facts. A way that comes late takes a
//    free cell; it never moves the one in focus. More than four ways: the fourth cell leads to « Autres sources ».
//  - the captures: A enlarges the one in focus. Fewer than four: facts beside them.
// ▲ on a cell or on the first row is an edge, LB / RB do nothing (the Catalogue's sheet the same). Nothing moves under the focus. Only
// opacity moves. Every colour is a token with its fallback (cx.*): the same drawing with and without the theme. No plugin's name.
import { CSSProperties, ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Focusable, GamepadButton } from '@decky/ui';
import { FaBookmark, FaBoxOpen, FaCheck, FaDesktop, FaGamepad, FaGift, FaLayerGroup, FaSteam, FaStore } from 'react-icons/fa';
import { CxSheet, CxSheetSection, CxSheetStop, CxOffer, CX_LEGEND_ROOM, cx, cxDur, cxFont, cxLegend, cxMix, cxSpace, cxStoreWord, cxTakeFocus, useCxTopBar } from './ui/console';
import { NARROW, PAGE, SCENE, SHEET, SHELF, TILE, wordsHeight } from './shared/storeLayout';
import { Head, Pieces, type StageLook, Veil, Art, pictureOf, sceneShown, shortAbout, useWords } from './discoverStage';
import { type Fact } from './storeOffers';
import { type Group, type OfferRow, type SheetModel, type Told, type Way, type Yours, IN_ENGLISH, saidOnce, sheetModel } from './sheetModel';
export type { OfferRow };
import type { Merged, Offer, Prefer } from './storeMerge';
import { Card, type Note, PlainTile, SaidLine, Tag, Tile, type Doors } from './discoverTiles';
import { type Measure, lineWidth, useStoreMeasure } from './storeMeasure';
import { type Scene, fills, isSnap } from './widePicture';
import { french, tr } from './i18n';
import { keepHeadings } from './keepHeading';
import { type Friends, friendsCounts, friendsOf, steamAppId } from './steamFriends';

/** « Amis qui possèdent ce jeu », the Catalogue's section of the same game (its title, its line of counts, the friends as the
 *  kit's people: a round avatar, the name, the state, the one playing first in the accent); nothing when Steam says nothing or
 *  no friend owns the game. Read while the sheet is open only, again when a friend's state changes. */
function FriendsSection({ appid }: { appid: number }) {
  const [f, setF] = useState<Friends | null>(null);
  useEffect(() => {
    if (!appid) return undefined;
    let alive = true, seq = 0, timer: ReturnType<typeof setTimeout> | undefined;
    const w = globalThis as any;
    const read = () => { const n = ++seq; void friendsOf(appid, w.SteamClient, w.friendStore).then((x) => { if (alive && n === seq) setF(x); }); };
    read();
    let sub: any;
    try { sub = w.friendStore?.m_FriendsUIFriendStore?.AddPersonaStateChangedCallback?.(() => { if (timer) clearTimeout(timer); timer = setTimeout(read, 200); }); } catch { sub = undefined; }
    return () => { alive = false; seq++; if (timer) clearTimeout(timer); try { if (typeof sub === 'function') sub(); else sub?.Unregister?.(); } catch { /* gone */ } };
  }, [appid]);
  if (!f) return null;
  const meta = { margin: 0, fontSize: cxFont('meta'), color: cx.dim, lineHeight: 1.35 } as const;
  const more = f.total - f.members.length;
  return <CxSheetSection name="friends" title={tr('Amis qui possèdent ce jeu', 'Friends who own this game')}>
    <div data-nd-friends="" style={{ display: 'flex', flexDirection: 'column', gap: cxSpace('m') }}>
      <p style={meta}>{tr(friendsCounts(f, true), friendsCounts(f, false))}</p>
      {f.members.length > 0 && <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: cxSpace('m') }}>
        {f.members.map((m) => <li key={m.key} data-nd-friend-state={m.playing ? 'playing' : m.online ? 'online' : 'offline'} style={{ display: 'flex', alignItems: 'center', gap: cxSpace('m'), minWidth: 0 }}>
          {m.avatar ? <img src={m.avatar} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={(e: any) => { e.currentTarget.style.visibility = 'hidden'; }}
            style={{ width: 48, height: 48, borderRadius: '50%', flex: '0 0 auto', objectFit: 'cover', background: cx.surface, boxShadow: m.playing ? `0 0 0 2px ${cx.accent}` : 'none' }} />
            : <span aria-hidden="true" style={{ width: 48, height: 48, borderRadius: '50%', flex: '0 0 auto', background: cx.surface }} />}
          <div style={{ minWidth: 0 }}><div style={{ fontSize: cxFont('body'), color: cx.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.name || tr('Ami Steam', 'Steam friend')}</div>
            <div style={{ ...meta, color: m.playing ? cx.accent : cx.dim }}>{m.playing ? tr('Joue à ce jeu', 'Playing this game') : m.online ? tr('En ligne', 'Online') : tr('Hors ligne', 'Offline')}</div></div>
        </li>)}
      </ul>}
      {more > 0 && f.members.length > 0 && <p style={meta}>{tr(`Et ${more} ${more > 1 ? 'autres' : 'autre'}`, `And ${more} more`)}</p>}
      <p style={meta}>{tr('Jouer avec eux dépend de l’édition installée : une édition sans jeu en ligne Steam ne les rejoint pas.', 'Playing with them depends on the installed edition: one without Steam online play cannot join them.')}</p>
    </div>
  </CxSheetSection>;
}

/** The legend's height (Steam's footer), which the sheet stops above (the kit's). */
const LEGEND = CX_LEGEND_ROOM;

/** The screenshots enlarged, one at a time on the full ink: ◀ ▶ go from one to the next, B closes (the focus back on the row). */
function Viewer({ shots, at, onClose }: { shots: string[]; at: number; onClose: (doc: Document | null, n: number) => void }) {
  const [n, setN] = useState(at);
  const ref = useRef<HTMLDivElement>(null);
  const top = useCxTopBar(ref);
  useEffect(() => { const t = setTimeout(() => cxTakeFocus(ref.current, ''), 0); return () => clearTimeout(t); }, []);
  const left = Number((GamepadButton as any)?.DIR_LEFT ?? 11), right = Number((GamepadButton as any)?.DIR_RIGHT ?? 12);
  return <Focusable ref={ref} data-nd-viewer="" noFocusRing onActivate={() => undefined} onCancelButton={(e: any) => { try { e?.stopPropagation?.(); } catch { /* plain */ } onClose(ref.current?.ownerDocument || null, n); }}
    onGamepadDirection={(e: any) => { const b = Number(e?.detail?.button); if (b === left) { setN((x) => Math.max(0, x - 1)); return true; } if (b === right) { setN((x) => Math.min(shots.length - 1, x + 1)); return true; } return true; }}
    onOptionsButton={() => undefined} onMenuButton={() => undefined} {...cxLegend({ ok: '', cancel: tr('Fermer', 'Close'), y: '', menu: '' })}
    style={{ position: 'fixed', inset: 0, top, bottom: LEGEND, zIndex: 14, background: cx.ink, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      gap: cxSpace('m'), outline: 'none' }}>
    <img key={shots[n]} src={large(shots[n])} alt="" draggable={false} onError={(e: any) => { if (e.currentTarget.src !== shots[n]) e.currentTarget.src = shots[n]; }}
      style={{ maxWidth: 'min(1404px, calc(100% - 96px))', maxHeight: 'calc(100% - 72px)', aspectRatio: '16 / 9', objectFit: 'contain', borderRadius: cx.radius,
        transition: `opacity ${cxDur('fast')} ${cx.ease}` }} />
    <div aria-hidden="true" style={{ fontSize: cxFont('meta'), color: cx.dim, fontVariantNumeric: 'tabular-nums' }}>{`${n + 1} / ${shots.length}`}</div>
  </Focusable>;
}

export type SheetProps = { t: Merged; told: () => Told; yours: Yours | undefined; prefer: Prefer; prices: boolean; locale: string;
  look: (t: Merged) => StageLook; listen: (f: () => void) => () => void; onClose: () => void; onOffer: (o: Offer) => void; onY?: () => void; /** ≡: the game's own menu */ onOptions: () => void;
  /** the offer to give the focus back to (B from a source's page) */ focusOffer?: string;
  /** more games to show under it: those of its console, those of its genres (already known: nothing is asked) */ more?: { title: string; list: Merged[]; all?: () => void }; onMore?: (t: Merged) => void;
  /** what the games of its row do (the page's doors would act on the page hidden under the sheet) */ doors?: Doors;
  /** « Dans votre liste À suivre », then what came to it since: when the player keeps an eye on it */ eye?: string[]; /** what the page answers to a press: about the sheet's game, or one of its row */ note?: (Note & { where: 'sheet' | 'more' }) | null };

/** One way to get the game, as the kit draws it (CxOffer): its place, its own state, its key figure, A its verb. */
function Line({ row, onOffer, addon }: { row: OfferRow; onOffer: (o: Offer) => void; addon?: boolean }) {
  return <CxOffer id={row.key} place={row.label} state={row.line} figure={row.figure.map((g) => ({ text: g.text, ...(g.tone === 'accent' || g.tone === 'strike' ? { tone: g.tone } : {}) }))}
    verb={row.verb} off={row.off || !row.verb} onActivate={() => onOffer(row.offer)} addon={addon} />;
}


const UP = Number((GamepadButton as any)?.DIR_UP ?? 9);
const ICONS: Record<string, typeof FaStore> = { steam: FaSteam, gamedeck: FaStore, romdeck: FaGamepad, library: FaDesktop, freeloader: FaGift, skullkey: FaBoxOpen };
// (the sheet takes the whole place of the page in one frame: faded in over nothing, as the kit does it, it showed an instant of black)
const CELL_CSS = `.cx-sheet{opacity:1 !important;transition:none !important;}
@keyframes nd-late{from{opacity:0}to{opacity:1}}
.nd-cell-focus{background:color-mix(in srgb, ${cx.accent} 22%, ${cx.raised}) !important;box-shadow:${cx.ringArt} !important;}
.nd-cell-focus [data-nd-dim]{color:${cx.text} !important;}`;
const cellBox = (m: Measure): CSSProperties => ({ height: m.sheet.offersFoot - m.sheet.offers, boxSizing: 'border-box', minWidth: 0, padding: `12px ${m.narrow ? 13 : 16}px`, display: 'grid',
  gridTemplateRows: `${22 * m.s}px ${30 * m.s}px ${22 * m.s}px`, rowGap: 5, alignItems: 'center', whiteSpace: 'nowrap' });
const big = (m: Measure): string => `calc(${cxFont('body')} * ${m.narrow ? 1 : 1.11})`;
const dim: CSSProperties = { color: cx.dim, fontSize: cxFont('meta'), overflow: 'hidden', textOverflow: 'ellipsis' };
/** One line of a cell that never ends in « … »: smaller when its box is too narrow, down to 16 px — measured again whenever the sheet is
 *  drawn (its cells narrow when it turns out little is known of the game: « Coopération locale » stayed cut) and whenever its box
 *  changes (the cover beside the cells comes later than them and takes its width from them). */
function Fit({ text, m, style }: { text: string; m: Measure; style?: CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null), fit = useRef(() => undefined as void);
  fit.current = () => {
    const el = ref.current;
    if (!el) return;
    el.style.fontSize = big(m);
    const room = el.clientWidth, need = el.scrollWidth;
    if (room > 0 && need > room) try { el.style.fontSize = `${Math.max(16, Math.floor((parseFloat(el.ownerDocument.defaultView!.getComputedStyle(el).fontSize) * room / need) * 10) / 10)}px`; } catch { /* as drawn */ }
  };
  useLayoutEffect(() => fit.current());
  useEffect(() => {
    const el = ref.current, Watch = (el?.ownerDocument.defaultView as any)?.ResizeObserver as typeof ResizeObserver | undefined;
    if (!el || !Watch) return undefined;
    const o = new Watch(() => fit.current());   // (the box is its cell's: the letters never change it)
    o.observe(el);
    return () => o.disconnect();
  }, []);
  return <div ref={ref} style={{ minWidth: 0, fontSize: big(m), fontWeight: 500, lineHeight: `${30 * m.s}px`, whiteSpace: 'nowrap', overflow: 'hidden', ...style }}>{text}</div>;
}

/** A way to get the game: its place, its verb and its figure, what goes with it. A does its verb. */
function WayCell({ way, m, main, onOffer, onFocus }: { way: Way; m: Measure; main?: boolean; onOffer: (o: Offer) => void; onFocus: () => void }) {
  // a verb of a whole line leaves the figure to the line under it (« Voir dans la bibliothèque », « Possédé · … »)
  const { row } = way, tight = m.big && m.narrow, long = way.row.verb.length > 20, face = long ? { ...way.face, figure: '', detail: [way.face.figure, way.face.detail].filter(Boolean).join(' · ') } : tight ? { ...way.face, was: undefined } : way.face, Icon = ICONS[face.source] || FaStore, verb = row.verb || face.figure, off = row.off || !row.verb;
  return <Focusable data-cx-offer={row.key} data-nd-cell="way" {...(main ? { 'data-cx-sheet-main': '' } : {})} className="cx-item" focusClassName="nd-cell-focus" noFocusRing autoFocus={main} preferredFocus={main}
    onGamepadFocus={onFocus} onActivate={() => { if (!off) onOffer(row.offer); }} {...cxLegend({ ok: off ? '' : row.verb })} aria-label={[face.place, row.verb, face.tag, face.figure, face.until || face.detail].filter(Boolean).join(', ')}
    style={{ ...cellBox(m), gridTemplateColumns: 'minmax(0, 1fr) auto', columnGap: m.narrow ? 6 : 12, borderRadius: TILE.radius, background: cx.raised, color: cx.text }}>
    <span data-nd-dim="" style={{ ...dim, display: 'flex', alignItems: 'center', gap: 8, ...(face.tag ? {} : { gridColumn: '1 / 3' }) }}>{tight && face.tag ? null : <Icon aria-hidden="true" style={{ flex: '0 0 auto', width: 16, height: 16 }} />}<span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{face.place}</span></span>
    {face.tag ? <span style={{ textAlign: 'right' }}><Tag>{face.tag}</Tag></span> : null}
    <Fit text={verb} m={m} />
    <span data-nd-figure="" style={{ fontSize: big(m), fontWeight: 500, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{verb === face.figure ? '' : face.figure}</span>
    <span data-nd-dim="" style={{ ...dim, gridColumn: face.was ? undefined : '1 / 3' }}>{(m.big && face.was && face.brief?.until) || face.until || face.detail || ''}</span>
    {face.was ? <span data-nd-dim="" style={{ ...dim, textAlign: 'right', textDecoration: 'line-through', fontVariantNumeric: 'tabular-nums' }}>{face.was}</span> : null}
  </Focusable>;
}
/** « 3 autres sources »: past four ways, the fourth cell goes to their section. */
function MoreCell({ n, m, onPress, onFocus }: { n: number; m: Measure; onPress: () => void; onFocus: () => void }) {
  return <Focusable data-nd-cell="more" className="cx-item" focusClassName="nd-cell-focus" noFocusRing onGamepadFocus={onFocus} onActivate={onPress} {...cxLegend({ ok: tr('Voir', 'View') })}
    style={{ ...cellBox(m), borderRadius: TILE.radius, background: cx.raised, color: cx.text }}>
    <span data-nd-dim="" style={{ ...dim, display: 'flex', alignItems: 'center', gap: 8 }}><FaLayerGroup aria-hidden="true" style={{ width: 16, height: 16 }} />{cxStoreWord('others')}</span>
    <Fit text={tr(`${n} autres sources`, `${n} other sources`)} m={m} /><span data-nd-dim="" style={dim}>{tr('Plus bas sur la fiche', 'Further down the page')}</span>
  </Focusable>;
}
function FactCell({ fact, m }: { fact: Fact; m: Measure }) {
  return <div data-nd-cell="fact" data-nd-fact={fact.id} style={{ ...cellBox(m), paddingLeft: 20, borderLeft: `1px solid ${cx.line}`, gridTemplateColumns: 'minmax(0, 1fr)' }}>
    <span style={dim}>{fact.label}</span><Fit text={fact.value} m={m} style={{ color: cx.text }} /><span style={dim}>{fact.detail || ''}</span></div>;
}

/** What goes above the sheet's first section after the first screen: 24 px, the title's own height. */
const Sections = ({ children }: { children: ReactNode }) => <div style={{ marginTop: `calc(${SHEET.toNext}px - ${cxSpace('xxl')})` }}>{children}</div>;

/** The ways with the cell each one keeps: its source and its place, the second of the same place apart. */
export function placesOf(ways: readonly Way[]): (Way & { at: string })[] {
  const seen = new Map<string, number>();
  return ways.map((w) => { const p = `${w.row.offer.item.source}\n${w.row.label}`, n = seen.get(p) || 0; seen.set(p, n + 1); return { ...w, at: `${p}\n${n}` }; });
}

/** The description under the name, three lines at most. */
const sceneAbout = (model: SheetModel, m: Measure) => shortAbout(model.about.split('\n')[0], Math.floor((((m.w < NARROW ? 580 : 640) - 40) / (8.6 * m.s)) * 3 * 0.96) - (model.abroad ? IN_ENGLISH[0].length + 3 : 0));

/** In letters larger than the console’s own, the line does not hold both: the bookmark says the game is watched, the words what came to it. */
const newsFirst = (eye: string[], larger: boolean) => (larger && eye.length > 1 ? eye.slice(1) : eye);

type Mode = 'full' | 'boxed' | 'lean';
/** The sheet's scene and its cells. */
function First({ model, look, m, mode, scene, known, ways, cells, listen, onOffer, onMore, onFocus, eye, note }: { eye?: string[]; note?: Note; model: SheetModel; look: StageLook; m: Measure; mode: Mode; scene: Scene | null; /** the one the page under the sheet showed */ known?: Scene | null; ways: ReturnType<typeof placesOf>; cells: Fact[];
  listen: (f: () => void) => () => void; onOffer: (o: Offer) => void; onMore: () => void; onFocus: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [words, show] = useWords(box, look);
  useEffect(() => listen(() => show(look)), [listen, look]);
  useEffect(() => { show(look); }, [look]);
  const [lost, setLost] = useState('');
  const { s, sheet: g } = m, narrow = m.w < NARROW, lean = mode === 'lean', left = narrow ? 470 : 560;
  const height = lean ? leanScene(m) : g.scene, width = textWidth(m);
  const boxed = mode !== 'full', cover = boxed ? look.covers.find(Boolean) : undefined, lines = model.lines, last = m.big ? lines.slice(0, 1) : lines;
  const about = boxed ? '' : sceneAbout(model, m);
  const wayCells = <Focusable data-nd-cells="" flow-children="row" onGamepadDirection={(e: any) => Number(e?.detail?.button) === UP} style={{ display: 'grid', gap: SHEET.gap, marginTop: lean ? 20 : SHEET.toScene,
    gridTemplateColumns: lean ? ['minmax(0, 1.5fr)', 'minmax(0, 1fr)', 'minmax(0, 1.1fr)', 'minmax(0, 1.2fr)'].slice(0, ways.length + cells.length + (model.more ? 1 : 0)).join(' ') : 'repeat(4, minmax(0, 1fr))' }}>
    {ways.map((w, n) => <WayCell key={w.at} way={w} m={m} main={!n} onOffer={onOffer} onFocus={onFocus} />)}
    {model.more > 0 ? <MoreCell n={model.more} m={m} onPress={onMore} onFocus={onFocus} /> : null}
    {cells.map((f) => <FactCell key={f.id} fact={f} m={m} />)}
  </Focusable>;
  const text = <>
    <Head logo={words?.logo || null} title={model.title} ink={words?.ink} large lines={m.big && about ? 1 : 2} />
    {model.state ? <div data-nd-state="" style={{ display: 'flex', alignItems: 'center', gap: 9, marginTop: 8, fontSize: cxFont('body'), fontWeight: 500, lineHeight: `${24 * s}px`, color: cx.text }}>
      <FaCheck aria-hidden="true" data-nd-check="" style={{ width: 16, height: 16, color: cx.ok }} />{model.state}</div> : null}
    {note ? <div style={{ marginTop: 8, height: 24 * s, overflow: 'hidden', fontSize: cxFont('body'), lineHeight: `${24 * s}px` }}><SaidLine words={note.short} /></div>
      : eye?.length && !model.state ? <div data-nd-eye="" style={{ display: 'flex', alignItems: 'center', gap: 9, marginTop: 8, height: 24 * s, color: cx.text }}>
        <FaBookmark aria-hidden="true" style={{ flex: '0 0 auto', width: 14, height: 14, color: cx.accent }} /><Pieces pieces={newsFirst(eye, m.s > m.grow)} s={(24 * s) / 22} style={{ color: cx.text, fontWeight: 500 }} /></div> : null}
    {!lean && last.map((l, n) => <Pieces key={n} data={{ 'data-nd-facts-line': String(n) }} pieces={l} s={s} style={{ marginTop: n || model.state || eye?.length || note ? 4 : 10 }} />)}
    {about ? <div data-nd-scene-about="" style={{ marginTop: 14, maxWidth: width - 40, ...clamp(3), fontSize: cxFont('body'), lineHeight: `${26 * s}px`, color: cx.text }}>{model.abroad ? <span data-nd-english="" style={{ color: cx.dim }}>{tr(...IN_ENGLISH)} · </span> : null}<span lang={model.abroad ? 'en' : undefined}>{about}</span></div> : null}
  </>;
  // no cover, or one that does not load: the game's card, as its tile draws it — never an empty screen
  const picture = cover && lost !== cover ? <img data-nd-stage-cover="" src={cover} alt="" aria-hidden="true" draggable={false} onError={() => setLost(cover)}
    style={{ flex: '0 0 auto', height: '100%', width: 'auto', maxWidth: height - 12, objectFit: 'contain', borderRadius: TILE.radius, display: 'block' }} />
    : <div data-nd-stage-card="" aria-hidden="true" style={{ position: 'relative', flex: '0 0 auto', height: '100%', width: Math.round((height - 12) / TILE.ratio), borderRadius: TILE.radius }}><Card name={model.title} /></div>;
  return <div ref={box} data-nd-sheet-mode={mode} style={{ background: cx.ink }}>
    {mode === 'full' ? <div style={{ position: 'relative', height }}>
      <div aria-hidden="true" data-nd-stage-pictures="" style={{ position: 'absolute', left, right: -PAGE, top: 0, bottom: 0, overflow: 'hidden', opacity: scene ? 1 : 0, transition: `opacity ${cxDur('base')} ${cx.ease}` }}>
        <Art scene={scene} height={height} room={m.w - 2 * PAGE - left - 48} now={!!scene && scene === known} />{fills(scene) ? <Veil width={SCENE.veil + 80} /> : null}</div>
      <div data-nd-stage-text="" style={{ position: 'absolute', left: 0, bottom: 12, width }}>{text}</div>
    </div> : <div style={{ display: 'flex', gap: 32, height, paddingTop: 12, boxSizing: 'border-box' }}>
      {picture}
      <div data-nd-stage-text="" style={{ flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', paddingBottom: lean ? 0 : 12 }}>{text}{lean ? wayCells : null}</div>
      {!lean && scene?.kind === 'shot' ? <img data-nd-stage-art="shot" src={scene.url} alt="" aria-hidden="true" draggable={false} style={{ flex: '0 0 auto', borderRadius: TILE.radius, display: 'block', ...(isSnap(scene.url) ? sheetSnap(scene, height - 12) : { height: '100%', width: 'auto', maxWidth: '45%', objectFit: 'cover' }) }} /> : null}
    </div>}
    {lean ? null : wayCells}
  </div>;
}
/** An old console's screen beside a sheet's cover: as tall as the cover (never a small picture adrift in the ink), in the 4 : 3
 *  of its television or a handheld's own shape; its pixels kept square when it grows. */
export function sheetSnap(scene: { w: number; h: number }, height: number): CSSProperties {
  const ratio = scene.w <= 240 ? scene.w / scene.h : 4 / 3;
  return { height, width: Math.round(height * ratio), objectFit: 'fill', ...(scene.w < 480 ? { imageRendering: 'pixelated' } : {}) };
}
const clamp = (n: number): CSSProperties => ({ display: '-webkit-box', WebkitLineClamp: n, WebkitBoxOrient: 'vertical', overflow: 'hidden' });
const leanTile = (m: Measure) => (m.w - 2 * PAGE - 6 * TILE.gap) / (m.w < NARROW ? 6.15 : 7);
/** The scene of a game of which little is known: what the row of its console leaves it. */
const leanScene = (m: Measure) => m.h - m.top - m.legend - (SHELF.above + 2 * SHELF.title * m.s + SHELF.toCovers + leanTile(m) * TILE.ratio + wordsHeight(m.s) + SHELF.toNext + SHELF.air);

/** A row of games already known, under a sheet: A opens the sheet of the one in focus. */
function MoreRow({ title, list, w, all, onOpen, s, doors, note }: { note?: Note; title: string; list: Merged[]; w: number; all?: () => void; onOpen: (t: Merged) => void; s: number; doors?: Doors }) {
  return <section data-nd-more="">
    <h2 style={{ margin: 0, height: SHELF.title * s, lineHeight: `${SHELF.title * s}px`, fontSize: cxFont('title'), fontWeight: 500, color: cx.text }}>{title}{note ? <span style={{ marginLeft: 14, fontSize: cxFont('meta') }}><SaidLine words={note.text} /></span> : null}</h2>
    <Focusable flow-children="row" style={{ display: 'flex', gap: TILE.gap, marginTop: SHELF.toCovers }}>
      {list.map((t) => <Tile key={t.key} t={t} w={w} apart onOpen={onOpen} doors={doors} />)}
      {all ? <PlainTile w={w} icon="all" words={tr('Tout afficher', 'Show all')} data="data-nd-all" ok={tr('Ouvrir', 'Open')} onPress={all} /> : null}
    </Focusable>
  </section>;
}

/** 24 px of ink fading under Steam's bar once the sheet scrolled: a line half under the bar never shows cut in two. */
function TopFade({ anchor }: { anchor: { current: HTMLElement | null } }) {
  const top = useCxTopBar(anchor), [on, set] = useState(false);
  useEffect(() => {
    const box = anchor.current?.closest('[data-cx-sheet]') as HTMLElement | null;
    if (!box) return undefined;
    const look = () => set(box.scrollTop > 0);
    look();
    box.addEventListener('scroll', look, { passive: true });
    return () => box.removeEventListener('scroll', look);
  }, []);
  return <div aria-hidden="true" data-nd-top-fade="" style={{ position: 'fixed', left: 0, right: 0, top, height: 24, zIndex: 13, pointerEvents: 'none',
    background: `linear-gradient(${cx.ink}, ${cxMix(cx.ink, 0)})`, opacity: on ? 1 : 0, transition: `opacity ${cxDur('fast')} ${cx.ease}` }} />;
}

/** How wide the words under a sheet's name may be. */
const textWidth = (m: Measure) => (m.w < NARROW ? 580 : 640);
/** The sheet. */
export function DiscoverSheet({ t, told, yours, prefer, prices, locale, look, listen, onClose, onOffer, onY, onOptions, focusOffer, more, onMore, doors, eye, note }: SheetProps) {
  const [, redraw] = useState(0);
  const [viewer, setViewer] = useState<number | null>(null);
  const viewing = useRef(false);
  viewing.current = viewer !== null;
  useEffect(() => listen(() => redraw((n) => n + 1)), [listen]);
  const anchor = useRef<HTMLSpanElement>(null), m = useStoreMeasure(anchor);
  const [settled, setSettled] = useState(false);
  useEffect(() => { const w = setTimeout(() => setSettled(true), 2500); return () => clearTimeout(w); }, []);
  const model: SheetModel = sheetModel(t, told(), yours, french, { prices, locale, prefer, settled });
  // the cells keep the order they had when the sheet opened: a way that comes late takes the first free cell (a fact gives it up),
  // never the place of the one in focus
  // (a cell is a place, not an offer's id: a shelf's « Catalogue » and the one its search finds later are one cell)
  const order = useRef<string[]>([]);
  const ways = placesOf(model.ways);
  for (const w of ways) if (!order.current.includes(w.at)) order.current.push(w.at);
  ways.sort((a, b) => order.current.indexOf(a.at) - order.current.indexOf(b.at));
  const groups: Group[] = model.others.map((g) => ({ ...g, rows: g.rows }));
  // the pictures: Steam's logo and captures (large) with the tile's own
  const shotsKey = model.shots.join('\n');
  const sheetLook = useMemo<StageLook>(() => { const l = look(t); return { ...l, logos: [...(model.logo ? [model.logo] : []), ...l.logos], shots: [...new Set([...model.shots, ...(l.shots || [])])].map(large) }; }, [t.key, model.logo, shotsKey]);
  const [scene, setScene] = useState<Scene | null>(() => sceneShown(sheetLook.key)), [first] = useState(scene);
  useEffect(() => {
    let alive = true;
    if (!fills(scene)) void pictureOf(sheetLook, anchor.current, () => alive).then((x) => { if (alive && x) setScene((was) => (was && was.kind === x.kind && x.kind === 'ink' ? was : x)); });
    return () => { alive = false; };
  }, [sheetLook]);
  // how the first screen stands: the picture to the edge, or the cover and a capture, or — nothing but a cover known — the cells
  // beside it. Chosen as the pictures are known, never again once the player moved or after 2.5 s
  const [born] = useState(() => Date.now()), moved = useRef(false), held = useRef<Mode | null>(null);
  const wide = scene ? fills(scene) : sheetLook.wides.length > 0;
  const want: Mode = wide ? 'full' : model.shots.length || scene?.kind === 'shot' || !more?.list.length ? 'boxed' : 'lean';
  if (!held.current || (!moved.current && Date.now() - born < 2500)) held.current = want;
  const mode = held.current;
  // the capture that stands in the scene is not among the four under it
  const used = mode === 'boxed' && scene?.kind === 'shot' ? scene.url : '';
  const shots = model.shots.filter((u) => large(u) !== used).slice(0, 4);
  const aside = shots.length && shots.length < 4 ? model.aside : [];
  // a fact is said once: the table keeps what the cells, the captures' side and the pieces that hold under the name do not say
  const under = mode === 'lean' ? [] : (m.big ? model.lines.slice(0, 1) : model.lines).flatMap((l) => l.filter((_, n) => lineWidth(l.slice(0, n + 1).join(' · '), 400, m) <= textWidth(m)));
  const table = saidOnce(model.table, [...model.cells, ...aside], under);
  // what comes once the first screen stands (the captures of a source that answered late) comes under the focus, faded in:
  // nothing above it moves
  const shotsCame = useRef<number | null>(null);
  if (shots.length && shotsCame.current === null) shotsCame.current = Date.now() - born;
  const late = (at: number | null): CSSProperties => (at !== null && at > 400 ? { animation: `nd-late ${cxDur('base')} ${cx.ease} both` } : {});
  // « À propos du jeu »: the long description; else the short one, unless the scene writes it whole already
  const words = model.long || (mode === 'full' && sceneAbout(model, m) === model.about ? '' : model.about);
  const close = () => { if (!viewing.current) onClose(); };   // the enlarged captures close first (their own B), then the sheet
  useEffect(() => { const box = anchor.current?.closest('[data-cx-sheet]') as HTMLElement | null; return box ? keepHeadings(box) : undefined; }, []);
  const home = () => { const box = anchor.current?.closest('[data-cx-sheet]') as HTMLElement | null; if (box && box.scrollTop) box.scrollTo({ top: 0, behavior: 'auto' }); };
  const toOthers = () => cxTakeFocus(anchor.current?.closest('[data-cx-sheet]')?.querySelector('[data-cx-sheet-section="others"] [data-cx-offer]') as HTMLElement | null, '');
  const rowOf = (w: number, all = false) => (more?.list.length && onMore ? <MoreRow title={more.title} list={more.list} w={w} all={all ? more.all : undefined} onOpen={onMore} s={m.s} doors={doors} note={note?.where === 'more' ? note : undefined} /> : null);
  return <CxSheet label={model.title} onClose={close} onY={onY} onMenu={onOptions} legend={{ y: onY ? cxStoreWord('steamStore') : undefined, menu: tr('Options du jeu', 'Game options') }}
    origin={null} focusFirst={focusOffer ? `[data-cx-offer="${CSS.escape(focusOffer)}"]` : undefined} main={null}>
    <span ref={anchor} hidden aria-hidden="true" /><style>{CELL_CSS}</style><TopFade anchor={anchor} />
    <Focusable flow-children="column" onButtonDown={() => { moved.current = true; }} style={{ margin: `calc(-1 * ${cxSpace('xl')}) calc(${PAGE}px - ${cxSpace('page')}) 0` }}>
      <First model={model} look={sheetLook} m={m} mode={mode} scene={scene} ways={ways} cells={model.cells} known={first} listen={listen} onOffer={onOffer} onMore={toOthers} onFocus={home} eye={eye} note={note && (note.where === 'sheet' || !more?.list.length) ? note : undefined} />
      {mode === 'lean' ? <div style={{ marginTop: SHELF.above }}>{rowOf(leanTile(m), true)}</div> : null}
      {shots.length > 0 && <Focusable data-nd-shots="" flow-children="row" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: SHEET.gap, marginTop: SHEET.toShots, ...late(shotsCame.current) }}>
        {shots.map((u, n) => <Focusable key={u} data-nd-shot={n} className="cx-item" focusClassName="cx-focus-art" noFocusRing onActivate={() => setViewer(n)} {...cxLegend({ ok: tr('Agrandir', 'Enlarge') })} aria-label={`${cxStoreWord('shots')} ${n + 1}`}
          onGamepadFocus={home} style={{ height: m.sheet.shot, borderRadius: TILE.radius, background: cx.raised, transformOrigin: '50% 50%' }}>
          <img src={u} alt="" draggable={false} decoding="async" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'inherit' }} /></Focusable>)}
        {aside.length ? <dl data-nd-aside="" style={{ margin: 0, height: m.sheet.shot, boxSizing: 'border-box', borderLeft: `1px solid ${cx.line}`, padding: '2px 0 2px 20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', overflow: 'hidden' }}>
          {aside.map((f) => <div key={f.id}><dt style={{ ...dim, lineHeight: `${22 * m.s}px` }}>{f.label}</dt><dd style={{ margin: 0, fontSize: cxFont('meta'), fontWeight: 500, lineHeight: `${24 * m.s}px`, color: cx.text, overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.value}</dd></div>)}
        </dl> : null}
      </Focusable>}
      <Sections>
        {model.blocks.includes('about') && (words || table.length > 0) && <CxSheetSection name="about" title={cxStoreWord('about')}>
          <CxSheetStop name="about">
            <div style={{ display: 'grid', gridTemplateColumns: words ? 'minmax(0, 600px) minmax(0, 1fr)' : 'minmax(0, 1fr)', columnGap: cxSpace('xxl'), rowGap: cxSpace('l'), alignItems: 'start' }}>
              {/* the description by paragraph (Steam's: its intro, never a heading glued to a sentence), in the body's size */}
              {words ? <div data-nd-about-text="" style={{ fontSize: cxFont('body'), lineHeight: 1.5, color: cxMix(cx.text, 88), maxWidth: cx.measure }}>
                {model.abroad ? <div data-nd-english="" style={{ marginBottom: cxSpace('s'), fontSize: cxFont('meta'), color: cx.dim }}>{tr(...IN_ENGLISH)}</div> : null}
                {words.split('\n').map((para, n) => <p key={n} lang={model.abroad ? 'en' : undefined} style={{ margin: n ? `${cxSpace('m')} 0 0` : 0 }}>{para}</p>)}</div> : null}
              {table.length ? <dl data-nd-facts="" style={{ margin: 0, display: 'grid', gridTemplateColumns: words ? '200px minmax(0, 1fr)' : 'repeat(2, 200px minmax(0, 1fr))', columnGap: cxSpace('l'), rowGap: cxSpace('xs'), ...(words ? { maxWidth: 760 } : {}) }}>
                {table.map((r) => <div key={r.label} style={{ display: 'contents' }}>
                  <dt style={{ fontSize: cxFont('meta'), color: cx.dim, lineHeight: '32px' }}>{r.label}</dt>
                  <dd style={{ margin: 0, fontSize: cxFont('body'), color: cx.text, lineHeight: 1.35, padding: '5px 0', fontVariantNumeric: 'tabular-nums' }}>{r.value}</dd>
                </div>)}
              </dl> : null}
            </div>
          </CxSheetStop>
        </CxSheetSection>}
        {groups.some((g) => g.rows.length) && <CxSheetSection name="others" title={cxStoreWord('others')}>
          {groups.map((g, n) => <div key={g.title || n} data-nd-group="" style={{ display: 'flex', flexDirection: 'column', gap: cxSpace('s'), marginTop: n ? cxSpace('l') : 0 }}>
            {g.title ? <div data-nd-group-title="" style={{ fontSize: cxFont('meta'), color: cx.dim, margin: `0 0 ${cxSpace('xs')}` }}>{g.title}</div> : null}
            {g.rows.map((r) => <Line key={r.key} row={r} onOffer={onOffer} />)}
          </div>)}
        </CxSheetSection>}
        {model.play.length > 0 && <CxSheetSection name="play" title={tr('Votre partie', 'Your progress')}>
          <CxSheetStop name="play">
            {model.play.map((l, n) => <div key={n} style={{ fontSize: cxFont('body'), lineHeight: 1.5, color: n ? cx.dim : cx.text, fontVariantNumeric: 'tabular-nums' }}>{l}</div>)}
          </CxSheetStop>
        </CxSheetSection>}
        {model.addons.length > 0 && <CxSheetSection name="addons" title={cxStoreWord('addons')}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: cxSpace('s') }}>
            {model.addons.map((r) => <Line key={'addon:' + r.key} row={r} onOffer={onOffer} addon />)}
          </div>
        </CxSheetSection>}
        {/* the Catalogue's section of the same game: its friends who own it (a game of Steam) */}
        {!t.form && t.platform === 'pc' && steamAppId(t.steam) ? <FriendsSection appid={steamAppId(t.steam)} /> : null}
        {mode !== 'lean' && more?.list.length ? <div style={{ marginTop: cxSpace('xxl') }}>{rowOf(leanTile(m))}</div> : null}
      </Sections>
    </Focusable>
    {viewer !== null && <Viewer shots={shots} at={viewer} onClose={(doc, n) => { setViewer(null); setTimeout(() => cxTakeFocus(doc?.querySelector(`[data-cx-sheet] [data-nd-shot="${n}"]`) as HTMLElement | null, ''), 0); }} />}
  </CxSheet>;
}
/** Steam's capture of 600 px at its full size. */
const large = (u: string) => u.replace(/\.600x338\.jpg/, '.1920x1080.jpg');
