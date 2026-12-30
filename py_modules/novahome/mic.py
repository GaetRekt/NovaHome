"""Is the microphone of the console being recorded by Steam's interface (a call on Discord's page) or by Steamcord's Discord client, and is it muted: asked of
PipeWire (`pw-dump`), its list of nodes and links only — never a sound. Muting is the system's own (`wpctl set-mute` on the
microphone), so nothing of Discord is touched; a microphone muted here is given back when Discord closes, one that was
muted before stays as it was."""
import json
import os
import subprocess
import threading

# Steam's interface, and the clients the plugin Steamcord runs (Vesktop, or Equibop)
CALLERS = ('steamwebhelper', 'vesktop', 'vesktop.bin', 'equibop', 'equibop.bin')


def client_runs(proc='/proc'):
    """Does Steamcord's client run: the names of the processes only, never their arguments. True when they cannot be read (PipeWire is asked then)."""
    try:
        pids = [p for p in os.listdir(proc) if p.isdigit()]
    except OSError:
        return True
    for pid in pids:
        try:
            with open(os.path.join(proc, pid, 'comm'), encoding='utf-8', errors='replace') as f:
                if f.read(64).strip().lower().startswith(('vesktop', 'equibop')):
                    return True
        except OSError:   # gone in the meantime
            continue
    return False


def _run(argv, timeout=5):
    """The answer of a PipeWire command in the user's session, None when it failed."""
    runtime = os.environ.get('XDG_RUNTIME_DIR') or f'/run/user/{os.getuid()}'
    try:
        r = subprocess.run(argv, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=timeout, check=False,
                           env={'PATH': '/usr/bin:/bin', 'LC_ALL': 'C', 'XDG_RUNTIME_DIR': runtime})
        return r.stdout if r.returncode == 0 else None
    except (OSError, subprocess.SubprocessError):
        return None


def _props(o):
    p = (o.get('info') or {}).get('props')
    return p if isinstance(p, dict) else {}


def _muted(o):
    params = ((o.get('info') or {}).get('params') or {}).get('Props') or []
    return any(isinstance(p, dict) and p.get('mute') is True for p in params)


def read(dump):
    """{call, mic, muted, id, name} from PipeWire's objects: the recording stream of Steam's interface or of Steamcord's client, and the microphone it is
    linked to (else the default one, else the first)."""
    nodes = {o['id']: o for o in dump if isinstance(o, dict) and str(o.get('type', '')).endswith(':Node')}
    mics = [n for n in nodes.values() if str(_props(n).get('media.class', '')).startswith('Audio/Source')]
    streams = {i for i, n in nodes.items() if _props(n).get('media.class') == 'Stream/Input/Audio' and str(_props(n).get('application.process.binary', '')).lower() in CALLERS}
    links = [_props(o) for o in dump if isinstance(o, dict) and str(o.get('type', '')).endswith(':Link')]
    linked = {p.get('link.output.node') for p in links if p.get('link.input.node') in streams}
    chosen = None
    for o in dump:
        for m in (o.get('metadata') or []) if isinstance(o, dict) else []:
            if isinstance(m, dict) and m.get('key') == 'default.audio.source' and isinstance(m.get('value'), dict):
                chosen = m['value'].get('name')
    mic = next((n for n in mics if n['id'] in linked), None) or next((n for n in mics if _props(n).get('node.name') == chosen), None) or (mics[0] if mics else None)
    return {'call': bool(streams), 'mic': mic is not None, 'muted': bool(mic) and _muted(mic),
            'id': mic['id'] if mic else None, 'name': _props(mic).get('node.name') if mic else None}


class Mic:
    def __init__(self, run=_run, client=client_runs):
        self.run = run
        self.client = client
        self.ours = None          # the name of the microphone muted here
        self.lock = threading.Lock()

    def _now(self):
        out = self.run(['pw-dump'])
        try:
            dump = json.loads(out) if out else None
        except ValueError:
            dump = None
        return read(dump) if isinstance(dump, list) else None

    def state(self, apart=False):
        """{call, mic, muted}, None when PipeWire does not say (then nothing may be taken for « no call »). `apart`: Discord's page is
        closed, only Steamcord's client could be in a call; without it, PipeWire's whole list is not asked for (every 10 s, games included)."""
        if apart and not self.client():
            return {'call': False, 'mic': False, 'muted': False}
        s = self._now()
        return {k: s[k] for k in ('call', 'mic', 'muted')} if s else None

    def mute(self, on):
        with self.lock:
            s = self._now()
            if not s or not s['mic']:
                return False
            if s['muted'] != bool(on) and self.run(['wpctl', 'set-mute', str(s['id']), '1' if on else '0']) is None:
                return False
            if on and not s['muted']:
                self.ours = s['name']
            elif not on:
                self.ours = None
            return True

    def restore(self):
        """The microphone muted here, given back (Discord closed, the plugin gone)."""
        if not self.ours:
            return True
        with self.lock:
            out = self.run(['pw-dump'])
            try:
                dump = json.loads(out) if out else []
            except ValueError:
                dump = []
            node = next((o for o in dump if isinstance(o, dict) and _props(o).get('node.name') == self.ours), None)
            self.ours = None
            return node is None or self.run(['wpctl', 'set-mute', str(node['id']), '0']) is not None
