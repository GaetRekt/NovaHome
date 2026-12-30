"""What Steam's on-screen keyboard cannot press on Discord's own site: three key chords (it drops Ctrl and Shift before the
next key) — the search (Ctrl+K), the section before (Shift+F6), the item before (Shift+Tab) — and the wheel. They go to the
page NovaHome opened, through the interface's local door for its tabs (127.0.0.1, the one Decky itself uses).

This file is held to that: one page, found by its address (https://discord.com/), and one group of commands, `Input`. It
evaluates nothing, reads nothing of the page, throws away unread what the door answers, and neither keeps nor writes the list
of tabs it finds the page in. Standard library only."""
import base64
import json
import os
import socket
import struct
import threading
import urllib.request

DOOR = ('127.0.0.1', 8080)
SITE = 'https://discord.com/'
SHIFT, CTRL = 8, 2
# name: (modifiers, key, code, Windows' virtual key code)
KEYS = {
    'search': (CTRL, 'k', 'KeyK', 75),
    'section-before': (SHIFT, 'F6', 'F6', 117),
    'item-before': (SHIFT, 'Tab', 'Tab', 9),
}


def _tabs():
    with urllib.request.urlopen(f'http://{DOOR[0]}:{DOOR[1]}/json', timeout=3) as r:
        return json.load(r)


def path_of(tabs):
    """The socket's path of the one page that is Discord's, '' without it (never another tab)."""
    for t in tabs if isinstance(tabs, list) else []:
        if isinstance(t, dict) and str(t.get('url', '')).startswith(SITE):
            path = str(t.get('webSocketDebuggerUrl', '')).partition('://')[2].partition('/')[2]
            if path.startswith('devtools/page/'):
                return '/' + path
    return ''


def events(name):
    """The two commands of a chord: the key down, then up."""
    mod, key, code, vk = KEYS[name]
    both = {'modifiers': mod, 'key': key, 'code': code, 'windowsVirtualKeyCode': vk}
    return [{'method': 'Input.dispatchKeyEvent', 'params': {'type': t, **both}} for t in ('rawKeyDown', 'keyUp')]


def wheel(dy, width, height):
    """The wheel turned over the middle of the page's wide column (the conversation, the list of friends)."""
    return {'method': 'Input.dispatchMouseEvent', 'params': {'type': 'mouseWheel', 'x': round(width * 0.6), 'y': round(height * 0.5),
                                                             'deltaX': 0, 'deltaY': max(-600, min(600, int(dy)))}}


def frame(obj):
    """One text frame of a WebSocket, masked as a client's must be."""
    data, mask = json.dumps(obj).encode(), os.urandom(4)
    n = len(data)
    head = bytes([0x81, 0x80 | n]) if n < 126 else bytes([0x81, 0xFE]) + struct.pack('>H', n)
    return head + mask + bytes(b ^ mask[i % 4] for i, b in enumerate(data))


class PageKeys:
    """The socket stays open from the first chord to the page's end (close), so that a chord costs a few milliseconds."""

    def __init__(self, tabs=_tabs, connect=socket.create_connection):
        self._tabs, self._connect = tabs, connect
        self._sock, self._n, self._lock = None, 0, threading.Lock()

    def _open(self):
        path = path_of(self._tabs())
        if not path:
            return None
        s = self._connect(DOOR, timeout=3)
        key = base64.b64encode(os.urandom(16)).decode()
        s.sendall(f'GET {path} HTTP/1.1\r\nHost: {DOOR[0]}:{DOOR[1]}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n'
                  f'Sec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n'.encode())
        head = b''
        while b'\r\n\r\n' not in head and len(head) < 4096:
            more = s.recv(1024)
            if not more:
                break
            head += more
        if b' 101 ' not in head.split(b'\r\n', 1)[0]:
            s.close()
            return None
        return s

    def press(self, name):
        """True when the chord went to the page. A socket gone (the page opened again) is opened once more."""
        return self._send(events(name)) if name in KEYS else False

    def scroll(self, dy, width, height):
        """The page's own size comes with it: nothing is asked of the page."""
        try:
            return self._send([wheel(dy, width, height)]) if int(dy) and width > 0 and height > 0 else False
        except (TypeError, ValueError):
            return False

    def _send(self, commands):
        with self._lock:
            for _ in range(2):
                try:
                    if self._sock is None:
                        self._sock = self._open()
                    if self._sock is None:
                        return False
                    self._drain()
                    for e in commands:
                        self._n += 1
                        self._sock.sendall(frame({'id': self._n, **e}))
                    return True
                except (OSError, ValueError):
                    self._drop()
            return False

    def _drain(self):
        """What the door answered to the chords before is thrown away unread; a socket it closed says so here."""
        self._sock.settimeout(0)
        try:
            while True:
                if not self._sock.recv(65536):
                    raise OSError('closed')
        except (BlockingIOError, socket.timeout):
            pass
        finally:
            self._sock.settimeout(3)

    def _drop(self):
        try:
            if self._sock:
                self._sock.close()
        except OSError:
            pass
        self._sock = None

    def close(self):
        with self._lock:
            self._drop()
