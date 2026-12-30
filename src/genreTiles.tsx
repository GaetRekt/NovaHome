// The cells of « Genres »: a genre's name on the raised ground and the covers of its first three games fanned out at its foot. No colour of
// its own for a genre, no icon: the games' covers say what it is. The same cell stands in the search: six of them under its empty field,
// one before the results when the words typed name a genre.
import { CSSProperties, useState } from 'react';
import { Focusable, GamepadButton } from '@decky/ui';
import { TILE, wordsHeight } from './shared/storeLayout';
import { cx, cxFont, cxLegend, cxTakeFocus } from './ui/console';
import { FitText } from './fitText';
import { kept, nav, nearest } from './discoverTiles';
import { type Measure, lineWidth, storeMeasure } from './storeMeasure';
import { tr } from './i18n';

/** `id`: its category's (kept.list), `covers`: the best first, three are drawn (one that fails gives its place to the next). */
export type Cell = { id: string; name: string; /** what a screen reader says */ said?: string; covers: readonly string[]; note?: string };
/** Three covers side by side, the middle one in front, the others leaning out behind it; the cell's foot cuts them. */
function Fan({ covers, w, h }: { covers: readonly string[]; w: number; h: number }) {
  const [bad, setBad] = useState<readonly string[]>([]);
  const show = covers.filter((u) => !bad.includes(u)).slice(0, 3), step = w * 0.72, from = -((show.length - 1) / 2);
  return <div aria-hidden="true" style={{ position: 'absolute', left: '50%', bottom: 0, width: 0, height: h }}>
    {show.map((u, n) => { const at = from + n, mid = Math.abs(at) < 0.6;
      return <img key={u} src={u} alt="" draggable={false} decoding="async" onError={() => setBad((l) => [...l, u])} style={{ position: 'absolute', left: at * step - w / 2, top: Math.abs(at) * h * 0.1, width: w, height: w * TILE.ratio, objectFit: 'cover', borderRadius: 6,
        transform: `rotate(${at * 6}deg)`, transformOrigin: '50% 100%', zIndex: mid ? 2 : 1, filter: mid ? undefined : 'brightness(.72)', boxShadow: `0 0 0 1px ${cx.ink}` }} />; })}
  </div>;
}
/** How many lines a name takes, word after word, at the size of a cell's (18 px for the line's 16). */
function linesOf(name: string, room: number): number {
  const wide = (x: string) => lineWidth(x, 500) * 1.14;
  let lines = 1, on = '';
  for (const word of name.split(' ')) { const next = on ? `${on} ${word}` : word; if (on && wide(next) > room) { lines++; on = word; } else on = next; }
  return lines;
}
/** `apart`: it stands among a page of results (its words under it keep the line of the tiles beside it). */
export function GenreCell({ cell, w, h, row, onPress, apart, lead }: { cell: Cell; w: number; h: number; row: number; onPress: () => void; apart?: boolean; lead?: string }) {
  const { s } = storeMeasure(), pad = Math.round(Math.min(16, w * 0.09));
  // three lines of words are kept over the covers, which take what is left; a longer name (« Parce que vous avez joué à… », a long
  // title) takes a little more of its own cell
  const line = 18 * s * 1.22, lines = Math.max(3, Math.min(5, linesOf(cell.name, w - 2 * pad))), seen = Math.max(0, Math.min(w * 0.46 * 1.25, h - pad - lines * line - 8)), cover = seen / 1.25, words = h - pad - seen - 8;
  return <div style={{ width: w, flex: '0 0 auto' }}>
    <Focusable data-nd-genre={cell.id} data-nd-all={cell.id} {...(apart ? { 'data-nd-lead': '' } : {})} className="cx-item" focusClassName="cx-focus-art" noFocusRing onActivate={onPress} aria-label={cell.said || cell.name}
      onGamepadFocus={() => { nav.last = 'tile'; nav.row = row; kept.genre = cell.id; }} {...cxLegend({ ok: tr('Voir les jeux', 'See the games'), menu: tr('Options du magasin', 'Store options') })}
      style={{ position: 'relative', width: w, height: h, boxSizing: 'border-box', borderRadius: TILE.radius, transformOrigin: '50% 100%', background: cx.raised, color: cx.text }}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: pad, right: pad, top: pad, height: words, overflow: 'hidden' }}>
          {lead ? <div style={{ fontSize: cxFont('meta'), lineHeight: 1.3, color: cx.dim }}>{lead}</div> : null}
          <FitText data={{ 'data-nd-genre-name': '' }} text={cell.name} font={cxFont('body')} weight={500} style={{ fontWeight: 500, lineHeight: 1.22, textWrap: 'balance', display: '-webkit-box', WebkitLineClamp: Math.max(1, Math.floor(words / line + 0.1) - (lead ? 1 : 0)), WebkitBoxOrient: 'vertical', overflow: 'hidden' } as CSSProperties} />
        </div>
        <Fan covers={cell.covers} w={cover} h={seen} />
      </div>
    </Focusable>
    {apart ? <div aria-hidden="true" style={{ height: wordsHeight(s), paddingTop: TILE.under, boxSizing: 'border-box', overflow: 'hidden', fontSize: cxFont('meta'), lineHeight: `${TILE.line * s}px`, color: cx.dim }}>{cell.note}</div> : null}
  </div>;
}

export const GENRE_GAP = 16;
/** The grid of « Genres », whole on the screen without a scroll: its columns, its cells' size. `n`: how many cells. */
export function genreGrid(m: Pick<Measure, 'h' | 'top' | 'legend'>, n: number, room: { width: number; head: number }) {
  const columns = 5, rows = Math.max(1, Math.ceil(n / columns)), w = (room.width - (columns - 1) * GENRE_GAP) / columns;
  return { columns, rows, w, h: Math.floor(Math.min(w * 1.08, (m.h - m.top - m.legend - room.head - (rows - 1) * GENRE_GAP) / rows)) };
}
/** Rows of cells: ◀ ▶ along one, ▲ ▼ to the nearest cell of the next one (Steam's own guess went to the row's first). */
export function GenreRows({ cells, columns, w, h, onOpen }: { cells: readonly Cell[]; columns: number; w: number; h: number; onOpen: (id: string) => void }) {
  const UP = Number((GamepadButton as any)?.DIR_UP ?? 9), DOWN = Number((GamepadButton as any)?.DIR_DOWN ?? 10);
  const move = (e: any): boolean => {
    const b = Number(e?.detail?.button);
    if (b !== UP && b !== DOWN) return false;
    const at = (e?.target?.ownerDocument || document).activeElement?.closest?.('[data-nd-genre]') as HTMLElement | null, row = at?.closest('[data-nd-genre-row]'), next = b === UP ? row?.previousElementSibling : row?.nextElementSibling;
    const to = at && next ? nearest([...next.querySelectorAll('[data-nd-genre]')] as HTMLElement[], at) : null;
    if (!to) return false;
    cxTakeFocus(to, '');
    return true;
  };
  return <div data-nd-genres="" style={{ display: 'flex', flexDirection: 'column', gap: GENRE_GAP }}>
    {Array.from({ length: Math.ceil(cells.length / columns) }, (_, r) => <Focusable key={r} data-nd-genre-row="" flow-children="row" onGamepadDirection={move} style={{ display: 'flex', gap: GENRE_GAP }}>
      {cells.slice(r * columns, (r + 1) * columns).map((c) => <GenreCell key={c.id} cell={c} w={w} h={h} row={r} onPress={() => onOpen(c.id)} />)}
    </Focusable>)}
  </div>;
}
