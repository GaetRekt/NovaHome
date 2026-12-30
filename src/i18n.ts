import { cxFrenchSpaces } from './ui/charter';

// The language of the interface: the one Steam's interface uses (French or English; English for every other language).
// Steam names it its own way (« french », « english ») in LocalizationManager; navigator.language when it is not there.
const steam = String((globalThis as any).LocalizationManager?.m_rgLocalesToUse?.[0] || navigator.language || 'en').toLowerCase();
export const french = steam.startsWith('fr');
export const lang = french ? 'fr' : 'en';
// The locale of dates and times, in the language of the interface: the region Steam's browser gives when it speaks the
// same language (fr-CA, en-GB…), else France for French and the United States for English, like Steam's own English.
function region(language: string): string | undefined {
  try { return [...(navigator.languages || []), navigator.language].find((l) => !!l && l.toLowerCase().startsWith(language + '-')); } catch { return undefined; }
}
export const locale = french ? region('fr') || 'fr-FR' : region('en') || 'en-US';
// Every French text gets French typography where it is said — a no-break space before
// « : » and inside « », a narrow one before « ; ! ? % » (cxFrenchSpaces): a line never starts with « : Découvrir » (the
// quick access menu, pi-qam0). The sources keep plain spaces; English is left as it is.
export const tr = (fr: string, en: string) => (french ? cxFrenchSpaces(fr) : en);
// « 42 % » in French, « 42% » in English.
export const pct = (n: number) => (french ? `${n}\u202f%` : `${n}%`);   // the charter's thin no-break space (cxFmt.percent)

// "il y a 3 jours" / "3 days ago", from a date in milliseconds. Days are counted on the calendar: « hier » is the day before today,
// whatever the hour (37 hours rounded said « avant-hier »).
const midnight = (ms: number) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
let relative: Intl.RelativeTimeFormat | undefined;   // made once: the home says it at each step of the focus
export function ago(ms: number) {
  const s = (ms - Date.now()) / 1000, f = (relative ||= new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }));
  for (const [u, n] of UNITS)
    if (Math.abs(s) >= n) return f.format(u === 'day' ? Math.round((midnight(ms) - midnight(Date.now())) / 86400000) : Math.round(s / n), u);
  return f.format(0, 'minute');
}
/** The same in fewer letters: « il y a 6 j », « il y a 7 mois », « hier » / « 6 d ago », « yesterday ». */
export function agoShort(ms: number): string {
  const s = Math.max(0, (Date.now() - ms) / 1000), at = UNITS.findIndex(([, n]) => s >= n);
  if (at < 0) return ago(ms);
  const [u, sec] = UNITS[at], n = u === 'day' ? Math.round((midnight(Date.now()) - midnight(ms)) / 86400000) : Math.round(s / sec);
  if (u === 'day' && n <= 1) return ago(ms);
  const fr = { year: n > 1 ? 'ans' : 'an', month: 'mois', week: 'sem.', day: 'j', hour: 'h', minute: 'min' } as Record<string, string>, en = { year: 'y', month: 'mo', week: 'wk', day: 'd', hour: 'h', minute: 'min' } as Record<string, string>;
  return tr(`il y a ${n} ${fr[u]}`, `${n} ${en[u]} ago`);
}

// The date under the clock, in the language of the interface: « Lundi 7 décembre » / « Monday, December 7 ». Given the
// clock's own reading (home.tsx, useClock): it changes with the clock, which rests during a game; no timer of its own.
export function day(now: Date): string {
  let d = '';
  try { d = now.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' }); } catch { d = now.toDateString(); }
  return d.charAt(0).toUpperCase() + d.slice(1);
}

// 12 or 24 hours, as Steam shows its own clock. In this order:
// 1. the clock of Steam's top bar (hidden on the home, still in the page): « 10:19 PM » says 12 h, « 22:19 » 24 h;
// 2. a 24-hour setting Steam exposes (in settingsStore, or the « b24HourClock » of its friends settings);
// 3. what the locale does by default (24 h in French, 12 h in American English).
const yes = (v: any): boolean | undefined =>
  v === undefined || v === null || typeof v === 'object' || typeof v === 'function' ? undefined : v === true || v === 1 || v === '1' || v === 'true';
const KEYS = /^(b24HourClock|bTwentyFourHourClock|b24Hour|hours_?24|use_?24_?hour_?clock)$/i;
function settingIn(o: any, depth = 1): boolean | undefined {
  if (!o || typeof o !== 'object') return undefined;
  try {
    for (const k of Object.keys(o)) if (KEYS.test(k)) { const v = yes(typeof o[k] === 'function' ? o[k]() : o[k]); if (v !== undefined) return v; }
    if (depth > 0) for (const k of Object.keys(o)) { const v = settingIn(o[k], depth - 1); if (v !== undefined) return v; }
  } catch { /* unreadable */ }
  return undefined;
}

// Steam's friends settings come as JSON through a callback: listened to while the plugin runs.
let friends: boolean | undefined, unwatch: (() => void) | undefined;
export function watchClockSetting() {
  try {
    const r = (globalThis as any).SteamClient?.FriendSettings?.RegisterForSettingsChanges?.((json: string) => {
      try { friends = yes(JSON.parse(json)?.b24HourClock); } catch { /* left as it was */ }
    });
    unwatch = typeof r?.unregister === 'function' ? () => r.unregister() : undefined;
  } catch { /* nothing to read */ }
}
export function unwatchClockSetting() { try { unwatch?.(); } catch { /* gone */ } unwatch = undefined; }

function fromBar(doc: Document | undefined, bar: string): boolean | undefined {
  if (!doc || !bar) return undefined;
  try {
    for (const el of Array.from(doc.querySelectorAll(`.${bar}`))) {
      const t = el.textContent || '';
      if (/\d{1,2}:[0-5]\d\s*[AaPp]\.?\s?[Mm]\b/.test(t)) return true;
      if (/(^|[^\d:])([01]?\d|2[0-3]):[0-5]\d(?![\d:])/.test(t)) return false;
    }
  } catch { /* no bar */ }
  return undefined;
}
export function twelveHours(doc?: Document, bar = ''): boolean {
  const seen = fromBar(doc, bar);
  if (seen !== undefined) return seen;
  const set = settingIn((globalThis as any).settingsStore) ?? friends;
  if (set !== undefined) return !set;
  try { return !!new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions().hour12; } catch { return !french; }
}

// The time: its digits, and its « AM »/« PM » apart (drawn smaller).
export function clock(now: Date, h12: boolean): { time: string; period?: string } {
  try {
    const parts = new Intl.DateTimeFormat(locale, { hour: h12 ? 'numeric' : '2-digit', minute: '2-digit', hourCycle: h12 ? 'h12' : 'h23' }).formatToParts(now);
    return { time: parts.filter((p) => p.type !== 'dayPeriod').map((p) => p.value).join('').trim(), period: parts.find((p) => p.type === 'dayPeriod')?.value };
  } catch {
    const h = now.getHours(), m = String(now.getMinutes()).padStart(2, '0');
    return h12 ? { time: `${h % 12 || 12}:${m}`, period: h < 12 ? 'AM' : 'PM' } : { time: `${String(h).padStart(2, '0')}:${m}` };
  }
}
