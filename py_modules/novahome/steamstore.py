"""The Steam Store as a source of « Découvrir », the console's merged store.

Two public calls of the Steam Store, without an account or a key, only when the page asks (the merged store's page, the
home's row while the home is shown and no game runs; nothing here runs on its own):
  - ``search(q, lang)``: ``store.steampowered.com/api/storesearch/?term=…&l=french|english``, 10 results, never kept;
  - ``featured(lang)``: ``store.steampowered.com/api/featuredcategories?l=…``, kept 6 hours per language (a failure is
    tried again 15 s, 60 s, 5 minutes, then 30 minutes later); with it, on ``api.steampowered.com``, the games to come and
    the games on sale Steam puts first (``IStoreQueryService/Query``: its « specials » are ten, nearly all of them in the
    chart) and the week's top sellers by their rank (``IStoreTopSellersService/GetWeeklyTopSellers``);
  - ``browse(id, lang)``: the games Steam puts first in a genre (the same ``Query``, by one of its own tags: BY_TAG), or its
    free games; one call a list, kept 6 hours, asked when « Genres » is open or a genre is searched.
The country of the interface's region is sent (``cc``, two letters: Steam's search answers nothing
without it); nothing else about the player. HTTPS, certificates verified, to that host only (a redirection elsewhere is
refused), 8 s and 512 KiB at most (selfupdate.http_get). What comes back is cut down to the ids, the names and the
capsules' addresses on Steam's own image hosts.

``details(ids, lang, cc)`` (0.34.0) asks the same public ``GetItems`` call, 24 ids at most, for what Découvrir's scene says
of a game — real facts, in the language of Steam, in the country of the console's Steam account (``cc``): the short
description (plain text, 320 characters at most), the first publisher and developer (60 characters), the release date (or
« coming soon »), the price of the best purchase option (cents, the currency's ISO code read from Steam's own price — a
currency it cannot name leaves the price out), the discount and its end, the players' reviews (share and count), whether
it runs natively on Linux, Steam Deck's category and the adults' mark; every developer and publisher it names. Nothing else is kept: no trailer, no screenshots, nothing about the player. Kept 6 hours per
(language, country, id) in memory and on disk (storecache.py, public facts only); an id Steam did not answer for is asked
again 30 minutes later at the soonest (a call that failed: 15 s, 60 s, 5 minutes later first).

0.35.0 (the unified store): the same batch also says the game's modes and controller support (its categories), its age
rating (``game_rating``: PEGI, ESRB, USK or CERO), 4 screenshots at most (Steam's own files, 600 × 338) and its logo when
Steam gives one; the release date is the ORIGINAL one when Steam knows it (``original_release_date``), with the day it came
to Steam beside it when that is later. What a description says (a platform's announce, a text badly written, a slogan) is
the store's rule's to judge, in the frontend (shared/storeText.ts, the same file in GameDeck); the reviews carry Steam's own
score (its label) when it gives one.
0.41.0 (the common rule of facts, the same in GameDeck's Catalogue): a game's genres are its STORE's (``appdetails``: « Action,
RPG », in the language of Steam, the first three in its order), never its players' tags; the press is Metacritic's score as
the store gives it. ``facts(ids, lang)`` asks them for the tile the player rests on and the sheet he opens (four games a call
at most, kept 6 h in memory); the sheet's own call reads them too. When Steam names no library logo, the store's
« logo.png » of the same folder is the logo.
``sheet(id, lang, cc)`` asks, when a game's sheet opens and only then, what the sheet alone says: the languages (the player's
own: interface, subtitles, audio), the long description (plain text, 600 characters, in the language of Steam or nothing) and
up to 8 add-ons with their prices; kept 6 h in memory only (never on disk), ``{}`` when Steam cannot answer. The disk cache
keeps only what the public shelves show (``public``): never a game searched for, never a game owned.

The pictures of a game are the ones Steam gives for it, never paths made up from its id. A game put on Steam since
2025 keeps its library pictures under a hashed folder (``…/apps/<id>/<hash>/library_capsule.jpg``): the old fixed paths
(``library_600x900.jpg``, ``library_hero.jpg``) answer 404 for it, and the page drew an empty frame. One more public call
gives them, for the ids found only: ``api.steampowered.com/IStoreBrowseService/GetItems/v1`` (``include_assets``, no key,
same bounds), its ``library_capsule`` (the cover), ``library_hero`` (the wide picture) put together with its
``asset_url_format`` on ``shared.akamai.steamstatic.com``. That call failing (or slow, for a search) leaves the games with the
capsule of the first answer, nothing worse.

The same answer says what each item is (its ``type``): a downloadable content (4) is marked
``dlc`` (the page puts it on a shelf of its own, never among the games), and what is neither a game nor a DLC (the Steam
Deck itself, 10, in « Meilleures ventes ») is left out. ``featured`` also gives Steam's top sellers (``top``), the
games only, beside the new releases (``items``).

A search always asks what its items are when it has a second left for it (it waited for two
before, and a slow search mixed the add-ons with the games, unmarked); when Steam cannot say (that call failing or too
late), an item whose name says it is one (« Season Pass », « DLC », « Soundtrack »…) is marked ``dlc`` all the same.

An item is an add-on only when Steam says so (its kind, 4). A name says nothing reliable:
« Costume Quest », « Inscryption Soundtrack Edition », « eFootball PES 2021 Season Update » are whole games. When Steam
cannot say in time, the item stays among the games (a DLC there is a lesser harm than a game hidden among the add-ons).

The same answer says whether a game is free to play (``is_free``): it is marked ``free``, and the page says « Gratuit »
(« Free to play ») instead of « À acheter ».

The same answer gives each item's content descriptors
(``content_descriptorids``); 3 (« Adult Only Sexual Content ») or 4 (« Frequent Nudity or Sexual Content ») mark it
``adult``, and the page leaves it out of Découvrir unless the player chose to see it (« SPACE HENTAI TETRIS », « Cyberpunk
Brothel »). 1, 2 and 5 (some nudity, violence, general mature content: Cyberpunk 2077, The Witcher 3) say nothing of the
kind. ``wide``: Steam's 460 × 215 header (``header``), for a wide tile — the search's 231 × 87 capsule stretched to 352 px
was blurred and cut (« REDmo »).
"""
import json
import re
import threading
import time
import urllib.parse
from concurrent.futures import ThreadPoolExecutor

from novahome.selfupdate import http_get

HOST = 'store.steampowered.com'
API = 'api.steampowered.com'
ASSETS = 'https://shared.akamai.steamstatic.com/store_item_assets/'
ASSETS_TIMEOUT = 2
MORE_TIMEOUT = 4   # the games to come and the week's chart: the page waits 8 s for its shelves
_FILE = re.compile(r'^(?:[0-9a-f]{40}/)?[A-Za-z0-9_.-]{1,80}\.(?:jpg|png)$')
LIMIT = 512 * 1024
# Steam's content descriptors for adults: « Adult Only Sexual Content » (3), « Frequent Nudity or Sexual Content » (4)
ADULT_DESCRIPTORS = (3, 4)
TIMEOUT = 8
EVERY = 6 * 3600
RETRY = 30 * 60
# a call that failed (offline, slow) is asked again sooner at first: 15 s, 60 s, 5 minutes, then every 30 minutes; the page's
# « Try again » (`force`) does not wait, yet never asks twice within FORCE_GAP
WAITS = (15, 60, 5 * 60, RETRY)
FORCE_GAP = 5


def wait_after(fails):
    """How long after its `fails`-th failure in a row a call is asked again."""
    return WAITS[min(max(1, fails), len(WAITS)) - 1]


RESULTS = 10
FEATURED = 12
NAME = 120
QUERY = 80
_CTRL = re.compile(r'[\x00-\x1f\x7f]+')


def _lang(lang):
    return 'french' if str(lang or '').lower().startswith('fr') else 'english'


def _name(v):
    return re.sub(r'\s+', ' ', _CTRL.sub(' ', str(v or ''))).strip()[:NAME]


def _image(v):
    """A capsule's address on Steam's own image hosts (*.steamstatic.com, steamcdn-a.akamaihd.net), HTTPS; '' otherwise."""
    v = str(v or '')
    if len(v) > 500:
        return ''
    try:
        p = urllib.parse.urlsplit(v)
    except ValueError:
        return ''
    host = (p.hostname or '').lower()
    ok = p.scheme == 'https' and not p.username and not p.password and (host.endswith('.steamstatic.com') or host == 'steamcdn-a.akamaihd.net')
    return v if ok else ''


def _app(raw):
    """One app of Steam's answer: {'id', 'name', 'image'}; None for anything that is not a game with an id."""
    if not isinstance(raw, dict):
        return None
    try:
        appid = int(raw.get('id'))
    except (TypeError, ValueError):
        return None
    kind = raw.get('type')
    if not (0 < appid < 0x80000000) or kind not in (None, 'app', 0):
        return None
    name = _name(raw.get('name'))
    if not name:
        return None
    return {'id': appid, 'name': name,
            'image': _image(raw.get('large_capsule_image') or raw.get('header_image') or raw.get('tiny_image'))}


# A game Steam put under the number of the one it replaced: the number keeps the first one's day (Counter-Strike 2, « 2012 » for the
# Global Offensive it took the place of). Its own day, from Steam's announcement.
REPLACED = {730: 1695772800}   # 27 September 2023


def _release(it):
    """What Steam says of an item's release, the day of the game it is now (REPLACED); {} when it says nothing."""
    rel = it.get('release') if isinstance(it, dict) and isinstance(it.get('release'), dict) else {}
    day = REPLACED.get(it.get('appid')) if rel else None
    return {**{k: v for k, v in rel.items() if k != 'original_release_date'}, 'steam_release_date': day} if day else rel


def _item_facts(it):
    """What a shelf needs of one item of Steam's answer: its pictures (`portrait`, `hero`, `wide`), whether it is free, for adults,
    an add-on or no game at all, its year (`year`), its players' share and count (`rv`)."""
    d, appid = {}, it.get('appid')
    # free to play on Steam (its own `is_free`): the page says « Gratuit », never « À acheter »
    if it.get('is_free') is True:
        d['free'] = True
    # the players' share and count, for the order of the new releases only (featured_both), never sent to the page
    rv = (it.get('reviews') or {}).get('summary_filtered') if isinstance(it.get('reviews'), dict) else None
    if isinstance(rv, dict) and isinstance(rv.get('percent_positive'), int) and isinstance(rv.get('review_count'), int):
        d['rv'] = [rv['percent_positive'], rv['review_count']]
    # Découvrir's genres it belongs to, among the tags its players gave it (BY_TAG): what puts games side by side, never said
    tags = [t for t in it.get('tagids') or [] if t in GENRE_TAGS] if isinstance(it.get('tagids'), list) else []
    if tags:
        d['tags'] = tags
    # the year Steam knows of it: its original release, else its day on Steam (a game to come has none yet)
    rel = _release(it)
    out = '' if rel.get('is_coming_soon') is True else _day(rel.get('original_release_date')) or _day(rel.get('steam_release_date'))
    if out:
        d['year'] = int(out[:4])
    if not isinstance(it.get('assets'), dict):
        return d
    a = it['assets']
    kind = it.get('type')
    descriptors = it.get('content_descriptorids')
    if isinstance(descriptors, list) and any(x in ADULT_DESCRIPTORS for x in descriptors if isinstance(x, int)):
        d['adult'] = True
    if kind == 4:
        d['dlc'] = True
    elif isinstance(kind, int) and kind != 0:
        d['other'] = True
    fmt = str(a.get('asset_url_format') or '')
    prefix = f'steam/apps/{appid}/'
    if not fmt.startswith(prefix) or fmt.count('${FILENAME}') != 1 or len(fmt) > 200:
        return d
    if not re.fullmatch(r'\$\{FILENAME\}(?:\?t=\d{1,12})?', fmt[len(prefix):]):
        return d
    # the wide picture: the 616 × 353 capsule (16 : 9, sharp in the store's large tiles), else the 460 × 215 header
    for key, names in (('portrait', ('library_capsule',)), ('hero', ('library_hero',)), ('wide', ('main_capsule', 'header'))):
        f = next((a[n] for n in names if isinstance(a.get(n), str) and _FILE.match(a[n])), None)
        if f:
            url = _image(ASSETS + fmt.replace('${FILENAME}', f))
            if url:
                d[key] = url
    return d


def assets(ids, lang, cc='', fetch=http_get, timeout=ASSETS_TIMEOUT):
    """The cover and the wide picture Steam gives for each app id: {id: {'portrait': url, 'hero': url}} (either may be
    missing). Only names of Steam's own form are kept (a hash folder and a picture's file), joined to Steam's image host."""
    ids = [i for i in dict.fromkeys(int(x) for x in ids if isinstance(x, int) and 0 < x < 0x80000000)][:3 * DETAILS]
    if not ids:
        return {}
    items = []
    # 24 ids per call (Steam's own bound for one page of its store)
    for n in range(0, len(ids), DETAILS):
        payload = {'ids': [{'appid': i} for i in ids[n:n + DETAILS]], 'context': {'language': _lang(lang), 'country_code': country(cc)},
                   'data_request': {'include_assets': True, 'include_release': True, 'include_reviews': True, 'include_tag_count': TAGS}}
        query = urllib.parse.urlencode({'input_json': json.dumps(payload, separators=(',', ':'))})
        data = json.loads(fetch(f'https://{API}/IStoreBrowseService/GetItems/v1/?{query}', (API,), LIMIT, timeout).decode('utf-8', 'replace'))
        part = ((data.get('response') or {}).get('store_items') if isinstance(data, dict) else None) or []
        items += part if isinstance(part, list) else []
    out = {}
    for it in items:
        if not isinstance(it, dict):
            continue
        appid = it.get('appid')
        if appid not in ids:
            continue
        facts = _item_facts(it)
        if facts:
            out.setdefault(appid, {}).update(facts)
    return out


def with_assets(apps, lang, cc='', fetch=http_get, timeout=ASSETS_TIMEOUT, strict=False):
    """The apps with Steam's own cover and wide picture added (`portrait`, `hero`); as they were when that call fails
    (`strict`: none at all then — a list whose kinds must be known, Steam's top sellers, where the Steam Deck sells)."""
    try:
        found = assets([a['id'] for a in apps], lang, cc, fetch, timeout)
    except Exception:  # noqa: BLE001 — offline, Steam's answer changed: the first capsule stays the only picture
        return [] if strict else apps
    # what is neither a game nor a DLC (hardware, a soundtrack…) is left out
    return [{**a, **found.get(a['id'], {})} for a in apps if not found.get(a['id'], {}).get('other')]


def clean_query(q):
    q = re.sub(r'\s+', ' ', _CTRL.sub(' ', str(q or ''))).strip()[:QUERY]
    return q if len(q) >= 2 else ''


def country(cc):
    """Two capital letters, else the United States (Steam's search needs one)."""
    cc = str(cc or '').strip().upper()
    return cc if re.fullmatch(r'[A-Z]{2}', cc) else 'US'


def search(q, lang, cc='', fetch=http_get, clock=time.monotonic):
    """Steam's search for `q` (two characters at least): its first 10 games, with Steam's own pictures when they come in
    time (the page waits 4 s for a search: the pictures are asked only when the search took less than 2 s)."""
    start = clock()
    q = clean_query(q)
    if not q:
        return []
    query = urllib.parse.urlencode({'term': q, 'l': _lang(lang), 'cc': country(cc)})
    data = json.loads(fetch(f'https://{HOST}/api/storesearch/?{query}', (HOST,), LIMIT, TIMEOUT).decode('utf-8', 'replace'))
    items = data.get('items') if isinstance(data, dict) else None
    out = []
    for raw in items if isinstance(items, list) else []:
        app = _app(raw)
        if app and all(a['id'] != app['id'] for a in out):
            out.append(app)
        if len(out) >= RESULTS:
            break
    left = 3.5 - (clock() - start)
    if not out:
        return out
    if left >= 1:
        try:
            found = assets([a['id'] for a in out], lang, cc, fetch, min(ASSETS_TIMEOUT, left))
        except Exception:  # noqa: BLE001 — offline, slow, Steam's answer changed: the kinds stay unknown (games)
            return out
        # Steam's kind only, never a name (what it did not answer for stays among the games)
        return [{**a, **found.get(a['id'], {})} for a in out if not found.get(a['id'], {}).get('other')]
    return out


def _block(data, name, most=12):
    block = data.get(name) if isinstance(data, dict) else None
    items = block.get('items') if isinstance(block, dict) else None
    out = []
    for raw in items if isinstance(items, list) else []:
        app = _app(raw)
        if app and all(a['id'] != app['id'] for a in out):
            out.append(app)
        if len(out) >= most:
            break
    return out


def by_reviews(apps, least=20):
    """The new releases by their players' share of good reviews (20 reviews at least), the others after them in Steam's
    order: done here, once, so nothing is reordered under the focus."""
    rated = [a for a in apps if (a.get('rv') or [0, 0])[1] >= least]
    rated.sort(key=lambda a: -a['rv'][0])
    return rated + [a for a in apps if a not in rated]


class Partial(Exception):
    """Steam answered the featured categories but not the items' kinds and pictures: the new releases as they came
    (`new`), the top sellers and the sales unknown. Not an answer to keep as one."""

    def __init__(self, new):
        super().__init__('the kinds of the featured items did not come')
        self.new = new


def featured_both(lang, fetch=http_get, cc=''):
    """Steam's new releases (12, the best reviewed first), top sellers (30: 12 at least are left once filtered) and
    games on sale (12, Steam's « specials ») of the moment, in the store of the console's country, with Steam's pictures
    and kinds asked once (24 ids per call)."""
    query = urllib.parse.urlencode({'l': _lang(lang), 'cc': country(cc)})
    data = json.loads(fetch(f'https://{HOST}/api/featuredcategories?{query}', (HOST,), LIMIT, TIMEOUT).decode('utf-8', 'replace'))
    new, top, deals = _block(data, 'new_releases'), _block(data, 'top_sellers', 30), _block(data, 'specials')
    every = []
    for a in new + top + deals:
        if all(a['id'] != b['id'] for b in every):
            every.append(a)
    if not every:
        return [], [], []
    # hardware and packages left out by with_assets. That call failing: Partial (the top sellers and the sales unknown:
    # the Steam Deck sells; the new releases without pictures nor their marks, add-on or adult)
    known = {a['id']: a for a in with_assets(every, lang, cc, fetch, 2 * ASSETS_TIMEOUT, strict=True)}
    if not known:
        raise Partial(new)
    bare = lambda a: {k: v for k, v in a.items() if k != 'rv'}  # noqa: E731
    pick = lambda lst, games: [bare(known[a['id']]) for a in lst if a['id'] in known and not (games and known[a['id']].get('dlc'))]  # noqa: E731
    return [bare(a) for a in by_reviews([known[a['id']] for a in new if a['id'] in known])], pick(top, True), pick(deals, True)


# Découvrir's genres and the two ways to play it names, by Steam's own tags. Each number was read in Steam's public list of tags
# and tried in a real call (29/12/2026): 7368 « Local Multiplayer », 3843 « Online Co-Op » (1685, « Co-op », holds both kinds).
# The frontend's names and order: src/genres.ts.
BY_TAG = {'action': 19, 'adventure': 21, 'rpg': 122, 'strategy': 9, 'racing': 699, 'sports': 701, 'platformer': 1625, 'shooter': 1774,
          'fighting': 1743, 'puzzle': 1664, 'horror': 1667, 'simulation': 599, 'couch': 7368, 'coop': 3843}
GENRE_TAGS = frozenset(BY_TAG.values())
TAGS = 8   # how many of a game's tags are asked, the strongest first
LISTS = {**{k: {'tagids_must_match': [{'tagids': [str(t)]}]} for k, t in BY_TAG.items()}, 'free': {'price_filters': {'only_free_items': True}}}
# five pages of Découvrir's grid; what is no game leaves a few places of the answer empty
BROWSE = 70
DEALS = 48
SALE = 20   # a promotion worth a shelf, in percent
SOON = 16
# the week's chart: its free games have their own shelf (« Gratuits »), the others make the chart of what is sold — the same
# call, its page twice as long, so that a dozen games are left to each
WEEKLY = 24


def _listed(it):
    """One game of a list Steam answers whole (its name, its pictures): {'id', 'name', 'image', …}; None for what is no game."""
    if not isinstance(it, dict) or it.get('success') not in (1, None) or it.get('type') != 0 or it.get('visible') is False:
        return None
    app = _app({'id': it.get('appid'), 'name': it.get('name')})
    if not app:
        return None
    facts = _item_facts(it)
    facts.pop('rv', None)
    return {**app, **facts}


def _ask(path, payload, fetch, timeout):
    query = urllib.parse.urlencode({'input_json': json.dumps(payload, separators=(',', ':'))})
    data = json.loads(fetch(f'https://{API}/{path}/v1/?{query}', (API,), LIMIT, timeout).decode('utf-8', 'replace'))
    out = data.get('response') if isinstance(data, dict) else None
    if not isinstance(out, dict):
        raise ValueError('unexpected answer')
    return out


def _day(v):
    return time.strftime('%Y-%m-%d', time.gmtime(v)) if isinstance(v, int) and 0 < v < 4102444800 else ''


def soon_day(rel):
    """The day of a game to come, only when its page says one (a month, a quarter or « soon » is no day: Steam then keeps the last
    day of it)."""
    return _day(rel.get('steam_release_date')) if rel.get('coming_soon_display') in (None, 'date_full') else ''


def soon_now(lang, cc='', fetch=http_get, timeout=TIMEOUT):
    """The games to come that Steam puts first (SOON at most, in its order): a public call of its store, without an account nor a
    key. Raises when it fails."""
    where = {'language': _lang(lang), 'country_code': country(cc)}
    got = _ask('IStoreQueryService/Query', {'query': {'start': 0, 'count': 2 * DETAILS, 'sort': 10, 'filters': {'coming_soon_only': True, 'type_filters': {'include_games': True}}},
                                            'context': where, 'data_request': {'include_basic_info': False, 'include_assets': True, 'include_release': True}}, fetch, timeout)
    out = []
    for it in got.get('store_items') or []:
        app = _listed(it)
        rel = it.get('release') if app and isinstance(it.get('release'), dict) else {}
        if app and rel.get('is_coming_soon') is True and all(a['id'] != app['id'] for a in out):
            day = soon_day(rel)
            out.append({**app, **({'day': day} if day else {})})
        if len(out) >= SOON:
            break
    return out


def query_now(filters, most, lang, cc='', fetch=http_get, timeout=TIMEOUT):
    """The games out that Steam puts first (`most` at most, in its order) under `filters`: a public call of its store, without an
    account nor a key. Raises when it fails."""
    where = {'language': _lang(lang), 'country_code': country(cc)}
    got = _ask('IStoreQueryService/Query', {'query': {'start': 0, 'count': most + 10, 'sort': 10, 'filters': {'released_only': True, 'type_filters': {'include_games': True}, **filters}},
                                            'context': where, 'data_request': {'include_basic_info': False, 'include_assets': True, 'include_release': True, 'include_tag_count': TAGS}}, fetch, timeout)
    out, seen = [], set()
    for it in got.get('store_items') or []:
        app = _listed(it)
        if app and app['id'] not in seen:
            seen.add(app['id'])
            out.append(app)
        if len(out) >= most:
            break
    return out


def deals_now(lang, cc='', fetch=http_get, timeout=TIMEOUT):
    """The games on sale that Steam puts first (DEALS at most, SALE % off at least)."""
    return query_now({'price_filters': {'min_discount_percent': SALE, 'exclude_free_items': True}}, DEALS, lang, cc, fetch, timeout)


class Browse:
    """The lists of LISTS, each kept `EVERY` seconds per language and country in memory and on disk (public lists: nothing of the
    player's); a call that fails leaves the last answer, asked again like the shelves (WAITS), at once with `force`."""

    def __init__(self, fetch=http_get, clock=time.time, cache=None):
        self.fetch, self.clock, self.cache = fetch, clock, cache
        self.lock = threading.Lock()
        self.kept = {}

    def ask(self, ident, lang, cc='', force=False):
        """(the games of a list, whether Steam answered); nothing at all for a list nobody knows."""
        if ident not in LISTS:
            return [], True
        key, now = f'{_lang(lang)}:{country(cc)}:{ident}', self.clock()
        with self.lock:
            k = self.kept.get(key)
            if not k and self.cache:
                k = self.cache.get('genres', key)
                if k and isinstance(k.get('items'), list):
                    k = self.kept[key] = {'at': k['at'], 'tried': k['at'], 'fails': 0, 'items': k['items']}
                else:
                    k = None
            if k:
                since = now - k['tried']
                if since < FORCE_GAP or (now - k['at'] < EVERY if not k['fails'] else not force and since < wait_after(k['fails'])):
                    return k['items'], not k['fails']
        try:
            items = query_now(LISTS[ident], BROWSE, lang, cc, self.fetch)
            if not items:
                raise ValueError('an empty list')
            new = {'at': now, 'tried': now, 'fails': 0, 'items': items}
        except Exception:  # noqa: BLE001 — offline, Steam's answer changed: the last list (or none), said calmly
            new = {'at': (k or {}).get('at', 0), 'tried': now, 'fails': (k or {}).get('fails', 0) + 1, 'items': (k or {}).get('items', [])}
        with self.lock:
            self.kept[key] = new
            while len(self.kept) > 4 * len(LISTS):
                self.kept.pop(next(iter(self.kept)))
        if not new['fails'] and self.cache:
            self.cache.put('genres', key, {'at': now, 'items': new['items']})
            self.cache.save()
        return new['items'], not new['fails']


def weekly_now(lang, cc='', fetch=http_get, timeout=TIMEOUT):
    """Steam's chart of the week in the console's country, by its own rank (`rank`; hardware left out, its place never given to
    another): WEEKLY games at most, a public call without an account nor a key. Raises when it fails."""
    where = {'language': _lang(lang), 'country_code': country(cc)}
    got = _ask('IStoreTopSellersService/GetWeeklyTopSellers', {'country_code': country(cc), 'context': where, 'page_start': 0, 'page_count': 2 * WEEKLY,
                                                               'data_request': {'include_basic_info': False, 'include_assets': True, 'include_release': True, 'include_tag_count': TAGS}}, fetch, timeout)
    out = []
    for x in got.get('ranks') or []:
        rank = x.get('rank') if isinstance(x, dict) else None
        app = _listed(x.get('item')) if isinstance(rank, int) and not isinstance(rank, bool) and rank > 0 else None
        if app and all(a['id'] != app['id'] and a['rank'] != rank for a in out):
            out.append({**app, 'rank': rank})
    out.sort(key=lambda a: a['rank'])
    return out[:WEEKLY]


DETAILS = 24
ABOUT = 320
WHO = 60
# Steam's own price says its currency (« 38,99€ », « $59.99 », « CDN$ 79.99 »): the longest sign first; a sign shared by
# several currencies ($, ¥, kr) is told apart by the country, else the price is left out
_SIGNS = (('CDN$', 'CAD'), ('A$', 'AUD'), ('NZ$', 'NZD'), ('HK$', 'HKD'), ('Mex$', 'MXN'), ('R$', 'BRL'), ('S$', 'SGD'),
          ('NT$', 'TWD'), ('CHF', 'CHF'), ('zł', 'PLN'), ('€', 'EUR'), ('£', 'GBP'), ('₩', 'KRW'), ('₹', 'INR'), ('₺', 'TRY'),
          ('₴', 'UAH'), ('₸', 'KZT'), ('руб', 'RUB'), ('pуб', 'RUB'))
_BY_COUNTRY = {'US': 'USD', 'JP': 'JPY', 'CN': 'CNY', 'NO': 'NOK', 'SE': 'SEK', 'DK': 'DKK'}


def _currency(formatted, cc):
    f = str(formatted or '')
    for sign, iso in _SIGNS:
        if sign in f:
            return iso
    if ('$' in f or '¥' in f or 'kr' in f) and country(cc) in _BY_COUNTRY:
        return _BY_COUNTRY[country(cc)]
    return ''


def _cents(v):
    try:
        n = int(str(v))
    except (TypeError, ValueError):
        return None
    return n if 0 <= n < 10 ** 9 else None


def _plain(v, most, lines=False):
    """A text of Steam's, plain: its tags, its lines, its spaces folded; '' when it says nothing. `lines`: a text of
    sentences (a description), where a line that ends on a letter or a figure before a capital ended its sentence (« au tour
    par tour. Percez », never « au tour par tour Percez »); one going on in small letters is the same sentence."""
    t = str(v or '')
    if lines:
        t = re.sub(r'<br\s*/?>', '\n', t, flags=re.I)
        t = re.sub(r'<[^>]{0,200}>', ' ', t)
        t = re.sub(r'(?<=[^\W_])[ \t]*(?:\r?\n[ \t]*)+(?=["«“(]?[A-ZÀ-ÖØ-Þ0-9])', '. ', t)   # a line cut mid-sentence goes on
    t = re.sub(r'<[^>]{0,200}>', ' ', t)
    t = re.sub(r'\s+', ' ', _CTRL.sub(' ', t)).strip()
    if len(t) > most:
        cut = t[:most].rsplit(' ', 1)[0].rstrip(' ,;:')
        t = cut + '…'
    return t


def detail_of(it, cc):
    """One item of GetItems as Découvrir's Details (storeDetails.ts); None for what is not an app Steam answered for."""
    if not isinstance(it, dict) or it.get('success') not in (1, None) or not isinstance(it.get('appid'), int):
        return None
    d = {}
    # the name Steam gives it now: an old game sold again names its year there (« Resident Evil 2 (1998) »)
    name = _name(it.get('name'))
    if name:
        d['name'] = name
    info = it.get('basic_info') if isinstance(it.get('basic_info'), dict) else {}
    about = _plain(info.get('short_description'), ABOUT, lines=True)
    if about:
        d['about'] = about
    for key, name in (('publisher', 'publishers'), ('developer', 'developers')):
        who = info.get(name)
        # every company Steam names (three at most), in its order; the first as `publisher` / `developer` too
        names = []
        for x in who if isinstance(who, list) else []:
            n = _plain(x.get('name'), WHO) if isinstance(x, dict) else ''
            if n and n not in names:
                names.append(n)
        if names:
            d[key] = names[0]
            d[name] = names[:3]
    rel = _release(it)
    first, on_steam = _day(rel.get('original_release_date')), _day(rel.get('steam_release_date'))
    day = first or on_steam
    if rel.get('is_coming_soon') is True:
        day = soon_day(rel)
        d['released'] = {'soon': True, **({'date': day} if day else {})}
    elif day:
        d['released'] = {'date': day, **({'original': True} if first else {})}
        # the game came out before it came to Steam (a month at least): both are said (« Sur Steam depuis le … »)
        if first and on_steam and rel.get('steam_release_date') - rel.get('original_release_date') > 30 * 86400:
            d['released']['steam'] = on_steam
    if it.get('is_free') is True:
        d['price'] = {'final': 0, 'currency': '', 'free': True}
    else:
        best = it.get('best_purchase_option') if isinstance(it.get('best_purchase_option'), dict) else None
        if best:
            final, initial = _cents(best.get('final_price_in_cents')), _cents(best.get('original_price_in_cents'))
            cur = _currency(best.get('formatted_final_price'), cc)
            if final is not None and cur:
                price = {'final': final, 'currency': cur}
                pct = best.get('discount_pct')
                if isinstance(pct, int) and 0 < pct < 100 and initial and initial > final:
                    price.update(initial=initial, pct=pct)
                    ends = [x.get('discount_end_date') for x in best.get('active_discounts') or [] if isinstance(x, dict)]
                    ends = [e for e in ends if isinstance(e, int) and e > 0]
                    if ends:
                        price['ends'] = min(ends)
                d['price'] = price
    rv = (it.get('reviews') or {}).get('summary_filtered') if isinstance(it.get('reviews'), dict) else None
    if isinstance(rv, dict) and isinstance(rv.get('percent_positive'), int) and isinstance(rv.get('review_count'), int):
        if 0 <= rv['percent_positive'] <= 100 and rv['review_count'] > 0:
            d['rating'] = {'kind': 'players', 'pct': rv['percent_positive'], 'count': rv['review_count']}
            # Steam's own label (its review score, 1 to 9): the store's rule says it before its thresholds' (shared/storeText.ts)
            if isinstance(rv.get('review_score'), int) and 1 <= rv['review_score'] <= 9:
                d['rating']['score'] = rv['review_score']
    pl = it.get('platforms') if isinstance(it.get('platforms'), dict) else {}
    if pl.get('steamos_linux') is True:
        d['runs'] = {'linux': True}
    elif pl.get('windows') is True:
        d['runs'] = {'proton': True}
    deck = pl.get('steam_deck_compat_category')
    if deck in (1, 2, 3):
        d['deck'] = deck
    # no genres here: a game's genres are its store's (facts_now), never its players' tags
    descriptors = it.get('content_descriptorids')
    if isinstance(descriptors, list) and any(x in ADULT_DESCRIPTORS for x in descriptors if isinstance(x, int)):
        d['adult'] = True
    cats = it.get('categories') if isinstance(it.get('categories'), dict) else {}
    players = [c for c in cats.get('supported_player_categoryids') or [] if isinstance(c, int)]
    modes = []
    for c in players:
        for m in MODE_CATEGORIES.get(c, ()):
            if m not in modes:
                modes.append(m)
    if modes:
        d['modes'] = modes[:7]
    pad = [c for c in cats.get('controller_categoryids') or [] if isinstance(c, int)]
    if 28 in pad:
        d['pad'] = 'full'
    elif 18 in pad:
        d['pad'] = 'partial'
    rating = it.get('game_rating') if isinstance(it.get('game_rating'), dict) else {}
    board = re.search(r'/game_ratings/(PEGI|ESRB|USK|CERO)/', str(rating.get('image_url') or ''), re.I)
    value = _plain(rating.get('rating'), 8)
    if board and value and not rating.get('banned'):
        d['age'] = {'board': board.group(1).lower(), 'value': value.upper() if board.group(1).lower() != 'esrb' else value.upper()}
    shots = []
    sc = it.get('screenshots') if isinstance(it.get('screenshots'), dict) else {}
    for x in sorted((x for x in sc.get('all_ages_screenshots') or [] if isinstance(x, dict)), key=lambda x: x.get('ordinal') if isinstance(x.get('ordinal'), int) else 99):
        f = str(x.get('filename') or '')
        # a capture sent since 2026 has a folder of its own (« 5176…/ss_5176….jpg »)
        m = re.fullmatch(r'steam/apps/(\d{1,10})/((?:[0-9a-f]{40}/)?ss_[0-9a-f]{40})\.jpg(\?t=\d{1,12})?', f)
        if m and int(m.group(1)) == it.get('appid'):
            url = _image(f"{ASSETS}steam/apps/{m.group(1)}/{m.group(2)}.600x338.jpg{m.group(3) or ''}")
            if url:
                shots.append(url)
        if len(shots) >= 4:
            break
    if shots:
        d['shots'] = shots
    # its cover when it sits in a hashed folder: another source then knows only the old fixed address, which answers 404
    cover = _item_facts(it).get('portrait') or ''
    if re.search(r'/[0-9a-f]{40}/', cover):
        d['cover'] = cover
    a = it.get('assets') if isinstance(it.get('assets'), dict) else {}
    fmt = str(a.get('asset_url_format') or '')
    logo = a.get('library_logo')
    plain_fmt = fmt.startswith(f"steam/apps/{it.get('appid')}/") and fmt.count('${FILENAME}') == 1 and len(fmt) <= 200
    if isinstance(logo, str) and _FILE.match(logo) and plain_fmt:
        url = _image(ASSETS + fmt.replace('${FILENAME}', logo))
        if url:
            d['logo'] = url
    elif plain_fmt and re.fullmatch(r"steam/apps/\d{1,10}/\$\{FILENAME\}(\?t=\d{1,12})?", fmt):
        # Steam's answer no longer names the library's logo (24/12/2026: none for Elden Ring, Black Ops II, Undertale): its
        # store's own « logo.png » in the same folder as the pictures it names (a game whose pictures sit in a hashed folder
        # gets none: never a path made up there); a logo that does not load leaves the title (discoverStage)
        url = _image(ASSETS + fmt.replace('${FILENAME}', 'logo.png'))
        if url:
            d['logo'] = url
    return d


# Steam's player categories → the contract's modes (nova.stores revision 4): 2 single-player, 1 multi-player, 9 co-op,
# 24 shared/split screen, 36 online PvP, 37 shared/split screen PvP, 38 online co-op, 39 shared/split screen co-op,
# 47 LAN PvP, 48 LAN co-op, 49 PvP
MODE_CATEGORIES = {2: ('solo',), 1: ('online',), 9: ('coop',), 24: ('split', 'local'), 36: ('online', 'pvp'), 37: ('split', 'local', 'pvp'),
                   38: ('online', 'coop'), 39: ('split', 'local', 'coop'), 47: ('lan', 'pvp'), 48: ('lan', 'coop'), 49: ('pvp',)}


_EN_WORDS = frozenset('the and of with your you a an on in to is for from its this that their are be as by'.split())
_FR_WORDS = frozenset('le la les des et de du un une vous votre vos dans pour sur est au aux en qui que avec'.split())


def english(text):
    """Whether a text Steam gave as French is its English one (Steam answers its English text when a game has no French
    one): more English small words than French ones, at least three. Told apart (``about_en``), so that the page shows it only as
    the English text it is."""
    words = re.findall(r"[a-zà-ÿ']+", str(text or '').lower())
    en = sum(w in _EN_WORDS for w in words)
    fr = sum(w in _FR_WORDS for w in words) + sum(1 for w in words if re.search('[àâçéèêëîïôûùüÿœ]', w))
    return en >= 3 and en > 2 * fr


def details_now(ids, lang, cc='', fetch=http_get, timeout=TIMEOUT):
    """GetItems for 24 ids at most: {id: Details} for each one Steam answered for (raises when the call fails)."""
    ids = [i for i in dict.fromkeys(int(x) for x in ids if isinstance(x, int) and 0 < x < 0x80000000)][:DETAILS]
    if not ids:
        return {}
    payload = {'ids': [{'appid': i} for i in ids], 'context': {'language': _lang(lang), 'country_code': country(cc)},
               'data_request': {'include_basic_info': True, 'include_release': True, 'include_platforms': True,
                                'include_all_purchase_options': True, 'include_reviews': True, 'include_tag_count': 12,
                                'include_screenshots': True, 'include_ratings': True, 'include_assets': True}}
    query = urllib.parse.urlencode({'input_json': json.dumps(payload, separators=(',', ':'))})
    data = json.loads(fetch(f'https://{API}/IStoreBrowseService/GetItems/v1/?{query}', (API,), LIMIT, timeout).decode('utf-8', 'replace'))
    items = ((data.get('response') or {}).get('store_items') if isinstance(data, dict) else None) or []
    out = {}
    for it in items if isinstance(items, list) else []:
        d = detail_of(it, cc)
        if d is not None and _lang(lang) == 'french' and english(d.get('about')):
            d['about_en'] = d.pop('about')   # Steam has no French text of this game
        if d is not None and it.get('appid') in ids:
            out[it['appid']] = {'id': str(it['appid']), 'lang': 'fr' if _lang(lang) == 'french' else 'en', **d}
    return out


# the form of what is kept on disk: a game's facts kept by an older version (its genres from the players' tags, no logo, one
# company, not the name Steam gives it, no word of an English text left out) are never read again, asked anew
FORM = 'd5'
# what the shelves kept on disk are made of (2: `wide` is the 616 × 353 capsule; 3: the whole list of the games on sale, the games' `tags`): older ones are shown, and asked again at once
SHELVES_FORM = 3


class Details:
    """What Steam says of games, kept 6 h per (language, country, id) in memory; on disk (`cache`, storecache.py) only for
    the games the public shelves show (`public()`: Steam's new releases, top sellers and deals) — never a game searched for,
    never a game owned; an id Steam does not know is asked again 30 minutes later at the soonest, a call that failed sooner
    (WAITS), at once with `force`."""

    def __init__(self, cache=None, fetch=http_get, clock=time.time, public=lambda: frozenset()):
        self.cache, self.fetch, self.clock, self.public = cache, fetch, clock, public
        self.lock = threading.Lock()
        self.kept, self.failed = {}, {}   # failed: key -> (when, how many times in a row, how long to wait)

    def get(self, ids, lang, cc='', force=False):
        return self.ask(ids, lang, cc, force)[0]

    def ask(self, ids, lang, cc='', force=False):
        """(facts by id, whether every call answered): an id missing after a call that failed is no id Steam does not know."""
        lang, cc, now = _lang(lang), country(cc), self.clock()
        ids = [i for i in dict.fromkeys(int(x) for x in ids if isinstance(x, (int, str)) and str(x).isdigit()) if 0 < i < 0x80000000][:4 * DETAILS]
        out, ask, ok = {}, [], True
        with self.lock:
            for i in ids:
                key = f'{FORM}:{lang}:{cc}:{i}'
                k = self.kept.get(key) or (self.cache.get('details', key) if self.cache and i in self.public() else None)
                if k and now - k.get('at', 0) < EVERY and isinstance(k.get('d'), dict):
                    self.kept[key] = k
                    out[str(i)] = k['d']
                    continue
                at, fails, wait = self.failed.get(key, (-RETRY, 0, 0))
                if now - at >= (min(wait, FORCE_GAP) if force else wait):
                    ask.append(i)
                elif fails:
                    ok = False   # its last call failed, not asked again yet
        for n in range(0, len(ask), DETAILS):
            part = ask[n:n + DETAILS]
            try:
                got = details_now(part, lang, cc, self.fetch)
            except Exception:  # noqa: BLE001 — offline, slow, Steam's answer changed: asked again soon (WAITS)
                got, ok = None, False
            with self.lock:
                for i in part:
                    key = f'{FORM}:{lang}:{cc}:{i}'
                    if got and i in got:
                        self.failed.pop(key, None)
                        self.kept[key] = {'at': now, 'd': got[i]}
                        if self.cache and i in self.public():
                            self.cache.put('details', key, self.kept[key])
                        out[str(i)] = got[i]
                    elif got is None:
                        fails = self.failed.get(key, (0, 0, 0))[1] + 1
                        self.failed[key] = (now, fails, wait_after(fails))
                    else:
                        self.failed[key] = (now, 0, RETRY)
                while len(self.failed) > 2000:
                    self.failed.pop(next(iter(self.failed)))
                if len(self.kept) > 2000:
                    for old in sorted(self.kept, key=lambda k: self.kept[k]['at'])[:500]:
                        self.kept.pop(old, None)
        if self.cache:
            pub = self.public()
            # an older version kept the facts of every game asked: only the public shelves' stay on disk
            self.cache.retain('details', lambda key: key.startswith(f'{FORM}:') and key.rsplit(':', 1)[-1].isdigit() and int(key.rsplit(':', 1)[-1]) in pub)
            self.cache.save()
        return out, ok


# ---- Steam's own genres and the press (0.41.0): asked when a game's tile is engaged or its sheet opens ---------------------

FACTS_ASK = 4
GENRES = 3


def store_genres(data):
    """Steam's genres of a game, as its store names them in the language asked (« Action », « RPG », « Aventure »,
    « Occasionnel »), the first three in Steam's order: the genres every door of the console's store says (the common rule
    of facts, GameDeck's Catalogue the same). [] when Steam gives none."""
    out = []
    for g in data.get('genres') or [] if isinstance(data, dict) else []:
        n = _plain(g.get('description'), 40) if isinstance(g, dict) else ''
        if n and n not in out:
            out.append(n)
    return out[:GENRES]


def store_press(data):
    """Metacritic's score as Steam's store gives it (« metacritic »: 1 to 100), else None."""
    m = data.get('metacritic') if isinstance(data, dict) else None
    score = m.get('score') if isinstance(m, dict) else None
    return score if isinstance(score, int) and not isinstance(score, bool) and 0 < score <= 100 else None


def facts_now(appid, lang, cc='', fetch=http_get, timeout=TIMEOUT):
    """{'genres': [...], 'press': score} of one game from Steam's store page (``appdetails``, its genres and Metacritic only);
    {} when Steam says nothing of them; raises when the call fails."""
    appid = int(appid)
    if not 0 < appid < 0x80000000:
        return {}
    q = urllib.parse.urlencode({'appids': appid, 'filters': 'genres,metacritic', 'l': _lang(lang), 'cc': country(cc)})
    raw = json.loads(fetch(f'https://{HOST}/api/appdetails?{q}', (HOST,), LIMIT, timeout).decode('utf-8', 'replace'))
    data = (((raw or {}).get(str(appid)) or {}).get('data') or {}) if isinstance(raw, dict) else {}
    out = {}
    g, p = store_genres(data), store_press(data)
    if g:
        out['genres'] = g
    if p is not None:
        out['press'] = p
    return out


class Facts:
    """Steam's genres and the press of games, kept 6 h per (language, id) in memory only; FACTS_ASK games at most asked per
    call (the tile engaged, a sheet opened: never a shelf of them at once), together, so that the game the player stopped on
    never waits behind the others; an id that got no answer is asked again a little later (WAITS), at once with `force`.
    ``put`` keeps what a sheet's own call read already."""

    def __init__(self, fetch=http_get, clock=time.time, most=600):
        self.fetch, self.clock, self.most = fetch, clock, most
        self.lock = threading.Lock()
        self.kept, self.failed = {}, {}

    def put(self, appid, lang, facts):
        with self.lock:
            self.kept[f'{_lang(lang)}:{int(appid)}'] = {'at': self.clock(), 'd': dict(facts)}

    def get(self, ids, lang, cc='', force=False):
        return self.ask(ids, lang, cc, force)[0]

    def ask(self, ids, lang, cc='', force=False):
        """(facts by id, whether every call answered)."""
        lang, now, ok = _lang(lang), self.clock(), True
        ids = [i for i in dict.fromkeys(int(x) for x in ids if isinstance(x, (int, str)) and str(x).isdigit()) if 0 < i < 0x80000000][:4 * FACTS_ASK]
        out, ask = {}, []
        with self.lock:
            for i in ids:
                k = self.kept.get(f'{lang}:{i}')
                if k and now - k['at'] < EVERY:
                    out[str(i)] = k['d']
                    continue
                at, fails, wait = self.failed.get(f'{lang}:{i}', (-RETRY, 0, 0))
                if now - at < (min(wait, FORCE_GAP) if force else wait):
                    ok = False
                elif len(ask) < FACTS_ASK:
                    ask.append(i)
        def one(i):
            try:
                return i, facts_now(i, lang, cc, self.fetch), None
            except Exception as err:  # noqa: BLE001 — offline, slow: asked again soon (WAITS)
                return i, None, err
        if len(ask) > 1:
            with ThreadPoolExecutor(len(ask)) as pool:
                answers = list(pool.map(one, ask))
        else:
            answers = [one(i) for i in ask]
        for i, d, err in answers:
            if err is not None:
                ok = False
                with self.lock:
                    fails = self.failed.get(f'{lang}:{i}', (0, 0, 0))[1] + 1
                    self.failed[f'{lang}:{i}'] = (now, fails, wait_after(fails))
                    while len(self.failed) > self.most:
                        self.failed.pop(next(iter(self.failed)))
                continue
            with self.lock:
                self.failed.pop(f'{lang}:{i}', None)
                self.kept[f'{lang}:{i}'] = {'at': now, 'd': d}
                out[str(i)] = d
                while len(self.kept) > self.most:
                    self.kept.pop(next(iter(self.kept)))
        return out, ok


def featured_now(lang, fetch=http_get):
    """Steam's new releases of the moment (12 at most, the best reviewed first); as they came when their kinds do not."""
    try:
        return featured_both(lang, fetch)[0]
    except Partial as err:
        return err.new


class Featured:
    """Steam's new releases, kept `EVERY` seconds per language in memory (a failure: the last ones, tried again
    15 s, 60 s, 5 minutes then 30 minutes later; `force`, the page's « Try again »: at once). The games to come, the
    week's chart and the games on sale (Steam's « specials » without them) come with them, each by its own call: one that fails leaves its last answer (or no shelf at all, said by nothing)
    and the whole is asked again half an hour later."""

    def __init__(self, fetch=http_get, clock=time.time, cache=None):
        self.fetch, self.clock, self.cache = fetch, clock, cache
        self.lock = threading.Lock()
        self.kept = {}

    def public(self):
        """The app ids the public shelves show (any language, any country): the only ones whose facts go on disk."""
        with self.lock:
            return frozenset(a['id'] for k in self.kept.values() for n in ('items', 'top', 'deals', 'soon', 'weekly') for a in k.get(n) or [] if isinstance(a, dict) and isinstance(a.get('id'), int))

    @staticmethod
    def _out(k):
        return {'items': k.get('items', []), 'top': k.get('top', []), 'deals': k.get('deals', []), 'soon': k.get('soon', []),
                'weekly': k.get('weekly', []), 'ok': k.get('ok', False)}

    def get(self, lang, cc='', force=False):
        key = f'{_lang(lang)}:{country(cc)}'
        now = self.clock()
        with self.lock:
            k = self.kept.get(key)
            if not k and self.cache:
                # the shelves kept on disk: the page opens warm after a restart
                k = self.cache.get('featured', key)
                if k:
                    # shelves kept by an older version: shown, and asked again at once
                    k = {**k, 'at': k.get('at', 0) if k.get('form') == SHELVES_FORM else 0, 'tried': k.get('at', 0), 'fails': 0}
                    self.kept[key] = k
            if k:
                since, fails = now - k.get('tried', 0), k.get('fails', 0)
                if since < FORCE_GAP or (not force and (now - k['at'] < EVERY if not fails else since < wait_after(fails))):
                    return self._out(k)
        try:
            (items, top, deals), ok = featured_both(_lang(lang), self.fetch, country(cc)), True
        except Exception as err:  # noqa: BLE001 — offline, Steam's answer changed: the last ones (or none), said calmly
            items, top, deals, ok = (k or {}).get('items', []), (k or {}).get('top', []), (k or {}).get('deals', []), False
            # half an answer (the kinds late): never kept as a whole one, asked again like a failure; the new releases
            # as they came only when nothing was shown before
            if isinstance(err, Partial) and not (items or top or deals):
                items = list(err.new)
        more, since = {'soon': (k or {}).get('soon', []), 'weekly': (k or {}).get('weekly', [])}, now
        if ok:
            more['deals'] = deals
            with ThreadPoolExecutor(3) as pool:
                asked = {name: pool.submit(ask, lang, cc, self.fetch, MORE_TIMEOUT) for name, ask in (('soon', soon_now), ('weekly', weekly_now), ('deals', deals_now))}
            for name, job in asked.items():
                try:
                    more[name] = job.result() or more[name]
                except Exception:  # noqa: BLE001 — Steam's answer late or changed: the last one, asked again in half an hour
                    since = now - EVERY + RETRY
            deals = more.pop('deals')
        with self.lock:
            self.kept[key] = {**more, 'at': since if ok else (k or {}).get('at', 0), 'tried': now, 'fails': 0 if ok else (k or {}).get('fails', 0) + 1, 'items': items, 'top': top, 'deals': deals, 'ok': ok}
            if ok and self.cache:
                self.cache.put('featured', key, {**more, 'form': SHELVES_FORM, 'at': since, 'items': items, 'top': top, 'deals': deals, 'ok': True})
        if ok and self.cache:
            self.cache.save(force=True)
        return self._out(self.kept[key])


# ---- the sheet's own facts (0.35.0): asked once when a game's sheet opens ---------------------------------------------------

SHEET_ABOUT = 1200
SHEET_DLC = 8
# Steam's languages (ELanguage): the player's own is said, French or English
_ELANG = {'french': 2, 'english': 0}


# Steam's long descriptions are BBCode: [h2] headings, [img src="{STEAM_APP_IMAGE}/…" webm=… fromclient=1][/img] videos,
# [list][*]…[/list] features, [url=…]…[/url] links. What the sheet keeps: the prose, by paragraph.
_DROP_BLOCK = re.compile(r'\[(img|video|list|olist|table|previewyoutube|carousel)\b[^\]]{0,2000}\].*?\[/\1\]', re.I | re.S)
_DROP_TAG = re.compile(r'\[/?(?:img|video|previewyoutube|carousel)\b[^\]]{0,2000}\]', re.I)
_HEADING = re.compile(r'\[(h[1-6])\b[^\]]{0,200}\](.*?)\[/\1\]', re.I | re.S)
_BREAK = re.compile(r'\[/?(?:p|hr|br|quote|code|h[1-6]|\*)\b[^\]]{0,200}\]|<\s*/?\s*(?:p|br|hr|h[1-6]|li|div)\b[^>]{0,200}>', re.I)
_TAG = re.compile(r'\[/?[a-z0-9*]{1,16}(?:[ =][^\]]{0,2000})?\]', re.I)
_STEAM_TOKEN = re.compile(r'\{STEAM_[A-Z_]+\}\S*')
_LINK = re.compile(r'\b(?:https?://|www\.)\S+', re.I)
_SENTENCE_END = re.compile(r'[.!?…]["»”)]?$')


_SECTION = '\ue000'   # where a section of Steam's page starts (a heading, a list): the intro ends there


def _paragraphs(v):
    """The prose of a text of Steam's, by paragraph, a section's start as _SECTION: no tag, no picture nor video, no list, no
    link, no {STEAM_…} token; a heading kept as its own paragraph only when it is a sentence (« Le flipper est de retour ! »),
    never glued to the next one; a line that is only a title (« Histoire », « Un système magique unique », « Combos : »)
    left out; a line cut in the middle of its sentence joined again."""
    t = str(v or '')
    for _ in range(3):   # nested blocks ([list] in a [list])
        t2 = _DROP_BLOCK.sub(lambda m: f'\n\n{_SECTION if m.group(1).lower() in ("list", "olist", "table") else ""}\n\n', t)
        if t2 == t:
            break
        t = t2
    t = _DROP_TAG.sub(' ', t)
    t = _HEADING.sub(lambda m: f'\n\n{_SECTION}\n\n' + (m.group(2) if _SENTENCE_END.search(_plain(_TAG.sub(' ', m.group(2)), 400)) else '') + '\n\n', t)
    t = _BREAK.sub('\n\n', t)
    t = _TAG.sub(' ', t)
    t = _STEAM_TOKEN.sub(' ', t)
    lines = []
    for line in re.split(r'\r?\n', t):
        x = re.sub(r'\s+', ' ', _CTRL.sub(' ', line)).strip()
        if x == _SECTION:
            lines.append(None)
        elif x and lines and lines[-1] and re.match(r'[a-zà-öø-ÿ]', x) and not _SENTENCE_END.search(lines[-1]):
            lines[-1] = lines[-1] + ' ' + x   # « … fights for you, / or transmute them … »: one sentence
        elif x:
            lines.append(x)
        elif lines and lines[-1] is not None and lines[-1] != '':
            lines.append('')   # a blank line: the paragraph ends
    out = []
    for x in lines:
        if x is None:
            out.append(None)
            continue
        if not x:
            continue
        # a sentence that gives an address (« Visitez https://… ») is no description of the game: left out whole
        p = ' '.join(z for z in re.split(r'(?<=[.!?…])\s+', _plain(x, 4000)) if not _LINK.search(z))
        p = re.sub(r'\s+([.,])(?=\s|$)', r'\1', _LINK.sub(' ', p)).strip()
        if len(re.findall(r'\w', p)) < 3:
            continue
        if p.endswith(':') or (not _SENTENCE_END.search(p) and len(p) < 90):
            continue   # a title of its own line
        out.append(p)
    return out


def _sentences(t, most):
    """`t` cut at the end of its last whole sentence within `most` characters; '' when no sentence ends there."""
    if len(t) <= most:
        return t
    cut = t[:most]
    ends = [m.end() for m in re.finditer(r'[.!?…](?=\s+[«“"(]?[A-ZÀ-ÖØ-Þ0-9])', cut)]
    return cut[:ends[-1]] if ends else ''


def _bbcode(v, most):
    """Steam's long description as plain text, by paragraph (one per line): its intro (what comes before its first section:
    a heading, a list) — whole paragraphs while they fit in `most` characters, then the whole sentences of the next one that
    fit; the next section only when the intro says too little. Never a tag, a link or a {STEAM_…} token."""
    out, used = [], 0
    for p in _paragraphs(v):
        if p is None:
            if used >= 200:
                break
            continue
        sep = 1 if out else 0
        if used + sep + len(p) <= most:
            out.append(p)
            used += sep + len(p)
            continue
        part = _sentences(p, most - used - sep)
        if part:
            out.append(part)
        break
    return '\n'.join(out)


def sheet_now(appid, lang, cc='', fetch=http_get, timeout=TIMEOUT):
    """The sheet's facts of one game: {'languages': {...}, 'about': text, 'dlc': [...]} — what Steam gave only."""
    appid = int(appid)
    if not 0 < appid < 0x80000000:
        return {}
    payload = {'ids': [{'appid': appid}], 'context': {'language': _lang(lang), 'country_code': country(cc)},
               'data_request': {'include_supported_languages': True, 'include_full_description': True}}
    query = urllib.parse.urlencode({'input_json': json.dumps(payload, separators=(',', ':'))})
    data = json.loads(fetch(f'https://{API}/IStoreBrowseService/GetItems/v1/?{query}', (API,), LIMIT, timeout).decode('utf-8', 'replace'))
    items = ((data.get('response') or {}).get('store_items') if isinstance(data, dict) else None) or []
    it = next((x for x in items if isinstance(x, dict) and x.get('appid') == appid), None)
    out = {}
    if not it:
        return out
    want = _ELANG[_lang(lang)]
    langs = [x for x in it.get('supported_languages') or [] if isinstance(x, dict)]
    if langs:
        mine = next((x for x in langs if x.get('elanguage') == want and x.get('supported') is True), None)
        out['languages'] = {'ui': True, 'subtitles': mine.get('subtitles') is True, 'audio': mine.get('full_audio') is True} if mine else {'none': True}
    about = _bbcode(it.get('full_description_bbcode'), SHEET_ABOUT)
    # a text that announces a platform, badly written, or with its slogan: the store's rule decides, in the frontend
    # (shared/storeText.ts, the same file in GameDeck)
    if about:
        out['about_en' if _lang(lang) == 'french' and english(about) else 'about'] = about
    # its add-ons: Steam's public page of the game lists them (its ids), their names and prices asked in the same batch call
    half = False
    try:
        raw = json.loads(fetch(f'https://{HOST}/api/appdetails?' + urllib.parse.urlencode({'appids': appid, 'filters': 'basic,genres,metacritic', 'l': _lang(lang), 'cc': country(cc)}),
                               (HOST,), LIMIT, timeout).decode('utf-8', 'replace'))
        page = (((raw or {}).get(str(appid)) or {}).get('data') or {}) if isinstance(raw, dict) else {}
        # the same call says the store's genres and the press: the facts every door says (Facts)
        g, p = store_genres(page), store_press(page)
        if g or p is not None:
            out['store'] = {**({'genres': g} if g else {}), **({'press': p} if p is not None else {})}
        dlc = page.get('dlc') if isinstance(page, dict) else None
        ids = [x for x in dlc or [] if isinstance(x, int) and 0 < x < 0x80000000][:SHEET_DLC]
    except Exception:  # noqa: BLE001 — no add-ons said: nothing worse, but asked again sooner (`partial`)
        ids, half = [], True
    if ids:
        try:
            payload = {'ids': [{'appid': i} for i in ids], 'context': {'language': _lang(lang), 'country_code': country(cc)},
                       'data_request': {'include_all_purchase_options': True}}
            q = urllib.parse.urlencode({'input_json': json.dumps(payload, separators=(',', ':'))})
            raw = json.loads(fetch(f'https://{API}/IStoreBrowseService/GetItems/v1/?{q}', (API,), LIMIT, timeout).decode('utf-8', 'replace'))
            found = ((raw.get('response') or {}).get('store_items') if isinstance(raw, dict) else None) or []
        except Exception:  # noqa: BLE001 — the add-ons' names and prices not said: none listed, asked again sooner
            found, half = [], True
        rows = []
        for i in ids:
            it2 = next((x for x in found if isinstance(x, dict) and x.get('appid') == i and x.get('success') in (1, None)), None)
            name = _name((it2 or {}).get('name'))
            if not name:
                continue
            d = detail_of(it2, cc) or {}
            rows.append({'id': i, 'name': name, **({'price': d['price']} if d.get('price') else {})})
        if rows:
            out['dlc'] = rows
    if half:
        # what Steam said, but not all of it (its page of the game or the add-ons' call failed): shown, never kept 6 h
        out['partial'] = True
    return out


class Sheets:
    """The sheet's facts, kept 6 h in memory only (60 games at most; never on disk: the games a player looks at are his own)."""

    def __init__(self, fetch=http_get, clock=time.time, most=60, facts=None):
        self.fetch, self.clock, self.most, self.facts = fetch, clock, most, facts
        self.lock = threading.Lock()
        self.kept = {}

    def get(self, appid, lang, cc='', force=False):
        return self.ask(appid, lang, cc, force)[0]

    def ask(self, appid, lang, cc='', force=False):
        """(the sheet's facts, whether Steam answered)."""
        key = f'{_lang(lang)}:{country(cc)}:{int(appid)}'
        now = self.clock()
        with self.lock:
            k = self.kept.get(key)
            whole = k and k['ok'] and not k['d'].get('partial')
            if k and now - k['at'] < (EVERY if whole else FORCE_GAP if force else wait_after(k['fails'])):
                return k['d'], k['ok']
        try:
            d, ok = sheet_now(appid, lang, cc, self.fetch), True
        except Exception:  # noqa: BLE001 — offline, slow: nothing said, asked again soon (WAITS)
            d, ok = {}, False
        if ok and self.facts is not None and 'store' in d:
            self.facts.put(appid, lang, d['store'])
        # a partial sheet (sheet_now) is shown, then asked again like a failure, never kept 6 h as a whole one
        with self.lock:
            self.kept.pop(key, None)
            self.kept[key] = {'at': now, 'ok': ok, 'd': d, 'fails': 0 if ok and not d.get('partial') else (k or {}).get('fails', 0) + 1}
            while len(self.kept) > self.most:
                self.kept.pop(next(iter(self.kept)))
        return d, ok
