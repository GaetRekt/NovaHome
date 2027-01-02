// The scene at the top of Découvrir: the game in focus, as a store's window shows it. Its picture starts where the words end and
// goes to the edge of the screen, wholly sharp but for a veil of ink on its left and at its foot (two fixed gradients, no mask,
// no blur); its words stand on the ink, at the foot of the scene — logo or title, one line of facts, one or two sentences, then
// the line of purchase: what X does, and one or two places with their price or their size. Never a word over the picture.
// It follows the focus (stageFocus.ts: a tile engaged after 250 ms), never takes it, and never moves: it takes the height the
// first shelf leaves it (shared/storeLayout.ts). What gives way when the text grows: the description, then the facts
// (sceneLines) — never the title, an offer nor the shelf; a line too long loses a whole piece, never a letter. The picture
// changes by a cross-fade of two layers, the next one loaded and decoded before (pictureProbe.ts), never through black; the words
// fade in. Only opacity moves (0 under « Animations réduites »).
// Pictures (widePicture.ts): a hero, else a wide picture large enough; a game without any: a capture of it, else its cover, whole, on a
// plain ground of its own colour that goes to the screen's edge (Ground: never a small picture adrift in the ink); else the ink alone. Never one stretched, never a drawn tile in large. A logo too dark for the ink
// (pictureTone.logoReads) gives way to the title, unless it is of one plain colour: it is then drawn light.
// The sheet of a game (discoverSheet.tsx) takes its own pieces from here (useWords, usePicture, Head, Pieces, DealLine).
// Every colour is a token with its fallback (cx.*): the same drawing with and without the theme.
import { CSSProperties, ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { FaCheck } from 'react-icons/fa';
import { cx, cxDur, cxFont, cxMix } from './ui/console';
import { FONT, PAGE, RAIL, SCENE, sceneLines } from './shared/storeLayout';
import { FitText, LANG } from './fitText';
import { knownDrawn } from './drawnTile';
import { type Scene, fills, isSnap, keepSize, logoBox, logoFits, pickScene, sizeOf, wholeBox } from './widePicture';
import { loadedPicture, probe, probeArt } from './pictureProbe';
import { GLARE_VEIL, LOGO_HALO, LOGO_LIGHT, type RGB, dazzles, groundOf, knownTone, logoDim, logoFaint, logoReads, logoTurned, rgbOf, toneOf } from './pictureTone';
import type { StageLines } from './storeDetails';
import { type Deal, type Face, DEAL_STEPS, dealAt } from './storeOffers';
import type { Stage } from './stageFocus';
import { wholeSentences } from './sheetModel';
import { type Measure, storeMeasure } from './storeMeasure';
import { Tag } from './discoverTiles';
import { type Crop, LOGO_LIFT, knownWordmark, wordmarkAsync } from './wordmark';

/** What the scene shows of a game: its pictures (the best first), its logos, its lines and its offers (read when it is engaged). */
export type StageLook = { key: string; title: string; wides: string[]; covers: string[]; logos: string[]; lines: () => StageLines & { deal?: Deal };
  /** screenshots of the game: the scene's picture when it has no wide one of its own */ shots?: string[] };
/** How long the words wait for a logo not judged yet, and how late a description may still come. */
export const LOGO_WAIT_MS = 300, LATE_ABOUT_MS = 600;

// the small words a cut line never ends on (« une histoire d’amitié et de… »)
const HANGING = /[\s,;:–—-]+(?:(?:et|ou|de|du|des|le|la|les|un|une|en|à|au|aux|dans|sur|par|pour|avec|que|qui|and|or|of|the|a|an|in|on|to|for|with|by|as|that|your|their|its)|[dl]’)$/i;
/** A description cut to whole sentences within `max` characters — never on an abbreviation (« F.E.A.R. 3 : une expérience… »
 *  is never cut into « F.E.A.R. »; « Mr. Shifty », « Dr. », « St. »: sheetModel.wholeSentences); a first sentence too long:
 *  up to its last comma when it holds most of the room, else its whole words, never a hanging « et de »; and « … ». */
export function shortAbout(s: string | undefined, max: number): string {
  const t = String(s || '').replace(/\s+/g, ' ').trim();
  if (!t || t.length <= max) return t;
  const whole = wholeSentences(t, max);
  if (whole) return whole;
  let words = t.slice(0, max - 1).replace(/\s+\S*$/, '');
  const comma = Math.max(words.lastIndexOf(', '), words.lastIndexOf(' : '), words.lastIndexOf('; '));
  if (comma > max * 0.55) words = words.slice(0, comma);
  for (let n = 0; n < 4 && HANGING.test(words); n++) words = words.replace(HANGING, '');
  return words ? `${words.replace(/[\s.…,;:–—-]+$/, '')}…` : '';
}

/** A logo's size on the scene: its natural size fitted into 360 × 72 — up too, three times at most (Teeworlds' logo, 143 × 30,
 *  stood at its own small size), never past the box; unknown, the box as a bound only. */
const logoStyle = (sz: readonly [number, number] | null | undefined): CSSProperties => {
  const b = sz ? logoBox(sz[0], sz[1]) : null;
  return b ? { width: b.w, height: b.h } : { maxWidth: 360, maxHeight: 72, width: 'auto', height: 'auto' };
};

/** A scene's logo: its VISIBLE part (wordmark.ts, the home's own measure: a logo drawn small in the middle of a large
 *  transparent picture, Teeworlds' 640 × 360, stood at 128 × 72 with its letters 95 px wide) fitted into 360 × 72 and grown
 *  three times at most (logoBox); hidden the moment it is measured (a few ms, once per logo), the picture whole when it cannot
 *  be read. */
/** The drawn box of a logo's visible part (`crop`, fractions of the picture of natural `size`): its size (logoBox) and where the
 *  whole picture stands in it; null when nothing can be drawn. */
export function logoCropBox(size: readonly [number, number], crop: Crop): { w: number; h: number; width: string; left: string; top: string } | null {
  const box = crop.width > 0 && crop.height > 0 ? logoBox(size[0] * crop.width, size[1] * crop.height) : null;
  if (!box) return null;
  const pct = (v: number) => `${Math.round(v * 1000) / 1000}%`;
  return { w: box.w, h: box.h, width: pct(100 / crop.width), left: pct((-100 * crop.x) / crop.width), top: pct((-100 * crop.y) / crop.height) };
}
function StageLogo({ src, alt, halo, light, lift }: { src: string; alt: string; halo?: boolean; /** thin or dark strokes, drawn brighter */ lift?: boolean; /** a dark logo of one colour, drawn light */ light?: boolean }) {
  const filter = light ? { filter: LOGO_LIGHT } : halo || lift ? { filter: [lift ? LOGO_LIFT : '', halo ? LOGO_HALO : ''].filter(Boolean).join(' ') } : {};
  const [crop, setCrop] = useState<Crop | null | undefined>(() => knownWordmark(src));
  // never hidden for long: a measure that does not come in 600 ms leaves the picture whole
  useEffect(() => { if (crop !== undefined) return undefined; const t = setTimeout(() => setCrop((c) => (c === undefined ? null : c)), 600); return () => clearTimeout(t); }, [src]);
  const size = sizeOf(src);
  const box = crop && size ? logoCropBox(size, crop) : null;
  if (box) {
    // the halo on a wrapper: the visible part stays cropped by its own box, its light falls around it
    const part = <span style={{ display: 'block', position: 'relative', width: box.w, height: box.h, overflow: 'hidden' }}>
      <img src={src} alt="" draggable={false} style={{ position: 'absolute', maxWidth: 'none', height: 'auto', width: box.width, left: box.left, top: box.top }} />
    </span>;
    return <span data-nd-stage-logo="" data-nd-logo-halo={halo && !light ? '' : undefined} data-nd-logo-light={light ? '' : undefined} role="img" aria-label={alt} style={{ display: 'block', width: box.w, height: box.h, ...filter }}>
      {part}
    </span>;
  }
  return <img data-nd-stage-logo="" data-nd-logo-halo={halo && !light ? '' : undefined} data-nd-logo-light={light ? '' : undefined} src={src} alt={alt} draggable={false}
    onLoad={(e) => { if (crop !== undefined) return; const img = e.currentTarget; void wordmarkAsync(img).then((c) => setCrop(c)).catch(() => setCrop(null)); }}
    style={{ display: 'block', ...logoStyle(size), objectFit: 'contain', objectPosition: 'left bottom', ...filter, ...(crop === undefined ? { visibility: 'hidden' } : {}) }} />;
}

// ---- the pieces a scene is made of (the page's, a sheet's, the home's) --------------------------------------------------------

/** The ink's colour as the page draws it (a logo must read on it). */
const inkOf = (el: Element | null): RGB => { try { return rgbOf(el ? el.ownerDocument.defaultView?.getComputedStyle(el).backgroundColor : null); } catch { return rgbOf(null); } };
/** Whether a logo may be drawn: its size known and not too heavy, its tone known and readable on the ink; undefined while
 *  either is unknown. */
function logoGood(u: string, ink: RGB): boolean | undefined {
  const sz = sizeOf(u);
  if (sz === null) return false;
  if (sz === undefined) return undefined;
  if (!logoFits(sz[0], sz[1])) return false;
  const t = knownTone(u);
  return t === undefined ? undefined : logoReads(t, ink) || logoTurned(t, ink);
}
/** Sizes and tones the logos not judged yet, one after the other: the first good one, while `alive`. */
async function judge(urls: string[], box: HTMLElement | null, alive: () => boolean): Promise<string | null> {
  for (const u of urls) {
    if (sizeOf(u) === undefined) { const s = await probe(u); keepSize(u, s); }
    if (knownTone(u) === undefined) await toneOf(u, box?.ownerDocument || null);
    if (!alive()) return null;
    if (logoGood(u, inkOf(box))) return u;
  }
  return null;
}
/** The logo (its visible part, 360 × 72 px at most), else the title; `large`: a sheet's title. */
export function Head({ logo, title, ink, large, lines = 2 }: { logo: string | null; title: string; ink?: RGB; large?: boolean; lines?: 1 | 2 }) {
  const on = ink || rgbOf(null);
  return <div data-nd-stage-head="">
    {logo ? <StageLogo key={logo} src={logo} alt={title} halo={logoDim(knownTone(logo), on)} lift={logoFaint(knownTone(logo), on)} light={logoTurned(knownTone(logo), on)} />
      : <FitText data={{ 'data-nd-stage-title': '' }} text={title} font={large ? `calc(${cxFont('h1')} * ${FONT.title})` : cxFont('h1')} weight={500}
        style={{ fontWeight: 500, lineHeight: 1.15, color: cx.text, textWrap: 'balance', display: '-webkit-box', WebkitLineClamp: lines, WebkitBoxOrient: 'vertical', overflow: 'hidden' } as CSSProperties} />}
  </div>;
}
/** A line in pieces, « · » between them: the pieces that do not fit are left out whole (they wrap to a second line, which the box
 *  does not show), never cut. */
export function Pieces({ pieces, s, style, data }: { pieces: string[]; s: number; style?: CSSProperties; data?: Record<string, string> }) {
  const h = 22 * s;
  return pieces.length ? <div {...(data || {})} style={{ display: 'flex', flexWrap: 'wrap', height: h, overflow: 'hidden', fontSize: cxFont('meta'), lineHeight: `${h}px`, color: cx.dim, fontVariantNumeric: 'tabular-nums', ...style }}>
    {pieces.map((p, n) => <span key={n} style={{ flex: '0 0 auto', maxWidth: '100%', whiteSpace: 'pre', overflow: 'hidden', textOverflow: 'ellipsis' }}>{n ? ` · ${p}` : p}</span>)}</div> : null;
}
/** One place and its figure: « Magasin Steam · jusqu’au 4 janvier », « −75 % 14,99 € 59,99 € ». */
export function Offered({ face, s, first, gap = 24 }: { face: Face; s: number; first?: boolean; gap?: number }) {
  return <span data-nd-offered={face.source} style={{ flex: '0 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', whiteSpace: 'nowrap', ...(first ? {} : { borderLeft: `1px solid ${cx.line}`, paddingLeft: gap }) }}>
    <span style={{ fontSize: cxFont('meta'), lineHeight: `${20 * s}px`, color: cx.dim, overflow: 'hidden', textOverflow: 'ellipsis' }}>{face.until ? `${face.place} · ${face.until}` : face.place}
      {face.was && face.wasUp ? <>{' · '}<span data-nd-was="" style={{ textDecoration: 'line-through', fontVariantNumeric: 'tabular-nums' }}>{face.was}</span></> : null}</span>
    <span data-nd-figure="" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 10, height: 30 * s, overflow: 'hidden', fontSize: `calc(${cxFont('title')} * ${FONT.price})`, lineHeight: `${30 * s}px`, fontWeight: 500, color: cx.text, fontVariantNumeric: 'tabular-nums' }}>
      {face.check ? <FaCheck aria-hidden="true" style={{ width: '0.72em', height: '0.72em', color: cx.ok }} /> : null}
      {face.tag ? <Tag>{face.tag}</Tag> : null}<span>{face.figure}</span>
      {face.was && !face.wasUp ? <span data-nd-was="" style={{ fontSize: cxFont('meta'), fontWeight: 400, color: cx.dim, textDecoration: 'line-through' }}>{face.was}</span> : null}</span>
  </span>;
}
/** The games' tiles, on the store's page and on the home's row: X acts on them, and on them alone. */
export const GAME_TILES = '[data-nd-tile],[data-nh-low]:not(button):not([data-cx-button])';
/** Whether the focus is on a game's tile in the page `box` stands in (elsewhere X does nothing: the scene's button loses its badge). */
export function useOnGame(box: { current: HTMLElement | null }): boolean {
  const on = () => { try { const doc = box.current?.ownerDocument || (typeof document !== 'undefined' ? document : null), at = doc?.activeElement; return !at || at === doc?.body || !!at.closest?.(GAME_TILES); } catch { return true; } };
  const [is, set] = useState(on);
  useLayoutEffect(() => {
    const doc = box.current?.ownerDocument;
    if (!doc) return undefined;
    const look = () => set(on());
    look();
    doc.addEventListener('focusin', look);
    return () => doc.removeEventListener('focusin', look);
  }, []);
  return is;
}
/** The line of purchase: what X does (a real button for a finger; never a stop of the focus), then one or two places, each with
 *  its promotion whole while the line holds it (dealAt: the ends go first, then the old prices, measured as drawn before it
 *  shows). A second place that does not fit is left out whole; the first one never is. */
export function DealLine({ deal: asked, s, onX, narrow, big, width, letters = '' }: { deal: Deal; /** the page's measure: other letters (another theme), the line says all it can again */ letters?: string; s: number; onX?: () => void; narrow?: boolean; big?: boolean; width: number }) {
  const said = letters + JSON.stringify(asked), [fit, setFit] = useState({ said, step: 0 }), step = fit.said === said ? fit.step : 0;
  const deal = dealAt(asked, step);
  // (a line that must say less first draws its pieces a little closer)
  const h = Math.max(52, 50 * s), gap = step ? 16 : 24, long = deal.verb.length > 20, [first, second] = big && long ? [] : deal.offers;
  const box = useRef<HTMLDivElement>(null), pad = useOnGame(box), left = 14, right = narrow ? 18 : 22, even = (left + 34 + right) / 2;
  useLayoutEffect(() => {
    const b = box.current;
    if (!b || step >= DEAL_STEPS || !asked.offers.some((f) => f.was || f.until)) return;
    const edge = b.getBoundingClientRect().bottom, all = [...b.querySelectorAll<HTMLElement>('[data-nd-offered]')];
    const drawn = big ? (long ? 0 : 1) : Math.min(2, asked.offers.length);
    const over = all.length < drawn || all.some((e) => e.getBoundingClientRect().top >= edge - 1)
      || [...b.querySelectorAll<HTMLElement>('[data-nd-offered] > span, [data-nd-figure]')].some((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1);
    if (over) setFit({ said, step: step + 1 });
  }, [said, step, width, s, big, pad, !!onX]);   // (the button comes after the offers when the page opens again: the line is measured with it)
  return <div ref={box} data-nd-deal="" style={{ display: 'flex', flexWrap: 'wrap', columnGap: gap, height: h, width, overflow: 'hidden' }}>
    <span style={{ flex: '0 1 auto', maxWidth: '100%', display: 'flex', height: h, columnGap: narrow ? Math.min(18, gap) : gap }}>
      {deal.verb && onX ? <span data-nd-do="" role="button" aria-label={deal.verb} onClick={onX} style={{ flex: '0 0 auto', alignSelf: 'center', display: 'flex', alignItems: 'center', gap: 10, height: 52, boxSizing: 'border-box', padding: pad ? `0 ${right}px 0 ${left}px` : `0 ${even}px`,
        borderRadius: 26, background: pad ? cx.raised : 'transparent', border: `1px solid ${cxMix(cx.text, pad ? 28 : 14)}`, color: pad ? cx.text : cx.dim, fontSize: cxFont('body'), fontWeight: 500, whiteSpace: 'nowrap', cursor: 'pointer' }}>
        {pad ? <span data-nd-x="" aria-hidden="true" style={{ width: 24, height: 24, borderRadius: 12, display: 'grid', placeItems: 'center', background: cx.accent, color: cx.onAccent, fontSize: 14, fontWeight: 600, lineHeight: 1 }}>X</span> : null}{deal.verb}</span> : null}
      {first ? <Offered face={first} s={s} first /> : null}
    </span>
    {second && !big ? <span style={{ display: 'flex', height: h }}><Offered face={second} s={s} gap={gap} /></span> : null}
  </div>;
}

export type Words = { key: string; look: StageLook; lines: ReturnType<StageLook['lines']>; logo: string | null; ready: boolean; at: number; ink: RGB };
/** What a scene says of a game, its logo judged once: `show(look)` changes the game (the title stands while a logo is unknown,
 *  300 ms at most before the words fade in); `again()` reads its lines anew (late facts, never a line taken away). */
/** The words read anew from `now`, a look of the same game: what the scene said already is never taken away; a description
 *  that comes late waits for the next focus. */
export function relined(v: Words, now: StageLook, ms: number): Words {
  const lines = now.lines();
  return { ...v, look: now, lines: { ...lines, facts: lines.facts.length ? lines.facts : v.lines.facts, about: v.lines.about || (ms - v.at < LATE_ABOUT_MS ? lines.about : undefined) } };
}

export function useWords(box: { current: HTMLElement | null }, start?: StageLook): [Words | null, (look: StageLook, alive?: () => boolean) => void, () => void, (look: StageLook) => void] {
  const wordsOf = (look: StageLook): Words => {
    const ink = inkOf(box.current), untried = look.logos.some((u) => logoGood(u, ink) === undefined), logo = look.logos.find((u) => logoGood(u, ink) === true) || null;
    return { key: look.key, look, lines: look.lines(), logo, ready: !!logo || !untried, at: Date.now(), ink };
  };
  const [w, setW] = useState<Words | null>(() => (start ? wordsOf(start) : null));
  const live = useRef({ key: start?.key || '', tried: new Set<string>(), logo: !!w?.logo });
  live.current.logo = !!w?.logo;
  const hunt = (look: StageLook, alive: () => boolean) => {
    const mine = live.current, fresh = look.logos.filter((u) => !mine.tried.has(u) && logoGood(u, inkOf(box.current)) === undefined);
    fresh.forEach((u) => mine.tried.add(u));
    const here = () => alive() && live.current === mine && !mine.logo;
    return fresh.length ? judge(fresh, box.current, here).then((logo) => { if (here()) setW((v) => (v && v.key === look.key ? { ...v, ...(logo ? { logo } : {}), ready: true } : v)); }) : undefined;
  };
  const show = (look: StageLook, alive: () => boolean = () => true) => {
    if (look.key === live.current.key && w) return;
    const next = wordsOf(look);
    live.current = { key: look.key, tried: new Set(), logo: !!next.logo };
    setW(next);
    if (next.ready) return;
    const mine = live.current;
    const give = setTimeout(() => { if (live.current === mine) setW((v) => (v && v.key === look.key ? { ...v, ready: true } : v)); }, LOGO_WAIT_MS);
    void hunt(look, alive)?.then(() => clearTimeout(give));
  };
  const look = useRef(w?.look);
  look.current = w?.look;
  const again = () => {
    const now = look.current;
    if (!now) return;
    setW((v) => (!v || v.key !== now.key ? v : relined(v, v.look, Date.now())));
  };
  // the same game, told by a new look (its state changed: launched, uninstalled): its lines from that look
  const renew = (now: StageLook) => setW((v) => (!v || v.key !== now.key || v.look === now ? v : relined(v, now, Date.now())));
  // …and its logo, told after the scene took the game (Steam's facts of a tile just focused)
  const late = (l: StageLook) => { if (l.key === live.current.key && !live.current.logo) void hunt(l, () => true); };
  return [w, (l, alive) => (l.key === live.current.key && w ? late(l) : show(l, alive)), again, renew];
}

/** The picture that fills the scene of the game shown last, by the key of its look: its sheet opens on it at once. */
const lastWide: { key: string; scene: Scene | null } = { key: '', scene: null };
export const sceneShown = (key: string): Scene | null => (lastWide.key === key ? lastWide.scene : null);
/** The picture of a scene (widePicture.pickScene), loaded and decoded before it is given. */
export const pictureOf = async (look: StageLook, box: HTMLElement | null, alive: () => boolean): Promise<Scene | null> => {
  const scene = await pickScene(look.wides, look.covers, (u) => probeArt(u, box?.ownerDocument || null), knownDrawn, alive, look.shots || []);
  if (scene && scene.kind !== 'ink') await toneSoon(scene.url, box?.ownerDocument);
  return scene;
};
/** The tone of a picture about to be drawn, GLARE_WAIT_MS at most: a white one comes under its veil, never bare first; one that stands
 *  whole, on its ground. */
export const GLARE_WAIT_MS = 300;
export const toneSoon = (url: string, doc?: Document | null): Promise<unknown> => (knownTone(url) !== undefined ? Promise.resolve()
  : Promise.race([toneOf(url, doc || undefined), new Promise((done) => setTimeout(done, GLARE_WAIT_MS))]));
/** The veil of ink over a picture that dazzles (pictureTone.dazzles), over the whole of it; nothing over the others. */
export function GlareVeil({ url }: { url: string }) {
  const [, redraw] = useState(0);
  useEffect(() => { if (!url || knownTone(url) !== undefined) return undefined; let on = true; void toneOf(url).then((t) => { if (on && dazzles(t)) redraw((n) => n + 1); }); return () => { on = false; }; }, [url]);
  return dazzles(knownTone(url)) ? <span data-nd-glare="" aria-hidden="true" style={{ position: 'absolute', inset: 0, background: cxMix(cx.ink, GLARE_VEIL) }} /> : null;
}
/** The ground under a picture that stands whole: one plain tint of its own (pictureTone.groundOf), from the ink at the words' side to
 *  the screen's edge, its foot in the ink as a hero's; the raised ground while its colours are not known. */
export function Ground({ url }: { url: string }) {
  const [, redraw] = useState(0);
  useEffect(() => { if (!url || knownTone(url) !== undefined) return undefined; let on = true; void toneOf(url).then(() => { if (on) redraw((n) => n + 1); }); return () => { on = false; }; }, [url]);
  const c = groundOf(knownTone(url)), at = (k: number) => (c ? `rgba(${c.join(', ')}, ${k})` : cxMix(cx.raised, k * 100));
  return <>
    <span data-nd-ground={c ? c.join(',') : ''} style={{ position: 'absolute', inset: 0, background: `linear-gradient(90deg, ${at(0)} 0, ${at(0.3)} min(12%, 88px), ${at(0.75)} min(26%, 190px), ${at(1)} min(40%, 294px))` }} />
    <span style={{ position: 'absolute', left: 0, right: 0, bottom: -1, height: SCENE.foot, background: `linear-gradient(0deg, ${cx.ink}, ${cxMix(cx.ink, 0)})` }} />
  </>;
}
/** A picture of a scene. `now`: the element it was loaded in, whole in the very frame that shows it; else, and when that one is not there, an
 *  <img> of its own. */
function StagePicture({ url, kind, now, style }: { url: string; kind: string; now?: boolean; style: CSSProperties }) {
  const at = useRef<HTMLSpanElement>(null), held = useRef(now ? loadedPicture(url) : null).current;
  const { objectFit, objectPosition, imageRendering, ...box } = style;
  useLayoutEffect(() => {
    if (!held || !at.current) return undefined;
    held.alt = ''; held.draggable = false; held.setAttribute('data-nd-stage-art', kind);
    Object.assign(held.style, { display: 'block', width: '100%', height: '100%', objectFit: objectFit || 'fill', objectPosition: objectPosition || '50% 50%', imageRendering: imageRendering || 'auto' });
    at.current.appendChild(held);
    return () => { held.remove(); };
  }, []);
  return held ? <span ref={at} style={{ display: 'block', overflow: 'hidden', ...box }} />
    : <img data-nd-stage-art={kind} src={url} alt="" draggable={false} decoding={now ? 'sync' : undefined} style={style} />;
}
/** One layer of a scene's picture: a wide one fills it, to the screen's edge; a capture, an old console's screen or a cover stands
 *  whole at the column's right edge, as tall as the scene but for a little air, on its own ground. `room`: the widest it may be. */
export function Art({ scene, height, room = 640, now }: { scene: Scene | null; height: number; room?: number; /** drawn in the frame that shows it (its picture is known) */ now?: boolean }) {
  if (!scene || scene.kind === 'ink') return null;
  if (scene.kind === 'hero' || scene.kind === 'wide') return <><StagePicture key={scene.url} url={scene.url} kind={scene.kind} now={now} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: '60% 35%' }} /><GlareVeil url={scene.url} /></>;
  const old = scene.kind === 'shot' && isSnap(scene.url), box = wholeBox(scene, height, room);
  // an old console's pixels kept square when it grows
  return <><Ground url={scene.url} /><StagePicture key={scene.url} url={scene.url} kind={old ? 'snap' : scene.kind} now={now} style={{ position: 'absolute', right: PAGE, top: Math.round((height - box.height) / 2), ...box, display: 'block',
    objectFit: 'fill', borderRadius: 12, ...(old ? { imageRendering: 'pixelated' as const } : {}) }} /></>;
}
/** The two gradients over a picture that fills: its left edge, its foot. */
export function Veil({ width = SCENE.veil }: { width?: number }) {
  return <>
    <span data-nd-stage-veil="" style={{ position: 'absolute', left: -1, top: 0, bottom: 0, width, background: `linear-gradient(90deg, ${cx.ink} 0, ${cx.ink} 20%, ${cxMix(cx.ink, 0)})` }} />
    <span style={{ position: 'absolute', left: -1, right: 0, bottom: -1, height: SCENE.foot, background: `linear-gradient(0deg, ${cx.ink}, ${cxMix(cx.ink, 0)})` }} />
  </>;
}
const fade = (on: boolean): CSSProperties => ({ opacity: on ? 1 : 0, transition: `opacity ${cxDur('base')} ${cx.ease}` });

/** The scene of a page. `stage`: the page's focus (stageFocus.ts); `lookOf`: what it shows of a game; `told`: a subscription to late
 *  details, which reads its lines again; `onX`: what its button does. `measure` redraws it with the window. */
export function DiscoverStage<T>({ stage, lookOf, told, onX, measure = storeMeasure(), children }: { stage: Stage<T>; lookOf: (t: T) => StageLook; told?: (f: () => void) => () => void; onX?: (t: T) => void; measure?: Measure; children?: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), now = useRef<{ key: string; gen: number; value?: T }>({ key: '', gen: 0 });
  const [words, show, again] = useWords(box, stage.engaged() ? lookOf(stage.engaged()!.value) : undefined);
  const [layers, setLayers] = useState<{ a: Scene | null; b: Scene | null; front: 'a' | 'b'; key: string }>({ a: null, b: null, front: 'a', key: '' });
  const [shown, setShown] = useState(false);   // the words faded in
  const look = useRef(lookOf);
  look.current = lookOf;
  const take = (value: T, gen: number) => {
    const l = look.current(value), same = l.key === now.current.key;
    now.current = { key: l.key, gen, value };
    if (same) return;
    const alive = () => now.current.key === l.key && now.current.gen === gen;
    setShown(false);
    show(l, alive);
    void pictureOf(l, box.current, alive).then((scene) => {
      if (scene && alive()) { lastWide.key = l.key; lastWide.scene = fills(scene) ? scene : null; }
      if (scene && alive()) setLayers((v) => (v.key === l.key ? v : v.front === 'a' ? { a: v.a, b: scene, front: 'b', key: l.key } : { a: scene, b: v.b, front: 'a', key: l.key }));
    });
  };
  const taking = useRef(take);
  taking.current = take;
  useLayoutEffect(() => {
    const e = stage.engaged();
    if (e) taking.current(e.value, e.gen);
    return stage.listen((x) => { if (x) taking.current(x.value, x.gen); });
  }, [stage]);
  useEffect(() => {
    if (!words?.ready) return undefined;
    const f = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(f);
  }, [words?.key, words?.ready]);
  const heard = useRef(() => undefined as void);
  heard.current = () => { again(); const v = now.current.value; if (v !== undefined) show(look.current(v)); };
  useEffect(() => told?.(() => heard.current()), [told]);
  const { s, narrow, big, grow } = measure, height = measure.shelf.scene, width = Math.round((narrow ? SCENE.wordsNarrow : SCENE.words) * grow), L = words?.lines;
  // two sentences at most, on two lines: what fits in them at this size of text
  const about = shortAbout(L?.about, Math.floor(((width - 16) / (7.65 * s)) * 2 * 0.95)), keep = L ? sceneLines(height - 8, s, words!.logo || (L.title || '').length > 26 / s ? 2 : 1, about ? 2 : 0) : [];
  const front = layers[layers.front], left = Math.round((narrow ? SCENE.artNarrow : SCENE.art) * grow), room = measure.w - RAIL - 2 * PAGE - left - 48;
  return <div ref={box} data-nd-stage="" lang={LANG} style={{ position: 'relative', height, background: cx.ink, flex: '0 0 auto' }}>
    <div data-nd-stage-pictures="" aria-hidden="true" style={{ position: 'absolute', left, right: -PAGE, top: 0, bottom: 0, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, ...fade(layers.front === 'a') }}><Art scene={layers.a} height={height} room={room} />{fills(layers.a) && <Veil width={SCENE.veil * grow} />}</div>
      <div style={{ position: 'absolute', inset: 0, ...fade(layers.front === 'b') }}><Art scene={layers.b} height={height} room={room} />{fills(layers.b) && <Veil width={SCENE.veil * grow} />}</div>
    </div>
    {words && <div data-nd-stage-text={words.key} data-nd-scene={front?.kind} style={{ position: 'absolute', left: 0, bottom: 0, width, transition: `opacity ${cxDur('fast')} ${cx.ease}`, opacity: shown ? 1 : 0 }}>
      <Head logo={words.logo} title={L!.title} ink={words.ink} />
      {keep.includes('facts') && L!.facts[0] ? <Pieces data={{ 'data-nd-stage-facts': '' }} pieces={L!.facts[0]} s={s} style={{ marginTop: 8 }} /> : null}
      {keep.includes('about') && about ? <div data-nd-stage-about="" style={{ marginTop: 8, maxWidth: width - 16, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', fontSize: cxFont('meta'), lineHeight: `${22 * s}px`, color: cx.text }}>{about}</div> : null}
      {L!.deal ? <div style={{ marginTop: 16 }}><DealLine deal={L!.deal} letters={measure.id} s={s} narrow={narrow} big={big} width={width + 48} onX={onX && now.current.value !== undefined ? () => onX(now.current.value as T) : undefined} /></div> : null}
    </div>}
    {children}
  </div>;
}
