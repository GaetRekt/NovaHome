"""« What's new » on the home (an option, off by default) — one of the few parts of NovaHome that contact the network.

Two kinds of sources, and only while the option is on:
  - Steam's public news of the games played last (the page names them, 10 at most): ISteamNews/GetNewsForApp on
    api.steampowered.com, no account and no key, 3 items per game;
  - the RSS or Atom feeds the player added by hand in the Settings page (10 at most), 10 items per feed.
HTTPS only, certificates verified, to the source's own host (a redirection elsewhere is refused), 8 s and 512 KiB at most
per request (selfupdate.http_get). Each source is kept 6 hours (a source that failed is tried again 30 minutes later at
the soonest, its last items still shown), in the plugin's runtime folder; the page asks only while the home is shown and
no game runs (src/home.tsx), and nothing here runs on its own.

Feeds are read with bounded string searches and small regular expressions, never with the ``xml`` package: Decky's own
Python is built without it. What comes back is cut down to plain text: the HTML and Steam's
BBCode are taken out, images are not kept (nothing else is ever downloaded), paragraphs are bounded.
"""
import concurrent.futures
import email.utils
import hashlib
import html
import json
import os
import re
import secrets
import threading
import time
import urllib.parse
from datetime import datetime, timezone
from pathlib import Path

from novahome.selfupdate import http_get

STEAM = 'api.steampowered.com'
LIMIT = 512 * 1024
TIMEOUT = 8
EVERY = 6 * 3600
RETRY = 30 * 60
APPS = 10
PER_APP = 3
FEEDS = 10
PER_FEED = 10
TEXT = 12000
EXCERPT = 220
TITLE = 200
URL_MAX = 500
LISTED = 80
FILE_MAX = 4 * 1024 * 1024
ACCEPT = 'application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.9, */*;q=0.5'


# ---- plain text ----------------------------------------------------------------------------------------------------------

_DROP = ('script', 'style', 'iframe', 'noscript', 'svg', 'video', 'audio', 'figure', 'picture', 'object', 'template')
_IMG = re.compile(r'<img\b[^<>]{0,4000}>', re.I)
_LI = re.compile(r'<li\b[^<>]{0,2000}>', re.I)
_BLOCK = re.compile(r'</?(?:p|div|br|ul|ol|li|h[1-6]|blockquote|tr|table|section|article|header|footer|hr|pre|dd|dt)\b[^<>]{0,2000}>', re.I)
_TAG = re.compile(r'<[^<>]{0,2000}>')
_BB_DROP = ('img', 'video', 'previewyoutube')
_BB_LI = re.compile(r'\[\*\]')
_BB_BLOCK = re.compile(r'\[/?(?:p|h[1-6]|list|olist|quote|code|table|tr|hr|br)\b[^\[\]]{0,300}\]', re.I)
_BB_TAG = re.compile(r'\[/?(?:b|i|u|s|strike|spoiler|noparse|url|td|th|emoticon|center|expand|img)\b[^\[\]]{0,500}\]', re.I)
_CLAN = re.compile(r'\{STEAM_CLAN_(?:LOC_)?IMAGE\}[^\s\[<]{0,500}')


def uncdata(v):
    """The CDATA sections of `v` as their plain content (plain searches: linear; one left open runs to the end)."""
    out, pos = [], 0
    while True:
        i = v.find('<![CDATA[', pos)
        if i < 0:
            out.append(v[pos:])
            return ''.join(out)
        out.append(v[pos:i])
        j = v.find(']]>', i + 9)
        if j < 0:
            out.append(v[i + 9:])
            return ''.join(out)
        out.append(v[i + 9:j])
        pos = j + 3


def _cut(t, names, lt, gt):
    """Takes out each element `names` with what it holds (`lt`/`gt`: '<' '>' for HTML, '[' ']' for BBCode), with plain
    searches: linear whatever the input; one left open takes the rest of the text."""
    for name in names:
        low, out, pos = t.lower(), [], 0
        while True:
            i = low.find(lt + name, pos)
            while i >= 0 and not (low[i + 1 + len(name):i + 2 + len(name)] in (gt, '/', '=') or low[i + 1 + len(name):i + 2 + len(name)].isspace()):
                i = low.find(lt + name, i + 1)
            if i < 0:
                out.append(t[pos:])
                break
            out.append(t[pos:i])
            j = low.find(lt + '/' + name, i + 1)
            k = low.find(gt, j) if j >= 0 else -1
            if k < 0:
                break
            pos = k + 1
        t = ''.join(out)
    return t


def paragraphs(raw, limit=TEXT):
    """HTML or Steam BBCode as paragraphs of plain text: tags, scripts and images out, entities decoded, `limit` chars."""
    t = uncdata(str(raw or '')[:200000])
    t = _CLAN.sub('', t)
    t = _cut(t, _BB_DROP, '[', ']')
    t = _BB_LI.sub('\n• ', t)
    t = _BB_BLOCK.sub('\n', t)
    t = _BB_TAG.sub('', t)
    t = _cut(t, _DROP, '<', '>')
    t = _IMG.sub('', t)
    t = _LI.sub('\n• ', t)
    t = _BLOCK.sub('\n', t)
    t = _TAG.sub('', t)
    t = html.unescape(t).replace('\xa0', ' ')
    out, size = [], 0
    for line in t.split('\n'):
        line = ' '.join(line.split())
        if not line or line == '•':
            continue
        if size + len(line) > limit:
            rest = line[:max(0, limit - size)].rstrip()
            if rest:
                out.append(rest + '…')
            break
        out.append(line)
        size += len(line)
        if len(out) >= 300:
            break
    return out


def one_line(raw, size):
    """Plain text on one line, `size` chars at most."""
    t = ' '.join(paragraphs(raw, size + 1))
    return t if len(t) <= size else t[:size - 1].rstrip() + '…'


# ---- feeds (RSS 2.0, RSS 1.0, Atom), without xml ------------------------------------------------------------------------------

def _open_at(low, name, start=0, end=None):
    """Where the tag `<name` opens in `low` (lower case) from `start`: followed by a space, '>' or '/'; -1 when none."""
    end = len(low) if end is None else end
    needle = '<' + name
    i = low.find(needle, start, end)
    while i >= 0:
        after = low[i + len(needle):i + len(needle) + 1]
        if after and (after in '>/' or after.isspace()):
            return i
        i = low.find(needle, i + 1, end)
    return -1


def _blocks(text, low, name, most):
    """The inner text of the first `most` elements `name` (found with plain searches: linear, whatever the input)."""
    out, pos = [], 0
    close = '</' + name
    while len(out) < most:
        i = _open_at(low, name, pos)
        if i < 0:
            break
        j = low.find('>', i)
        if j < 0:
            break
        k = low.find(close, j)
        if k < 0:
            break
        out.append(text[j + 1:k])
        pos = k + len(close)
    return out


def _inner(block, name):
    """The text of the first element `name` of `block`: its CDATA as it is, else its entities decoded; '' when none."""
    low = block.lower()
    i = _open_at(low, name)
    if i < 0:
        return ''
    j = low.find('>', i)
    if j < 0 or block[j - 1] == '/':
        return ''
    k = low.find('</' + name, j)
    if k < 0:
        return ''
    v = block[j + 1:k]
    return uncdata(v) if '<![CDATA[' in v else html.unescape(v)


def _attr(tag, name):
    m = re.search(r'\b' + re.escape(name) + r'\s*=\s*(["\'])(.{0,2000}?)\1', tag, re.I | re.S)
    return html.unescape(m.group(2)).strip() if m else ''


def _atom_link(block):
    low = block.lower()
    pos, first = 0, ''
    for _ in range(20):
        i = _open_at(low, 'link', pos)
        if i < 0:
            break
        j = low.find('>', i)
        if j < 0:
            break
        tag = block[i:min(j + 1, i + 2000)]
        href, rel = _attr(tag, 'href'), _attr(tag, 'rel').lower()
        if href and rel in ('', 'alternate'):
            return href
        first = first or href
        pos = j
    return first


def _web(url, base=''):
    """An address of the web (http or https), made whole from the feed's own; '' when it is not one."""
    url = ' '.join(str(url or '').split())
    if not url or len(url) > URL_MAX:
        return ''
    try:
        full = urllib.parse.urljoin(base, url) if base else url
        p = urllib.parse.urlsplit(full)
    except ValueError:
        return ''
    return full if p.scheme in ('http', 'https') and p.hostname and not p.username and not p.password and len(full) <= URL_MAX else ''


def when(s):
    """A date of a feed (RFC 822 of RSS, ISO 8601 of Atom), in seconds; 0 when it cannot be read."""
    s = ' '.join(str(s or '').split())[:100]
    if not s:
        return 0
    d = None
    try:
        d = email.utils.parsedate_to_datetime(s)
    except (TypeError, ValueError, IndexError, OverflowError):
        d = None
    if d is None:
        try:
            d = datetime.fromisoformat(s.replace('Z', '+00:00').replace('z', '+00:00'))
        except ValueError:
            return 0
    if d.tzinfo is None:
        d = d.replace(tzinfo=timezone.utc)
    try:
        t = d.timestamp()
    except (OverflowError, ValueError, OSError):
        return 0
    return int(t) if 0 < t < 4102444800 else 0


def _id(prefix, *parts):
    return prefix + hashlib.sha1('\n'.join(str(p) for p in parts).encode('utf-8', 'replace')).hexdigest()[:20]


def parse_feed(text, url=''):
    """An RSS or Atom feed as {'title', 'items': [{id, title, url, date, label, text}]} (the latest `PER_FEED`); None when
    the text is not a feed."""
    text = str(text or '')[:LIMIT * 2]
    low = text.lower()
    atom, rss = _open_at(low, 'feed'), min([i for i in (_open_at(low, 'rss'), _open_at(low, 'rdf:rdf'), _open_at(low, 'channel')) if i >= 0] or [-1])
    if atom < 0 and rss < 0:
        return None
    is_atom = atom >= 0 and (rss < 0 or atom < rss)
    name = 'entry' if is_atom else 'item'
    first = _open_at(low, name)
    head = text[:first] if first >= 0 else text[:20000]
    title = one_line(_inner(head, 'title'), 120)
    items = []
    for b in _blocks(text, low, name, PER_FEED * 3):
        if is_atom:
            link = _web(_atom_link(b), url)
            body = _inner(b, 'content') or _inner(b, 'summary')
            date = when(_inner(b, 'published') or _inner(b, 'updated'))
            guid = _inner(b, 'id').strip()
        else:
            guid = _inner(b, 'guid').strip()
            link = _web(_inner(b, 'link'), url) or _web(guid, url)
            body = _inner(b, 'content:encoded') or _inner(b, 'description')
            date = when(_inner(b, 'pubdate') or _inner(b, 'dc:date'))
        head_line = one_line(_inner(b, 'title'), TITLE)
        text_of = paragraphs(body)
        if not head_line and not text_of:
            continue
        items.append({'id': _id('f', url, guid or link or head_line + str(date)), 'title': head_line or one_line(' '.join(text_of), 80),
                      'url': link, 'date': date, 'label': '', 'text': text_of})
    items.sort(key=lambda x: -x['date'])
    return {'title': title, 'items': items[:PER_FEED]}


def decode(data):
    """The bytes of a feed as text: its byte order mark, else the encoding its XML declaration names, else UTF-8."""
    data = bytes(data or b'')
    for bom, enc in ((b'\xef\xbb\xbf', 'utf-8'), (b'\xff\xfe', 'utf-16-le'), (b'\xfe\xff', 'utf-16-be')):
        if data.startswith(bom):
            return data[len(bom):].decode(enc, 'replace')
    m = re.match(rb'\s{0,100}<\?xml[^>]{0,200}?encoding\s*=\s*["\']([A-Za-z0-9._-]{1,40})["\']', data)
    if m:
        try:
            return data.decode(m.group(1).decode('ascii'), 'replace')
        except LookupError:
            pass
    return data.decode('utf-8', 'replace')


def feed_url(url):
    """A feed's address: HTTPS only, a host, no name or password, no space, 500 chars at most; '' otherwise."""
    url = str(url or '').strip()
    if not url or len(url) > URL_MAX or any(c.isspace() for c in url):
        return ''
    try:
        p = urllib.parse.urlsplit(url)
        host, _ = p.hostname, p.port
    except ValueError:
        return ''
    return url if p.scheme == 'https' and host and not p.username and not p.password else ''


def _host(url):
    p = urllib.parse.urlsplit(url)
    port = p.port
    return (p.hostname or '').lower() + (f':{port}' if port and port != 443 else '')


# ---- Steam's news -----------------------------------------------------------------------------------------------------------

def steam_news(appid, name, fetch=http_get):
    """Steam's latest `PER_APP` news of a game (public, no key), as items."""
    query = urllib.parse.urlencode({'appid': appid, 'count': PER_APP, 'maxlength': 0, 'format': 'json'})
    data = json.loads(fetch(f'https://{STEAM}/ISteamNews/GetNewsForApp/v2/?{query}', (STEAM,), LIMIT, TIMEOUT).decode('utf-8', 'replace'))
    news = (data.get('appnews') or {}).get('newsitems') if isinstance(data, dict) else None
    out = []
    for n in (news if isinstance(news, list) else [])[:PER_APP]:
        if not isinstance(n, dict):
            continue
        gid = str(n.get('gid') or '')
        head = one_line(n.get('title'), TITLE)
        if not head or not re.fullmatch(r'\d{1,30}', gid):
            continue
        date = n.get('date')
        out.append({'id': 's' + gid, 'title': head, 'url': _web(n.get('url')), 'date': date if isinstance(date, int) and 0 < date < 4102444800 else 0,
                    'label': one_line(n.get('feedlabel'), 80), 'text': paragraphs(n.get('contents')), 'appid': appid, 'source': name})
    return out


class NotAFeed(Exception):
    """The address answered, with something that is neither RSS nor Atom."""


def read_feed(url, fetch=http_get):
    """A feed, fetched and read: {'title', 'items'}; raises when it cannot be had, NotAFeed when it is not a feed."""
    data = fetch(url, (_host(url),), LIMIT, TIMEOUT, accept=ACCEPT)
    feed = parse_feed(decode(data), url)
    if feed is None:
        raise NotAFeed(url)
    return feed


# ---- the cache ----------------------------------------------------------------------------------------------------------

def _apps(apps):
    out = []
    for a in (apps if isinstance(apps, list) else [])[:APPS * 2]:
        try:
            appid = int(a.get('appid')) if isinstance(a, dict) and not isinstance(a.get('appid'), bool) else 0
        except (TypeError, ValueError):
            appid = 0
        if 0 < appid < 2 ** 31 and appid not in [x for x, _ in out]:
            out.append((appid, one_line(a.get('name'), 80)))
    return out[:APPS]


def _feeds(feeds):
    out = []
    for u in (feeds if isinstance(feeds, list) else [])[:FEEDS * 2]:
        u = feed_url(u)
        if u and u not in out:
            out.append(u)
    return out[:FEEDS]


class News:
    """The sources asked last and what they gave, kept `EVERY` seconds, on disk in `folder` (news.json, 0600)."""

    def __init__(self, folder, fetch=http_get, clock=time.time):
        self.path = Path(folder) / 'news.json' if folder else None
        self.fetch, self.clock = fetch, clock
        self.lock = threading.Lock()
        self.sources = self._load()

    def _load(self):
        try:
            if not self.path or self.path.is_symlink() or not self.path.is_file() or self.path.stat().st_size > FILE_MAX:
                return {}
            data = json.loads(self.path.read_text(encoding='utf-8'))
            return {k: v for k, v in data.items() if isinstance(k, str) and isinstance(v, dict) and isinstance(v.get('items'), list)} if isinstance(data, dict) else {}
        except (OSError, ValueError, UnicodeError):
            return {}

    def _save(self):
        if not self.path:
            return
        tmp = self.path.with_name(f'.news.{secrets.token_hex(6)}.tmp')
        try:
            self.path.parent.mkdir(parents=True, exist_ok=True)
            with open(tmp, 'w', encoding='utf-8') as fh:
                json.dump(self.sources, fh, ensure_ascii=False)
            os.chmod(tmp, 0o600)
            os.replace(tmp, self.path)
        except OSError:
            pass
        finally:
            try:
                tmp.unlink()
            except OSError:
                pass

    def _due(self, key, now):
        s = self.sources.get(key)
        if not s:
            return True
        at, tried = s.get('at') or 0, s.get('tried') or 0
        return (now - at >= EVERY or now < at) and (now - tried >= RETRY or now < tried)

    def _get(self, key, what):
        kind, ref, name = what
        try:
            if kind == 'app':
                return key, {'title': name, 'items': steam_news(ref, name, self.fetch)}
            return key, read_feed(ref, self.fetch)
        except Exception:  # noqa: BLE001 — a source that fails keeps what it gave last
            return key, None

    def _keep(self, key, got, now, name=''):
        old = self.sources.get(key) or {'at': 0, 'items': [], 'title': name}
        if got is None:
            self.sources[key] = {**old, 'tried': now, 'ok': False}
        else:
            self.sources[key] = {'at': now, 'tried': now, 'ok': True, 'title': got.get('title') or name, 'items': got.get('items') or []}

    def listing(self, apps, feeds):
        """The summaries of every item of these sources, the latest first; sources older than 6 h fetched again first."""
        wanted = {f'app:{a}': ('app', a, n) for a, n in _apps(apps)}
        wanted.update({f'feed:{u}': ('feed', u, '') for u in _feeds(feeds)})
        now = self.clock()
        with self.lock:
            due = [k for k in wanted if self._due(k, now)]
        got = []
        if due:
            with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
                got = list(pool.map(lambda k: self._get(k, wanted[k]), due))
        with self.lock:
            for key, result in got:
                self._keep(key, result, now, wanted[key][2])
            gone = [k for k in self.sources if k not in wanted]
            for key in gone:
                del self.sources[key]
            if got or gone:
                self._save()
            items, failed, at = [], [], []
            for key, (kind, ref, name) in wanted.items():
                s = self.sources.get(key) or {}
                if s.get('ok') is False:
                    failed.append(name or ref)
                if s.get('at'):
                    at.append(s['at'])
                for i in s.get('items') or []:
                    items.append(self._summary(i, s, kind, ref, name))
        items.sort(key=lambda x: -x['date'])
        return {'items': items[:LISTED], 'failed': failed, 'at': int(min(at) * 1000) if at else 0}

    @staticmethod
    def _summary(i, s, kind, ref, name):
        source = name if kind == 'app' else (s.get('title') or _host(ref))
        return {'id': i.get('id', ''), 'title': i.get('title', ''), 'source': source, 'label': i.get('label', ''), 'date': int(i.get('date') or 0) * 1000,
                'url': i.get('url', ''), 'excerpt': one_line(' '.join(i.get('text') or [])[:EXCERPT * 2], EXCERPT), 'appid': ref if kind == 'app' else 0}

    def read(self, ident):
        """One item in full (its paragraphs), from what is kept; None when it is not there (any more)."""
        ident = str(ident or '')[:64]
        with self.lock:
            for key, s in self.sources.items():
                kind, _, ref = key.partition(':')
                for i in s.get('items') or []:
                    if i.get('id') == ident:
                        name = s.get('title', '') if kind == 'app' else ''
                        out = self._summary(i, s, kind, int(ref) if kind == 'app' and ref.isdigit() else ref, name)
                        return {**out, 'text': list(i.get('text') or [])}
        return None

    def check(self, url):
        """A feed about to be added, read once: {'ok', 'title', 'count'} or {'ok': False, 'why': 'address'|'format'|'network'}.
        What it gave is kept, so that the home does not ask it again at once."""
        url = feed_url(url)
        if not url:
            return {'ok': False, 'why': 'address'}
        try:
            feed = read_feed(url, self.fetch)
        except NotAFeed:
            return {'ok': False, 'why': 'format'}
        except Exception:  # noqa: BLE001 — unreachable, refused, too large, too slow
            return {'ok': False, 'why': 'network'}
        with self.lock:
            self._keep(f'feed:{url}', feed, self.clock())
            self._save()
        return {'ok': True, 'url': url, 'title': feed['title'] or _host(url), 'count': len(feed['items'])}
