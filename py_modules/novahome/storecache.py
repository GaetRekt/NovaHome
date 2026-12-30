"""The disk cache of Découvrir: what Steam's public store said (its shelves, the facts of its games), kept 6 hours in
`store_cache.json` in the plugin's runtime folder, so that the page opens warm after a restart of Steam or of the plugin
(never « Chargement » for shelves already seen).

Public facts of the store only — the shelves, the lists of the genres (the same fourteen for everyone) and the facts of the games they show: no search (a search is never kept
anywhere), no game searched for nor owned, nothing about the player, no account, no address. 1 MiB at most: past it, the oldest entries go first. Written atomically (a temporary file, then a rename), at most
once every 20 seconds; a file that cannot be read is an empty cache, never an error.
"""
import json
import os
import tempfile
import threading
import time

NAME = 'store_cache.json'
MOST = 1024 * 1024
EVERY = 6 * 3600
WRITE_EVERY = 20
KINDS = ('details', 'featured', 'genres')


class StoreCache:
    def __init__(self, folder, clock=time.time):
        self.path = os.path.join(folder, NAME) if folder else ''
        self.clock = clock
        self.lock = threading.Lock()
        self.data = {k: {} for k in KINDS}
        self.dirty = False
        self.saved = 0.0
        self.writing = threading.Lock()   # the file; `lock` holds the data
        self.turn = self.written = 0
        self._load()

    def _load(self):
        if not self.path:
            return
        try:
            with open(self.path, encoding='utf-8') as f:
                raw = json.load(f)
        except (OSError, ValueError):
            return
        now = self.clock()
        for kind in KINDS:
            part = raw.get(kind) if isinstance(raw, dict) else None
            if isinstance(part, dict):
                self.data[kind] = {k: v for k, v in part.items()
                                   if isinstance(k, str) and isinstance(v, dict) and isinstance(v.get('at'), (int, float)) and now - v['at'] < EVERY}

    def get(self, kind, key):
        with self.lock:
            v = self.data.get(kind, {}).get(key)
        return v if v and self.clock() - v.get('at', 0) < EVERY else None

    def put(self, kind, key, value):
        if kind not in KINDS or not isinstance(value, dict):
            return
        with self.lock:
            self.data[kind][key] = value
            self.dirty = True

    def retain(self, kind, keep):
        """Only the entries of `kind` whose key `keep` accepts stay (0.35.0: the facts of a game searched for or owned, written
        by an older version, leave the disk at the next save)."""
        with self.lock:
            part = self.data.get(kind, {})
            gone = [k for k in part if not keep(k)]
            for k in gone:
                del part[k]
            if gone:
                self.dirty = True
        return len(gone)

    def save(self, force=False):
        if not self.path:
            return False
        now = self.clock()
        with self.lock:
            if not self.dirty or (not force and now - self.saved < WRITE_EVERY):
                return False
            for kind in KINDS:
                self.data[kind] = {k: v for k, v in self.data[kind].items() if now - v.get('at', 0) < EVERY}
            text = json.dumps(self.data, ensure_ascii=False, separators=(',', ':'))
            # too big: the oldest genres go first, then the oldest facts (the shelves stay: they open the page)
            for kind in ('genres', 'details'):
                while len(text.encode('utf-8')) > MOST and self.data[kind]:
                    old = sorted(self.data[kind], key=lambda k: self.data[kind][k].get('at', 0))
                    for k in old[:max(1, len(old) // 4)]:
                        del self.data[kind][k]
                    text = json.dumps(self.data, ensure_ascii=False, separators=(',', ':'))
            if len(text.encode('utf-8')) > MOST:
                return False
            self.dirty = False
            self.saved = now
            self.turn += 1
            turn = self.turn
        # one writer at a time, each in a temporary file of its own; what an older save had to say never replaces a newer one
        with self.writing:
            if turn < self.written:
                return True
            tmp = ''
            try:
                fd, tmp = tempfile.mkstemp(prefix=NAME + '.', suffix='.tmp', dir=os.path.dirname(self.path))
                with os.fdopen(fd, 'w', encoding='utf-8') as f:
                    f.write(text)
                os.replace(tmp, self.path)
                tmp, self.written = '', turn
                return True
            except OSError:
                return False
            finally:
                if tmp:
                    try:
                        os.unlink(tmp)
                    except OSError:
                        pass
