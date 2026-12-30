// The home's second page, one screen under the games: what ▼ brings (« Affichage de la rangée : En descendant »). The game of the row
// in focus — its picture in the screen's upper right, its logo or its name, one line of facts, its price and what X does —, then
// the row itself, whole, with the store's own tiles (discoverTiles.tsx: Découvrir's, the same everywhere), or a collection's games
// (their state, never a price). The tabs and the shortcuts stand under it (home.tsx). Nothing of the row is in the page before the
// first ▼; the home then keeps it. The row shows a whole number of tiles, and slides by whole tiles.
import { ReactNode, useEffect, useRef, useState } from 'react';
import { Focusable } from '@decky/ui';
import { FaChevronDown } from 'react-icons/fa';
import { CxButton, cx, cxDur, cxFont } from './ui/console';
import { type Line, SHELF, TILE, sceneLines, wordsHeight } from './shared/storeLayout';
import { DealLine, Head, Pieces, type StageLook, useWords } from './discoverStage';
import { type Doors, LineView, PlainTile, Tile, TileTitle, TILE_GROWS_FROM, formOfRow } from './discoverTiles';
import { rowNames, stageTold } from './discover';
import type { Merged } from './storeMerge';
import { tr } from './i18n';

/** The room a focused tile's ring takes around the row, kept inside the box that clips it. */
const ROOM = 16;
/** The row's own box: `shown` tiles exactly, the one in focus always whole; ▲ and ▼ are the home's (`onDirection`). */
function Rail({ at, count, shown, w, side, children, onDirection }: { at: number; count: number; shown: number; w: number; side: number; children: ReactNode; onDirection: (e: any) => boolean }) {
  const from = Math.max(0, Math.min(at - shown + 1, count - shown));
  return <div data-nh-row-from={from} style={{ overflow: 'hidden', margin: `${SHELF.toCovers - ROOM}px ${side - ROOM}px 0`, padding: `${ROOM}px ${ROOM}px 0` }}>
    <Focusable flow-children="row" onGamepadDirection={onDirection} style={{ display: 'flex', gap: TILE.gap, width: 'max-content', transform: `translateX(-${from * (w + TILE.gap)}px)`, transition: `transform ${cxDur('base')} ${cx.ease}` }}>{children}</Focusable>
  </div>;
}
export type RowProps = { title: string; at: number; onPick: (n: number) => void; w: number; s: number; side: number; shown: number; onDirection: (e: any) => boolean };
const RowBox = ({ title, s, side, children }: { title: string; s: number; side: number; children: ReactNode }) => <div data-nh-discover="">
  <h2 style={{ margin: `0 ${side}px`, height: SHELF.title * s, lineHeight: `${SHELF.title * s}px`, fontSize: cxFont('title'), fontWeight: 500, color: cx.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{title}</h2>{children}</div>;

/** « Découvrir » on the home: ten games at most, then « Tout afficher »; still frames while the stores answer. */
/** How long the stores may take before the row says they do not answer. */
const QUIET_MS = 8000;
export function StoreRow({ list, doors, onAll, onY, yWords, version: _v, ...p }: RowProps & { list: Merged[]; doors: Doors; onAll: () => void; onY?: (t: Merged) => void; yWords?: string; version: number }) {
  const notes = rowNames(list), rules = { mixed: true, form: formOfRow(list, p.w, { mixed: true }) };
  // nothing came in time (no network, nothing to propose): said, with a door — never frames that wait for ever
  const [late, setLate] = useState(false);
  useEffect(() => { if (list.length) { setLate(false); return undefined; } const id = setTimeout(() => setLate(true), QUIET_MS); return () => clearTimeout(id); }, [!list.length]);
  if (late && !list.length) return <RowBox title={p.title} s={p.s} side={p.side}>
    <div data-nh-low-quiet="" style={{ margin: `${SHELF.toCovers}px ${p.side}px 0`, height: p.w * TILE.ratio + wordsHeight(p.s), display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'center', gap: 16, boxSizing: 'border-box' }}>
      <span style={{ fontSize: cxFont('body'), color: cx.dim }}>{tr('Les magasins ne répondent pas. Ils reviendront avec le réseau.', 'The stores are not answering. They will be back with the network.')}</span>
      <CxButton data-nh-low="0" onClick={onAll} onGamepadFocus={() => p.onPick(0)} onGamepadDirection={p.onDirection} legend={{ ok: tr('Ouvrir', 'Open') }}>{tr('Ouvrir Découvrir', 'Open Discover')}</CxButton></div>
  </RowBox>;
  return <RowBox title={p.title} s={p.s} side={p.side}>
    <Rail at={p.at} count={list.length ? list.length + 1 : 0} shown={p.shown} w={p.w} side={p.side} onDirection={p.onDirection}>
      {list.length ? <>{list.map((t, n) => <Tile key={t.key} t={t} w={p.w} rules={rules} note={notes.get(t.key)} apart doors={doors} onY={onY} yWords={yWords} data={{ 'data-nh-low': String(n) }} onFocusTile={() => p.onPick(n)} />)}
        <span key="all" style={{ display: 'contents' }}><PlainTile w={p.w} icon="all" words={tr('Tout afficher', 'Show all')} ok={tr('Ouvrir', 'Open')} data="data-nh-low-all" onPress={onAll} onFocusTile={() => p.onPick(list.length)} /></span></>
        : Array.from({ length: p.shown }, (_, n) => <span key={n} aria-hidden="true" style={{ display: 'block', width: p.w, height: p.w * TILE.ratio + wordsHeight(p.s) }}><span style={{ display: 'block', height: p.w * TILE.ratio, borderRadius: TILE.radius, background: cx.raised }} /></span>)}
    </Rail>
  </RowBox>;
}
export type GameCard = { key: string; name: string; cover: ReactNode; line: Line | null; /** what A, X and ≡ do (the home's own buttons) */ press: Record<string, any> };
/** A collection's row: the same tiles, each game's state under its cover. */
export function GamesRow({ list, count, ...p }: RowProps & { list: GameCard[]; count: number }) {
  return <RowBox title={p.title} s={p.s} side={p.side}>
    <Rail at={p.at} count={count} shown={p.shown} w={p.w} side={p.side} onDirection={p.onDirection}>
      {list.map((g, n) => <div key={g.key} style={{ width: p.w, flex: '0 0 auto' }}>
        <Focusable data-nh-low={String(n)} aria-label={g.name} className="cx-item" focusClassName="cx-focus-art" noFocusRing {...g.press} onGamepadFocus={() => p.onPick(n)}
          style={{ position: 'relative', width: p.w, height: p.w * TILE.ratio, borderRadius: TILE.radius, transformOrigin: TILE_GROWS_FROM }}>
          <div style={{ position: 'absolute', inset: 0, borderRadius: TILE.radius, overflow: 'hidden', background: cx.raised }}>{g.cover}</div></Focusable>
        <LineView line={g.line} s={p.s} /><TileTitle text={g.name} s={p.s} />
      </div>)}
    </Rail>
  </RowBox>;
}

/** The words of the row's game over it: the store's scene (its logo or its name, one line of facts, its offer), standing on `bottom`. */
export function LowerWords({ look, s, narrow, big, side, bottom, room, onX, version }: { look: StageLook | null; s: number; narrow?: boolean; big?: boolean; side: number; bottom: number; room: number; onX?: () => void; version?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [words, show, again, renew] = useWords(box, look || undefined);
  const [on, setOn] = useState(false);
  useEffect(() => { if (look) show(look); }, [look?.key]);
  // the same game in a new state (launched, uninstalled): « Reprendre » / « Non installé » at once, not at the next tile
  useEffect(() => { if (look) renew(look); }, [look]);
  useEffect(() => stageTold(() => { again(); if (look) show(look); }), [look?.key]);
  useEffect(() => { if (version) again(); }, [version]);
  useEffect(() => { setOn(false); if (!words?.ready) return undefined; const f = requestAnimationFrame(() => setOn(true)); return () => cancelAnimationFrame(f); }, [words?.key, words?.ready]);
  const L = look ? words?.lines : undefined, keep = L ? sceneLines(room, s, words!.logo || (L.title || '').length > 34 / s ? 2 : 1, 0) : [];
  return <div ref={box} data-nh-lower-words={words?.key} style={{ position: 'absolute', left: side, bottom, width: `min(640px, calc(100% - ${2 * side}px))`, background: 'transparent', opacity: on ? 1 : 0, transition: `opacity ${cxDur('fast')} ${cx.ease}` }}>
    {L ? <>
      <Head logo={words!.logo} title={L.title} />
      {keep.includes('facts') && L.facts[0] ? <Pieces pieces={L.facts[0]} s={s} style={{ marginTop: 8 }} /> : null}
      {L.deal ? <div style={{ marginTop: 16 }}><DealLine deal={L.deal} s={s} narrow={narrow} big={big} width={narrow ? 560 : 640} onX={onX} /></div> : null}
    </> : null}
  </div>;
}

/** At rest, the one mark of what stands under the games: a word and an arrow. No stop of the focus; a finger opens it too. */
export const Hint = ({ words, side, bottom, onPress }: { words: string; side: number; bottom: number; onPress: () => void }) => <span data-nh-hint="" role="button" aria-label={words} onClick={onPress}
  style={{ position: 'absolute', left: side, bottom, height: 24, display: 'flex', alignItems: 'center', gap: 9, color: cx.dim, fontSize: cxFont('meta'), fontWeight: 500, lineHeight: '24px', cursor: 'pointer' }}>{words}<FaChevronDown aria-hidden="true" style={{ width: 13, height: 13 }} /></span>;
