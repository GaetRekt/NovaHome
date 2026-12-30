/* Mises à jour — the plugin updating itself from its own releases.
 * This file is the same in each plugin that updates itself (src/ui/updates.tsx), as are its backend
 * (py_modules/<plugin>/selfupdate.py) and the charter it draws with (src/ui/console.tsx): a change is made in one and copied
 * to the others.
 * - startUpdates(): what the backend says by itself (« available », « installed ») becomes a notification with the
 *   plugin's icon, kept for the end of a game; after an installation Decky reloads the plugin (loader/reload_plugin), never
 *   during a game nor while the plugin is busy. Read once at load: a version that could not start and was put back.
 * - UpdatesPanelSection: the rows of the quick access menu, Decky's own components, no field: a button opens the settings.
 * - UpdatesSection: the block of a settings page (mode, channel, source with the controller, Steam's keyboard or a QR
 *   code to the phone when the plugin has one, the short log). UpdatesPage: the same as a full-screen page of its own.
 * - Nothing runs by itself: no timer, no reading at intervals; the backend checks (six hours at most, never in a game).
 * - One page « Mises à jour » for the console: each plugin's startUpdates() writes its own calls in
 *   one registry of the console (globalThis[Symbol.for('cx.updates.v1')], a Map by name); ConsoleDeck serves the page
 *   (cxServeUpdatesPage) and draws there every plugin's block with that plugin's own calls (UpdatesOfOthers). While a
 *   page is served, another plugin's UpdatesSection is a line that leads there, its panel's « Réglages des mises à jour »
 *   and its notifications open it too. Without ConsoleDeck, everything stays in each plugin as before. The SHA-256 and
 *   how Decky Loader installs are under « Avancé ». */
import { useEffect, useRef, useState, type ComponentType, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { addEventListener, callable, removeEventListener } from '@decky/api';
import { ButtonItem, Focusable, Navigation, PanelSection, PanelSectionRow, TextField } from '@decky/ui';
import { FaCloudDownloadAlt, FaCodeBranch, FaGithub, FaHistory, FaQrcode, FaSave, FaServer, FaSyncAlt, FaUndo } from 'react-icons/fa';
import { french, locale, tr } from '../i18n';
import { gameRunning, onGameActivity } from '../game';
import { CX_LANG, CX_SCROLL_TOP, CX_WORDS, CxButton, CxDetail, CxMore, CxStatus, CxStatusRow, CxStyle, cx, cxFmt, cxLegend, cxPage, cxPageWidth, cxToast, useCxTopBar, type CxTone } from './console';

export type Msg = { fr: string; en: string };
type Source = { provider: 'gitea' | 'github'; server: string; owner: string; repo: string };
type Release = { tag: string; version: string; title: string; notes: string; published_at: string; prerelease: boolean;
  asset: { name: string; url: string; size: number }; integrity: 'sha256' | 'none' };
type Back = { url: string; sha256: string; version: string };
export type UpdateStatus = {
  ok: boolean; error?: Msg; name: string; current: string; method: 'self' | 'decky';
  source: Source; default_source: Source; is_default_source: boolean; page: string;
  channel: 'stable' | 'prerelease'; mode: 'manual' | 'notify' | 'idle'; last_check: number; next_check: number;
  latest: Release | null; update_available: boolean; rejected: boolean; last_error?: Msg | null;
  phase: { phase: string; progress: number; version?: string }; pending: { version?: string }; can_rollback: boolean;
  boot: { failed?: boolean; rolled_back?: boolean; restored?: string; reload?: boolean; recovered?: boolean; decky_back?: Back | null };
  log: { t: number; level: string; fr: string; en: string }[];
};
type Done = { ok: boolean; installed?: string; restored?: string; reload?: boolean; deferred?: boolean; busy?: boolean; error?: Msg };
type Plan = { ok: boolean; url?: string; sha256?: string; version?: string; name?: string; error?: Msg };
/** What the plugin offers to type an address on the phone (MediaDeck): opens the page, its QR drawn by `Qr`. */
export type Phone = { start: () => Promise<{ ok: boolean; url?: string; error?: string }>; stop?: () => void; Qr: (p: { text: string; size: number }) => ReactElement };

/** The calls of one plugin's updates: this plugin's own backend, or another plugin's found in the registry. */
export type UpdatesApi = {
  name: string;
  /** The PLACE the plugin is known by on screen (« Accueil », « Vidéos et directs »), in Steam's
   *  language; `name` stays the technical one (Decky's, the registry's key). The screen names places, never a plugin. */
  label?: () => string;
  getStatus: () => Promise<UpdateStatus>;
  configure: (patch: Record<string, unknown>) => Promise<UpdateStatus>;
  checkNow: () => Promise<UpdateStatus>;
  installSelf: (tag: string) => Promise<Done>;
  deckyPlan: (tag: string) => Promise<Plan>;
  rollBack: () => Promise<Done>;
  /** Decky reloads that plugin (never during a game nor while it is busy). */
  reloadSoon: () => void;
};
const OWN: Omit<UpdatesApi, 'name'> = {
  getStatus: callable<[], UpdateStatus>('selfupdate_status'),
  configure: callable<[Record<string, unknown>], UpdateStatus>('selfupdate_configure'),
  checkNow: callable<[], UpdateStatus>('selfupdate_check'),
  installSelf: callable<[string], Done>('selfupdate_install'),
  deckyPlan: callable<[string], Plan>('selfupdate_decky'),
  rollBack: callable<[], Done>('selfupdate_rollback'),
  reloadSoon: () => reloadSoon(),
};
const getStatus = OWN.getStatus;

// ---- one page for the console ----------------------------------------------------------------------------------------------
const REGISTRY = Symbol.for('cx.updates.v1');
const HOST = Symbol.for('cx.updates.host.v1');
type Host = { owner: string; open: () => void };
/** The plugins' calls, by name, in one registry shared by every plugin loaded (the same JavaScript context). */
export function cxUpdatesRegistry(scope: any = globalThis): Map<string, UpdatesApi> {
  const r = scope[REGISTRY];
  if (r instanceof Map) return r;
  const m = new Map<string, UpdatesApi>();
  scope[REGISTRY] = m;
  return m;
}
/** The plugin that serves the console's page « Mises à jour » (ConsoleDeck), or null. */
export function cxUpdatesHost(scope: any = globalThis): Host | null {
  const h = scope[HOST];
  return h && typeof h.open === 'function' && typeof h.owner === 'string' ? h : null;
}
/** ConsoleDeck: its page gathers every plugin's updates. Returns what takes it away (at unload). */
export function cxServeUpdatesPage(owner: string, open: () => void, scope: any = globalThis): () => void {
  const mine: Host = { owner, open };
  scope[HOST] = mine;
  return () => { if (scope[HOST] === mine) delete scope[HOST]; };
}
/** Whether this plugin's updates are drawn on another plugin's page (then its own blocks lead there). */
const elsewhere = (name: string | undefined) => { const h = cxUpdatesHost(); return !!h && !!name && h.owner !== name ? h : null; };

/** A sentence of the backend, in Steam's language. */
export const say = (m?: Msg | null) => (!m ? '' : french ? m.fr : m.en);
const decky = () => (globalThis as any).DeckyBackend;
const DECKY_UPDATE = 2, DECKY_DOWNGRADE = 3;   // Decky Loader's install types

// ---- what happens by itself ------------------------------------------------------------------------------------------------

type Opts = { name: string; label?: () => string; icon: ComponentType<{ style?: CSSProperties }> | ReactElement; busy?: () => boolean; settings?: () => void };
/** The place a plugin is shown as (its `label`), '' when it gives none: then no name at all (the screen names places, not plugins). */
export const placeOfUpdates = (o?: { label?: () => string } | null) => { try { return String(o?.label?.() || '').trim(); } catch { return ''; } };
/** Where a notification of the updates leads: the console's page when another plugin serves it, else the plugin's own. */
const settingsOf = (o: Opts) => () => { const h = elsewhere(o.name); if (h) h.open(); else o.settings?.(); };
let opts: Opts | null = null;
let kept: string[] = [];        // notifications that waited for the end of a game
let reloadWanted = false;
const told = new Set<string>();

function notify(body: string) {
  if (!opts) return;
  // through the console's one queue when ConsoleDeck runs (novaNotify.ts): it takes it, held or not
  // The toast's title is the plugin's place (« Accueil »), never its name; « Mises à jour » without one
  if (!cxToast({ title: placeOfUpdates(opts) || tr('Mises à jour', 'Updates'), body, icon: opts.icon, onClick: opts.settings ? settingsOf(opts) : undefined, source: opts.name, key: `update:${opts.name}:${body}` })) kept = [...kept.filter((k) => k !== body), body];
}

/** Decky reloads the plugin (its new files): never during a game nor while the plugin is busy — then at the game's end. */
export function reloadSoon() {
  const o = opts;
  if (!o) return;
  if (gameRunning() || o.busy?.()) { reloadWanted = true; return; }
  reloadWanted = false;
  setTimeout(() => { void decky()?.call?.('loader/reload_plugin', o.name); }, 1500);   // once: the answer goes out first
}

function afterBoot(s: UpdateStatus) {
  const b = s?.boot || {};
  if (b.rolled_back && b.restored) { notify(tr(`La nouvelle version ne démarrait pas : la version ${b.restored} est remise.`, `The new version did not start: version ${b.restored} is back.`)); }
  if (b.decky_back) notify(tr(`La version ${s.current} ne démarre pas : « Revenir à ${b.decky_back.version} » dans le panneau.`, `Version ${s.current} does not start: “Back to ${b.decky_back.version}” in the panel.`));
  if (b.reload) reloadSoon();
}

/** Listens to the backend while the plugin is loaded; returns what takes it away (onDismount). */
export function startUpdates(o: Opts): () => void {
  opts = o;
  const onEvent = (e: any) => {
    if (!e || e.name !== o.name || !e.version) return;
    if (e.kind === 'available' && !told.has('a' + e.version)) {
      told.add('a' + e.version);
      notify(e.method === 'decky' ? tr(`Version ${e.version} disponible : « Installer » dans le panneau.`, `Version ${e.version} available: “Install” in the panel.`)
        : tr(`Version ${e.version} disponible.`, `Version ${e.version} available.`));
    }
    if (e.kind === 'installed') {
      if (!told.has('i' + e.version)) { told.add('i' + e.version); notify(tr(`Version ${e.version} installée : le plugin redémarre.`, `Version ${e.version} installed: the plugin restarts.`)); }
      if (e.reload) reloadSoon();
    }
  };
  addEventListener('selfupdate', onEvent);
  const registry = cxUpdatesRegistry(), mine: UpdatesApi = { name: o.name, label: o.label, ...OWN };
  registry.set(o.name, mine);
  const offGame = onGameActivity((running) => {
    if (running) return;
    const waiting = kept; kept = [];
    for (const body of waiting) notify(body);
    if (reloadWanted) reloadSoon();
  });
  getStatus().then(afterBoot).catch(() => { /* the backend says nothing: nothing to do */ });
  return () => { removeEventListener('selfupdate', onEvent); offGame(); if (registry.get(o.name) === mine) registry.delete(o.name); if (opts === o) opts = null; };
}

// ---- the state, read when shown -----------------------------------------------------------------------------------------------

const when = (t: number) => { try { return new Date(t * 1000).toLocaleString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch { return ''; } };
const MODES: [UpdateStatus['mode'], string, string][] = [
  ['manual', tr('Manuel', 'Manual'), tr('Rien de lui-même : « Vérifier maintenant » au besoin.', 'Nothing by itself: “Check now” whenever you like.')],
  ['notify', tr('Prévenir', 'Notify'), tr('Vérifie toutes les six heures et prévient une fois par version.', 'Checks every six hours and lets you know once per version.')],
  ['idle', tr('Installer au repos', 'Install when idle'), tr('Installe seul quand la console ne sert pas : jamais en jeu ni pendant un téléchargement.', 'Installs itself while the console is idle: never during a game or a download.')],
];

export function headline(s: UpdateStatus | null, err: string): { tone: CxTone; label: string; hint: string } {
  if (!s) return { tone: 'busy', label: tr('Lecture de l’état…', 'Reading the state…'), hint: '' };
  if (!s.ok) return { tone: 'error', label: tr('Mises à jour indisponibles', 'Updates unavailable'), hint: say(s.error) };
  const ph = s.phase?.phase;
  if (ph === 'downloading') return { tone: 'busy', label: tr(`Téléchargement… ${cxFmt.percent(s.phase.progress)}`, `Downloading… ${s.phase.progress}%`), hint: '' };
  if (ph === 'verifying' || ph === 'applying') return { tone: 'busy', label: tr('Installation…', 'Installing…'), hint: '' };
  if (s.pending?.version && s.pending.version !== s.current) return { tone: 'ok', label: tr(`Version ${s.pending.version} installée`, `Version ${s.pending.version} installed`), hint: tr('Active au rechargement du plugin.', 'Active once the plugin reloads.') };
  if (err) return { tone: 'error', label: err, hint: '' };
  if (s.last_error) return { tone: 'warn', label: tr('Vérification impossible', 'Check failed'), hint: say(s.last_error) };
  if (s.update_available && s.latest) {
    if (s.rejected) return { tone: 'warn', label: tr(`Version ${s.latest.version} écartée`, `Version ${s.latest.version} set aside`), hint: tr('Elle n’a pas démarré ici : installation à la main seulement.', 'It did not start here: manual installation only.') };
    if (s.latest.integrity !== 'sha256') return { tone: 'warn', label: tr(`Version ${s.latest.version} sans empreinte`, `Version ${s.latest.version} without digest`), hint: tr('Elle ne publie pas de SHA-256 : elle ne sera pas installée.', 'It has no SHA-256 checksum: it will not be installed.') };
    return { tone: 'info', label: tr(`Version ${s.latest.version} disponible`, `Version ${s.latest.version} available`), hint: s.latest.prerelease ? tr('Préversion.', 'Pre-release.') : '' };
  }
  if (!s.last_check) return { tone: 'info', label: tr('Pas encore vérifié', 'Not checked yet'), hint: '' };
  // The section says whose updates these are; the line says the state, never the plugin's name
  return { tone: 'ok', label: tr('À jour', 'Up to date'), hint: tr(`Vérifié le ${when(s.last_check)}.`, `Checked ${when(s.last_check)}.`) };
}

/** The state and the actions, shared by the panel and the page; `api`: another plugin's calls (the console's page). */
function useUpdates(api: Omit<UpdatesApi, 'name'> = OWN) {
  const { getStatus, configure, checkNow, installSelf, deckyPlan, rollBack, reloadSoon } = api;
  const [s, setS] = useState<UpdateStatus | null>(null);
  const [busy, setBusy] = useState('');
  const [note, setNote] = useState<{ tone: CxTone; text: string } | null>(null);
  const alive = useRef(true);
  const running = useRef(false);   // the action under way, read at once: a second A before the page is drawn again is refused too
  const reread = async () => { try { const r = await getStatus(); if (alive.current) setS(r); } catch { /* kept as it was */ } };
  useEffect(() => { alive.current = true; void reread(); return () => { alive.current = false; }; }, []);
  const run = async (label: string, fn: () => Promise<void>) => {
    if (running.current) return;
    running.current = true;
    setBusy(label); setNote({ tone: 'busy', text: label });
    try { await fn(); } catch { setNote({ tone: 'error', text: tr('Le plugin ne répond pas.', 'The plugin does not answer.') }); }
    finally { running.current = false; if (alive.current) setBusy(''); await reread(); }
  };
  const check = () => run(tr('Vérification…', 'Checking…'), async () => {
    const r = await checkNow();
    setS(r);
    setNote(!r.ok ? { tone: 'error', text: say(r.error) } : r.update_available && r.latest ? { tone: 'info', text: tr(`Version ${r.latest.version} disponible.`, `Version ${r.latest.version} available.`) }
      : { tone: 'ok', text: tr(`À jour (${r.current}).`, `Up to date (${r.current}).`) });
  });
  const install = () => run(tr('Installation…', 'Installing…'), async () => {
    if (!s?.latest) return;
    if (gameRunning()) { setNote({ tone: 'warn', text: tr('Un jeu est lancé : l’installation attendra la fin du jeu.', 'A game is running: the installation will wait until it ends.') }); return; }
    if (s.method === 'self') {
      const r = await installSelf(s.latest.tag);
      if (r.ok) { setNote({ tone: 'ok', text: tr(`Version ${r.installed} installée : le plugin redémarre.`, `Version ${r.installed} installed: the plugin restarts.`) }); reloadSoon(); }
      else setNote({ tone: r.deferred ? 'warn' : 'error', text: say(r.error) });
      return;
    }
    const plan = await deckyPlan(s.latest.tag);
    if (!plan.ok || !plan.url || !plan.sha256) { setNote({ tone: 'error', text: say(plan.error) }); return; }
    await decky()?.call?.('utilities/install_plugin', plan.url, plan.name || s.name, plan.version, plan.sha256, DECKY_UPDATE);
    setNote({ tone: 'info', text: tr('Confirmer dans la fenêtre de Decky Loader.', 'Confirm in Decky Loader’s window.') });   // the method line already says how Decky installs
  });
  const back = () => run(tr('Retour à la version précédente…', 'Going back to the previous version…'), async () => {
    const b = s?.boot?.decky_back;
    if (b) {
      await decky()?.call?.('utilities/install_plugin', b.url, s!.name, b.version, b.sha256, DECKY_DOWNGRADE);
      setNote({ tone: 'info', text: tr('Confirmer dans la fenêtre de Decky Loader.', 'Confirm in Decky Loader’s window.') });   // the method line already says how Decky installs
      return;
    }
    const r = await rollBack();
    if (r.ok) { setNote({ tone: 'ok', text: tr(`Version ${r.restored} remise : le plugin redémarre.`, `Version ${r.restored} back: the plugin restarts.`) }); reloadSoon(); }
    else setNote({ tone: 'error', text: say(r.error) });
  });
  const set = (patch: Record<string, unknown>, done?: string) => run(tr('Enregistrement…', 'Saving…'), async () => {
    const r = await configure(patch);
    if (r.ok) { setS(r); setNote(done ? { tone: 'ok', text: done } : null); } else setNote({ tone: 'error', text: say(r.error) });
  });
  const canInstall = !!s?.ok && !!s.update_available && !!s.latest && s.latest.integrity === 'sha256' && !(s.pending?.version && s.pending.version !== s.current);
  const canBack = !!s?.ok && (s.can_rollback || !!s.boot?.decky_back);
  return { s, busy, note, check, install, back, set, canInstall, canBack, reread };
}

/** « À jour · 0.18.1 » when nothing newer is known (an older « Dernière » read before an install made
 * elsewhere is not shown as the latest), « 0.18.1 installée · 0.19.0 disponible » otherwise. */
const versionLine = (s: UpdateStatus | null) => !s?.ok ? ''
  : s.update_available && s.latest ? tr(`${s.current} installée · ${s.latest.version} disponible`, `${s.current} installed · ${s.latest.version} available`)
    : !s.latest && !s.last_check ? tr(`Version ${s.current} installée`, `Version ${s.current} installed`)
      : tr(`À jour · ${s.current}`, `Up to date · ${s.current}`);
/** The digest written in a journal line, put aside (shown folded): [the line without it, the digest or '']. */
const SHA_IN_LINE = /\s*\(SHA-256 ([0-9a-f]{6,64})…?\)/i;
export const splitDigest = (text: string): [string, string] => { const m = SHA_IN_LINE.exec(text); return m ? [text.replace(SHA_IN_LINE, ''), m[1]] : [text, '']; };
const sourceLine = (src: Source) => src.provider === 'github' ? `GitHub · ${src.owner}/${src.repo}` : `Gitea · ${src.server.replace(/^https:\/\//, '')} · ${src.owner}/${src.repo}`;
const methodLine = (s: UpdateStatus) => s.method === 'self'
  ? tr('Installée par le plugin : l’ancienne version est gardée et remise si la nouvelle ne démarre pas.', 'Installed by the plugin: the old version is kept and put back if the new one does not start.')
  : tr('Installée par Decky Loader, qui vérifie le SHA-256 et demande confirmation.', 'Installed by Decky Loader, which checks the SHA-256 and asks for confirmation.');

/** The same sentence with or without its final full stop, or the note only adding to it (« Version 0.7.1 disponible »
 * and « Version 0.7.1 disponible. », « À jour » and « À jour (0.7.1). » are said once). */
const bare = (x: unknown) => String(x ?? '').replace(/[.\s]+$/, '');

// ---- the quick access menu: Decky's components, no field ------------------------------------------------------------------------

/** `title`: the section's name when the plugin already has « Mises à jour » of its own (ConsoleDeck's system updates). */
export function UpdatesPanelSection({ onSettings, title }: { onSettings: () => void; title?: string }) {
  const u = useUpdates(), s = u.s, h = headline(s, '');
  const host = elsewhere(s?.name || opts?.name);
  const openSettings = host ? host.open : onSettings;
  return (
    <PanelSection title={title || tr('Mises à jour', 'Updates')}>
      <CxStyle />
      <CxStatusRow tone={h.tone} label={h.label} description={[s?.ok && !s.update_available ? tr(`Version ${s.current}`, `Version ${s.current}`) : versionLine(s), h.hint].filter(Boolean).join(' · ')} />
      {/* the note only when it says more than the line above (« À jour (0.41.0). » under « À jour » is said once, as on the page) */}
      {u.note && !bare(u.note.text).startsWith(bare(h.label)) && <PanelSectionRow><CxStatus tone={u.note.tone} label={u.note.text} /></PanelSectionRow>}
      {/* never disabled while an action runs: a disabled button of the quick access menu gives the focus to the menu's tabs
          (seen on a BC-250); A is refused instead (run), and the line above says what runs */}
      <PanelSectionRow><ButtonItem layout="below" onClick={() => void u.check()}>{tr('Vérifier maintenant', 'Check now')}</ButtonItem></PanelSectionRow>
      {u.canInstall && <PanelSectionRow><ButtonItem layout="below"
        onClick={() => void u.install()}>{tr(`Installer ${s!.latest!.version}`, `Install ${s!.latest!.version}`)}</ButtonItem></PanelSectionRow>}
      {s?.boot?.decky_back && <PanelSectionRow><ButtonItem layout="below" onClick={() => void u.back()}>
        {tr(`Revenir à ${s.boot.decky_back.version}`, `Back to ${s.boot.decky_back.version}`)}</ButtonItem></PanelSectionRow>}
      <PanelSectionRow><ButtonItem layout="below" onClick={openSettings}>{host ? tr('Mises à jour de la console', 'Console updates') : tr('Réglages des mises à jour', 'Update settings')}</ButtonItem></PanelSectionRow>
      {s?.ok && <CxMore>
        <CxDetail label={tr('Mode', 'Mode')}>{MODES.find((m) => m[0] === s.mode)?.[1]} · {s.channel === 'prerelease' ? tr('préversions comprises', 'pre-releases included') : tr('versions stables', 'stable releases')}</CxDetail>
        <CxDetail label={tr('Source', 'Source')}>{sourceLine(s.source)}</CxDetail>
        <CxDetail label={tr('Installation', 'Installation')}>{methodLine(s)}</CxDetail>
        {s.log.slice(-4).reverse().map((l, i) => <CxDetail key={i} label={when(l.t)}>{splitDigest(french ? l.fr : l.en)[0]}</CxDetail>)}
      </CxMore>}
    </PanelSection>
  );
}

// ---- a settings page: the charter's cards, every row reached with the controller ---------------------------------------------

const UP_CSS = `
.cx-up-field input{background:${cx.surface}!important;color:${cx.text}!important;border:1px solid ${cx.line}!important;border-radius:999px!important;padding:10px 18px!important;font-size:${cxPage(17)}!important;}
.cx-up-field input:focus{border-color:${cx.accent}!important;background:${cx.surfaceFocus}!important;}
`;
const CARD: CSSProperties = { padding: '16px 22px', borderRadius: 14, background: cx.surface, boxSizing: 'border-box' };
const scrollIn = (e: any) => { try { e.currentTarget?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }); } catch { /* left as it is */ } };

function Row({ icon, title, hint, children }: { icon: ReactNode; title: string; hint?: ReactNode; children?: ReactNode }) {
  return (
    <div style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 18 }}>
        <span style={{ fontSize: cxPage(22), color: cx.accent, display: 'grid', width: 26, flex: '0 0 auto' }}>{icon}</span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <div style={{ color: cx.text, fontSize: cxPage(19), fontWeight: 600 }}>{title}</div>
          {hint && <div style={{ color: cx.dim, fontSize: cxPage(16), marginTop: 3, lineHeight: 1.4 }}>{hint}</div>}
        </span>
      </div>
      {children && <Focusable flow-children="row" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', paddingLeft: 44 }}>{children}</Focusable>}
    </div>
  );
}

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: '1 1 260px', minWidth: 220 }}>
      <span style={{ color: cx.dim, fontSize: cxPage(16) }}>{label}</span>
      <div className="cx-up-field"><TextField label="" value={value} onChange={(e: any) => onChange(String(e.target.value || '').trim())}
        // @ts-ignore — passed on to the input; A opens Steam's keyboard
        placeholder={placeholder} /></div>
    </label>
  );
}

/** The « Mises à jour » block of a settings page (inside its scrolling root). `phone`: typing the address on the phone. */

export function UpdatesSection({ phone, title, autoFocus, api }: { phone?: Phone; title?: string; autoFocus?: boolean; api?: UpdatesApi }) {
  const host = api ? null : elsewhere(opts?.name);
  if (host) return <UpdatesElsewhere host={host} title={title} autoFocus={autoFocus} />;
  return <UpdatesBlock phone={phone} title={title} autoFocus={autoFocus} api={api} />;
}

/** Another plugin serves the console's page: one line that leads there (A opens it). */
function UpdatesElsewhere({ host, title, autoFocus }: { host: Host; title?: string; autoFocus?: boolean }) {
  return (
    <Focusable flow-children="column" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <CxStyle />
      <div style={{ color: cx.text, fontSize: cxPage(22), fontWeight: 700, margin: '6px 0 2px' }}>{title || tr('Mises à jour', 'Updates')}</div>
      <Row icon={<FaCloudDownloadAlt />} title={tr('Avec celles de la console', 'With the console’s')}
        hint={tr('Elles se règlent dans Paramètres de la console › Mises à jour, avec celles du système et des autres plugins.',
          'They are set in Console settings › Updates, with the system’s and the other plugins’.')}>
        <CxButton kind="main" autoFocus={autoFocus} icon={<FaCloudDownloadAlt />} legend={{ ok: tr('Ouvrir', 'Open') }} onClick={host.open}>{tr('Ouvrir les mises à jour', 'Open the updates')}</CxButton>
      </Row>
    </Focusable>
  );
}

/** The console's page: the block of every other plugin that registered its calls (MediaDeck, NovaHome…), titled by its place
 *  (« Accueil », « Vidéos et directs »); by its name only when it gives no place. */
export const othersTitled = (except: string, scope: any = globalThis) => [...cxUpdatesRegistry(scope).values()].filter((a) => a.name !== except)
  .map((a) => ({ api: a, title: placeOfUpdates(a) || a.name })).sort((a, b) => a.title.localeCompare(b.title));
export function UpdatesOfOthers({ except }: { except: string }) {
  const [list] = useState(() => othersTitled(except));
  return <>{list.map(({ api, title }) => <div key={api.name} style={{ marginTop: 24 }}><UpdatesBlock api={api} title={title} /></div>)}</>;
}

function UpdatesBlock({ phone, title, autoFocus, api }: { phone?: Phone; title?: string; autoFocus?: boolean; api?: UpdatesApi }) {
  const u = useUpdates(api), s = u.s;
  const [draft, setDraft] = useState<Source | null>(null);
  const [qr, setQr] = useState('');
  const [advanced, setAdvanced] = useState(false);
  useEffect(() => { if (s?.ok) setDraft((d) => d || { ...s.source }); }, [s?.ok, s?.source?.provider, s?.source?.server, s?.source?.owner, s?.source?.repo]);
  useEffect(() => () => phone?.stop?.(), []);
  const h = headline(s, '');
  const digests = (s?.log || []).slice().reverse().map((l) => [l.t, ...splitDigest(french ? l.fr : l.en)] as [number, string, string]).filter((x) => x[2]);
  if (!s?.ok || !draft) return <div style={CARD}><CxStatus tone={h.tone} label={h.label} detail={h.hint} /></div>;
  const pick = (provider: Source['provider']) => setDraft({ ...draft, provider, server: provider === 'gitea' ? (draft.server || s.default_source.server) : draft.server });
  const changed = JSON.stringify({ ...draft, server: draft.provider === 'github' ? '' : draft.server }) !== JSON.stringify(s.source);
  const openQr = async () => {
    if (!phone) return;
    const r = await phone.start();
    if (r.ok && r.url) setQr(r.url); else setQr('');
  };
  return (
    <Focusable flow-children="column" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <CxStyle /><style>{UP_CSS}</style>
      <div style={{ color: cx.text, fontSize: cxPage(22), fontWeight: 700, margin: '6px 0 2px' }}>{title || tr('Mises à jour', 'Updates')}</div>
      <Row icon={<FaCloudDownloadAlt />} title={versionLine(s)} hint={<>
        <CxStatus tone={h.tone} label={h.label} detail={h.hint || undefined} />
        {u.note && !bare(u.note.text).startsWith(bare(h.label)) && <div style={{ marginTop: 6 }}><CxStatus tone={u.note.tone} label={u.note.text} /></div>}</>}>
        <CxButton autoFocus={autoFocus} icon={<FaSyncAlt />} legend={{ ok: tr('Vérifier', 'Check') }} onClick={() => void u.check()}>{tr('Vérifier maintenant', 'Check now')}</CxButton>
        {u.canInstall && <CxButton kind="main" icon={<FaCloudDownloadAlt />} legend={{ ok: tr('Installer', 'Install') }} onClick={() => void u.install()}>{tr(`Installer ${s.latest!.version}`, `Install ${s.latest!.version}`)}</CxButton>}
        {u.canBack && <CxButton icon={<FaUndo />} legend={{ ok: tr('Revenir', 'Go back') }} onClick={() => void u.back()}>{s.boot?.decky_back ? tr(`Revenir à ${s.boot.decky_back.version}`, `Back to ${s.boot.decky_back.version}`) : tr('Revenir à la version précédente', 'Back to the previous version')}</CxButton>}
      </Row>
      <Row icon={<FaHistory />} title={tr('Mode', 'Mode')} hint={MODES.find((m) => m[0] === s.mode)?.[2]
        + (s.mode === 'idle' && s.method === 'decky' ? ' ' + tr('Ici, chaque installation demande une confirmation : ce plugin prévient seulement.', 'Here every installation asks for confirmation: this plugin only lets you know.') : '')}>
        {MODES.map(([m, label]) => <CxButton key={m} on={s.mode === m} legend={{ ok: s.mode === m ? '' : tr('Choisir', 'Choose') }} onClick={() => void u.set({ mode: m })}>{label}</CxButton>)}
      </Row>
      <Row icon={<FaCodeBranch />} title={tr('Versions proposées', 'Releases offered')} hint={tr('Les préversions arrivent plus tôt et peuvent être moins sûres.', 'Pre-releases come sooner and may be less safe.')}>
        <CxButton on={s.channel === 'stable'} legend={{ ok: s.channel === 'stable' ? '' : tr('Choisir', 'Choose') }} onClick={() => void u.set({ channel: 'stable' })}>{tr('Stables', 'Stable')}</CxButton>
        <CxButton on={s.channel === 'prerelease'} legend={{ ok: s.channel === 'prerelease' ? '' : tr('Choisir', 'Choose') }} onClick={() => void u.set({ channel: 'prerelease' })}>{tr('Préversions comprises', 'Pre-releases included')}</CxButton>
      </Row>
      <Focusable flow-children="row" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <CxButton legend={{ ok: advanced ? tr('Replier', 'Collapse') : tr('Déplier', 'Expand') }} onClick={() => setAdvanced(!advanced)}>{advanced ? tr('Avancé ▴', 'Advanced ▴') : tr('Avancé ▾', 'Advanced ▾')}</CxButton>
      </Focusable>
      {advanced && <>
      <Row icon={draft.provider === 'github' ? <FaGithub /> : <FaServer />} title={tr('Dépôt des versions', 'Release repository')}
        hint={<>{tr(`Actuel : ${sourceLine(s.source)}.`, `Current: ${sourceLine(s.source)}.`)}<div style={{ marginTop: 6 }}>{methodLine(s)}</div></>}>
        <CxButton on={draft.provider === 'gitea'} legend={{ ok: draft.provider === 'gitea' ? '' : tr('Choisir', 'Choose') }} icon={<FaServer />} onClick={() => pick('gitea')}>Gitea</CxButton>
        <CxButton on={draft.provider === 'github'} legend={{ ok: draft.provider === 'github' ? '' : tr('Choisir', 'Choose') }} icon={<FaGithub />} onClick={() => pick('github')}>GitHub</CxButton>
      </Row>
      <Focusable flow-children="row" style={{ ...CARD, display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
        {draft.provider === 'gitea' && <Field label={tr('Serveur', 'Server')} value={draft.server} placeholder="https://gitea.example" onChange={(v) => setDraft({ ...draft, server: v })} />}
        <Field label={tr('Compte', 'Owner')} value={draft.owner} placeholder={s.default_source.owner} onChange={(v) => setDraft({ ...draft, owner: v })} />
        <Field label={tr('Dépôt', 'Repository')} value={draft.repo} placeholder={s.default_source.repo} onChange={(v) => setDraft({ ...draft, repo: v })} />
      </Focusable>
      <Focusable flow-children="row" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', paddingLeft: 66 }}>
        <CxButton kind={(changed) ? "main" : "plain"} icon={<FaSave />} legend={{ ok: tr('Enregistrer', 'Save') }} onClick={() => void u.set({ source: draft }, tr('Source enregistrée : « Vérifier maintenant » la lit.', 'Source saved: “Check now” will use it.'))}>{tr('Enregistrer la source', 'Save the source')}</CxButton>
        {phone && <CxButton icon={<FaQrcode />} legend={{ ok: tr('Ouvrir', 'Open') }} onClick={() => void openQr()}>{tr('Taper l’adresse sur le téléphone', 'Type the address on the phone')}</CxButton>}
        {!s.is_default_source && <CxButton icon={<FaUndo />} legend={{ ok: tr('Remettre', 'Restore') }} onClick={() => { setDraft({ ...s.default_source }); void u.set({ reset_source: true }, tr('Dépôt d’origine remis.', 'Original repository restored.')); }}>{tr('Dépôt d’origine', 'Original repository')}</CxButton>}
      </Focusable>
      {qr && phone && <div style={{ ...CARD, display: 'flex', gap: 22, alignItems: 'center', flexWrap: 'wrap' }}>
        <phone.Qr text={qr} size={220} />
        <div style={{ flex: '1 1 260px', color: cx.dim, fontSize: cxPage(16), lineHeight: 1.45 }}>
          {tr('Scanner avec le téléphone, coller l’adresse du dépôt (https://serveur/compte/dépôt) et envoyer. Puis « Vérifier maintenant ».',
            'Scan with the phone, paste the repository address (https://server/owner/repository) and send. Then “Check now”.')}
          <Focusable flow-children="row" style={{ display: 'flex', gap: 10, marginTop: 12 }}>
            <CxButton icon={<FaSyncAlt />} legend={{ ok: tr('Relire', 'Reload') }} onClick={() => { setQr(''); setDraft(null); phone.stop?.(); void u.reread(); }}>{tr('C’est envoyé', 'Sent')}</CxButton>
          </Focusable>
        </div>
      </div>}
      {digests.length > 0 && <Focusable noFocusRing focusClassName="cx-focus-flat" onActivate={() => {}} onFocus={scrollIn} {...cxLegend({ ok: '' })}
        style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ color: cx.text, fontSize: cxPage(19), fontWeight: 600 }}>{tr('Empreintes SHA-256', 'SHA-256 digests')}</div>
        {digests.map(([t, line, d], i) => <div key={i} style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: cxPage(16), lineHeight: 1.4 }}>
          <span style={{ color: cx.dim, minWidth: '9em' }}>{when(t)}</span><span style={{ minWidth: 0 }}>{line}</span>
          <span style={{ fontFamily: 'monospace', color: cx.dim, wordBreak: 'break-all' }}>{d}…</span></div>)}
      </Focusable>}
      </>}
      {s.log.length > 0 && <Focusable noFocusRing focusClassName="cx-focus-flat" onActivate={() => {}} onFocus={scrollIn} {...cxLegend({ ok: '' })}
        style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ color: cx.text, fontSize: cxPage(19), fontWeight: 600 }}>{tr('Journal', 'Log')}</div>
        {s.log.slice().reverse().map((l, i) => (
          <div key={i} style={{ display: 'flex', gap: 14, fontSize: cxPage(16), lineHeight: 1.4 }}>
            <span style={{ color: cx.dim, flex: '0 0 auto', minWidth: '9em' }}>{when(l.t)}</span>
            <span lang={CX_LANG} style={{ color: l.level === 'error' ? cx.error : l.level === 'warning' ? cx.warn : cx.text, minWidth: 0, ...CX_WORDS }}>{splitDigest(french ? l.fr : l.en)[0]}</span>
          </div>))}
      </Focusable>}
    </Focusable>
  );
}

/** « Mises à jour » as a full-screen page of its own (a route of the plugin): under Steam's top bar, B back. */
export function UpdatesPage({ phone, title }: { phone?: Phone; title?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const top = useCxTopBar(root);
  return (
    <Focusable ref={root} className="cx-scroll" onCancelButton={() => Navigation.NavigateBack()} {...cxLegend({ cancel: tr('Retour', 'Back') })}
      style={{ position: 'fixed', inset: 0, top, zIndex: 10, overflowY: 'auto', scrollPaddingTop: CX_SCROLL_TOP, scrollPaddingBottom: 96, boxSizing: 'border-box', padding: '28px 72px 128px', background: cx.ink, color: cx.text }}>
      <div style={{ maxWidth: cxPageWidth('settings') }}><UpdatesSection phone={phone} title={title} autoFocus /></div>   {/* the page opens on « Vérifier maintenant » (Steam gives it no focus otherwise) */}
    </Focusable>
  );
}
