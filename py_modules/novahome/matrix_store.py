"""Matrix, on the backend's side: where the session is kept, and the one-shot door of the phone sign-in.

- The session (homeserver, user, device, access token) is written to the plugin's settings folder, `matrix.json`, readable
  by the plugin's user only (0600). It never goes in a log. « Sign out » removes it.
- Sign in with the phone (SSO): the homeserver sends the phone's browser back to the console with a login token
  (`?loginToken=…`). The console listens for that one visit only: a random port on its local address, a random path,
  ten minutes at most, closed after the visit. The token is handed to the page once (`take`), then forgotten.
Standard library only."""
import json
import os
import secrets
import socket
import subprocess
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

FILE = 'matrix.json'
KEYS = ('baseUrl', 'userId', 'deviceId', 'accessToken')
WAIT = 600
# The page the phone opens for the Matrix sign-in: the console's base (Escales on the graphite ink, kit 4.0: palettes.ts
# CX_NEUTRALS.graphite) — never the former identity's ink
PAGE = """<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>NovaHome</title><body style="font-family:system-ui,sans-serif;background:#0d0c0a;color:#eeebe4;display:grid;place-items:center;
min-height:100vh;margin:0;text-align:center"><div><h1 style="font-weight:600">{title}</h1><p style="color:#b4b1aa">{text}</p></div>"""


def _clean(session):
    if not isinstance(session, dict):
        return None
    out = {k: str(session.get(k) or '').strip() for k in KEYS}
    if not out['baseUrl'].startswith('https://') and not out['baseUrl'].startswith('http://'):
        return None
    if not out['userId'].startswith('@') or not out['deviceId'] or not out['accessToken'] or len(out['accessToken']) > 4096:
        return None
    return out


class Store:
    def __init__(self, folder):
        self.path = Path(folder) / FILE

    def read(self):
        try:
            data = json.loads(self.path.read_text(encoding='utf-8'))
        except (OSError, ValueError):
            return {'enabled': False, 'server': '', 'session': None}
        return {'enabled': bool(data.get('enabled')), 'server': str(data.get('server') or '')[:200], 'session': _clean(data.get('session'))}

    def write(self, **change):
        data = self.read()
        if 'session' in change:
            change['session'] = _clean(change['session'])
        data.update({k: v for k, v in change.items() if k in ('enabled', 'server', 'session')})
        self.path.parent.mkdir(parents=True, exist_ok=True)
        tmp = self.path.with_suffix('.tmp')
        fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, 'w', encoding='utf-8') as f:
            json.dump(data, f)
        os.chmod(tmp, 0o600)
        os.replace(tmp, self.path)
        return data

    def forget(self):
        return self.write(session=None)

    def public(self):
        """What the page may show without the token."""
        d = self.read()
        s = d['session']
        return {'enabled': d['enabled'], 'server': d['server'], 'signedIn': bool(s), 'userId': s['userId'] if s else '', 'baseUrl': s['baseUrl'] if s else ''}


def local_address():
    """The console's address on its network (the route out, nothing is sent)."""
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(('192.0.2.1', 9))
        return s.getsockname()[0]
    except OSError:
        return '127.0.0.1'
    finally:
        s.close()


def firewall(run=subprocess.run):
    """The firewall running on this console ('firewalld' on Bazzite and Fedora, 'ufw' on some CachyOS), else ''. It may
    stop the phone from reaching the door: the page then says which port to allow, or to sign in with a password."""
    for name in ('firewalld', 'ufw'):
        try:
            r = run(['systemctl', 'is-active', name], capture_output=True, text=True, timeout=5)
            if (r.stdout or '').strip() == 'active':
                return name
        except (OSError, subprocess.SubprocessError):
            continue
    return ''


class PhoneDoor:
    """One visit of the phone's browser, carrying `loginToken`; then closed."""

    def __init__(self, clock=time.monotonic):
        self.clock = clock
        self.server = None
        self.token = ''
        self.until = 0.0
        self.lock = threading.Lock()

    def open(self, host=None):
        self.close()
        path = '/novahome/' + secrets.token_urlsafe(18)
        door = self

        class Handler(BaseHTTPRequestHandler):
            def log_message(self, *_a):   # nothing about the visit is logged
                pass

            def do_GET(self):
                url = urlparse(self.path)
                token = (parse_qs(url.query).get('loginToken') or [''])[0]
                if url.path != path or not token or len(token) > 2048:
                    self.send_response(404)
                    self.end_headers()
                    return
                with door.lock:
                    late = door.server is not self.server   # the code it came from was cancelled in the meantime
                    if not late:
                        door.token = token
                if late:
                    self.send_response(404)
                    self.end_headers()
                    return
                body = PAGE.format(title='NovaHome', text='Connexion reçue : vous pouvez revenir sur la console. / Signed in: you can go back to the console.').encode()
                self.send_response(200)
                self.send_header('Content-Type', 'text/html; charset=utf-8')
                self.send_header('Content-Length', str(len(body)))
                self.send_header('Cache-Control', 'no-store')
                self.end_headers()
                self.wfile.write(body)
                threading.Thread(target=door.close, args=(self.server,), daemon=True).start()   # this visit's code, never the one shown since

        address = host or local_address()
        with self.lock:   # a token serves once, for the code on screen: never one left by the code before
            self.token = ''
            server = self.server = ThreadingHTTPServer((address, 0), Handler)
            server.timeout = 1
            self.until = self.clock() + WAIT
        threading.Thread(target=self._serve, args=(server,), daemon=True).start()
        return f'http://{address}:{server.server_address[1]}{path}'

    def _serve(self, server):
        while server is self.server and self.clock() < self.until:
            server.handle_request()
        self.close(server)

    def take(self):
        with self.lock:
            token, self.token = self.token, ''
        return token

    def close(self, only=None):
        """Closes the code on screen; `only`: that one, when it still is."""
        with self.lock:
            if only is not None and only is not self.server:
                return
            server, self.server = self.server, None
        if server is not None:
            try:
                server.server_close()
            except OSError:
                pass

    @property
    def waiting(self):
        return self.server is not None and self.clock() < self.until
