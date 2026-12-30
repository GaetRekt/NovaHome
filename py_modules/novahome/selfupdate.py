"""selfupdate — the plugin updating itself from its releases, on Gitea or GitHub.

This file is the same in each plugin that updates itself (py_modules/<plugin>/selfupdate.py): a change is made in one and
copied to the others. Standard library only and no import of the plugin's own package: main.py loads it first, so that a
release whose package is broken can still be rolled back. A release carries `<Name>-v<version>-decky.zip`, its
`.sha256`, and `manifest.json`.

Source      Gitea (server, owner, repository) or GitHub (owner, repository); by default the plugin's own repository on
            Gitea. Channel « stable » skips pre-releases (flagged so by the forge or named so: 1.2.0-rc.1).
            The settings folder is the user's: a backend run by root keeps the repository it installs from in a file of
            its own too (/var/lib/<plugin>/update-source.json), and believes only that one.
Check       at most every six hours from the backend (`run`), never during a game; « Vérifier maintenant » forces it.
Download    HTTPS only, to the source's own hosts (GitHub: its API, github.com and its asset hosts); a redirection
            elsewhere is refused before it is followed. Size capped, time-outs. The archive's SHA-256 must match the
            release's `.sha256` asset: refused when that asset is missing, unreadable or different, and when the release's
            manifest.json names another digest. The ZIP is then inspected: one root folder named after the plugin, no
            absolute path, no `..`, no link, no special or encrypted entry, bounded entries and size, plugin.json with
            the plugin's name and the release's version, the files the plugin needs.
Install     two ways, said by `install_method`:
            - « self » when the backend may write its own folder (ConsoleDeck runs as root): GameDeck's transaction —
              the live entries moved to `.cx-update/backup/<old>/`, the new ones moved in, one at a time, under a
              journal; any failure undoes what was done; a journal left by a crash or a power cut is undone at the next
              start (`recover_interrupted`). The new version is « pending » until its backend starts; if it cannot
              start, the previous one is put back (`boot_failed`) and that release is not installed by itself again.
              Decky then reloads the plugin (the interface asks it: loader/reload_plugin).
            - « decky » otherwise (Decky Loader owns ~/homebrew/plugins as root; MediaDeck and NovaHome run as the
              console's user, as DeckLink and ROMDeck): Decky Loader's own installer gets the archive's address and the
              SHA-256 read here, checks the archive against it, asks for confirmation and reloads the plugin. No backup
              of ours there: going back means installing the previous release the same way, which `boot` offers when
              the new version cannot start.
Modes       « manual » (nothing by itself), « notify » (checks, then tells once per version), « idle » (installs by itself
            at rest: no game, no transfer — GameDeck's or ROMDeck's aria2c, 7-Zip, qBittorrent…, no package manager,
            and the plugin's own rest when it has one; « decky » plugins only tell, Decky asking for confirmation).
Messages    every sentence for the player is a pair {'fr': …, 'en': …}: the interface shows the one of Steam's language.
"""
import asyncio
import hashlib
import json
import os
import posixpath
import re
import secrets
import shutil
import ssl
import stat
import threading
import time
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path

CHECK_INTERVAL = 6 * 3600          # a check from the backend at most every six hours
FIRST_WAKE = 180                   # the loop's first look, three minutes after the plugin starts
WAKE = 600                         # then every ten minutes (a look at the clock; the network only every six hours)
MAX_JSON = 4 * 1024 * 1024         # the releases list
MAX_SMALL = 64 * 1024              # a .sha256 or a manifest.json
MAX_ASSET = 96 * 1024 * 1024       # the Decky ZIP (MediaDeck's is 1.6 MB today)
MAX_UNPACKED = 384 * 1024 * 1024
MAX_ENTRIES = 5000
TIMEOUT_API = 20                   # seconds per network operation
TIMEOUT_ASSET = 30
DEADLINE_ASSET = 300               # the whole download
MAX_REDIRECTS = 5
LOG_KEEP = 20
MODES = ('manual', 'notify', 'idle')
CHANNELS = ('stable', 'prerelease')
PROVIDERS = ('gitea', 'github')
GITHUB_API = 'https://api.github.com'
GITHUB_HOSTS = frozenset({'api.github.com', 'github.com', 'objects.githubusercontent.com',
                          'release-assets.githubusercontent.com', 'codeload.github.com'})
CONFIG_NAME = 'selfupdate.json'
WORK_DIR = '.cx-update'
ROOT_STATE = Path('/var/lib')         # where a backend run by root keeps what only root may write
REQUIRED = ('main.py', 'plugin.json', 'dist/index.js')
# Decky's embedded Python may come without root certificates (seen with DeckLink): the system's bundle, never
# verification turned off.
SYSTEM_CA_BUNDLES = ('/etc/ssl/certs/ca-certificates.crt', '/etc/pki/tls/certs/ca-bundle.crt', '/etc/ssl/cert.pem',
                     '/etc/ca-certificates/extracted/tls-ca-bundle.pem')
# What a transfer or an installation runs: GameDeck's and ROMDeck's downloads and extractions, the system's packages.
# qBittorrent is not there: GameDeck keeps qbittorrent-nox running between downloads, so its presence says nothing, and a
# plugin reloading does not disturb it (counting it would put every installation off). The same
# list as ConsoleDeck's own rest check (activity.py).
TRANSFERS = frozenset({b'aria2c', b'7zz', b'7z', b'7za', b'unrar', b'unzip',
                       b'innoextract', b'pacman', b'flatpak', b'rpm-ostree', b'steamos-atomupd'})
_NAME = re.compile(r'^[A-Za-z0-9_.-]{1,100}$')
_VERSION = re.compile(r'^[vV]?(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})'
                      r'(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z.-]+)?$')
_HEX = re.compile(r'^[0-9a-fA-F]{64}$')


def msg(fr, en):
    return {'fr': str(fr), 'en': str(en)}


class UpdateError(RuntimeError):
    def __init__(self, fr, en):
        super().__init__(en)
        self.msg = msg(fr, en)


class UpdateDeferred(UpdateError):
    """A verified update that must not touch the plugin's files now (a game, a transfer)."""


# ---- versions -----------------------------------------------------------------------------------------------------------

def _ident(part):
    if part.isdigit():
        return (0, int(part), 0)
    m = re.fullmatch(r'([A-Za-z-]+)(\d+)', part)
    if m:                            # rc12 after rc9, alpha450 after alpha99 (letters, then the number)
        return (1, m.group(1).lower(), int(m.group(2)))
    return (1, part.lower(), -1)


def version_key(value):
    """A sortable key of a semantic version, or None when it is not one (an order is never guessed). A release sorts
    after its pre-releases (1.2.0 > 1.2.0-rc.3); pre-release identifiers compare as SemVer says (numbers below words,
    more identifiers above fewer), a word ending in digits by its word then its number (rc12 > rc9)."""
    raw = str(value or '').strip()
    m = _VERSION.match(raw) if len(raw) <= 64 else None
    if not m:
        return None
    pre = m.group(4)
    ids = tuple(_ident(p) for p in pre.split('.')) if pre else ()
    return (int(m.group(1)), int(m.group(2)), int(m.group(3)), 0 if pre else 1, ids)


def is_newer(candidate, current):
    a, b = version_key(candidate), version_key(current)
    return a is not None and b is not None and a > b


def is_prerelease(value):
    k = version_key(value)
    return k is not None and k[3] == 0


# ---- the source ---------------------------------------------------------------------------------------------------------

def clean_server(raw):
    """https://host[:port][/path], nothing else: no user, no query, no fragment."""
    text = str(raw or '').strip().rstrip('/')
    p = urllib.parse.urlsplit(text)
    if (p.scheme != 'https' or not p.hostname or p.username or p.password or p.query or p.fragment or len(text) > 200
            or not re.fullmatch(r'[A-Za-z0-9.-]+', p.hostname) or not re.fullmatch(r'(/[A-Za-z0-9._~-]+)*', p.path)):
        raise UpdateError('Adresse du serveur invalide : https://serveur attendu.', 'Invalid server address: https://server expected.')
    try:
        port = p.port
    except ValueError:
        raise UpdateError('Port du serveur invalide.', 'Invalid server port.')
    netloc = p.hostname.lower() + (f':{port}' if port and port != 443 else '')
    return f'https://{netloc}{p.path}'


def clean_source(src, fallback=None):
    src = src if isinstance(src, dict) else {}
    base = fallback or {}
    provider = str(src.get('provider') or base.get('provider') or 'gitea').strip().lower()
    if provider == 'gitea':
        provider = 'gitea'                         # the same API
    if provider not in PROVIDERS:
        raise UpdateError('Source inconnue : Gitea ou GitHub.', 'Unknown source: Gitea or GitHub.')
    owner = str(src.get('owner') or '').strip()
    repo = str(src.get('repo') or '').strip().removesuffix('.git')
    for part in (owner, repo):
        if not _NAME.match(part) or part in ('.', '..'):
            raise UpdateError('Compte et dépôt : lettres, chiffres, « . », « - » ou « _ ».',
                              'Owner and repository: letters, digits, « . », « - » or « _ ».')
    server = '' if provider == 'github' else clean_server(src.get('server') or base.get('server'))
    return {'provider': provider, 'server': server, 'owner': owner, 'repo': repo}


def source_from_url(url):
    """A repository's address pasted whole (https://gitea.example/owner/repo, https://github.com/owner/repo)."""
    p = urllib.parse.urlsplit(str(url or '').strip())
    parts = [x for x in p.path.split('/') if x]
    if p.scheme != 'https' or len(parts) < 2 or not p.hostname:
        raise UpdateError('Adresse du dépôt attendue : https://serveur/compte/dépôt.',
                          'Repository address expected: https://server/owner/repository.')
    owner, repo = parts[-2], parts[-1]
    if p.hostname.lower() in ('github.com', 'www.github.com'):
        return clean_source({'provider': 'github', 'owner': owner, 'repo': repo})
    prefix = '/' + '/'.join(parts[:-2]) if len(parts) > 2 else ''
    return clean_source({'provider': 'gitea', 'server': f'https://{p.netloc}{prefix}', 'owner': owner, 'repo': repo})


def hosts_of(source):
    if source['provider'] == 'github':
        return GITHUB_HOSTS
    return frozenset({urllib.parse.urlsplit(source['server']).netloc.lower()})


def releases_url(source):
    o, r = source['owner'], source['repo']
    if source['provider'] == 'github':
        return f'{GITHUB_API}/repos/{o}/{r}/releases?per_page=30'
    return f"{source['server']}/api/v1/repos/{o}/{r}/releases?limit=30"


def page_url(source):
    o, r = source['owner'], source['repo']
    return f'https://github.com/{o}/{r}' if source['provider'] == 'github' else f"{source['server']}/{o}/{r}"


# ---- the network --------------------------------------------------------------------------------------------------------

def _netloc(p):
    host = (p.hostname or '').lower()
    port = p.port
    return host + (f':{port}' if port and port != 443 else '')


def safe_url(url, hosts):
    """Refuses anything but HTTPS to one of `hosts`, without a user or a password in it."""
    try:
        p = urllib.parse.urlsplit(str(url or ''))
        loc = _netloc(p)
    except ValueError:
        loc, p = '', None
    if not p or p.scheme != 'https' or p.username or p.password or not loc or loc not in hosts:
        raise UpdateError('Adresse refusée : HTTPS vers le serveur de la source seulement.',
                          'Address refused: HTTPS to the source’s server only.')
    return url


_TLS = None
_TLS_LOCK = threading.Lock()


def _new_ssl_context():
    for path in SYSTEM_CA_BUNDLES:
        if os.path.isfile(path):
            try:
                return ssl.create_default_context(cafile=path)
            except (OSError, ssl.SSLError):
                continue
    return ssl.create_default_context()


def ssl_context():
    """The system's certificates, read once for the process: every request shares that context (loading the bundle
    again for each one cost a few milliseconds of CPU, many times over when a page asks the network several times)."""
    global _TLS
    if _TLS is None:
        with _TLS_LOCK:
            if _TLS is None:
                _TLS = _new_ssl_context()
    return _TLS


class SafeRedirects(urllib.request.HTTPRedirectHandler):
    """Follows a redirection only to one of the source's hosts, in HTTPS (checked before it is followed)."""
    max_redirections = MAX_REDIRECTS

    def __init__(self, hosts):
        super().__init__()
        self.hosts = hosts

    def redirect_request(self, req, fp, code, msg_, headers, newurl):
        full = urllib.parse.urljoin(req.full_url, newurl)
        safe_url(full, self.hosts)
        return super().redirect_request(req, fp, code, msg_, headers, full)


def http_get(url, hosts, limit, timeout, sink=None, accept='application/json'):
    """GET `url` (HTTPS, `hosts` only, redirections checked). Returns the bytes, or with `sink` gives it each chunk and
    returns the size. Refused above `limit` bytes, or after DEADLINE_ASSET seconds in all."""
    safe_url(url, hosts)
    opener = urllib.request.build_opener(urllib.request.HTTPSHandler(context=ssl_context()), SafeRedirects(hosts))
    request = urllib.request.Request(url, headers={'User-Agent': 'cx-selfupdate/1', 'Accept': accept})
    start = time.monotonic()
    with opener.open(request, timeout=timeout) as response:
        safe_url(response.geturl(), hosts)
        length = response.headers.get('Content-Length')
        if length and length.isdigit() and int(length) > limit:
            raise UpdateError('Fichier trop volumineux.', 'File too large.')
        if sink is None:
            data = response.read(limit + 1)
            if len(data) > limit:
                raise UpdateError('Fichier trop volumineux.', 'File too large.')
            return data
        total = 0
        while True:
            chunk = response.read(256 * 1024)
            if not chunk:
                return total
            total += len(chunk)
            if total > limit:
                raise UpdateError('Fichier trop volumineux.', 'File too large.')
            if time.monotonic() - start > DEADLINE_ASSET:
                raise UpdateError('Téléchargement trop long : abandonné.', 'Download too long: given up.')
            sink(chunk)


# ---- files ----------------------------------------------------------------------------------------------------------------

def owned_like_folder(path, folder=None):
    """A file written by a backend running as root (ConsoleDeck) given to the owner of its folder (otherwise
    selfupdate.json and notices.json would be root:root inside the user's own settings folder). Nothing
    when the process is not root or the owner is already the folder's; never raises."""
    try:
        if os.geteuid() != 0:
            return False
        here = os.stat(folder if folder is not None else Path(path).parent)
        mine = os.lstat(path)
        if stat.S_ISLNK(mine.st_mode) or (mine.st_uid, mine.st_gid) == (here.st_uid, here.st_gid):
            return False
        os.chown(path, here.st_uid, here.st_gid, follow_symlinks=False)
        return True
    except (OSError, AttributeError):
        return False


def _atomic_json(path, data):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(f'.{path.name}.{secrets.token_hex(6)}.tmp')
    try:
        with open(tmp, 'w', encoding='utf-8') as fh:
            json.dump(data, fh, ensure_ascii=False, indent=1)
            fh.flush()
            os.fsync(fh.fileno())
        os.chmod(tmp, 0o600)
        owned_like_folder(tmp, path.parent)
        os.replace(tmp, path)
    finally:
        if tmp.exists():
            try:
                tmp.unlink()
            except OSError:
                pass


def _sync(path):
    """A file or a folder written out to the disk; a file system that refuses is left alone."""
    try:
        fd = os.open(path, os.O_RDONLY | getattr(os, 'O_CLOEXEC', 0))
    except OSError:
        return
    try:
        os.fsync(fd)
    except OSError:
        pass
    finally:
        os.close(fd)


def _sync_tree(root):
    """Everything under `root` written out: after a power cut, a file renamed before that may come back empty."""
    for folder, _dirs, files in os.walk(root):
        for name in files:
            _sync(os.path.join(folder, name))
        _sync(folder)


def _load_json(path, default):
    try:
        p = Path(path)
        if p.is_symlink() or not p.is_file() or p.stat().st_size > MAX_JSON:
            return default
        data = json.loads(p.read_text(encoding='utf-8'))
        return data if isinstance(data, type(default)) else default
    except (OSError, ValueError, UnicodeError):
        return default


def _remove(path):
    p = Path(path)
    if p.is_dir() and not p.is_symlink():
        shutil.rmtree(p)
    elif p.exists() or p.is_symlink():
        p.unlink()


# ---- the console's activity (backend only; read from /proc, nothing printed) ----------------------------------------------

def game_running(proc='/proc'):
    """A game started by Steam lives under a `reaper … SteamLaunch` process (the same test as ConsoleDeck's)."""
    try:
        pids = [p for p in os.listdir(proc) if p.isdigit()]
    except OSError:
        return False
    for pid in pids:
        try:
            with open(f'{proc}/{pid}/cmdline', 'rb') as f:
                argv = f.read(4096).split(b'\0')
        except OSError:
            continue
        if argv and os.path.basename(argv[0]) == b'reaper' and b'SteamLaunch' in argv:
            return True
    return False


def transfer_running(proc='/proc'):
    """A download, an extraction or the system's packages at work (process names only)."""
    try:
        pids = [p for p in os.listdir(proc) if p.isdigit()]
    except OSError:
        return False
    for pid in pids:
        try:
            with open(f'{proc}/{pid}/comm', 'rb') as f:
                if f.read(64).strip() in TRANSFERS:
                    return True
        except OSError:
            continue
    return False


# ---- the updater ------------------------------------------------------------------------------------------------------------

class SelfUpdater:
    def __init__(self, name, plugin_root, settings_dir, default_source, required=(), transport=None, clock=time.time,
                 logger=None, proc='/proc', current=None, source_file=None):
        self.name = str(name)
        self.root = Path(plugin_root)
        self.settings_dir = Path(settings_dir)
        self.default = clean_source(default_source)
        self.required = tuple(REQUIRED) + tuple(required)
        self.http = transport or http_get
        self.clock = clock
        self.logger = logger
        self.proc = proc
        self.current = str(current or _load_json(self.root / 'plugin.json', {}).get('version') or '0.0.0')
        self.work = self.root / WORK_DIR
        self.config_path = self.settings_dir / CONFIG_NAME
        self.boot = {}
        self.task = None
        self._lock = threading.RLock()
        self._phase = {'phase': 'idle', 'progress': 0}
        self.source_file = Path(source_file) if source_file else None
        self._chosen = None                     # with `source_file`: the repository chosen, None for the plugin's own
        if self.source_file:
            self._take_source()

    @classmethod
    def for_plugin(cls, decky, name, default_source, **kw):
        if getattr(os, 'geteuid', lambda: 1)() == 0:
            kw.setdefault('source_file', ROOT_STATE / name.lower() / 'update-source.json')
        return cls(name, decky.DECKY_PLUGIN_DIR, decky.DECKY_PLUGIN_SETTINGS_DIR, default_source, logger=decky.logger, **kw)

    # ---- the source, when root keeps it apart
    def _take_source(self):
        """The repository chosen, from root's own file; the first time, the one the settings held before that file."""
        if os.path.lexists(self.source_file):
            self._chosen = _load_json(self.source_file, {}).get('source')
            return
        before = _load_json(self.config_path, {}).get('source')
        try:
            self._keep_source(clean_source(before, self.default) if before else self.default)
        except UpdateError:
            self._keep_source(self.default)

    def _keep_source(self, source):
        self._chosen = None if source == self.default else dict(source)
        try:
            _atomic_json(self.source_file, {'source': self._chosen})
        except OSError as exc:
            if self.logger:
                self.logger.warning(f'[selfupdate] source not kept: {type(exc).__name__}')

    # ---- settings and journal
    def settings(self):
        raw = _load_json(self.config_path, {})
        cfg = dict(raw)
        chosen = self._chosen if self.source_file else raw.get('source')
        try:
            cfg['source'] = clean_source(chosen, self.default) if chosen else dict(self.default)
        except UpdateError:
            cfg['source'] = dict(self.default)
        cfg['channel'] = raw.get('channel') if raw.get('channel') in CHANNELS else 'stable'
        cfg['mode'] = raw.get('mode') if raw.get('mode') in MODES else 'notify'
        cfg['log'] = [e for e in raw.get('log') or [] if isinstance(e, dict)][-LOG_KEEP:]
        cfg['rejected'] = raw.get('rejected') if isinstance(raw.get('rejected'), dict) else {}
        return cfg

    def _save(self, cfg):
        keep = ('source', 'channel', 'mode', 'last_check', 'latest', 'last_error', 'log', 'rejected', 'announced',
                'decky_pending', 'seen_version')
        _atomic_json(self.config_path, {k: cfg[k] for k in keep if k in cfg})

    def _log(self, level, fr, en, cfg=None):
        with self._lock:
            own = cfg is None
            cfg = self.settings() if own else cfg
            cfg['log'] = (cfg.get('log') or [])[-(LOG_KEEP - 1):] + [{'t': int(self.clock()), 'level': level, 'fr': fr, 'en': en}]
            if own:
                self._save(cfg)
        if self.logger:
            try:
                getattr(self.logger, 'warning' if level != 'info' else 'info')(f'[selfupdate] {en}')
            except Exception:
                pass

    def configure(self, patch):
        """Source (dict, or `url` pasted whole), channel, mode. A new source or channel forgets the last check."""
        if not isinstance(patch, dict):
            return {'ok': False, 'error': msg('Réglage invalide.', 'Invalid setting.')}
        with self._lock:
            cfg = self.settings()
            new = dict(cfg)
            try:
                if patch.get('reset_source'):
                    new['source'] = dict(self.default)
                elif patch.get('url'):
                    new['source'] = source_from_url(patch['url'])
                elif isinstance(patch.get('source'), dict):
                    new['source'] = clean_source(patch['source'], cfg['source'])
            except UpdateError as exc:
                return {'ok': False, 'error': exc.msg}
            if 'channel' in patch:
                if patch['channel'] not in CHANNELS:
                    return {'ok': False, 'error': msg('Canal inconnu.', 'Unknown channel.')}
                new['channel'] = patch['channel']
            if 'mode' in patch:
                if patch['mode'] not in MODES:
                    return {'ok': False, 'error': msg('Mode inconnu.', 'Unknown mode.')}
                new['mode'] = patch['mode']
            if new['source'] != cfg['source'] or new['channel'] != cfg['channel']:
                for k in ('latest', 'last_check', 'last_error', 'announced'):
                    new.pop(k, None)
            if new['source'] != cfg['source']:
                s = new['source']
                self._log('info', f"Source : {s['provider']} {s['owner']}/{s['repo']}", f"Source: {s['provider']} {s['owner']}/{s['repo']}", new)
                if self.source_file:
                    self._keep_source(s)
            self._save(new)
        return {'ok': True, **self.status()}

    # ---- the releases
    def _pick(self, releases, cfg):
        hosts = hosts_of(cfg['source'])
        best = None
        wanted = lambda v: (f'{self.name}-v{v}-decky.zip'.lower(), f'{self.name}-{v}-decky.zip'.lower())
        for rel in releases[:100] if isinstance(releases, list) else []:
            if not isinstance(rel, dict) or rel.get('draft'):
                continue
            tag = str(rel.get('tag_name') or '')
            key = version_key(tag)
            if key is None:
                continue
            pre = bool(rel.get('prerelease')) or key[3] == 0
            if pre and cfg['channel'] != 'prerelease':
                continue
            version = tag.lstrip('vV')
            by = {}
            for a in rel.get('assets') or []:
                if isinstance(a, dict) and isinstance(a.get('name'), str):
                    by.setdefault(a['name'].lower(), a)
            asset = next((by[n] for n in wanted(version) if n in by), None)
            if not asset:
                continue

            def url_of(a):
                u = str((a or {}).get('browser_download_url') or '')
                try:
                    return safe_url(u, hosts)
                except UpdateError:
                    return ''
            url = url_of(asset)
            if not url:
                continue
            sha = url_of(by.get(asset['name'].lower() + '.sha256'))
            row = {'tag': tag[:64], 'version': version[:64], 'title': str(rel.get('name') or tag)[:160],
                   'notes': str(rel.get('body') or '')[:2000], 'published_at': str(rel.get('published_at') or '')[:40],
                   'prerelease': pre, 'asset': {'name': asset['name'][:200], 'url': url, 'size': int(asset.get('size') or 0)},
                   'sha256_url': sha, 'manifest_url': url_of(by.get('manifest.json')),
                   'integrity': 'sha256' if sha else 'none'}
            if best is None or key > version_key(best['tag']):
                best = row
        return best

    def check(self, force=False):
        """The newest release of the channel, from the source (cached six hours unless `force`)."""
        with self._lock:
            cfg = self.settings()
            now = self.clock()
            if not force and 'latest' in cfg and now - float(cfg.get('last_check') or 0) < CHECK_INTERVAL:
                return {'ok': not cfg.get('last_error'), 'cached': True, **self.status(cfg),
                        **({'error': cfg['last_error']} if cfg.get('last_error') else {})}
            src = cfg['source']
            try:
                raw = self.http(releases_url(src), hosts_of(src), MAX_JSON, TIMEOUT_API)
                releases = json.loads(raw.decode('utf-8'))
                if not isinstance(releases, list):
                    raise UpdateError('Réponse inattendue du dépôt (introuvable ou privé ?).',
                                      'Unexpected answer from the repository (not found or private?).')
            except UpdateError as exc:
                error = exc.msg
            except Exception as exc:
                error = msg(f'Dépôt injoignable ({type(exc).__name__}).', f'Repository unreachable ({type(exc).__name__}).')
            else:
                error = None
            cfg['last_check'] = int(now)
            if error:
                cfg['last_error'] = error
                self._log('warning', 'Vérification impossible : ' + error['fr'], 'Check failed: ' + error['en'], cfg)
                self._save(cfg)
                return {'ok': False, 'error': error, **self.status(cfg)}
            cfg.pop('last_error', None)
            before = (cfg.get('latest') or {}).get('version') if isinstance(cfg.get('latest'), dict) else None
            cfg['latest'] = self._pick(releases, cfg)
            latest = cfg['latest']
            if latest and is_newer(latest['version'], self.current) and before != latest['version']:
                self._log('info', f"Version {latest['version']} disponible.", f"Version {latest['version']} available.", cfg)
            self._save(cfg)
            return {'ok': True, **self.status(cfg)}

    def expected_sha256(self, release, cfg):
        """The digest the release publishes for its archive: its `.sha256` asset, cross-checked with manifest.json."""
        if not release.get('sha256_url'):
            raise UpdateError('Cette version ne publie pas d’empreinte SHA-256 : installation refusée.',
                              'This release publishes no SHA-256 digest: installation refused.')
        hosts, name = hosts_of(cfg['source']), release['asset']['name']
        try:
            text = self.http(release['sha256_url'], hosts, MAX_SMALL, TIMEOUT_API, accept='text/plain').decode('utf-8', 'replace')
        except UpdateError:
            raise
        except Exception as exc:
            raise UpdateError(f'Empreinte SHA-256 illisible ({type(exc).__name__}).', f'SHA-256 digest unreadable ({type(exc).__name__}).')
        digest = ''
        for line in text.splitlines():
            parts = line.strip().split()
            if not parts or not _HEX.match(parts[0]):
                continue
            if len(parts) == 1 or parts[-1].lstrip('*').split('/')[-1] == name:
                digest = parts[0].lower()
                break
        if not digest:
            raise UpdateError('Empreinte SHA-256 introuvable pour cette archive : installation refusée.',
                              'No SHA-256 digest for this archive: installation refused.')
        if release.get('manifest_url'):
            try:
                manifest = json.loads(self.http(release['manifest_url'], hosts, MAX_SMALL, TIMEOUT_API).decode('utf-8'))
            except Exception:
                manifest = None            # the .sha256 asset is the authority; a manifest only adds a second witness
            for a in (manifest or {}).get('assets') or [] if isinstance(manifest, dict) else []:
                if isinstance(a, dict) and a.get('name') == name and a.get('sha256') and str(a['sha256']).lower() != digest:
                    raise UpdateError('Le manifeste et le fichier .sha256 ne donnent pas la même empreinte : installation refusée.',
                                      'The manifest and the .sha256 file disagree: installation refused.')
        return digest

    # ---- how it can be installed
    def _live_entries(self):
        try:
            return sorted(p.name for p in self.root.iterdir() if not p.name.startswith('.'))
        except OSError:
            return []

    def install_method(self):
        """'self' when the backend may replace its own files, else 'decky' (Decky Loader's installer)."""
        try:
            if not os.access(self.root, os.W_OK | os.X_OK):
                return 'decky'
            if self.work.exists() and not os.access(self.work, os.W_OK | os.X_OK):
                return 'decky'
            for e in self._live_entries():
                p = self.root / e
                if p.is_dir() and not p.is_symlink() and not os.access(p, os.W_OK):
                    return 'decky'
            return 'self'
        except OSError:
            return 'decky'

    def at_rest(self, rest=None):
        """(True, None) when nothing would be disturbed: no game, no transfer, and the plugin's own rest."""
        if game_running(self.proc):
            return False, msg('un jeu est lancé', 'a game is running')
        if transfer_running(self.proc):
            return False, msg('un téléchargement ou une installation est en cours', 'a download or an installation is under way')
        if callable(rest):
            try:
                r = rest()
            except Exception:
                return False, msg('état de la console illisible', 'console state unreadable')
            ok = r[0] if isinstance(r, tuple) else r
            if not ok:
                return False, msg('la console sert', 'the console is in use')
        return True, None

    # ---- installing by itself
    def _set(self, **kw):
        with self._lock:
            self._phase.update(kw)

    def _inspect(self, zip_path, version):
        top = self.name + '/'
        with zipfile.ZipFile(zip_path) as zf:
            infos = zf.infolist()
            if not infos or len(infos) > MAX_ENTRIES:
                raise UpdateError('Archive : nombre de fichiers anormal.', 'Archive: abnormal number of files.')
            if sum(max(0, i.file_size) for i in infos) > MAX_UNPACKED:
                raise UpdateError('Archive : trop volumineuse une fois décompressée.', 'Archive: too large once unpacked.')
            seen, files = set(), {}
            for info in infos:
                name = info.filename
                mode = (info.external_attr >> 16) & 0o170000
                bare = name[:-1] if name.endswith('/') else name
                if ('\x00' in name or '\\' in name or len(name) > 1024 or name.startswith('/') or re.match(r'^[A-Za-z]:', name)
                        or '..' in name.split('/') or not bare or posixpath.normpath(bare) != bare):
                    raise UpdateError('Archive : chemin refusé.', 'Archive: path refused.')
                if mode and mode not in (stat.S_IFREG, stat.S_IFDIR):
                    raise UpdateError('Archive : lien ou fichier spécial refusé.', 'Archive: link or special file refused.')
                if info.flag_bits & 0x1:
                    raise UpdateError('Archive chiffrée refusée.', 'Encrypted archive refused.')
                if not (name == top or name.startswith(top)):
                    raise UpdateError(f'Archive : un seul dossier {self.name}/ attendu.', f'Archive: one folder {self.name}/ expected.')
                if bare[len(top):].startswith('.'):
                    raise UpdateError('Archive : entrée cachée refusée.', 'Archive: hidden entry refused.')
                folded = name.casefold()
                if folded in seen:
                    raise UpdateError('Archive : chemin en double.', 'Archive: duplicate path.')
                seen.add(folded)
                files[name] = info
            for req in self.required:
                info = files.get(top + req)
                if info is None or info.is_dir():
                    raise UpdateError(f'Archive incomplète : {req} manque.', f'Archive incomplete: {req} is missing.')
            info = files[top + 'plugin.json']
            if info.file_size > 256 * 1024:
                raise UpdateError('plugin.json anormal.', 'Abnormal plugin.json.')
            try:
                meta = json.loads(zf.read(info).decode('utf-8'))
            except (ValueError, UnicodeError):
                raise UpdateError('plugin.json illisible.', 'plugin.json unreadable.')
            if not isinstance(meta, dict) or meta.get('name') != self.name:
                raise UpdateError(f'Cette archive n’est pas {self.name}.', f'This archive is not {self.name}.')
            if version_key(meta.get('version')) != version_key(version) or version_key(version) is None:
                raise UpdateError('Version de l’archive différente de la version publiée.', 'Archive version differs from the published one.')
            zf.extractall(zip_path.parent / 'unpacked')
        _sync_tree(zip_path.parent / 'unpacked')
        return meta

    def install(self, tag=''):
        """Download, verify, inspect and put in place the newest release (`tag`: the one the player saw)."""
        with self._lock:
            if self._phase.get('phase') in ('checking', 'downloading', 'verifying', 'applying'):
                return {'ok': False, 'busy': True, 'error': msg('Une mise à jour est déjà en cours.', 'An update is already under way.')}
            self._phase = {'phase': 'checking', 'progress': 0}
        staging = self.work / 'download'
        try:
            if self.install_method() != 'self':
                raise UpdateError('Ce plugin ne peut pas remplacer ses fichiers : Decky Loader l’installe.',
                                  'This plugin cannot replace its own files: Decky Loader installs it.')
            info = self.check(force=True)
            if not info.get('ok'):
                raise UpdateError(info['error']['fr'], info['error']['en'])
            cfg = self.settings()
            rel = cfg.get('latest')
            if not rel or (tag and rel['tag'] != tag):
                raise UpdateError('Cette version n’est plus la dernière : vérifier à nouveau.', 'This release is no longer the latest: check again.')
            if not is_newer(rel['version'], self.current):
                raise UpdateError(f'Déjà à jour ({self.current}).', f'Already up to date ({self.current}).')
            expected = self.expected_sha256(rel, cfg)
            shutil.rmtree(staging, ignore_errors=True)
            staging.mkdir(parents=True, mode=0o700)
            zip_path = staging / 'release.zip'
            self._set(phase='downloading', progress=0, version=rel['version'])
            h, total, got = hashlib.sha256(), max(1, int(rel['asset'].get('size') or 0)), [0]
            with open(zip_path, 'wb') as fh:
                def sink(chunk):
                    fh.write(chunk)
                    h.update(chunk)
                    got[0] += len(chunk)
                    self._set(progress=min(99, got[0] * 100 // total))
                self.http(rel['asset']['url'], hosts_of(cfg['source']), MAX_ASSET, TIMEOUT_ASSET, sink=sink, accept='application/octet-stream')
            self._set(phase='verifying', progress=100)
            actual = h.hexdigest()
            if actual != expected:
                raise UpdateError('Empreinte SHA-256 différente : archive refusée (corrompue ou modifiée).',
                                  'SHA-256 digest differs: archive refused (corrupted or modified).')
            meta = self._inspect(zip_path, rel['version'])
            ok, why = self.at_rest()
            if not ok:
                raise UpdateDeferred('Installation reportée : ' + why['fr'] + '.', 'Installation postponed: ' + why['en'] + '.')
            self._set(phase='applying')
            self._apply(staging / 'unpacked' / self.name, str(meta['version']), actual)
            shutil.rmtree(staging, ignore_errors=True)
            self._set(phase='installed', progress=100)
            self._log('info', f"Version {meta['version']} installée (SHA-256 {actual[:12]}…) ; Decky recharge le plugin.",
                      f"Version {meta['version']} installed (SHA-256 {actual[:12]}…); Decky reloads the plugin.")
            return {'ok': True, 'installed': str(meta['version']), 'reload': True, 'sha256': actual}
        except UpdateDeferred as exc:
            shutil.rmtree(staging, ignore_errors=True)
            self._set(phase='deferred')
            self._log('info', exc.msg['fr'], exc.msg['en'])
            return {'ok': False, 'deferred': True, 'error': exc.msg}
        except Exception as exc:
            shutil.rmtree(staging, ignore_errors=True)
            err = exc.msg if isinstance(exc, UpdateError) else msg(f'Échec de la mise à jour ({type(exc).__name__}).', f'Update failed ({type(exc).__name__}).')
            self._set(phase='error')
            self._log('error', err['fr'], err['en'])
            return {'ok': False, 'error': err}

    # ---- the transaction (GameDeck's journal)
    @property
    def journal_path(self):
        return self.work / 'journal.json'

    @property
    def pending_path(self):
        return self.work / 'pending.json'

    def pending(self):
        return _load_json(self.pending_path, {})

    def backups(self):
        d, rows = self.work / 'backup', []
        for p in sorted(d.iterdir()) if d.is_dir() else []:
            meta = _load_json(p / 'plugin.json', {})
            if p.is_dir() and meta.get('name') == self.name:
                rows.append({'version': str(meta.get('version') or p.name), 'path': str(p)})
        return rows

    def _swap(self, source, backup, reason):
        """Moves every live entry to `backup` and every entry of `source` in, one rename at a time, journaled."""
        source, backup = Path(source), Path(backup)
        backup.mkdir(parents=True, exist_ok=True)
        entries = sorted(set(self._live_entries()) | {p.name for p in source.iterdir() if not p.name.startswith('.')})
        journal = {'phase': 'applying', 'reason': reason, 'backup': str(backup), 'source': str(source), 'steps': []}

        def note():
            _atomic_json(self.journal_path, journal)
            _sync(self.work)                    # the journal on the disk before the rename it tells
        note()
        try:
            for entry in entries:
                live, new, old = self.root / entry, source / entry, backup / entry
                if live.exists() or live.is_symlink():
                    journal['steps'].append({'entry': entry, 'op': 'backup'})
                    note()
                    os.replace(live, old)
                if new.exists():
                    journal['steps'].append({'entry': entry, 'op': 'install'})
                    note()
                    os.replace(new, live)
            for folder in (self.root, backup, source):
                _sync(folder)                   # the renames too, before the journal that could undo them goes
            journal['phase'] = 'done'
            note()
        except BaseException:
            self._undo(journal)
            raise
        try:
            self.journal_path.unlink()
        except OSError:
            pass

    def _undo(self, journal):
        backup, source, errors = Path(journal['backup']), Path(journal['source']), []
        for step in reversed(journal.get('steps') or []):
            entry = step.get('entry')
            if not isinstance(entry, str) or '/' in entry or entry in ('', '.', '..'):
                continue
            live = self.root / entry
            try:
                if step.get('op') == 'install' and (live.exists() or live.is_symlink()):
                    source.mkdir(parents=True, exist_ok=True)
                    os.replace(live, source / entry)
                elif step.get('op') == 'backup' and (backup / entry).exists():
                    if live.exists() or live.is_symlink():
                        _remove(live)
                    os.replace(backup / entry, live)
            except OSError as exc:
                errors.append(f'{entry}: {type(exc).__name__}')
        if errors:
            journal['rollback_errors'] = errors[-20:]
            _atomic_json(self.journal_path, journal)
            return False
        try:
            self.journal_path.unlink()
        except OSError:
            pass
        return True

    def _clear_caches(self):
        for cache in self.root.rglob('__pycache__'):
            if WORK_DIR not in cache.parts:
                shutil.rmtree(cache, ignore_errors=True)

    def _apply(self, source, version, sha256):
        with self._lock:
            shutil.rmtree(self.work / 'backup', ignore_errors=True)     # only the version being replaced is kept
            backup = self.work / 'backup' / re.sub(r'[^A-Za-z0-9_.-]', '_', self.current)
            self._swap(source, backup, 'update')
            self._clear_caches()
            _atomic_json(self.pending_path, {'version': version, 'previous': self.current, 'sha256': sha256,
                                             'installed_at': int(self.clock())})

    def rollback(self, reason='manual'):
        """Puts the kept version back; the one left becomes the kept one."""
        with self._lock:
            rows = self.backups()
            if not rows:
                return {'ok': False, 'error': msg('Aucune version précédente gardée.', 'No previous version kept.')}
            prev = Path(rows[-1]['path'])
            left = str(_load_json(self.root / 'plugin.json', {}).get('version') or 'previous')
            hold = self.work / 'rollback-hold'
            shutil.rmtree(hold, ignore_errors=True)
            try:
                self._swap(prev, hold, f'rollback:{reason}')
            except Exception as exc:
                return {'ok': False, 'error': msg(f'Retour impossible ({type(exc).__name__}).', f'Rollback impossible ({type(exc).__name__}).')}
            shutil.rmtree(self.work / 'backup', ignore_errors=True)
            dest = self.work / 'backup' / re.sub(r'[^A-Za-z0-9_.-]', '_', left)
            dest.parent.mkdir(parents=True, exist_ok=True)
            os.replace(hold, dest)
            try:
                self.pending_path.unlink()
            except OSError:
                pass
            self._clear_caches()
            if reason == 'manual':
                self._reject(left, 'left by the player', by_player=True)     # never installed again by itself
            self._log('warning', f"Retour à la version {rows[-1]['version']} ({reason}).", f"Back to version {rows[-1]['version']} ({reason}).")
            return {'ok': True, 'restored': rows[-1]['version'], 'reload': True}

    def recover_interrupted(self):
        """At start: a swap cut by a crash or a power loss is undone."""
        journal = _load_json(self.journal_path, {})
        if journal.get('phase') != 'applying':
            return False
        if not self._undo(journal):
            raise UpdateError('Mise à jour interrompue : restauration incomplète, journal gardé.', 'Update interrupted: restore incomplete, journal kept.')
        self._log('warning', 'Mise à jour interrompue : fichiers précédents remis.', 'Update interrupted: previous files put back.')
        return True

    def is_rejected(self, version):
        k = version_key(version)
        return k is not None and any(version_key(v) == k for v in self.settings()['rejected'])

    def _reject(self, version, error, by_player=False):
        with self._lock:
            cfg = self.settings()
            rej = {v: r for v, r in cfg['rejected'].items() if version_key(v) != version_key(version)}
            if error is not None:
                rej[str(version)] = {'at': int(self.clock()), 'error': str(error)[:300], **({'by_player': True} if by_player else {})}
            cfg['rejected'] = dict(list(rej.items())[-10:])
            self._save(cfg)

    def failed_here(self, version):
        """Set aside because it did not start (the page says so), not because the player went back from it."""
        k = version_key(version)
        return k is not None and any(version_key(v) == k and not (isinstance(r, dict) and r.get('by_player'))
                                     for v, r in self.settings()['rejected'].items())

    def note_version(self):
        """The version that runs, remembered (`seen_version`). A new one — installed by Decky's store, by a
        copy, by this module — is written once to the journal, and the cached check is forgotten (`last_check` 0), so that an
        installed 0.23.0 never shows « Dernière : 0.22.0 », read six hours before. The module's own install already wrote its
        line (with the digest): then only the cache goes. True when the version changed."""
        with self._lock:
            cfg = self.settings()
            seen = str(cfg.get('seen_version') or '')
            if seen and version_key(seen) == version_key(self.current):
                return False
            cfg['seen_version'] = self.current
            cfg['last_check'] = 0
            p = self.pending()
            dp = cfg.get('decky_pending') if isinstance(cfg.get('decky_pending'), dict) else {}
            mine = any(version_key(x.get('version')) == version_key(self.current) for x in (p or {}, dp or {}) if x.get('version'))
            if not mine:
                self._log('info', f'Version {self.current} installée.', f'Version {self.current} installed.', cfg)
            self._save(cfg)
            return True

    def mark_started(self):
        """The backend started: a version installed just before is verified."""
        try:
            self.note_version()
        except Exception:
            pass
        if self.is_rejected(self.current):
            self._reject(self.current, None)               # a manual reinstall that works clears it
        with self._lock:
            cfg = self.settings()
            dp = cfg.get('decky_pending') if isinstance(cfg.get('decky_pending'), dict) else None
            taken = bool(dp and version_key(dp.get('version')) == version_key(self.current))
            if taken:
                cfg.pop('decky_pending', None)
                self._save(cfg)
        if taken:
            self._log('info', f'Version {self.current} vérifiée au démarrage.', f'Version {self.current} verified at start.')
        p = self.pending()
        if p and version_key(p.get('version')) == version_key(self.current):
            try:
                self.pending_path.unlink()
            except OSError:
                pass
            self._log('info', f'Version {self.current} vérifiée au démarrage.', f'Version {self.current} verified at start.')
            return True
        if p:                                              # the live files are not the pending release any more
            try:
                self.pending_path.unlink()
            except OSError:
                pass
        return False

    def boot_failed(self, error=''):
        """The backend could not start. A version installed just before is rolled back (self) or offered back (decky)."""
        p = self.pending()
        if p and version_key(p.get('version')) == version_key(self.current) and self.backups():
            r = self.rollback(reason='start failed')
            if r.get('ok'):
                self._reject(self.current, error or 'start failed')
            self.boot = {'failed': True, 'rolled_back': bool(r.get('ok')), 'restored': r.get('restored'), 'reload': bool(r.get('ok'))}
            return self.boot
        dp = self.settings().get('decky_pending')
        if isinstance(dp, dict) and version_key(dp.get('version')) == version_key(self.current) and dp.get('previous_release'):
            self._reject(self.current, error or 'start failed')
            self.boot = {'failed': True, 'rolled_back': False, 'decky_back': dp['previous_release']}
            self._log('error', f'La version {self.current} ne démarre pas : retour à {dp["previous"]} proposé.',
                      f'Version {self.current} does not start: going back to {dp["previous"]} offered.')
            return self.boot
        self.boot = {'failed': True, 'rolled_back': False}
        return self.boot

    # ---- installing through Decky Loader
    def decky_plan(self, tag=''):
        """What the interface hands to Decky Loader's installer: the archive's address and its published SHA-256 (Decky
        checks the archive against it and asks for confirmation). The previous release is noted to offer it back."""
        info = self.check(force=True)
        if not info.get('ok'):
            return {'ok': False, 'error': info['error']}
        cfg = self.settings()
        rel = cfg.get('latest')
        if not rel or (tag and rel['tag'] != tag):
            return {'ok': False, 'error': msg('Cette version n’est plus la dernière : vérifier à nouveau.', 'This release is no longer the latest: check again.')}
        if not is_newer(rel['version'], self.current):
            return {'ok': False, 'error': msg(f'Déjà à jour ({self.current}).', f'Already up to date ({self.current}).')}
        try:
            digest = self.expected_sha256(rel, cfg)
        except UpdateError as exc:
            self._log('error', exc.msg['fr'], exc.msg['en'])
            return {'ok': False, 'error': exc.msg}
        previous = None
        try:                                               # the release running now, to go back to it the same way
            releases = json.loads(self.http(releases_url(cfg['source']), hosts_of(cfg['source']), MAX_JSON, TIMEOUT_API).decode('utf-8'))
            same = self._pick([r for r in releases if isinstance(r, dict) and version_key(r.get('tag_name')) == version_key(self.current)],
                              {**cfg, 'channel': 'prerelease'})
            if same and same.get('sha256_url'):
                previous = {'url': same['asset']['url'], 'sha256': self.expected_sha256(same, cfg), 'version': same['version']}
        except Exception:
            previous = None
        with self._lock:                                   # read again: a setting may have changed while the forge answered
            cfg = self.settings()
            cfg['decky_pending'] = {'version': rel['version'], 'previous': self.current, 'previous_release': previous, 'at': int(self.clock())}
            self._log('info', f"Version {rel['version']} confiée à Decky Loader (SHA-256 {digest[:12]}…).",
                      f"Version {rel['version']} handed to Decky Loader (SHA-256 {digest[:12]}…).", cfg)
            self._save(cfg)
        return {'ok': True, 'url': rel['asset']['url'], 'sha256': digest, 'version': rel['version'], 'name': self.name}

    # ---- what the interface reads
    def status(self, cfg=None):
        cfg = cfg or self.settings()
        latest = cfg.get('latest') if isinstance(cfg.get('latest'), dict) else None
        available = bool(latest and is_newer(latest['version'], self.current))
        last = int(cfg.get('last_check') or 0)
        src = cfg['source']
        return {'name': self.name, 'current': self.current, 'method': self.install_method(),
                'source': src, 'default_source': self.default, 'is_default_source': src == self.default, 'page': page_url(src),
                'channel': cfg['channel'], 'mode': cfg['mode'], 'last_check': last,
                'next_check': last + CHECK_INTERVAL if last and cfg['mode'] != 'manual' else 0,
                'latest': latest, 'update_available': available,
                'rejected': bool(latest and self.failed_here(latest['version'])),
                'last_error': cfg.get('last_error'), 'phase': dict(self._phase), 'pending': self.pending(),
                'can_rollback': bool(self.backups()), 'boot': self.boot, 'log': cfg['log'][-8:]}

    # ---- the backend's loop
    async def _emit(self, emit, kind, **data):
        if emit is None:
            return
        try:
            r = emit({'kind': kind, 'name': self.name, **data})
            if asyncio.iscoroutine(r):
                await r
        except Exception:
            pass

    def _announce(self, version):
        """True the first time a version is seen (told once). In a thread: a check may hold the lock while the forge answers."""
        with self._lock:
            cfg = self.settings()
            if cfg.get('announced') == version:
                return False
            cfg['announced'] = version
            self._save(cfg)
            return True

    async def tick(self, emit=None, rest=None):
        """One look: nothing in « manual » mode nor during a game; a check at most every six hours; « idle » installs."""
        cfg = self.settings()
        if cfg['mode'] == 'manual' or game_running(self.proc):
            return 'rest'
        p = self.pending()
        if p.get('version') and version_key(p['version']) != version_key(self.current):
            await self._emit(emit, 'installed', version=p['version'], reload=True)    # until the interface reloads it
            return 'pending'
        r = await asyncio.to_thread(self.check, False)
        latest = r.get('latest') or {}
        if not r.get('ok') or not r.get('update_available') or self.is_rejected(latest.get('version')):
            return 'nothing'
        version = latest['version']
        if cfg['mode'] == 'idle' and self.install_method() == 'self' and latest.get('integrity') == 'sha256':
            ok, _why = self.at_rest(rest)
            if ok:
                res = await asyncio.to_thread(self.install, latest['tag'])
                if res.get('ok'):
                    await self._emit(emit, 'installed', version=res['installed'], reload=True)
                    return 'installed'
        if await asyncio.to_thread(self._announce, version):
            await self._emit(emit, 'available', version=version, method=self.install_method())
            return 'announced'
        return 'known'

    async def run(self, emit=None, rest=None):
        await asyncio.sleep(FIRST_WAKE)
        while True:
            try:
                await self.tick(emit, rest)
            except asyncio.CancelledError:
                raise
            except Exception as exc:
                self._log('warning', f'Boucle de mise à jour : {type(exc).__name__}.', f'Update loop: {type(exc).__name__}.')
            await asyncio.sleep(WAKE)

    async def start_plugin(self, start, broken='', emit=None, rest=None):
        """main.py's _main: undo an interrupted swap, start the plugin, verify a fresh update or roll it back, then the
        loop. False when the plugin could not start (its error is in the log; `boot` says what was done)."""
        try:
            if await asyncio.to_thread(self.recover_interrupted):
                self.boot = {'recovered': True, 'reload': True}      # this process may have loaded half of each
        except Exception as exc:
            self._log('error', f'Reprise impossible ({type(exc).__name__}).', f'Recovery failed ({type(exc).__name__}).')
        try:
            if broken:
                raise RuntimeError(broken)
            await start()
        except Exception as exc:
            error = f'{type(exc).__name__}: {exc}'[:300]
            if self.logger:
                try:
                    self.logger.error(f'{self.name} could not start: {error}')
                except Exception:
                    pass
            await asyncio.to_thread(self.boot_failed, error)
            return False
        await asyncio.to_thread(self.mark_started)
        self.task = asyncio.get_running_loop().create_task(self.run(emit, rest))
        return True

    def stop(self):
        if self.task:
            self.task.cancel()
            self.task = None


class SelfUpdateRpc:
    """The calls of the interface (src/ui/updates.tsx), for main.py's Plugin: `class Plugin(SelfUpdateRpc)`, with
    `self.updater` made in _main. Decky calls them with the class itself as `self`, as the other methods."""

    def _su(self):          # called on the class (Decky) as well as on an instance
        return getattr(self, 'updater', None)

    async def selfupdate_status(self):
        u = getattr(self, 'updater', None)
        return {'ok': True, **u.status()} if u else {'ok': False, 'error': msg('Mises à jour indisponibles.', 'Updates unavailable.')}

    async def selfupdate_configure(self, patch):
        u = getattr(self, 'updater', None)
        return await asyncio.to_thread(u.configure, patch) if u else {'ok': False}

    async def selfupdate_check(self):
        u = getattr(self, 'updater', None)
        return await asyncio.to_thread(u.check, True) if u else {'ok': False}

    async def selfupdate_install(self, tag=''):
        u = getattr(self, 'updater', None)
        if not u:
            return {'ok': False}
        return await asyncio.to_thread(u.install, str(tag or ''))

    async def selfupdate_decky(self, tag=''):
        u = getattr(self, 'updater', None)
        return await asyncio.to_thread(u.decky_plan, str(tag or '')) if u else {'ok': False}

    async def selfupdate_rollback(self):
        u = getattr(self, 'updater', None)
        if not u:
            return {'ok': False}
        if game_running(u.proc):
            return {'ok': False, 'error': msg('Un jeu est lancé : le retour attendra.', 'A game is running: going back will wait.')}
        return await asyncio.to_thread(u.rollback, 'manual')
