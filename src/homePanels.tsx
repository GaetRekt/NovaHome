// The panels of the home's tabs (« What's new » and « On this day ») and the reader of an item of news.
// Each opens as one of Steam's own dialogs (ModalRoot, as « Switch profile » does), so that the controller works as
// everywhere in Steam: ▲ / ▼ from one line to the next, A opens, B closes and gives the focus back to the tab. Nothing
// here runs on its own: a panel reads what the home already has when it opens;
// the reader asks the backend for the text of one item, from what it keeps (no new request to the network).
// Pictures: none in the reader (the backend keeps none); a game's cover in « On this day », from Steam's own library.
import { fontOf } from './layout';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { Focusable, ModalRoot, Navigation, showModal } from '@decky/ui';
import { ago, french, tr } from './i18n';
import * as news from './news';
import * as feed from './newsFeed';
import * as onThisDay from './onThisDay';
import * as steam from './steam';
import { App } from './steam';
import { onGameActivity } from './game';
import { CX_CSS, CxDialogBody, cx, cxMix, useCxGround } from './ui/console';
import { usePlaceLook } from './consoleLook';
import { PLACE } from './accent';

// The charter's tokens: secondary lines use the soft text (64 %, readable on the ink), 16 px at least.
const SOFT = cxMix(cx.text, 64), LINE = cx.line, FG = cx.text;

// A line of a panel is a line of a list — the mint fill when focused, its words in the colour the fill gives; the
// button of a head is an object — the double ring.
const CSS = `${CX_CSS}
.nhp-row.cx-focus-row *{color:inherit !important;}
.nhp-scroll{scrollbar-width:none;}
.nhp-scroll::-webkit-scrollbar{display:none;}`;

const scrollIn = (e: any) => { try { e.currentTarget?.scrollIntoView?.({ block: 'nearest' }); } catch { /* left as it is */ } };
const day = (ms: number) => (ms > 0 ? ago(ms) : '');

// The head of a panel: the home's short accent bar, the title, what it holds; an action at the right, if any.
function Head({ title, meta, children }: { title: string; meta?: string; children?: ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', padding: '0 4px 16px', borderBottom: `1px solid ${LINE}`, marginBottom: 8 }}>
      <span style={{ width: 26, height: 3, borderRadius: 2, background: cx.place, flex: '0 0 auto' }} />
      <span style={{ color: FG, fontSize: fontOf(24, 1), fontWeight: 600, lineHeight: 1.2 }}>{title}</span>
      {meta && <span style={{ color: SOFT, fontSize: fontOf(16, 1), fontVariantNumeric: 'tabular-nums' }}>{meta}</span>}
      <span style={{ flex: '1 1 auto' }} />
      {children}
    </div>
  );
}

// A quiet text button of a panel's head.
function Btn({ text, verb, onActivate }: { text: string; verb: string; onActivate: () => void }) {
  return <Focusable className="nhp-btn cx-item" focusClassName="cx-focus-grow" noFocusRing onActivate={onActivate} onOKActionDescription={verb}
    style={{ height: 40, padding: '0 16px', display: 'flex', alignItems: 'center', borderRadius: 10, color: SOFT, fontSize: fontOf(16, 1), fontWeight: 500,
      background: cx.surface, whiteSpace: 'nowrap' }}>{text}</Focusable>;
}

// One line of a panel: a mark at the left (a dot, an initial, a cover), the title and a line under it, a date at the right.
function Row({ lead, title, sub, more, side, onActivate, verb, start }: { lead?: ReactNode; title: string; sub?: string; more?: string; side?: string;
  onActivate: () => void; verb: string; start?: boolean }) {
  return (
    <Focusable className="nhp-row" focusClassName="cx-focus-row" noFocusRing autoFocus={start} onActivate={onActivate} onOKActionDescription={verb} onFocus={scrollIn}
      style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '12px 16px', borderRadius: 12, minWidth: 0 }}>
      {lead !== undefined && <span style={{ flex: '0 0 auto', display: 'grid', placeItems: 'center' }}>{lead}</span>}
      <span style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0, flex: '1 1 auto' }}>
        <span style={{ color: FG, fontSize: fontOf(18, 1), fontWeight: 500, lineHeight: 1.3, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{title}</span>
        {sub && <span style={{ color: SOFT, fontSize: fontOf(16, 1), lineHeight: 1.3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sub}</span>}
        {more && <span style={{ color: SOFT, fontSize: fontOf(16, 1), lineHeight: 1.35, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{more}</span>}
      </span>
      {side && <span style={{ flex: '0 0 auto', color: SOFT, fontSize: fontOf(16, 1), fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', alignSelf: 'flex-start', paddingTop: 3 }}>{side}</span>}
    </Focusable>
  );
}

// What a panel says when it has nothing to list.
const Empty = ({ children }: { children: ReactNode }) => <div style={{ color: SOFT, fontSize: fontOf(16, 1), lineHeight: 1.5, padding: '24px 16px' }}>{children}</div>;

// A game that starts closes the panel (nothing is followed under a game).
function useCloseOnGame(closeModal?: () => void) {
  useEffect(() => onGameActivity((g: boolean) => { if (g) closeModal?.(); }), []);
}

// A panel: Steam's dialog, wide, one column that scrolls with the focus.
function Frame({ closeModal, less, children }: { closeModal?: () => void; less: boolean; children: ReactNode }) {
  useCloseOnGame(closeModal);
  const accent = usePlaceLook(PLACE.home);   // the look of the home's place (accent.ts): the bar of the head and the focused line alike
  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal} bAllowFullSize>
      <style>{CSS}</style>
      <CxDialogBody className={less ? 'nhp-calm' : ''} style={{ width: 'min(920px, 84vw)', maxWidth: '100%', ...accent }}>{children}</CxDialogBody>
    </ModalRoot>
  );
}
const List = ({ children }: { children: ReactNode }) =>
  <Focusable flow-children="column" className="nhp-scroll" style={{ display: 'flex', flexDirection: 'column', gap: 2, maxHeight: '64vh', overflowY: 'auto', padding: '4px 0' }}>{children}</Focusable>;

// ---- What's new ----------------------------------------------------------------------------------------------------------

const unreadDot = (on: boolean) => <span aria-hidden style={{ width: 8, height: 8, borderRadius: 99, background: on ? cx.place : 'transparent' }} />;

function NewsPanel({ closeModal, less }: { closeModal?: () => void; less: boolean }) {
  const s = feed.useNews();
  const n = news.unread(s.items, s.read);
  const when = s.at ? tr(`Mis à jour ${ago(s.at)}`, `Updated ${ago(s.at)}`) : '';
  const meta = [n ? tr(`${n} non lue${n > 1 ? 's' : ''}`, `${n} unread`) : '', when].filter(Boolean).join(' · ');
  return (
    <Frame closeModal={closeModal} less={less}>
      <Focusable flow-children="column">
        <Head title={tr('Nouveautés', 'What’s new')} meta={meta}>
          {n > 0 && <Btn text={tr('Tout marquer comme lu', 'Mark all as read')} verb={tr('Marquer', 'Mark')} onActivate={() => feed.markRead(s.items.map((i) => i.id))} />}
        </Head>
        {s.failed.length > 0 && <div style={{ color: SOFT, fontSize: fontOf(16, 1), padding: '0 16px 8px' }}>
          {tr(`Injoignable pour l’instant : ${s.failed.join(', ')}`, `Unreachable for now: ${s.failed.join(', ')}`)}</div>}
        {s.items.length > 0 ? <List>
          {s.items.map((i, k) => <Row key={i.id} start={k === 0} lead={unreadDot(!s.read.has(i.id))} title={i.title}
            sub={[i.source, i.label].filter(Boolean).join(' · ')} more={i.excerpt} side={day(i.date)} verb={tr('Lire', 'Read')}
            onActivate={() => openReader(i, less, closeModal)} />)}
        </List> : <Empty>{s.busy || !s.asked ? tr('Lecture des actualités…', 'Reading the news…')
          : tr('Aucune actualité pour l’instant. Elles viennent des 10 jeux Steam joués en dernier et des flux ajoutés dans les paramètres de l’accueil.',
            'No news for now. News comes from your 10 most recently played Steam games and the feeds added in the home’s settings.')}</Empty>}
      </Focusable>
    </Frame>
  );
}

// The reader: the item in full, plain text on a calm page; ▲ / ▼ go paragraph by paragraph, X opens the page it comes from.
function Reader({ closeModal, item, less, closeAll }: { closeModal?: () => void; item: news.Item; less: boolean; closeAll?: () => void }) {
  const [full, setFull] = useState<news.Full | null | undefined>(undefined);
  useCloseOnGame(closeModal);
  const accent = usePlaceLook(PLACE.home), page = useRef<HTMLDivElement>(null), ground = useCxGround(page, accent);
  useEffect(() => {
    let alive = true;
    feed.markRead([item.id]);
    void feed.readItem(item.id).then((f) => { if (alive) setFull(f); });
    return () => { alive = false; };
  }, [item.id]);
  const origin = item.url ? () => { closeModal?.(); closeAll?.(); try { Navigation.NavigateToExternalWeb(item.url); } catch { /* left here */ } } : undefined;
  const paras = full?.text?.length ? full.text : full === null ? [item.excerpt].filter(Boolean) : [];
  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal} bAllowFullSize>
      <style>{CSS}</style>
      <Focusable ref={page} flow-children="column" className={'nhp-scroll' + (less ? ' nhp-calm' : '')} onSecondaryButton={origin}
        onSecondaryActionDescription={origin ? tr('Page d’origine', 'Original page') : undefined}
        style={{ width: 'min(1040px, 88vw)', maxWidth: '100%', height: '80vh', overflowY: 'auto', boxSizing: 'border-box', padding: '8px 8px 48px', ...accent, ...ground }}>
        <Focusable className="nhp-row nhp-text cx-item" focusClassName="cx-focus-flat" noFocusRing autoFocus onFocus={scrollIn} onOKActionDescription=""
          style={{ padding: '16px 24px 20px', borderRadius: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: SOFT, fontSize: fontOf(16, 1) }}>
            <span style={{ width: 26, height: 3, borderRadius: 2, background: cx.place, flex: '0 0 auto' }} />
            <span>{[item.source, item.label, day(item.date)].filter(Boolean).join(' · ')}</span>
          </div>
          <div style={{ color: FG, fontSize: fontOf(30, 1), fontWeight: 600, lineHeight: 1.2, marginTop: 12, maxWidth: '36ch' }}>{item.title}</div>
        </Focusable>
        {full === undefined && <Empty>{tr('Ouverture…', 'Opening…')}</Empty>}
        {paras.map((p, k) => <Focusable key={k} className="nhp-row nhp-text cx-item" focusClassName="cx-focus-flat" noFocusRing onFocus={scrollIn} onOKActionDescription=""
          style={{ padding: '8px 24px', borderRadius: 12 }}>
          <p style={{ margin: 0, color: cxMix(cx.text, 90), fontSize: fontOf(19, 1), lineHeight: 1.6, maxWidth: '68ch' }}>{p}</p>
        </Focusable>)}
        {full !== undefined && origin && <div style={{ color: SOFT, fontSize: fontOf(16, 1), padding: '16px 24px 0' }}>
          {tr('X : ouvrir la page d’origine dans le navigateur de Steam. Les images de l’article ne sont pas chargées.',
            'X: open the original page in Steam’s browser. The article’s pictures are not loaded.')}</div>}
      </Focusable>
    </ModalRoot>
  );
}

function openReader(item: news.Item, less: boolean, closeAll?: () => void) {
  showModal(<Reader item={item} less={less} closeAll={closeAll} />);
}

// ---- On this day --------------------------------------------------------------------------------------------------------

export type Day = { m: onThisDay.Memory; app: App };

function Cover({ app }: { app: App }) {
  const [k, setK] = useState(0);
  const srcs = steam.portrait(app);
  return k < srcs.length
    ? <img src={srcs[k]} onError={() => setK(k + 1)} draggable={false} style={{ width: 48, height: 72, borderRadius: 6, objectFit: 'cover', display: 'block' }} />
    : <span style={{ width: 48, height: 72, borderRadius: 6, display: 'block', background: cx.surface }} />;
}

// Every game of the day (onThisDay.all): played a year ago to the day, else released on this day; A opens its page.
function DayPanel({ closeModal, less, days }: { closeModal?: () => void; less: boolean; days: Day[] }) {
  const date = (() => { try { return new Date().toLocaleDateString(french ? 'fr-FR' : 'en-US', { day: 'numeric', month: 'long' }); } catch { return ''; } })();
  return (
    <Frame closeModal={closeModal} less={less}>
      <Focusable flow-children="column">
        <Head title={tr('Ce jour-là', 'On this day')} meta={date} />
        <List>
          {days.map((d, k) => <Row key={d.app.appid} start={k === 0} lead={<Cover app={d.app} />} title={d.app.display_name} sub={onThisDay.line(d.m, french)}
            verb={tr('Page du jeu', 'Game page')} onActivate={() => { closeModal?.(); steam.details(d.app); }} />)}
        </List>
      </Focusable>
    </Frame>
  );
}

// ---- opening ------------------------------------------------------------------------------------------------------------

export function openNews(less: boolean) { showModal(<NewsPanel less={less} />); }
export function openDay(days: Day[], less: boolean) { showModal(<DayPanel days={days} less={less} />); }
