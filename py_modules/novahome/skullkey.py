"""SkullKey's library as a source of « Découvrir » (a bridge, read only).

SkullKey (Necrosiak/SkullKey, BSD-3-Clause) keeps, for each Steam account, one small SQLite database per store
(``~/homebrew/data/SkullKey/accounts/<account>/{epic,gog,amazon}.db``). Only its ``Game`` and ``Images`` tables are read,
and only these columns: the title, SkullKey's short name of the game, its genres, its release date, whether an install
path is set, the shortcut Steam gave it, and the public addresses of its cover and wide picture. Opened read-only
(``mode=ro``), never written. Nothing else in that folder is ever opened: not the store's sign-in files (legendary's
``user.json``…), not SkullKey's settings, configs or cache tables. Nothing is installed, launched or asked of a store from
here: the merged store opens SkullKey's own page, where its questions are.
"""
import os
import re
import sqlite3
from pathlib import Path

STORES = ('epic', 'gog', 'amazon')
PER_STORE = 1000
TITLE = 120
SHORT = re.compile(r'^[A-Za-z0-9:_.-]{1,120}$')
ACCOUNT = re.compile(r'^\d{1,12}$')
_CTRL = re.compile(r'[\x00-\x1f\x7f]+')


class Busy(Exception):
    """A store's database is being written: asked again a little later."""


def root(home):
    return Path(home) / 'homebrew' / 'data' / 'SkullKey' / 'accounts'


def account_dir(home, account=''):
    """The folder of this Steam account (its 32-bit id), else the only one there is; None otherwise."""
    base = root(home)
    try:
        if not base.is_dir() or base.is_symlink():
            return None
        account = str(account or '').strip()
        if account and ACCOUNT.match(account):
            d = base / account
            return d if d.is_dir() and not d.is_symlink() else None
        found = [d for d in base.iterdir() if d.is_dir() and not d.is_symlink() and ACCOUNT.match(d.name)]
        return found[0] if len(found) == 1 else None
    except OSError:
        return None


def _https(v):
    v = str(v or '')
    return v if v.startswith('https://') and len(v) <= 500 and not _CTRL.search(v) else ''


def _year(v):
    m = re.match(r'^(\d{4})-', str(v or ''))
    y = int(m.group(1)) if m else 0
    return y if 1950 <= y <= 2100 else None


def _genres(v):
    out = []
    for g in str(v or '').split(','):
        g = g.strip()[:40]
        if g and g not in out:
            out.append(g)
    return out[:3]


def _steam(v):
    try:
        n = int(str(v or '').strip())
    except ValueError:
        return None
    n &= 0xFFFFFFFF
    return n if n > 0 else None


def read_store(path, store):
    """The games of one store's database: [{'id', 'store', 'title', 'installed', 'shortcut', 'year', 'genres', 'portrait', 'landscape'}]."""
    path = Path(path)
    if not path.is_file() or path.is_symlink():
        return []
    con = sqlite3.connect(f'file:{os.path.abspath(path)}?mode=ro', uri=True, timeout=1)
    try:
        rows = con.execute('SELECT id, Title, ShortName, Genre, ReleaseDate, InstallPath, SteamClientID FROM Game LIMIT ?', (PER_STORE,)).fetchall()
        pics = {}
        for gid, url, kind in con.execute("SELECT GameID, ImagePath, Type FROM Images WHERE Type IN ('vertical_cover', 'horizontal_artwork')"):
            u = _https(url)
            if u:
                pics.setdefault(gid, {}).setdefault(kind, u)
    finally:
        con.close()
    out = []
    for gid, title, short, genre, date, install, steam in rows:
        title = re.sub(r'\s+', ' ', _CTRL.sub(' ', str(title or ''))).strip()[:TITLE]
        short = str(short or '')
        if not title or not SHORT.match(short):
            continue
        p = pics.get(gid, {})
        out.append({'id': short, 'store': store, 'title': title, 'installed': bool(str(install or '').strip()),
                    'shortcut': _steam(steam), 'year': _year(date), 'genres': _genres(genre),
                    'portrait': p.get('vertical_cover', ''), 'landscape': p.get('horizontal_artwork', '')})
    return out


def library(home, account=''):
    """Every store's games of SkullKey for this account; [] when SkullKey is absent or has no library. A database SkullKey is
    writing raises (`Busy`): its games are not « none »; one that cannot be read at all is left out."""
    d = account_dir(home, account)
    if not d:
        return []
    out = []
    for store in STORES:
        try:
            out.extend(read_store(d / f'{store}.db', store))
        except sqlite3.OperationalError as e:
            if 'locked' in str(e) or 'busy' in str(e):
                raise Busy(store) from e
        except (sqlite3.Error, OSError):
            continue
    return out
