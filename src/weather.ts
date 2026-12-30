// The weather on the home (an option, off by default): the temperature and a drawn sign of the sky, by the round
// buttons. From Open-Meteo through NovaHome's backend (py_modules/novahome/weather.py: api.open-meteo.com and, to find a
// town by its name, geocoding-api.open-meteo.com — the only servers NovaHome contacts, and only with this option on).
// Read when the home is shown and the last reading is 30 minutes old or more (kept across the home's openings), never
// while a game runs; an error shows nothing (a reading under 3 hours old stays meanwhile).
// Nothing here imports Steam or Decky: this file also runs as it is under Node.

export type Place = { name: string; lat: number; lon: number };
export type Reading = { temp: number; code: number; day: boolean };
export type Kept = Reading & { at: number; key: string };
export type Sky = 'clear' | 'partly' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm';

export const EVERY = 30 * 60 * 1000;   // a reading every 30 min at most
export const STALE = 3 * 60 * 60 * 1000;   // past 3 h without a new one, nothing shown
const KEY = 'nova-home-weather';

/** The place and the unit, as one key: a reading for another place or unit is not this one. */
export const keyOf = (p: Place | null | undefined, unit: string) => (p && Number.isFinite(p.lat) && Number.isFinite(p.lon) ? `${p.lat.toFixed(2)},${p.lon.toFixed(2)},${unit === 'f' ? 'f' : 'c'}` : '');

/** The sky of a WMO weather code (Open-Meteo's `weather_code`). */
export function sky(code: number): Sky {
  if (code === 0 || code === 1) return 'clear';
  if (code === 2) return 'partly';
  if (code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 57) return 'drizzle';
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 95) return 'storm';
  return 'cloudy';
}

const WORDS: Record<Sky, [string, string]> = {
  clear: ['Ciel dégagé', 'Clear sky'], partly: ['Éclaircies', 'Partly cloudy'], cloudy: ['Couvert', 'Cloudy'], fog: ['Brouillard', 'Fog'],
  drizzle: ['Bruine', 'Drizzle'], rain: ['Pluie', 'Rain'], snow: ['Neige', 'Snow'], storm: ['Orage', 'Thunderstorm'],
};
export const words = (s: Sky, fr: boolean) => WORDS[s][fr ? 0 : 1];
/** « 12° », the unit told by the settings (the sign alone, as console homes show it). */
export const degrees = (t: number) => `${Math.round(t)}°`;

/** Whether a new reading is due for `key` at `now`; `tried` is when the last attempt was made (a failed one waits too). */
export const due = (kept: Kept | null, key: string, now: number, tried = 0) =>
  !!key && (now - tried >= EVERY || now < tried) && (!kept || kept.key !== key || now - kept.at >= EVERY || now < kept.at);
/** How long until the next look: the rest of the 30 minutes since the last reading or attempt, a minute at least. */
export const wait = (kept: Kept | null, key: string, now: number, tried = 0) => {
  const last = Math.max(kept && kept.key === key ? kept.at : 0, tried);
  return Math.max(60000, EVERY - Math.max(0, now - last));
};
/** What to show from what is kept: the reading for this place under 3 h old, else nothing. */
export const shown = (kept: Kept | null, key: string, now: number): Reading | null =>
  kept && key && kept.key === key && now - kept.at < STALE && now >= kept.at ? { temp: kept.temp, code: kept.code, day: kept.day } : null;

/** A reading of the backend, checked; null when it is not one. */
export function valid(r: any): Reading | null {
  const t = Number(r?.temp), c = Number(r?.code);
  return r && Number.isFinite(t) && Math.abs(t) < 200 && Number.isInteger(c) && c >= 0 && c <= 99 ? { temp: Math.round(t), code: c, day: r.day !== false } : null;
}

/** A place of the backend's search, checked; null when it is not one. */
export function place(r: any): (Place & { region: string; country: string }) | null {
  const lat = Number(r?.lat), lon = Number(r?.lon), name = typeof r?.name === 'string' ? r.name.slice(0, 60) : '';
  if (!name || !(lat >= -90 && lat <= 90) || !(lon >= -180 && lon <= 180)) return null;
  return { name, lat, lon, region: typeof r?.region === 'string' ? r.region.slice(0, 60) : '', country: typeof r?.country === 'string' ? r.country.slice(0, 60) : '' };
}

/** The last reading, kept in Steam's browser (not secret, nothing to sync). */
export function load(storage: any = (globalThis as any).localStorage): Kept | null {
  try { const k = JSON.parse(storage?.getItem(KEY) || 'null'); return k && typeof k.key === 'string' && Number.isFinite(k.at) && valid(k) ? { ...valid(k)!, at: k.at, key: k.key } : null; } catch { return null; }
}
export function keep(r: Reading, key: string, at: number, storage: any = (globalThis as any).localStorage): Kept {
  const k: Kept = { ...r, at, key };
  try { storage?.setItem(KEY, JSON.stringify(k)); } catch { /* lasts until Steam restarts */ }
  return k;
}
