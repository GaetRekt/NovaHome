// The Friends page of NovaHome (route /novahome/friends): one list of people — Steam's friends and DeckLink's
// contacts, a person known on both being one card — in four sections: in game, online, away, offline (folded).
// Each card: a round avatar, the name, the presence (the game in mint). « Steam » / « DeckLink » marks only once
// DeckLink's interface is there, so that a card says where it comes from.
// A opens the card's actions (join, message, invite to my game, Remote Play Together, view in DeckLink: only those Steam
// or DeckLink can do now, see roster.ts); X does the most useful one at once, Y invites; B goes back to the home, on
// its Friends button. Steam's bottom bar says each of them.
// Nothing runs while the page is not shown, and no reading at intervals ever: Steam's persona callback and DeckLink's
// `decklink-friends` event, only while the page is shown and no game runs. Opened over a game, the page reads once,
// then again when the focus moves on it (the person looks at it), never on its own.
// Names, avatars: in memory for the page only — never written, logged or kept.
// The page begins under Steam's top bar (measured as MediaDeck does, topbar.ts) instead of passing beneath it;
// its title and its two buttons stay on top while the cards scroll (sticky), and `scroll-padding-top` keeps a card that
// takes the focus out from under them. « Message » and « Chats » open NovaHome's own chat page (chatPage.tsx); Steam's
// chat panel only when Steam's chat store cannot be read (chat.ts). Back from the chat page (B), the focus
// comes back to the person's card.
// « Discord » in the top, at the rank of « Chats » and « Rooms ».
// A « Settings » button in the top (settingsPage.tsx: my status, calls, notifications); « Join » made the most
// visible action of a card whose game can be joined (a mint mark, X the legend). At the controller, each section is
// entered from above or below on the card in the same column (`MAINTAIN_X`), the top's buttons the same way.
import { RefObject, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Focusable, Menu, MenuItem, NavEntryPositionPreferences, Navigation, findSP, showContextMenu } from '@decky/ui';
import * as mx from './matrix/load';
import { novaToast } from './toast';
import { FaChevronDown, FaChevronRight, FaCog, FaCommentDots, FaDiscord, FaEnvelope, FaGamepad, FaLink, FaMicrophone, FaUserPlus } from 'react-icons/fa';
import * as backNav from './back';
import { CxButton, CxStyle, cx, cxMix } from './ui/console';
import * as roster from './roster';
import { Offer, Person, Status } from './roster';
import { fontOf } from './layout';
import { useConsoleLook, usePlaceLook } from './consoleLook';
import { PLACE } from './accent';
import * as decklink from './decklink';
import { ago, tr } from './i18n';
import { onGameActivity, playing as gameKnown, refresh as gameNow } from './game';
import { hasDeckLinkPage, openDiscord } from './apps';
import * as phoneMic from './phoneMic';
import { returnOnFriends } from './home';
import * as chat from './chat';
import { useTopBar } from './topbar';
import { ROUTE as SETTINGS } from './settings';

const HOME = '/library/home', DECKLINK = '/decklink';
// The charter's tokens (Steam's colours behind each); the dot of a presence: in game the accent, online the text,
// away the dim one.
export const INK = cx.ink, TEXT = cx.text, DIM = cx.dim, ACCENT = cx.accent;
export const DOT: Record<Status, string> = { ingame: cx.place, online: cx.text, away: cx.dim, offline: 'transparent' };
const TITLES: Record<Status, () => string> = {
  ingame: () => tr('En jeu', 'In game'), online: () => tr('En ligne', 'Online'), away: () => tr('Absents', 'Away'), offline: () => tr('Hors ligne', 'Offline'),
};

// The size of everything, from the 1080-line one (never above 1).
export const scaleOf = (h?: number) => Math.round(Math.min(1, Math.max(0.6, (h || 1080) / 1080)) * 1000) / 1000;
// The scale of Steam's window now, for a part drawn without a page of its own (a chip, the call badge).
export const screenK = (): number => { try { return scaleOf(findSP()?.innerHeight); } catch { return 1; } };
export function useScale(root: RefObject<HTMLDivElement>): number {
  useConsoleLook();   // A page drawn at this scale draws again when « Taille du texte » changes (fontOf reads it)
  const [k, setK] = useState(() => { try { return scaleOf(findSP()?.innerHeight); } catch { return 1; } });
  useLayoutEffect(() => {
    const view = root.current?.ownerDocument?.defaultView;
    const measure = () => { const v = view?.innerHeight; if (v) setK(scaleOf(v)); };
    measure();
    view?.addEventListener('resize', measure);
    return () => view?.removeEventListener('resize', measure);
  }, []);
  return k;
}

// A game runs, as Steam tells it (game.ts: one subscription for the whole plugin).
export function useGame(): boolean {
  const [g, setG] = useState(gameKnown);
  useEffect(() => { setG(gameNow()); return onGameActivity(setG); }, []);
  return g;
}

// `invites` — DeckLink's invitations not answered yet (decklink.invites: null without them)
export type View = { people: Person[]; steamReady: boolean; dl: boolean; me: roster.Self; invites: number | null };
export function read(): View {
  const s = roster.store(), steam = roster.steamPeople(s), contacts = decklink.read();
  return { people: roster.withMatrix(roster.merge(steam, contacts), mx.current().people), steamReady: steam !== null, dl: contacts !== null, me: roster.self(s),
    invites: decklink.invites() };
}

/** « 2 invitations » / « 1 invitation »; '' for none (nothing is shown then). Never the plugin's name after it
 *  (no plugin's name on the screen). */
export const invitesWords = (n: number | null) => (!n || n < 1 ? '' : `${n} invitation${n > 1 ? 's' : ''}`);   // the same word in both languages
/** Where a person is a friend, in the pills of their card — Steam, and the place of DeckLink's
 *  contacts (« Salons »), never the plugin's name. */
export const marksOf = (p: Pick<Person, 'steam' | 'decklink'>): string[] => [...(p.steam ? ['Steam'] : []), ...(p.decklink ? [tr('Salons', 'Rooms')] : [])];

// The list: read when the page opens; then, while it is shown and no game runs, each time Steam or DeckLink says
// something changed. During a game: read again only when the focus moves on the page.
export function useRoster(root: RefObject<HTMLDivElement>, gaming: boolean): View {
  const [v, setV] = useState(read);
  const [shown, setShown] = useState(true);
  useEffect(() => {
    const doc = root.current?.ownerDocument;
    const look = () => setShown(doc?.visibilityState !== 'hidden');
    doc?.addEventListener('visibilitychange', look);
    return () => doc?.removeEventListener('visibilitychange', look);
  }, []);
  const live = shown && !gaming;
  useEffect(() => {
    const again = () => setV(read());
    if (!live) {
      const el = root.current;
      if (!gaming || !el) return;
      el.addEventListener('focusin', again);
      return () => el.removeEventListener('focusin', again);
    }
    again();
    const offSteam = roster.watchSteam(again);
    const offDeckLink = decklink.watch(again);
    // Matrix gathered as Steam is (500 ms): the first sync tells dozens of changes at once
    const offMatrix = mx.subscribeGathered(again, 500);
    return () => { offSteam(); offDeckLink(); offMatrix(); };
  }, [live]);
  return v;
}

// What Steam says about my game, asked once each time it changes (roster.myGame), never on its own.
export function useMyGame(me: roster.Self) {
  const [g, setG] = useState({ privateConnect: '', remotePlay: false });
  useEffect(() => {
    let alive = true;
    setG({ privateConnect: '', remotePlay: false });
    if (me.app || me.gameid) void roster.myGame(me).then((r) => { if (alive) setG(r); });
    return () => { alive = false; };
  }, [me.app, me.gameid]);
  return g;
}

export const label = (o: Offer): string => {
  switch (o.id) {
    case 'join': return o.via === 'steam' ? tr('Rejoindre la partie', 'Join game') : tr('Rejoindre son salon', 'Join their room');
    case 'view': return tr('Voir le jeu', 'View the game');
    case 'message': return tr('Message', 'Message');
    case 'invite': return o.via === 'steam' ? tr('Inviter à ma partie', 'Invite to my game') : tr('Inviter dans mon salon', 'Invite to my room');
    case 'remoteplay': return tr('Jouer ensemble à distance', 'Remote Play Together');
    case 'decklink': return tr('Voir dans Salons', 'View in Rooms');
  }
};

// A short note when something did not go through (never a name in it).
export const tell = (body: string) => { novaToast({ title: tr('Amis', 'Friends'), body }); };   // ConsoleDeck's queue when it runs
export const failed = () => tell(tr('La demande n’a pas abouti.', 'The request did not go through.'));

// The chat page opened on this person; false when Steam's chat store cannot be read (then Steam's own chat).
export function openChat(p?: Person): boolean {
  if (p?.matrix) { chat.wantRoom(p.matrix.roomId); Navigation.Navigate(chat.ROUTE); return true; }
  if (!chat.can()) return false;
  const sid = p?.steam?.steamid64 || '';
  chat.want(sid);
  Navigation.Navigate(sid ? chat.routeFor(sid) : chat.ROUTE);
  return true;
}
// Steam's own chat: Steam's chat told to show this person, then Steam's chat page.
export function steamChat(p?: Person) {
  if (p && roster.steamMessage(p) === 'webchat') return;
  try { Navigation.NavigateToChat(); } catch { /* left here */ }
}

export function run(o: Offer, p: Person, x: roster.Ctx) {
  switch (o.id) {
    case 'join':
      if (o.via === 'steam') { if (!roster.steamJoin(p)) failed(); }
      else if (p.decklink) void decklink.join(p.decklink.id).then((r) => { if (!r.ok) failed(); });
      return;
    case 'view': {   // The game the friend plays is not installed here: its library page (Install), or its Store page
      const to = p.steam?.app ? roster.gamePage(p.steam.app) : null;
      if (to && 'library' in to) Navigation.Navigate(to.library);
      else if (to) Navigation.NavigateToSteamWeb(to.store);
      return;
    }
    case 'message':
      // NovaHome's chat page; Steam's own chat only when its store cannot be read
      if (!openChat(p)) steamChat(p);
      return;
    case 'invite':
      if (o.via === 'steam') { if (roster.steamInvite(p, x)) tell(tr('Invitation envoyée.', 'Invitation sent.')); else failed(); }
      else if (p.decklink) void decklink.invite(p.decklink.id).then((r) => tell(r.ok ? tr('Invitation envoyée.', 'Invitation sent.') : tr('La demande n’a pas abouti.', 'The request did not go through.')));
      return;
    case 'remoteplay':
      if (!roster.steamRemotePlay(p)) failed();
      return;
    case 'decklink':
      if (!decklink.open(p.decklink?.id)) Navigation.Navigate(DECKLINK);
      return;
  }
}

function actionsMenu(p: Person, list: Offer[], x: roster.Ctx, at?: EventTarget | null) {
  if (!list.length) return;
  showContextMenu(
    <Menu label={p.name}>
      {list.map((o) => <MenuItem key={o.id} onSelected={() => run(o, p, x)}>{label(o)}</MenuItem>)}
    </Menu>, (at as any) || undefined);
}

export const presence = (p: Person): string =>
  p.status === 'ingame' ? p.game || tr('En jeu', 'In game')
    : p.status === 'online' ? tr('En ligne', 'Online')
      : p.status === 'away' ? tr('Absent', 'Away')
        : p.lastSeen ? tr(`Vu ${ago(p.lastSeen)}`, `Last seen ${ago(p.lastSeen)}`) : tr('Hors ligne', 'Offline');

export function Avatar({ p, d }: { p: Person; d: number }) {
  const [broken, setBroken] = useState(false);
  const letter = (p.name.trim().charAt(0) || '?').toUpperCase();
  return (
    <span style={{ position: 'relative', width: d, height: d, flex: '0 0 auto' }}>
      {p.avatar && !broken
        ? <img src={p.avatar} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" draggable={false} onError={() => setBroken(true)}
          style={{ width: d, height: d, borderRadius: 999, objectFit: 'cover', display: 'block', opacity: p.status === 'offline' ? 0.55 : 1 }} />
        : <span style={{ width: d, height: d, borderRadius: 999, display: 'grid', placeItems: 'center', background: cxMix(cx.text, 10), color: TEXT,
          fontSize: Math.round(d * 0.42), fontWeight: 700, opacity: p.status === 'offline' ? 0.55 : 1 }}>{letter}</span>}
      {p.status !== 'offline' && <span style={{ position: 'absolute', right: -1, bottom: -1, width: Math.round(d * 0.26), height: Math.round(d * 0.26), borderRadius: 999,
        background: DOT[p.status], boxShadow: `0 0 0 3px ${INK}` }} />}
    </span>
  );
}

// « Join » on a card whose game can be joined: the most visible thing of the card, filled in mint; X joins.
export function JoinMark({ k = screenK() }: { k?: number }) {
  return <span className="nf-join" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: fontOf(17, k), fontWeight: 800, lineHeight: 1.3, padding: '3px 10px', borderRadius: 999,
    whiteSpace: 'nowrap', background: ACCENT, color: cx.onAccent }}><FaGamepad style={{ width: 13, height: 13 }} />{tr('Rejoindre', 'Join')}</span>;
}

// A small mark of 13 px (CxChip).
export function Chip({ children, tone, k = screenK() }: { children: string; tone?: string; k?: number }) {
  return <span style={{ fontSize: fontOf(16, k), fontWeight: 700, lineHeight: 1.3, padding: '2px 9px', borderRadius: 999, whiteSpace: 'nowrap',
    background: cx.surface, border: `1px solid ${cx.line}`, color: tone || DIM }}>{children}</span>;
}

function Card({ p, x, marks, start, k }: { p: Person; x: roster.Ctx; marks: boolean; start: boolean; k: number }) {
  const list = roster.offers(p, x), first = roster.primary(list), invite = roster.secondary(list);
  const joinable = list.some((o) => o.id === 'join');
  const d = Math.max(52, Math.round(64 * k));   // Sizes read at 3 m on a 1080p TV (844 CSS lines in Steam)
  return (
    <Focusable className="nf-card" focusClassName="cx-focus" noFocusRing autoFocus={start}
      onActivate={(e: any) => actionsMenu(p, list, x, e?.currentTarget)} onOKActionDescription={list.length ? tr('Actions', 'Actions') : undefined}
      onSecondaryButton={first ? () => run(first, p, x) : undefined} onSecondaryActionDescription={first ? label(first) : undefined}
      onOptionsButton={invite ? () => run(invite, p, x) : undefined} onOptionsActionDescription={invite ? label(invite) : undefined}
      onFocus={(e: any) => { try { e.currentTarget?.scrollIntoView?.({ block: 'nearest' }); } catch { /* left as it is */ } }}
      style={{ display: 'flex', alignItems: 'center', gap: Math.round(16 * k), padding: `${Math.round(16 * k)}px ${Math.round(22 * k)}px`, minWidth: 0,
        borderRadius: cx.radius, background: cx.surface, border: `1px solid ${cx.line}`, boxSizing: 'border-box' }}>
      <Avatar p={p} d={d} />
      <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: '1 1 auto', gap: 3 }}>
        <span style={{ color: TEXT, fontSize: fontOf(22, k, 17), fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</span>
        <span style={{ color: p.status === 'ingame' ? cx.place : DIM, fontSize: fontOf(19, k, 16), whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{presence(p)}</span>
      </span>
      {(marks || joinable) && <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 5, flex: '0 0 auto' }}>
        {joinable && <JoinMark k={k} />}
        {marks && <span style={{ display: 'flex', gap: 5 }}>{marksOf(p).map((m) => <Chip key={m} k={k}>{m}</Chip>)}</span>}
      </span>}
    </Focusable>
  );
}

// Where B on the chat page brings the focus back: a person's card, or « Chats »; « Settings ».
let resume = '';
export function returnOnCard(key: string) { resume = key; }

// The Settings page, opened from this page or from the chat page: B there goes back to `from`.
let settingsFrom = '';
export function openSettings(from: string) { settingsFrom = from; Navigation.Navigate(SETTINGS); }
export const settingsBack = () => settingsFrom || roster.ROUTE;

const CSS = `
.nf-scroll{scrollbar-width:none;}
.nf-scroll::-webkit-scrollbar{display:none;}
.nf-card{transition:transform .22s cubic-bezier(.2,.8,.2,1), box-shadow .22s cubic-bezier(.2,.8,.2,1);}
.nf-fold{transition:background .18s ease;}
/* one focus per nature (charter § 3, 4.1): a person's card is an object — the double ring, lifted; the fold of « Hors ligne »
   is a line — the kit's fill (cx-focus-row), its words in the fill's colour. Never a lighter ground of the page's own. */
.nf-root .nf-card.cx-focus{box-shadow:${cx.ring};transform:translateY(-4px);}
.nf-root .nf-fold.cx-focus-row *{color:inherit !important;}`;

// The sticky top's height, followed as it changes (its line of text wraps on a narrow screen): the scroll keeps that
// much room above a card taking the focus (`scroll-padding-top`).
export function useHeight(el: RefObject<HTMLElement>): number {
  const [h, setH] = useState(0);
  useLayoutEffect(() => {
    const node = el.current; if (!node) return;
    const measure = () => setH((was) => { const n = Math.round(node.getBoundingClientRect().height); return n === was ? was : n; });
    measure();
    const RO = (node.ownerDocument.defaultView as any)?.ResizeObserver;
    const ro = RO ? new RO(measure) : null;
    ro?.observe(node);
    return () => ro?.disconnect();
  }, []);
  return h;
}

export function FriendsPage() {
  const root = useRef<HTMLDivElement>(null), top = useRef<HTMLDivElement>(null);
  const accent = usePlaceLook(PLACE.friends);   // the look of Friends and Chats (accent.ts), one hue for the whole page
  const k = useScale(root);
  const bar = useTopBar(root);
  const headH = useHeight(top);
  const gaming = useGame();
  const v = useRoster(root, gaming);
  const mine = useMyGame(v.me);
  const [back] = useState(() => { const r = resume; resume = ''; return r; });
  const parts = roster.sections(v.people);
  const [folded, setFolded] = useState(() => !parts.offline.some((p) => p.key === back));
  const deckLinkPage = useMemo(hasDeckLinkPage, []);
  const micLoader = (globalThis as any).DeckyPluginLoader;
  const hasMic = !!phoneMic.loadedName(micLoader);
  const x: roster.Ctx = { me: v.me, privateConnect: mine.privateConnect, remotePlay: mine.remotePlay, playing: gaming || v.me.app > 0,
    can: roster.can(globalThis, decklink.can()), installed: (app) => roster.installedApp(app) };
  const awake = [...parts.ingame, ...parts.online, ...parts.away];
  // back from the chat page: its person's card (or « Chats »), when it is still in the list; else the first card
  const dlInvites = invitesWords(v.invites);
  const resumed = back === 'chat' || back === 'settings' || back === 'invites' || back === 'discord' || (back === 'dlinvites' && !!dlInvites) || (back === 'decklink' && (v.dl || deckLinkPage)) || v.people.some((p) => p.key === back) ? back : '';
  const firstKey = resumed || (awake[0]?.key || (parts.offline.length ? 'fold' : 'chat'));
  const summary = [parts.ingame.length ? tr(`${parts.ingame.length} en jeu`, `${parts.ingame.length} in game`) : '',
    parts.online.length ? tr(`${parts.online.length} en ligne`, `${parts.online.length} online`) : ''].filter(Boolean).join(' · ');
  // B goes back where the page was opened from (the home, a page of ConsoleDeck…), the home only without history
  const toHome = () => { if (backNav.fromHome(roster.ROUTE)) returnOnFriends(); backNav.goBack(Navigation, HOME); };
  const chats = () => { if (!openChat()) steamChat(); };
  const side = Math.round(72 * k), gap = Math.round(12 * k), row = Math.round(28 * k);
  const grid = { display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(${Math.round(520 * k)}px, 1fr))`, gap } as const;
  const head = (s: Status, n: number) => <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, margin: `${row}px 0 ${Math.round(14 * k)}px` }}>
    <span style={{ color: TEXT, fontSize: fontOf(22, k, 18), fontWeight: 700 }}>{TITLES[s]()}</span>
    <span style={{ color: DIM, fontSize: fontOf(17, k, 16) }}>{n}</span></div>;
  const section = (s: Status) => parts[s].length > 0 && <div key={s}>
    {head(s, parts[s].length)}
    <Focusable flow-children="grid" navEntryPreferPosition={NavEntryPositionPreferences.MAINTAIN_X} style={grid}>
      {parts[s].map((p) => <Card key={p.key} p={p} x={x} marks={v.dl} start={p.key === firstKey} k={k} />)}
    </Focusable>
  </div>;

  return (
    // The page starts under Steam's top bar (`top: bar`), never beneath it
    <div ref={root} className="nf-root" style={{ position: 'fixed', inset: 0, top: bar, overflow: 'hidden', background: INK, ...accent }}>
      {/* the kit's rules: without them the buttons of the top have neither ground nor focus */}
      <CxStyle /><style>{CSS}</style>
      {/* B: back where it was opened from (the home: on its Friends button) */}
      <Focusable className="nf-scroll" flow-children="column" onCancelButton={toHome} onCancelActionDescription={tr('Retour', 'Back')}
        style={{ position: 'absolute', inset: 0, overflowY: 'auto', overflowX: 'hidden', boxSizing: 'border-box', padding: `0 ${side}px`,
          scrollPaddingTop: headH + Math.round(16 * k), scrollPaddingBottom: 'max(112px, calc(var(--gamepadui-current-footer-height, 40px) + 72px))',
          paddingBottom: 'max(112px, calc(var(--gamepadui-current-footer-height, 40px) + 72px))' }}>
        {/* the title and its buttons stay on top while the cards scroll beneath them */}
        <Focusable ref={top} className="nf-top" flow-children="row" navEntryPreferPosition={NavEntryPositionPreferences.MAINTAIN_X} style={{ position: 'sticky', top: 0, zIndex: 3, display: 'flex', alignItems: 'flex-end', gap: 14, flexWrap: 'wrap',
          margin: `0 -${side}px`, padding: `${Math.round(28 * k)}px ${side}px ${Math.round(14 * k)}px`, background: INK, boxShadow: `0 1px 0 ${cx.line}` }}>
          <div style={{ marginRight: 'auto', minWidth: 0 }}>
            <div style={{ color: TEXT, fontSize: fontOf(34, k, 26), fontWeight: 800, lineHeight: 1.1 }}>{tr('Amis', 'Friends')}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 10 }}>
              <span style={{ width: 26, height: 3, borderRadius: 2, background: ACCENT, flex: '0 0 auto' }} />
              <span style={{ color: DIM, fontSize: fontOf(17, k, 16) }}>{summary || (v.steamReady ? tr('Personne en ligne pour l’instant.', 'Nobody online right now.') : tr('Lecture de la liste d’amis…', 'Reading the friends list…'))}</span>
            </div>
          </div>
          {/* DeckLink's invitations waiting for an answer, first and in the accent; none, nothing */}
          {dlInvites && <CxButton kind="main" autoFocus={firstKey === 'dlinvites'} icon={<FaEnvelope />} legend={{ ok: tr('Voir les invitations', 'View the invitations') }} onClick={() => { returnOnCard('dlinvites'); if (!decklink.openInvites() && !decklink.open()) Navigation.Navigate(DECKLINK); }}>{dlInvites}</CxButton>}
          <CxButton autoFocus={firstKey === 'chat'} icon={<FaCommentDots />} legend={{ ok: tr('Ouvrir', 'Open') }} onClick={chats}>{tr('Discussions', 'Chats')}</CxButton>
          {(v.dl || deckLinkPage) && <CxButton autoFocus={firstKey === 'decklink'} icon={<FaLink />} legend={{ ok: tr('Ouvrir', 'Open') }} onClick={() => { returnOnCard('decklink'); if (!decklink.open()) Navigation.Navigate(DECKLINK); }}>{tr('Salons', 'Rooms')}</CxButton>}
          {/* Discord: Steamcord's view when that plugin is here, else the site in a page of its own (apps.ts openDiscord) */}
          <CxButton autoFocus={firstKey === 'discord'} icon={<FaDiscord />} legend={{ ok: tr('Ouvrir', 'Open') }} onClick={() => { returnOnCard('discord'); openDiscord(); }}>Discord</CxButton>
          {hasMic && <CxButton icon={<FaMicrophone />} legend={{ ok: tr('Ouvrir', 'Open') }} onClick={() => { phoneMic.open(micLoader, (tab) => Navigation.OpenQuickAccessMenu(tab)); }}>{tr('Micro du téléphone', 'Phone mic')}</CxButton>}
          {/* Adding a friend and the requests received are Steam's own page of invites */}
          <CxButton autoFocus={firstKey === 'invites'} icon={<FaUserPlus />} legend={{ ok: tr('Ouvrir', 'Open') }} onClick={() => { returnOnCard('invites'); try { Navigation.NavigateToInvites(); } catch { failed(); } }}>{tr('Ajouter un ami', 'Add a friend')}</CxButton>
          <CxButton autoFocus={firstKey === 'settings'} icon={<FaCog />} legend={{ ok: tr('Ouvrir', 'Open') }} onClick={() => { returnOnCard('settings'); openSettings(roster.ROUTE); }}>{tr('Accueil et amis', 'Home and friends')}</CxButton>
        </Focusable>
        {section('ingame')}{section('online')}{section('away')}
        {parts.offline.length > 0 && <div>
          <Focusable className="nf-fold" focusClassName="cx-focus-row" noFocusRing autoFocus={firstKey === 'fold'} onActivate={() => setFolded(!folded)}
            onOKActionDescription={folded ? tr('Afficher', 'Show') : tr('Masquer', 'Hide')}
            onFocus={(e: any) => { try { e.currentTarget?.scrollIntoView?.({ block: 'nearest' }); } catch { /* left as it is */ } }}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 12, margin: `${row}px 0 ${Math.round(14 * k)}px`, padding: '8px 18px 8px 12px', borderRadius: 999 }}>
            <span style={{ display: 'grid', placeItems: 'center', color: DIM }}>{folded ? <FaChevronRight /> : <FaChevronDown />}</span>
            <span style={{ color: TEXT, fontSize: fontOf(22, k, 18), fontWeight: 700 }}>{TITLES.offline()}</span>
            <span style={{ color: DIM, fontSize: fontOf(17, k, 16) }}>{parts.offline.length}</span>
          </Focusable>
          {!folded && <Focusable flow-children="grid" navEntryPreferPosition={NavEntryPositionPreferences.MAINTAIN_X} style={grid}>
            {parts.offline.map((p) => <Card key={p.key} p={p} x={x} marks={v.dl} start={p.key === firstKey} k={k} />)}
          </Focusable>}
        </div>}
        {!v.people.length && v.steamReady && <div style={{ color: DIM, fontSize: fontOf(18, k, 16), marginTop: row }}>
          {tr('Aucun ami pour l’instant.', 'No friends yet.')}</div>}
      </Focusable>
      {/* The cards fade into the ink over their last 80 px, above Steam's legend, instead of being cut by it */}
      <div aria-hidden="true" className="nf-fade" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 'calc(var(--gamepadui-current-footer-height, 40px) + 80px)', pointerEvents: 'none', zIndex: 4,
        background: `linear-gradient(180deg, transparent 0, ${INK} 80px)` }} />
    </div>
  );
}
