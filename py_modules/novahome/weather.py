"""The weather on the home (an option, off by default), from Open-Meteo — no account, no key.

The only servers NovaHome then contacts, and only while the option is on:
  - geocoding-api.open-meteo.com, once, when a town is looked up by its name in the Settings page;
  - api.open-meteo.com, for the temperature and the sky at the saved place, every 30 minutes at most, only while the
    home is shown and no game runs (the page decides; see src/weather.ts).
HTTPS only, those two hosts only (a redirection elsewhere is refused), 8 s and 64 KiB at most; what comes back is
checked and cut to what the home draws. Any error gives nothing: the home simply shows no weather. Nothing is written
here: the place chosen is kept by the page, with NovaHome's other choices.
"""
import json
import math
import urllib.parse

from novahome.selfupdate import http_get

GEO = 'geocoding-api.open-meteo.com'
API = 'api.open-meteo.com'
LIMIT = 64 * 1024
TIMEOUT = 8


def _get(host, path, query, fetch=http_get):
    url = f'https://{host}{path}?' + urllib.parse.urlencode(query)
    return json.loads(fetch(url, (host,), LIMIT, TIMEOUT).decode('utf-8'))


def _text(v, size):
    return ' '.join(str(v).split())[:size] if isinstance(v, str) else ''


def _num(v, low, high):
    return float(v) if isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v) and low <= v <= high else None


def find(name, lang='fr', fetch=http_get):
    """Up to 5 places named `name`: [{name, region, country, lat, lon}]; [] on any error or a name too short."""
    name = _text(name, 80)
    if len(name) < 2:
        return []
    try:
        data = _get(GEO, '/v1/search', {'name': name, 'count': 5, 'language': 'fr' if lang == 'fr' else 'en', 'format': 'json'}, fetch)
    except Exception:  # noqa: BLE001 — silent: no place found
        return []
    out = []
    for r in (data.get('results') or [])[:5] if isinstance(data, dict) else []:
        if not isinstance(r, dict):
            continue
        lat, lon = _num(r.get('latitude'), -90, 90), _num(r.get('longitude'), -180, 180)
        town = _text(r.get('name'), 60)
        if lat is None or lon is None or not town:
            continue
        out.append({'name': town, 'region': _text(r.get('admin1'), 60), 'country': _text(r.get('country'), 60),
                    'lat': round(lat, 4), 'lon': round(lon, 4)})
    return out


def now(lat, lon, unit='c', fetch=http_get):
    """The weather at the place now: {temp, code, day}; None on any error or a place that is not one."""
    lat, lon = _num(lat, -90, 90), _num(lon, -180, 180)
    if lat is None or lon is None:
        return None
    try:
        data = _get(API, '/v1/forecast', {'latitude': f'{lat:.4f}', 'longitude': f'{lon:.4f}', 'current': 'temperature_2m,weather_code,is_day',
                                          'temperature_unit': 'fahrenheit' if unit == 'f' else 'celsius', 'timezone': 'auto'}, fetch)
        cur = data.get('current') if isinstance(data, dict) else None
        temp, code = _num((cur or {}).get('temperature_2m'), -130, 160), (cur or {}).get('weather_code')
        if temp is None or not isinstance(code, int) or isinstance(code, bool) or not 0 <= code <= 99:
            return None
        return {'temp': round(temp), 'code': code, 'day': (cur or {}).get('is_day') != 0}
    except Exception:  # noqa: BLE001 — silent: no weather shown
        return None
