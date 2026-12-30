// NovaHome's Settings page (route /novahome/settings), opened by « Settings » on the Friends page and in the
// person's top of the chat page. Full screen, in NovaHome's look, every setting reached with the controller: ▲ / ▼ from
// one setting to the next, ◀ / ▶ between the choices of a setting (entered on the one chosen), A to choose or switch,
// B back to the page it was opened from. The shared template's rail form (CxRailPage) — one rubric at a
// time, the open one marked in the rail, LB / RB « Rubrique précédente / suivante »; it opens on the rubric asked for
// (openSettingsAt: the quick access menu's weather, news, updates) or the one left last. Its rubrics:
// - Calls (first: a console without a microphone is told so): microphone and output, their volumes, the way
// the voice is sent (voice activation, push to talk, push to mute), its threshold, noise suppression, echo
// cancellation, automatic gain; Steam's own Voice page for the rest;
// - My status: online, away, invisible, offline, and do not disturb;
// - Chats and notifications: for a friend starting a game, coming online, a message, a group chat, Steam's notification
// and its sound; Steam's own Notifications and Friends & Chat pages for the rest.
// What Steam calls and where it was read: settings.ts. A setting whose function Steam does not have is not shown.
// Nothing runs on its own: read when the page opens (the devices asked once) and after each change; nothing listened
// to, no reading at intervals. A slider writes once it rests (200 ms), as Steam's own does.
import { fontOf } from './layout';
import { ReactNode, RefObject, useEffect, useMemo, useRef, useState } from 'react';
import { Focusable, Menu, MenuItem, NavEntryPositionPreferences, Navigation, TextField, showContextMenu } from '@decky/ui';
import qrcode from 'qrcode-generator';
import { hasSteamcord, openDiscord, watchPlugins } from './apps';
import * as mx from './matrix/load';
import * as discord from './discord';
import * as discordCall from './discordCall';
import { prefs as homePrefs, save as savePrefs, Prefs } from './prefs';
import { tryIt as tryBubble } from './bubble';
import type { Server } from './matrix/engine';
import { FaBell, FaCheck, FaChevronDown, FaCloudSun, FaCommentDots, FaCompass, FaSync, FaNewspaper, FaPalette, FaPlus, FaRss, FaTrashAlt, FaMapMarkerAlt, FaComments, FaDiscord, FaExternalLinkAlt, FaHeadphones, FaKey, FaMicrophone, FaMicrophoneSlash, FaMobileAlt, FaSearch, FaShieldAlt, FaSignInAlt, FaSignOutAlt, FaTimes, FaUserCircle, FaVolumeUp, FaWrench } from 'react-icons/fa';
import { internalsLines } from './internalsTech';
import * as S from './settings';
import * as voice from './voice';
import { french, pct, tr } from './i18n';
import { dialogLook } from './dialogLook';
import * as wx from './weather';
import * as news from './news';
import { checkFeed } from './newsFeed';
import { callable } from '@decky/api';
import { DIM, TEXT, failed, settingsBack, useScale } from './friendsPage';
import { UpdatesSection } from './ui/updates';
import { goBack } from './back';
import { LOOK_ID, usePlaceLook } from './consoleLook';
import { PLACE } from './accent';
import { openDiscoverOptions } from './discover';
import { CxAppearanceSection, CxButton, CxRailPage, CxSection, CxSlider, CxSwitch, confirmDestructive, cx, type CxRubric, cxFocusInto, cxSpace } from './ui/console';

const SURFACE = cx.surface, LINE = cx.line;   // The charter's tokens
const WARN = cx.warn;

const scrollIn = (e: any) => { try { e.currentTarget?.scrollIntoView?.({ block: 'nearest' }); } catch { /* left as it is */ } };

// The words of a setting: its name, and a line under it.
function Words({ title, hint, k }: { title: string; hint?: ReactNode; k: number }) {
  return <span style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0, flex: '1 1 320px' }}>
    <span style={{ color: TEXT, fontSize: fontOf(18, k, 16), fontWeight: 700 }}>{title}</span>
    {hint && <span style={{ color: DIM, fontSize: fontOf(15, k, 16), lineHeight: 1.4 }}>{hint}</span>}
  </span>;
}

const ROW = (k: number) => ({ display: 'flex', alignItems: 'center', gap: Math.round(20 * k), flexWrap: 'wrap' as const, padding: `${Math.round(14 * k)}px ${Math.round(18 * k)}px`,
  borderRadius: cx.radius, boxSizing: 'border-box' as const });

// A setting that is on or off: the whole line is one stop, A switches it.
function ToggleRow({ title, hint, on, onChange, start, k }: { title: string; hint?: ReactNode; on: boolean; onChange: (on: boolean) => void; start?: boolean; k: number }) {
  return (
    <Focusable className="ns-row" focusClassName="cx-focus-row" noFocusRing autoFocus={start} onActivate={() => onChange(!on)} onFocus={scrollIn}
      onOKActionDescription={on ? tr('Désactiver', 'Turn off') : tr('Activer', 'Turn on')} style={ROW(k)}>
      <Words title={title} hint={hint} k={k} />
      <CxSwitch on={on} label={title} />
    </Focusable>
  );
}

const EVENTS: Record<S.Notify, string> = {
  ingame: tr('Un ami lance un jeu', 'A friend starts a game'), online: tr('Un ami se connecte', 'A friend comes online'),
  message: tr('Message reçu', 'A message comes in'), room: tr('Groupe de discussion', 'Group chat'),
};
/** What Steam tells of friends and chats: a line per event, a switch for its notification and one for its sound. */
export function NotifyRows({ notify, turn, k }: { notify: Record<string, boolean>; turn: (key: string, on: boolean) => void; k: number }) {
  return <>{S.NOTIFY.filter((n) => n.show in notify || n.sound in notify).map((n) => (
    <div key={n.id} className="ns-line" style={ROW(k)}>
      <Words title={EVENTS[n.id]} k={k} />
      <Focusable flow-children="row" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        {([[n.show, tr('Notification', 'Notification'), <FaBell />], [n.sound, tr('Son', 'Sound'), <FaVolumeUp />]] as [string, string, JSX.Element][]).filter(([key]) => key in notify).map(([key, word, icon]) => {
          const on = notify[key];
          return <Focusable key={key} className="ns-pair" focusClassName="cx-focus-row" noFocusRing onActivate={() => turn(key, !on)} onFocus={scrollIn} onOKActionDescription={on ? tr('Désactiver', 'Turn off') : tr('Activer', 'Turn on')}
            style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 48, boxSizing: 'border-box', padding: '0 14px', borderRadius: 12, fontSize: fontOf(17, k, 16), fontWeight: 500 }}>
            {icon}<span>{word}</span><CxSwitch on={on} label={`${EVENTS[n.id]} · ${word}`} /></Focusable>;
        })}
      </Focusable>
    </div>))}</>;
}

/** « Détails techniques » — the client of Steam, Decky's DFL, and each search of Steam's insides with how it
 *  was found; read when the rubric opens (« Relire » reads again). Each line is a stop of its own, so ▼ scrolls the page. */
export function TechSection({ k }: { k: number }) {
  const [lines, setLines] = useState(() => internalsLines(french));
  return <Section title={tr('Internes de Steam', 'Steam’s insides')} k={k}>
    {lines.map((l, n) => <Focusable key={l.label + n} data-nh-tech={l.label} className="ns-row" focusClassName="cx-focus-row" noFocusRing onFocus={scrollIn}
      onOKActionDescription="" style={ROW(k)}>
      <Words title={l.label} hint={l.value} k={k} />
    </Focusable>)}
    <Focusable className="ns-row" focusClassName="cx-focus-row" noFocusRing onFocus={scrollIn} onActivate={() => setLines(internalsLines(french))}
      onOKActionDescription={tr('Relire', 'Read again')} style={ROW(k)}>
      <Words title={tr('Relire', 'Read again')} hint={tr('Ce que l’accueil a trouvé depuis l’ouverture de cette page.', 'What the home found since this page opened.')} k={k} />
    </Focusable>
  </Section>;
}

// A setting with a few choices side by side: ◀ / ▶ between them, entered on the one chosen, A chooses.
type Option<T> = { v: T; label: string; icon?: JSX.Element };
function ChoiceRow<T>({ title, hint, value, options, onPick, start, k }: { title: string; hint?: ReactNode; value: T | null; options: Option<T>[]; onPick: (v: T) => void; start?: boolean; k: number }) {
  const at = Math.max(0, options.findIndex((o) => o.v === value));
  return (
    <div className="ns-line" style={ROW(k)}>
      <Words title={title} hint={hint} k={k} />
      <Focusable flow-children="row" navEntryPreferPosition={NavEntryPositionPreferences.PREFERRED_CHILD} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        {options.map((o, n) => {
          const on = o.v === value;
          return <CxButton key={String(o.v)} className="ns-opt" on={on} autoFocus={!!start && n === at} preferredFocus={n === at} onClick={() => onPick(o.v)} onFocus={scrollIn}
            legend={{ ok: on ? '' : tr('Choisir', 'Choose') }} icon={o.icon}>{o.label}</CxButton>;
        })}
      </Focusable>
    </div>
  );
}

// A device: the one chosen on a button; A opens the list (Steam's own menu), as Steam's Voice page does.
function DeviceRow({ title, hint, value, list, onPick, start, k }: { title: string; hint?: ReactNode; value: string; list: S.Device[]; onPick: (id: string) => void; start?: boolean; k: number }) {
  const name = (d: S.Device, n: number) => (d.common ? tr('Appareil de communication par défaut', 'Default communications device') : d.label || tr(`Appareil ${n + 1}`, `Device ${n + 1}`));
  const all = [{ id: 'default', label: tr('Par défaut', 'Default') }, ...list.map((d, n) => ({ id: d.id, label: name(d, n) }))];
  const current = all.find((d) => d.id === value)?.label || all[0].label;
  const open = (e: any) => showContextMenu(
    <Menu label={title}>{all.map((d) => <MenuItem key={d.id} onSelected={() => onPick(d.id)}>{d.id === value ? `${d.label} · ${tr('choisi', 'chosen')}` : d.label}</MenuItem>)}</Menu>,
    e?.currentTarget || undefined);
  return (
    <div className="ns-line" style={ROW(k)}>
      <Words title={title} hint={hint} k={k} />
      <CxButton className="ns-opt" autoFocus={start} onClick={() => open({ currentTarget: null })} onFocus={scrollIn} legend={{ ok: tr('Changer', 'Change') }}
        style={{ maxWidth: 460, minWidth: 0 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}>{current}</span>
          <FaChevronDown aria-hidden="true" style={{ flex: '0 0 auto' }} />
        </span>
      </CxButton>
    </div>
  );
}

// A volume, on Steam's own slider (◀ / ▶): 0 to 100, the middle being the normal level; written once it rests.
function GainRow({ title, hint, gain, max, onSet }: { title: string; hint?: string; gain: number; max: number; onSet: (g: number) => void }) {
  const [s, setS] = useState(() => S.toSlider(gain, max));
  useEffect(() => { setS(S.toSlider(gain, max)); }, [gain, max]);
  const later = useRef<any>();
  useEffect(() => () => clearTimeout(later.current), []);
  return (
    // the kit's slider (charter § 5, 4.1: never Steam's blue-grey SliderField on a full-screen page): ◀ ▶ by 5, its hint under it
    <CxSlider className="ns-slider" label={title} description={hint} value={s} min={0} max={100} step={5} format={(n) => pct(Math.round(S.toGain(n, max) * 100))}
      onChange={(n: number) => { setS(n); clearTimeout(later.current); later.current = setTimeout(() => onSet(S.toGain(n, max)), 200); }} />
  );
}

// A rubric's page under one title, the kit's (CxSection, the one Apparence and Mises à jour have): the same size and place on
// every rubric of the rail, its icon only in the rail; then its card of lines.
function Section({ title, children }: { title: string; children: ReactNode; k?: number }) {
  return <CxSection title={title} style={{ marginTop: cxSpace('l') }}>
    <div data-ns-card="" style={{ display: 'flex', flexDirection: 'column', gap: 4, borderRadius: cx.radius, background: SURFACE, border: `1px solid ${LINE}`, padding: 6 }}>{children}</div>
  </CxSection>;
}

// A line telling something, not a stop of the controller.
const Note = ({ children, tone, k }: { children: ReactNode; tone?: string; k: number }) =>
  <div style={{ ...ROW(k), color: tone || DIM, fontSize: fontOf(16, k, 16), lineHeight: 1.45 }}>{children}</div>;

// Steam's own page for what is not here.
function SteamPage({ text, route, k }: { text: string; route: string; k: number }) {
  return <div style={{ ...ROW(k), paddingTop: 8 }}>
    <CxButton icon={<FaExternalLinkAlt />} legend={{ ok: tr('Ouvrir', 'Open') }} onClick={() => Navigation.Navigate(route)}>{text}</CxButton>
  </div>;
}

// The devices of the console, asked once when the page opens; and whether a microphone is there (voice.ts).
function useDevices(root: RefObject<HTMLDivElement>) {
  const [devs, setDevs] = useState<S.Devices>(null);
  const [mics, setMics] = useState<voice.Mics>('unknown');
  useEffect(() => {
    let alive = true;
    void S.devices().then((d) => { if (alive) setDevs(d); });
    void voice.mics().then((m) => { if (alive) setMics(m); });
    return () => { alive = false; };
  }, [root]);
  return { devs, mics };
}

// Matrix — on or off; the server chosen by its name (any homeserver, found by its .well-known); signed in with
// the phone (the server's own page, opened by a QR code; the phone comes back to the console with a token) or with a
// name and a password typed here; then this session's keys (the recovery key, or another device of the account with
// emojis to compare) so that the older encrypted messages can be read; sign out. The token never shows.
function Qr({ text, size }: { text: string; size: number }) {
  const qr = qrcode(0, 'M');
  qr.addData(text); qr.make();
  return <div style={{ width: size, height: size, background: cx.paper, borderRadius: 10, padding: 8, flex: '0 0 auto' }}
    dangerouslySetInnerHTML={{ __html: qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true } as any) }} />;
}
const field = (label: string, value: string, set: (v: string) => void, extra: any = {}) =>
  <div className="nc-input" style={{ flex: '1 1 260px', minWidth: 0 }}>
    <TextField label="" value={value} {...({ placeholder: label, spellCheck: false, autoCorrect: 'off', autoCapitalize: 'off', ...extra } as any)} onChange={(e: any) => set(String(e?.target?.value ?? ''))} />
  </div>;

// The weather on the home (weather.ts, off by default): on or off, the town looked up by its name (Open-Meteo's
// geocoding, through the backend) and chosen among what it finds, saved with NovaHome's choices; °C or °F. Says plainly
// which servers it contacts.
const weatherFind = callable<[string, string], any[]>('weather_find');
function WeatherSection({ k }: { k: number }) {
  const [p, setP] = useState(homePrefs);
  const [name, setName] = useState('');
  const [found, setFound] = useState<ReturnType<typeof wx.place>[] | null>(null);
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);
  const look = async () => {
    if (name.trim().length < 2 || busy) return;
    setBusy(true);
    const list = await weatherFind(name.trim(), french ? 'fr' : 'en').catch(() => []);
    if (!alive.current) return;
    setBusy(false); setFound((Array.isArray(list) ? list : []).map(wx.place).filter(Boolean));
  };
  const where = (x: { name: string; region?: string; country?: string }) => [x.name, x.region, x.country].filter(Boolean).join(', ');
  return (
    <Section title={tr('Météo sur l’accueil', 'Weather on the home')} k={k}>
      <ToggleRow title={tr('Afficher la météo', 'Show the weather')} on={p.weather} k={k}
        hint={tr('La température et le ciel à côté des boutons ronds. Cette option contacte Open-Meteo (api.open-meteo.com), toutes les 30 minutes au plus, jamais pendant un jeu.',
          'The temperature and the sky next to the round buttons. This option contacts Open-Meteo (api.open-meteo.com), every 30 minutes at most, never during a game.')}
        onChange={(on) => setP(savePrefs({ weather: on }))} />
      {p.weather && <>
        <Note k={k}>{p.weatherPlace ? tr(`Lieu : ${p.weatherPlace.name}`, `Place: ${p.weatherPlace.name}`) : tr('Aucun lieu choisi : chercher la ville ci-dessous.', 'No place chosen: look up your town below.')}</Note>
        <div className="ns-line" style={ROW(k)}>
          <Words title={tr('Ville', 'Town')} k={k} hint={tr('Son nom, puis « Chercher » (geocoding-api.open-meteo.com), puis la choisir dans la liste.', 'Its name, then “Look up” (geocoding-api.open-meteo.com); choose it in the list.')} />
          <Focusable flow-children="row" style={{ display: 'flex', gap: 12, alignItems: 'center', flex: '1 1 420px', minWidth: 0 }}>
            {field(tr('Nom de la ville', 'Name of the town'), name, setName)}
            <CxButton kind="plain" icon={<FaSearch />} legend={{ ok: tr('Chercher', 'Look up') }} onClick={() => void look()}>{busy ? tr('Recherche…', 'Looking…') : tr('Chercher', 'Look up')}</CxButton>
          </Focusable>
        </div>
        {found && !found.length && <Note k={k}>{tr('Aucun lieu trouvé sous ce nom.', 'No place found by that name.')}</Note>}
        {found && found.length > 0 && <div style={{ ...ROW(k), paddingTop: 4 }}>
          <Focusable flow-children="row" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {found.map((f, n) => f && <CxButton key={n} icon={<FaMapMarkerAlt />} legend={{ ok: tr('Choisir', 'Choose') }} onClick={() => { setP(savePrefs({ weatherPlace: { name: f.name, lat: f.lat, lon: f.lon } })); setFound(null); setName(''); }}>{where(f)}</CxButton>)}
          </Focusable>
        </div>}
        <ChoiceRow title={tr('Unité', 'Unit')} value={p.weatherUnit} k={k}
          options={[{ v: 'c', label: '°C' }, { v: 'f', label: '°F' }]} onPick={(v) => setP(savePrefs({ weatherUnit: v as Prefs['weatherUnit'] }))} />
      </>}
    </Section>
  );
}

// « What's new » on the home (news.ts, off by default): on or off, said plainly which servers it contacts; the feeds
// added by hand (RSS or Atom, HTTPS), each read once by the backend before it is kept (its name and how many items, or why
// not), removed with A. Saved with NovaHome's choices.
function NewsSection({ k }: { k: number }) {
  const [p, setP] = useState(homePrefs);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<{ text: string; tone?: string } | null>(null);
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);
  const add = async () => {
    const u = news.feedUrl(url);
    if (busy) return;
    if (!u) { setSaid({ text: tr('Adresse refusée : une adresse https:// complète, sans espace.', 'Address refused: a full https:// address, without spaces.'), tone: WARN }); return; }
    if (p.feeds.includes(u)) { setSaid({ text: tr('Ce flux est déjà dans la liste.', 'This feed is already in the list.') }); return; }
    if (p.feeds.length >= news.FEEDS) { setSaid({ text: tr(`${news.FEEDS} flux au plus : retires-en un d’abord.`, `${news.FEEDS} feeds at most: remove one first.`), tone: WARN }); return; }
    setBusy(true); setSaid({ text: tr('Lecture du flux…', 'Reading the feed…') });
    const r = await checkFeed(u);
    if (!alive.current) return;
    setBusy(false);
    if (r.ok) {
      setP(savePrefs({ feeds: news.addFeed(homePrefs().feeds, u) })); setUrl('');
      setSaid({ text: tr(`Ajouté : ${r.title || news.host(u)} (${r.count ?? 0} article${(r.count ?? 0) > 1 ? 's' : ''}).`, `Added: ${r.title || news.host(u)} (${r.count ?? 0} item${(r.count ?? 0) === 1 ? '' : 's'}).`) });
    } else {
      setSaid({ tone: WARN, text: r.why === 'format' ? tr('Cette adresse ne donne ni un flux RSS ni un flux Atom.', 'This address gives neither an RSS nor an Atom feed.')
        : r.why === 'address' ? tr('Adresse refusée : https:// seulement.', 'Address refused: https:// only.')
          : tr('Flux injoignable (réseau, certificat, plus de 512 Kio ou de 8 s).', 'Feed unreachable (network, certificate, over 512 KiB or 8 s).') });
    }
  };
  return (
    <Section title={tr('Nouveautés sur l’accueil', 'What’s new on the home')} k={k}>
      <ToggleRow title={tr('Afficher les nouveautés', 'Show what’s new')} on={p.news} k={k}
        hint={tr('Un onglet « Nouveautés » sous les jeux, avec un point tant qu’un article n’a pas été ouvert. Cette option contacte Internet : api.steampowered.com (actualités publiques des 10 jeux Steam joués en dernier, sans compte ni clé) et les adresses des flux ajoutés ci-dessous, toutes les 6 heures au plus, jamais pendant un jeu. Les images des articles ne sont pas chargées.',
          'A “What’s new” tab under the games, with a dot while an item has not been opened. This option contacts the Internet: api.steampowered.com (the public news of your 10 most recently played Steam games, no account or key) and the addresses of the feeds added below, every 6 hours at most, never during a game. The articles’ pictures are not loaded.')}
        onChange={(on) => setP(savePrefs({ news: on }))} />
      {p.news && <>
        {p.feeds.map((f) => <div key={f} className="ns-line" style={ROW(k)}>
          <Words title={news.host(f)} hint={f} k={k} />
          <CxButton icon={<FaTrashAlt />} legend={{ ok: tr('Retirer', 'Remove') }} onClick={() => void confirmDestructive({ title: tr(`Retirer le flux ${news.host(f)} ?`, `Remove the feed ${news.host(f)}?`),
              loss: [tr('Son adresse sera oubliée : il faudra la saisir à nouveau pour le remettre.', 'Its address will be forgotten: it has to be typed again to add it back.')],
              confirm: tr('Retirer', 'Remove') }, dialogLook(PLACE.settings)).then((yes) => { if (yes) setP(savePrefs({ feeds: homePrefs().feeds.filter((x) => x !== f) })); })}>{tr('Retirer', 'Remove')}</CxButton>
        </div>)}
        {!p.feeds.length && <Note k={k}>{tr('Aucun flux ajouté : seules les actualités Steam des jeux s’affichent.', 'No feed added: only the Steam news of your games show.')}</Note>}
        <div className="ns-line" style={ROW(k)}>
          <Words title={tr('Ajouter un flux RSS ou Atom', 'Add an RSS or Atom feed')} k={k} hint={tr(`Son adresse https:// complète, puis « Ajouter » : le flux est lu une fois pour vérifier. ${news.FEEDS} au plus.`, `Its full https:// address, then “Add”: the feed is read once to check it. ${news.FEEDS} at most.`)} />
          <Focusable flow-children="row" style={{ display: 'flex', gap: 12, alignItems: 'center', flex: '1 1 420px', minWidth: 0 }}>
            {field(tr('https://exemple.fr/flux.xml', 'https://example.com/feed.xml'), url, setUrl)}
            <CxButton kind="plain" icon={busy ? <FaRss /> : <FaPlus />} legend={{ ok: tr('Ajouter', 'Add') }} onClick={() => void add()}>{busy ? tr('Lecture…', 'Reading…') : tr('Ajouter', 'Add')}</CxButton>
          </Focusable>
        </div>
        {said && <Note tone={said.tone} k={k}>{said.text}</Note>}
      </>}
    </Section>
  );
}

/** Discord — its own site, in a page of the console (discordPage.tsx): open it, keep it open or not, where to sign out. Nothing of
 *  the account is known here, so nothing of it is said. */
function DiscordSection({ k }: { k: number }) {
  const [keep, setKeep] = useState(() => homePrefs().discordStay);
  const [open, setOpen] = useState(() => discord.current() !== 'closed');
  const [apart, setApart] = useState(hasSteamcord);
  useEffect(() => watchPlugins(() => setApart(hasSteamcord())), []);
  const first = useRef<HTMLDivElement>(null);
  // « Close Discord » goes away once pressed: the focus goes to « Open Discord » first
  const shut = () => { cxFocusInto(first.current); discord.close(); };
  useEffect(() => discord.onChange(() => setOpen(discord.current() !== 'closed')), []);
  return (
    <Section title="Discord" k={k}>
      <div ref={first} className="ns-line" style={ROW(k)}>
        <Words title={tr('Discord sur la console', 'Discord on the console')} k={k} hint={apart ? tr('Par l’extension Steamcord : appels avec le micro, messages et salons, même pendant un jeu. Le compte, le son et la déconnexion se règlent dans Steamcord.',
          'Through the Steamcord plugin: calls with the microphone, messages and channels, during a game too. The account, the sound and signing out are set in Steamcord.')
          : tr('Le site officiel : appels, messages privés et salons. La connexion se fait en scannant un code avec le téléphone.',
          'The official site: calls, direct messages and channels. You sign in by scanning a code with your phone.')} />
        <CxButton icon={<FaDiscord />} legend={{ ok: tr('Ouvrir', 'Open') }} onFocus={scrollIn} onClick={openDiscord}>{tr('Ouvrir Discord', 'Open Discord')}</CxButton>
      </div>
      {!apart && <ToggleRow title={tr('Garder Discord ouvert en arrière-plan', 'Keep Discord open in the background')} on={keep} k={k}
        hint={tr('Un appel continue quand on quitte la page, même pendant un jeu. Discord garde environ 570 Mo de mémoire jusqu’à « Fermer Discord ». Désactivé : quitter la page ferme Discord, sauf si le micro est en cours d’utilisation.',
          'A call goes on when you leave the page, during a game too. Discord keeps about 570 MB of memory until “Close Discord”. Off: leaving the page closes Discord, unless the microphone is in use.')}
        onChange={(on) => { setKeep(on); savePrefs({ discordStay: on }); if (!on) discordCall.left(false); }} />}
      {open && <div className="ns-line" style={ROW(k)}>
        <Words title={tr('Discord est ouvert en arrière-plan', 'Discord is open in the background')} k={k} />
        <CxButton icon={<FaTimes />} legend={{ ok: tr('Fermer', 'Close') }} onFocus={scrollIn} onClick={shut}>{tr('Fermer Discord', 'Close Discord')}</CxButton>
      </div>}
      {!apart && <Note k={k}>{tr('Le navigateur de Steam refuse le micro aux sites : en appel, vous entendez les autres, mais ils ne vous entendent pas. L’extension Steamcord, si vous l’installez, a le micro : l’accueil l’ouvre alors à la place du site.',
        'Steam’s browser refuses the microphone to websites: in a call you hear the others, but they do not hear you. The Steamcord plugin, if you install it, has the microphone: the home then opens it instead of the site.')}</Note>}
      {!apart && <Note k={k}>{tr('Pour se déconnecter : dans Discord, la roue dentée en bas à gauche, puis « Déconnexion » tout en bas de la liste. L’accueil ne lit ni les messages ni les amis Discord.',
        'To sign out: in Discord, the gear at the bottom left, then “Log Out” at the very end of the list. The home reads neither your Discord messages nor your friends.')}</Note>}
    </Section>
  );
}

function MatrixSection({ k }: { k: number }) {
  const m = mx.useMatrix(), st = m.state;
  const [name, setName] = useState(st.server || 'matrix.org');
  const [server, setServer] = useState<Server | null>(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [user, setUser] = useState(''), [pass, setPass] = useState('');
  const [qr, setQr] = useState('');
  const [wall, setWall] = useState<{ firewall: string; port: number } | null>(null);
  const [cancelled, setCancelled] = useState(false);   // the focus back on the phone's button
  const [rkey, setRkey] = useState('');
  const [keys, setKeys] = useState<{ crossSigning: boolean; verified: boolean; backup: boolean } | null>(null);
  const alive = useRef(true), attempt = useRef(0);
  const [inGame, setInGame] = useState(() => homePrefs().matrixInGame);
  useEffect(() => () => { alive.current = false; }, []);
  useEffect(() => { if (st.status === 'ready') void mx.engineNow()?.keys().then((r) => { if (alive.current) setKeys(r); }).catch(() => undefined); }, [st.status, m.verification?.phase]);
  const doing = async (what: string, job: () => Promise<any>) => {
    setBusy(what); setError('');
    try { await job(); } catch (err: any) { setError(String(err?.data?.error || err?.message || err).slice(0, 160)); } finally { if (alive.current) setBusy(''); }
  };
  const find = () => doing('find', async () => { setServer(await mx.findServer(name)); });
  // the server chosen before is looked up again when the section shows: the ways to sign in are there at once
  useEffect(() => { if (st.enabled && !st.signedIn && st.server && !server) void find(); }, [st.enabled, st.signedIn]);
  const phone = (idp?: string) => doing('phone', async () => {
    const door = await mx.phoneStart(server!, idp), mine = ++attempt.current;
    setQr(door.url); setWall(door.firewall ? { firewall: door.firewall, port: door.port } : null);
    const ok = await mx.phoneWait(server!, () => alive.current && attempt.current === mine);
    if (alive.current) setQr('');
    if (attempt.current !== mine) return;   // « Cancel »
    if (!ok) throw new Error(tr('La connexion par le téléphone n’a pas abouti (temps écoulé, ou la console n’est pas joignable depuis le téléphone).', 'The phone sign-in did not complete (time out, or the console cannot be reached from the phone).'));
  });
  const password = () => doing('password', async () => { await mx.withPassword(server!, user.trim(), pass); setPass(''); });
  const STATUS: Record<string, string> = { off: tr('Éteint', 'Off'), loading: tr('Démarrage…', 'Starting…'), syncing: tr('Synchronisation…', 'Syncing…'),
    ready: tr('Connecté', 'Connected'), offline: tr('Serveur injoignable, nouvel essai automatique', 'Server unreachable, trying again on its own'), error: tr('Erreur', 'Error'),
    'logged-out': tr('Session fermée par le serveur : se reconnecter', 'Session closed by the server: sign in again'),
    paused: tr('En pause pendant le jeu', 'Paused during the game') };
  const v = m.verification;
  return (
    <Section title="Matrix" k={k}>
      <ToggleRow title={tr('Matrix sur la console', 'Matrix on the console')} on={st.enabled} k={k}
        hint={tr('Les conversations privées Matrix dans Amis et Discussion, messages chiffrés et appels compris. Éteint : rien ne se charge.',
          'Your private Matrix conversations in Friends and Chat, encrypted messages and calls included. Off: nothing loads.')}
        onChange={(on) => void doing('turn', () => mx.turn(on))} />
      {st.enabled && !st.signedIn && <>
        <div className="ns-line" style={ROW(k)}>
          <Words title={tr('Serveur', 'Server')} k={k} hint={tr('Le nom du serveur Matrix (matrix.org, un domaine à soi…) ou l’identifiant complet (@nom:domaine).', 'Your Matrix server’s name (matrix.org, your domain…) or your full ID (@you:domain).')} />
          <Focusable flow-children="row" style={{ display: 'flex', gap: 10, alignItems: 'center', flex: '1 1 420px', minWidth: 0 }}>
            {field('matrix.org', name, setName)}
            <CxButton kind="plain" icon={<FaSearch />} legend={{ ok: tr('Chercher', 'Look up') }} onClick={() => void find()}>{busy === 'find' ? tr('Recherche…', 'Looking…') : tr('Chercher', 'Look up')}</CxButton>
          </Focusable>
        </div>
        {server && <Note k={k}>{tr(`Serveur trouvé : ${server.baseUrl}`, `Server found: ${server.baseUrl}`)}{!server.password && !server.sso ? ' · ' + tr('aucune connexion possible depuis une console', 'no sign-in possible from a console') : ''}</Note>}
        {server?.sso && <div className="ns-line" style={ROW(k)}>
          <Words title={tr('Avec le téléphone', 'With the phone')} k={k} hint={qr ? tr('Scanner le code avec le téléphone, puis se connecter sur la page du serveur : la console reçoit la connexion. Le téléphone doit être sur le même réseau.',
            'Scan the code with your phone and sign in on your server’s page: the console gets the sign-in. The phone must be on the same network.')
            : tr('Le plus simple : la page du serveur s’ouvre sur le téléphone (mot de passe, Google, Apple…).', 'The simplest: your server opens on your phone (password, Google, Apple…).')} />
          {qr ? <Focusable flow-children="row" style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <Qr text={qr} size={Math.round(220 * k)} />
            {wall && <span style={{ color: WARN, fontSize: fontOf(16, 1), maxWidth: 360, lineHeight: 1.4 }}>{tr(`Pare-feu actif (${wall.firewall}) : s’il empêche le téléphone de joindre la console, autoriser le port TCP ${wall.port} le temps de la connexion, ou se connecter avec le mot de passe.`,
              `Firewall on (${wall.firewall}): if it stops the phone from reaching the console, allow TCP port ${wall.port} for the sign-in, or sign in with the password.`)}</span>}
            <CxButton autoFocus icon={<FaTimes />} legend={{ ok: tr('Annuler', 'Cancel') }} onClick={() => { attempt.current++; setQr(''); setBusy(''); setCancelled(true); void mx.phoneCancel(); }}>{tr('Annuler', 'Cancel')}</CxButton>
          </Focusable>
            : <Focusable flow-children="row" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {(server.providers.length ? server.providers : [{ id: '', name: '' }]).slice(0, 4).map((p, n) =>
                <CxButton key={p.id || 'sso'} kind="plain" autoFocus={cancelled && n === 0} icon={<FaMobileAlt />} legend={{ ok: tr('Afficher le code', 'Show the code') }} onClick={() => void phone(p.id || undefined)}>{p.name ? tr(`Avec ${p.name}`, `With ${p.name}`) : tr('Se connecter avec le téléphone', 'Sign in with the phone')}</CxButton>)}
            </Focusable>}
        </div>}
        {server?.password && <div className="ns-line" style={ROW(k)}>
          <Words title={tr('Avec un mot de passe', 'With a password')} k={k} hint={tr('Tapé ici avec le clavier de Steam ; il n’est gardé nulle part.', 'Typed here with Steam’s keyboard; it is kept nowhere.')} />
          <Focusable flow-children="row" style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', flex: '1 1 520px', minWidth: 0 }}>
            {field(tr('Identifiant', 'User name'), user, setUser)}
            {field(tr('Mot de passe', 'Password'), pass, setPass, { bIsPassword: true })}
            <CxButton kind="main" icon={<FaSignInAlt />} legend={{ ok: tr('Se connecter', 'Sign in') }} onClick={() => { if (user.trim() && pass) void password(); }}>{busy === 'password' ? tr('Connexion…', 'Signing in…') : tr('Se connecter', 'Sign in')}</CxButton>
          </Focusable>
        </div>}
      </>}
      {st.enabled && st.signedIn && <>
        <Note k={k}><span style={{ color: TEXT, fontWeight: 700 }}>{st.userId}</span> · {STATUS[st.status] || st.status}{st.status === 'ready' && keys ? ' · ' + (keys.verified
          ? tr('session vérifiée', 'session verified') : tr('session non vérifiée : les anciens messages chiffrés restent illisibles', 'session not verified: older encrypted messages stay unreadable')) : ''}</Note>
        <ToggleRow title={tr('Pendant un jeu', 'During a game')} on={inGame} k={k}
          hint={inGame ? tr('Matrix reste connecté : les appels arrivent pendant le jeu, les messages attendent sa fin pour s’afficher.', 'Matrix stays connected: calls come in during the game, messages wait for its end to show.')
            : tr('Matrix se met en pause pendant un jeu, sauf un appel en cours. Les messages reçus s’affichent à la fin du jeu.', 'Matrix pauses during a game, except a call in progress. The messages received show at the end of the game.')}
          onChange={(on) => { setInGame(on); savePrefs({ matrixInGame: on }); mx.inGameChanged(); }} />
        {st.status === 'ready' && keys && !keys.verified && <>
          <div className="ns-line" style={ROW(k)}>
            <Words title={tr('Clé de récupération', 'Recovery key')} k={k} hint={tr('Celle que l’application Matrix a donnée (Element : Paramètres › Sécurité). Tapée ici, elle n’est gardée nulle part.',
              'The one your Matrix app gave you (Element: Settings › Security). Typed here, it is kept nowhere.')} />
            <Focusable flow-children="row" style={{ display: 'flex', gap: 10, alignItems: 'center', flex: '1 1 520px', minWidth: 0 }}>
              {field('EsTc …', rkey, setRkey, { bIsPassword: true })}
              <CxButton kind="plain" icon={<FaKey />} legend={{ ok: tr('Restaurer', 'Restore') }} onClick={() => { if (rkey.trim()) void doing('key', async () => { await mx.engineNow()!.restore(rkey); setRkey(''); }); }}>{busy === 'key' ? tr('Restauration…', 'Restoring…') : tr('Restaurer', 'Restore')}</CxButton>
            </Focusable>
          </div>
          <div className="ns-line" style={ROW(k)}>
            <Words title={tr('Avec un autre appareil', 'With another device')} k={k} hint={v?.phase === 'emojis' ? tr('Les mêmes emojis s’affichent-ils sur l’autre appareil ?', 'Do the same emojis show on your other device?')
              : v?.phase === 'waiting' ? tr('Accepter la demande sur l’autre appareil (téléphone, ordinateur).', 'Accept the request on your other device (phone, computer).')
                : v?.phase === 'done' ? tr('Session vérifiée.', 'Session verified.') : v?.phase === 'cancelled' ? tr('Vérification annulée.', 'Verification cancelled.')
                  : tr('Un téléphone ou un ordinateur déjà connecté à Matrix confirme cette console.', 'Your phone or computer signed in to Matrix confirms this console.')} />
            {v?.phase === 'emojis' ? <Focusable flow-children="row" style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ display: 'flex', gap: 14, fontSize: fontOf(30, 1), marginRight: 8 }}>{(v.emojis || []).map((e, n) => <span key={n} title={e.name} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                {e.symbol}<span style={{ fontSize: fontOf(16, 1), color: DIM }}>{e.name}</span></span>)}</span>
              <CxButton kind="main" autoFocus icon={<FaCheck />} legend={{ ok: tr('Confirmer', 'Confirm') }} onClick={() => mx.engineNow()?.confirmEmojis(true)}>{tr('Ils correspondent', 'They match')}</CxButton>
              <CxButton kind="danger" icon={<FaTimes />} legend={{ ok: tr('Refuser', 'Refuse') }} onClick={() => mx.engineNow()?.confirmEmojis(false)}>{tr('Ils diffèrent', 'They differ')}</CxButton>
            </Focusable>
              : <CxButton icon={<FaShieldAlt />} legend={{ ok: tr('Demander', 'Ask') }} onClick={() => void doing('verify', () => mx.engineNow()!.verifyWithOtherDevice())}>{tr('Vérifier avec un autre appareil', 'Verify with another device')}</CxButton>}
          </div>
        </>}
        <div style={{ ...ROW(k), paddingTop: 8 }}>
          <CxButton kind="danger" icon={<FaSignOutAlt />} legend={{ ok: tr('Se déconnecter', 'Sign out') }} onClick={() => void confirmDestructive({ title: tr('Se déconnecter de Matrix ?', 'Sign out of Matrix?'),
            loss: [tr('Cette console ne recevra plus ni messages ni appels Matrix. Pour revenir : se reconnecter, puis confirmer la console depuis un appareil connecté pour relire les messages chiffrés.',
              'This console will no longer get Matrix messages or calls. To come back: sign in again, then confirm the console from your phone to read the encrypted messages.')],
            confirm: tr('Se déconnecter', 'Sign out') }, dialogLook(PLACE.settings)).then((yes) => { if (yes) void doing('out', () => mx.signOut()); })}>{tr('Se déconnecter de Matrix', 'Sign out of Matrix')}</CxButton>
        </div>
      </>}
      {error && <Note tone={WARN} k={k}>{error}</Note>}
    </Section>
  );
}

const CSS = `
.ns-scroll{scrollbar-width:none;}
.ns-scroll::-webkit-scrollbar{display:none;}
.ns-row{transition:background .18s ease;}
/* one line focus, the kit's (charter § 3, 4.1): the accent's fill, the words of the line in the fill's own colour */
.ns-root .ns-row.cx-focus-row *{color:inherit !important;}
.ns-root .nc-input input{background:${cx.surface} !important;color:${cx.text} !important;border:1px solid ${cx.line} !important;border-radius:999px !important;padding:12px 20px !important;font-size:calc(17px * var(--cx-text-scale, 1)) !important;}
.ns-root .nc-input input:focus{border-color:${cx.accent} !important;background:${cx.surfaceFocus} !important;}
.ns-root .SliderTrack{--left-track-color:${cx.accent};}`;

// The rubric the page opens on: the one asked for (openSettingsAt), else the one left last.
let asked = '';
export function openSettingsAt(rubric: string) {
  asked = rubric;
  try { Navigation.Navigate(S.ROUTE); Navigation.CloseSideMenus(); } catch { /* stays */ }
}

export function SettingsPage() {
  const accent = usePlaceLook(PLACE.settings);   // the look of the settings' place (accent.ts)
  const root = useRef<HTMLDivElement>(null);
  const k = useScale(root);
  const [tick, setTick] = useState(0);
  const again = () => setTick((t) => t + 1);
  const done = (ok: boolean) => { if (!ok) failed(); again(); };

  // Steam's objects, found once; what they say, read again after each change
  const st = useMemo(() => S.statusApi(), []), scan = useMemo(() => S.statusCan(st), [st]);
  const [mine, setMine] = useState(() => S.myStatus(st));
  const dnd = useMemo(() => S.dnd(st), [tick]);
  const v = useMemo(() => S.voiceApi(), []), vcan = useMemo(() => S.voiceCan(v), [v]);
  const now = useMemo(() => S.readVoice(v), [tick]);
  const store = useMemo(() => S.settingsStore(), []);
  const notify = useMemo(() => S.readNotify(store), [tick]);
  const { devs, mics } = useDevices(root);
  const [bub, setBub] = useState(homePrefs);

  // Back where it was opened from (ConsoleDeck, the Friends page, a chat), `settingsBack` without history
  const back = () => goBack(Navigation, settingsBack());

  // the microphone: when there is none, it is said first, before the settings of calls
  const inputs = devs?.inputs.filter((d) => !d.common) || [];
  const noMic = mics === 'no' || (mics === 'unknown' && !!devs && !inputs.length);
  const someVoice = vcan.mic || vcan.output || vcan.inputGain || vcan.outputGain || vcan.transmission || vcan.gate || vcan.echo || vcan.noise || vcan.agc;

  // The focus starts on the open rubric's line in the rail (the template), no longer on a setting
  const start: string = '';

  const TX: Option<S.Transmission>[] = [
    { v: 0, label: tr('Activation à la voix', 'Voice activation'), icon: <FaMicrophone /> },
    { v: 1, label: tr('Appuyer pour parler', 'Push to talk') },
    { v: 2, label: tr('Appuyer pour couper', 'Push to mute') },
  ];
  const GATE: Option<S.Gate>[] = [
    { v: 0, label: tr('Désactivé', 'Off') }, { v: 2, label: tr('Moyen (conseillé)', 'Medium (recommended)') }, { v: 3, label: tr('Élevé', 'High') },
  ];
  const STATUS: Record<S.Persona, string> = { 1: tr('En ligne', 'Online'), 3: tr('Absent', 'Away'), 7: tr('Invisible', 'Invisible'), 0: tr('Hors ligne', 'Offline') };
  const statusHint = mine === 7 ? tr('Vous voyez vos amis ; eux vous voient hors ligne.', 'You see your friends; they see you offline.')
    : mine === 0 ? tr('Déconnecté des amis : la liste et les discussions restent vides jusqu’à « En ligne ».', 'Signed out of friends: the list and the chats stay empty until “Online”.')
      : tr('Ce que vos amis voient de vous.', 'What your friends see of you.');
  const txKey = now.key ? tr(`Touche : ${now.key}.`, `Key: ${now.key}.`) : tr('Aucune touche choisie : elle se règle au clavier dans les paramètres Voix de Steam.', 'No key set: it is set with a keyboard in Steam’s Voice settings.');

  const rubrics: CxRubric[] = [
    { id: 'calls', label: tr('Appels', 'Calls'), icon: FaHeadphones },
    { id: 'bubble', label: tr('Bulle d’appel', 'Call bubble'), icon: FaCommentDots },
    { id: 'status', label: tr('Mon statut', 'My status'), icon: FaUserCircle },
    { id: 'chats', label: tr('Discussions', 'Chats'), icon: FaBell },
    { id: 'weather', label: tr('Météo', 'Weather'), icon: FaCloudSun },
    { id: 'news', label: tr('Nouveautés', 'What’s new'), icon: FaNewspaper },
    { id: 'discover', label: tr('Découvrir', 'Discover'), icon: FaCompass },
    { id: 'matrix', label: 'Matrix', icon: FaComments },
    { id: 'discord', label: 'Discord', icon: FaDiscord },
    // The console's palettes and the look (ui/console.tsx CxAppearanceSection, the same in every console plugin): for the
    // whole console or NovaHome only; the game's colours, the text's size, reduced motion and the density are there too
    { id: 'look', label: tr('Apparence', 'Appearance'), icon: FaPalette },
    { id: 'updates', label: tr('Mises à jour', 'Updates'), icon: FaSync },
    // What Steam's insides gave on this client, one press away
    { id: 'tech', label: tr('Détails techniques', 'Technical details'), icon: FaWrench },
  ];
  const [open, setOpen] = useState(() => (rubrics.some((r) => r.id === asked) ? asked : rubrics[0].id));
  const pick = (id: string) => { asked = id; setOpen(id); };
  const shows = (id: string) => open === id;

  return (
    // The look of the settings' place (accent.ts) on the whole page, its rail too: a box of no size (display: contents) that
    // only hands its custom properties down
    <div style={{ display: 'contents', ...accent }}>
    <CxRailPage title={tr('Accueil et amis', 'Home and friends')} sub={tr('Réglages', 'Settings')} rubrics={rubrics} open={open} onPick={pick} onBack={back}>
      <div ref={root} className="ns-root" style={{ maxWidth: 1180, minWidth: 0 }}>
        <style>{CSS}</style>
        {shows('calls') && <>
          <Section title={tr('Appels', 'Calls')} k={k}>
            {noMic && <Note tone={WARN} k={k}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}><FaMicrophoneSlash style={{ flex: '0 0 auto' }} />
              {/* The friend is heard, you are not; a USB headset (no Bluetooth adapter needed) */}
              {tr('Aucun micro sur cette console : en appel, vous entendez votre ami, mais il ne vous entend pas. Un casque USB avec micro suffit ; il apparaîtra dans « Micro » ci-dessous.',
                'No microphone on this console: in a call you hear your friend, but they do not hear you. A USB headset with a microphone is enough; it will show in “Microphone” below.')}</span></Note>}
            {!someVoice && <Note k={k}>{tr('Steam ne laisse pas régler le chat vocal ici.', 'Steam does not let voice chat be set here.')}</Note>}
            {vcan.mic && devs && <DeviceRow title={tr('Micro', 'Microphone')} value={now.mic} list={devs.inputs} start={start === 'mic'} k={k}
              hint={inputs.length ? undefined : tr('Aucun micro branché.', 'No microphone plugged in.')} onPick={(id) => done(S.setMic(id, v))} />}
            {vcan.output && devs && <DeviceRow title={tr('Sortie audio', 'Audio output')} value={now.output} list={devs.outputs} start={start === 'output'} k={k}
              hint={tr('La sortie où s’entendent les amis.', 'Where you hear your friends.')} onPick={(id) => done(S.setOutput(id, v))} />}
            {vcan.inputGain && now.inputGain !== null && <GainRow title={tr('Volume du micro', 'Microphone volume')} gain={now.inputGain} max={now.maxGain}
              hint={tr('À zéro, le micro est coupé.', 'At zero, your microphone is muted.')} onSet={(g) => done(S.setInputGain(g, v, now.maxGain))} />}
            {vcan.outputGain && now.outputGain !== null && <GainRow title={tr('Volume des voix', 'Voices volume')} gain={now.outputGain} max={now.maxGain}
              hint={tr('Le volume de tous les amis en appel.', 'The volume of all your friends in a call.')} onSet={(g) => done(S.setOutputGain(g, v, now.maxGain))} />}
            {vcan.transmission && now.transmission !== null && <ChoiceRow title={tr('Mode de transmission', 'Transmission')} value={now.transmission} options={TX} start={start === 'tx'} k={k}
              hint={now.transmission === 0 ? tr('La voix part dès qu’elle est captée. Le plus simple à la manette.', 'Your voice goes as soon as you speak. The simplest with a controller.') : txKey}
              onPick={(t) => done(S.setTransmission(t, v))} />}
            {vcan.pttSounds && now.pttSounds !== null && now.transmission !== null && now.transmission > 0 && <ToggleRow title={tr('Sons à l’appui de la touche', 'Sounds when the key is pressed')}
              on={now.pttSounds} k={k} onChange={(on) => done(S.setPttSounds(on, v))} />}
            {vcan.gate && now.gate !== null && <ChoiceRow title={tr('Seuil de transmission', 'Transmission threshold')} value={now.gate} options={GATE} start={start === 'gate'} k={k}
              hint={tr('Les sons plus faibles ne sont pas envoyés.', 'Quieter sounds are not sent.')} onPick={(g) => done(S.setGate(g, v))} />}
            {vcan.noise && now.noise !== null && <ToggleRow title={tr('Suppression du bruit', 'Noise suppression')} on={now.noise} start={start === 'noise'} k={k}
              onChange={(on) => done(S.setNoise(on, v))} />}
            {vcan.echo && now.echo !== null && <ToggleRow title={tr('Annulation de l’écho', 'Echo cancellation')} on={now.echo} k={k}
              hint={tr('Utile sans casque, quand les haut-parleurs repassent dans le micro.', 'Useful without a headset, when the speakers come back into the microphone.')}
              onChange={(on) => done(S.setEcho(on, v))} />}
            {vcan.agc && now.agc !== null && <ToggleRow title={tr('Gain automatique', 'Automatic gain')} on={now.agc} k={k}
              hint={tr('La voix reste au même niveau.', 'Keeps your voice at the same level.')} onChange={(on) => done(S.setAgc(on, v))} />}
            <SteamPage text={tr('Paramètres Voix de Steam', 'Steam’s Voice settings')} route={S.STEAM_PAGES.voice} k={k} />
          </Section>
        </>}

          {/* The call bubble over a game (bubble.ts) */}
        {shows('bubble') && <Section title={tr('Bulle d’appel en jeu', 'Call bubble in game')} k={k}>
            <ChoiceRow title={tr('Afficher', 'Show')} value={bub.bubble} k={k}
              hint={bub.bubble === 'speaking' ? tr('Seulement quand quelqu’un parle : entre deux phrases, rien n’est dessiné par-dessus le jeu.', 'Only while someone speaks: in between, nothing is drawn over the game.')
                : bub.bubble === 'always' ? tr('Pendant tout l’appel, avec un anneau quand quelqu’un parle.', 'During the whole call, with a ring while someone speaks.') : tr('Jamais : l’appel continue, sans rien par-dessus le jeu.', 'Never: the call goes on, with nothing over the game.')}
              options={[{ v: 'never', label: tr('Jamais', 'Never') }, { v: 'speaking', label: tr('Quand quelqu’un parle', 'While someone speaks') }, { v: 'always', label: tr('Tout l’appel', 'Whole call') }]}
              onPick={(v) => setBub(savePrefs({ bubble: v as Prefs['bubble'] }))} />
            <ChoiceRow title={tr('Coin de l’écran', 'Corner of the screen')} value={bub.corner} k={k}
              options={[{ v: 'tl', label: tr('Haut gauche', 'Top left') }, { v: 'tr', label: tr('Haut droite', 'Top right') }, { v: 'bl', label: tr('Bas gauche', 'Bottom left') }, { v: 'br', label: tr('Bas droite', 'Bottom right') }]}
              onPick={(v) => setBub(savePrefs({ corner: v as Prefs['corner'] }))} />
            <Note k={k}>{tr('Elle s’affiche au-dessus du jeu comme les notifications de Steam, sans prendre la manette.',
              'It shows over the game like Steam’s notifications, without taking the controller.')}</Note>
            <div style={{ ...ROW(k), paddingTop: 8 }}>
              <CxButton icon={<FaComments />} legend={{ ok: tr('Essayer', 'Try') }} onClick={() => void tryBubble().catch(failed)}>{tr('Essayer la bulle (5 s)', 'Try the bubble (5 s)')}</CxButton>
            </div>
          </Section>}

        {shows('status') && <Section title={tr('Mon statut', 'My status')} k={k}>
            {scan.states.length > 0 && <ChoiceRow title={tr('Statut', 'Status')} hint={statusHint} value={mine} start={start === 'status'} k={k}
              options={scan.states.map((s) => ({ v: s, label: STATUS[s] }))} onPick={(s) => { if (S.setStatus(s, st)) setMine(s); else failed(); }} />}
            {scan.dnd && dnd !== null && <ToggleRow title={tr('Ne pas déranger', 'Do not disturb')} on={dnd} k={k}
              hint={tr('Plus aucune notification de discussion.', 'No chat notifications at all.')} onChange={(on) => done(S.setDnd(on, st))} />}
            {!scan.states.length && <Note k={k}>{tr('Steam ne laisse pas changer le statut ici.', 'Steam does not let your status be changed here.')}</Note>}
          </Section>}

        {shows('chats') && <Section title={tr('Discussions et notifications', 'Chats and notifications')} k={k}>
            {notify && <NotifyRows notify={notify} k={k} turn={(key, on) => done(S.setNotify(key, on, store))} />}
            {!notify && <Note k={k}>{tr('Steam ne laisse pas régler ses notifications ici : elles se règlent dans ses propres pages.', 'Steam does not let its notifications be set here: they are set in its own pages.')}</Note>}
            <div style={{ ...ROW(k), paddingTop: 8 }}>
              <Focusable flow-children="row" style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <CxButton icon={<FaExternalLinkAlt />} legend={{ ok: tr('Ouvrir', 'Open') }} onClick={() => Navigation.Navigate(S.STEAM_PAGES.notifications)}>{tr('Notifications de Steam', 'Steam’s notifications')}</CxButton>
                <CxButton icon={<FaExternalLinkAlt />} legend={{ ok: tr('Ouvrir', 'Open') }} onClick={() => Navigation.Navigate(S.STEAM_PAGES.friends)}>{tr('Amis et discussion de Steam', 'Steam’s Friends & Chat')}</CxButton>
              </Focusable>
            </div>
          </Section>}

        {shows('weather') && <WeatherSection k={k} />}

        {shows('news') && <NewsSection k={k} />}

        {/* the store's own page has its settings: one line that goes there */}
        {shows('discover') && <Section title={tr('Découvrir', 'Discover')} k={k}>
          <div className="ns-line" style={ROW(k)}>
            <Words title={tr('Options du magasin', 'Store options')} k={k} hint={tr('Les lieux montrés, les prix, la source préférée, les jeux masqués et la place de Découvrir dans le menu Steam.',
              'The places shown, prices, the preferred source, hidden games and Discover’s place in the Steam menu.')} />
            <CxButton icon={<FaCompass />} legend={{ ok: tr('Ouvrir', 'Open') }} onFocus={scrollIn} onClick={openDiscoverOptions}>{tr('Ouvrir les options', 'Open the options')}</CxButton>
          </div>
        </Section>}

        {shows('matrix') && <MatrixSection k={k} />}

        {shows('discord') && <DiscordSection k={k} />}

        {shows('look') && <CxAppearanceSection plugin={LOOK_ID} place={PLACE.home} />}

          {/* NovaHome's own updates (ui/updates.tsx, the same block as MediaDeck's and ConsoleDeck's): its title where the other
              rubrics have theirs (the block draws it 6 px under its top) */}
        {shows('updates') && <div style={{ marginTop: `calc(${cxSpace('l')} - 6px)` }}><UpdatesSection /></div>}

        {shows('tech') && <TechSection k={k} />}
      </div>
    </CxRailPage>
    </div>
  );
}
