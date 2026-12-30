"""When a game without Steam was really left, and the minutes Steam did not see.

Steam keeps two things of a shortcut: the moment it was LAUNCHED (never the one it was left) and the minutes it counted
itself. Some launchers stop Steam while the game runs, to give it the console's memory (KytyPS5-Native): Steam sees the
shortcut end after a second, then starts again once the game is left. « Played 1 hour ago », with a minute or none counted, was
then said of a game left a moment ago after an hour.

Decky's plugins are stopped too during such a game: nothing of NovaHome can watch it. The console's journal does: the launcher runs
the game in a unit of the user's systemd (`kytyps5-<title>.service`), whose start and end are written there by systemd. Once Steam is
back, the page tells the shortcuts launched last and when; a unit started within a minute after such a launch is that game's
session. Nothing runs, polls or writes during the game. The time spent is read on the monotonic clock: a clock set meanwhile
changes nothing, and a console asleep does not play. Without an end (a power cut, a frozen console), the session stops at the last thing
the journal of that boot kept: never later than what was seen.

For any other shortcut, the page tells the start and the end Steam tells it. What Steam counted itself is never counted again
(`_beyond`). Kept in `plays.json` in the plugin's runtime folder; nothing is written in Steam, nothing leaves the console. A console
without that launcher, or without a journal, has nothing to read: Steam's own values stay.
"""
import json
import os
import re
import subprocess
import tempfile
import threading
import time

NAME = 'plays.json'
UNIT = re.compile(r'^kytyps5-(?!native-)[^/\s]{1,120}\.service$')
STARTED = '39f53479d3a045ac8e11786248231fbf'
# systemd's words for the end of a unit: its resources, success, failure, stopped
ENDED = ('ae8f7b866b0347b9af31fe1c80b127c0', '7ad2d189f7e94e70a38c781354912448', 'd9b373ed55a64feb8242e02dbe79a49c',
         '9d1aaa27d60140bd96365438aad20286')
AFTER = 60            # a unit started this long after the launch at most is that launch's
OLDEST = 30 * 86400   # an older launch is not looked for
LONGEST = 7 * 86400   # a longer session is no session
MOST_ASKED, MOST_GAMES, MOST_PLAYS = 12, 400, 60


def journal(args):
    """The entries of the user's journal for these arguments (oldest first); [] when it cannot be read."""
    env = {'PATH': '/usr/bin:/bin', 'LC_ALL': 'C'}
    try:
        done = subprocess.run(['journalctl', '--user', '--no-pager', '-q', '-o', 'json', '--output-fields=MESSAGE_ID,USER_UNIT,JOB_TYPE', *args],
                              stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, env=env, timeout=10, check=False)
    except (OSError, subprocess.SubprocessError):
        return []
    out = []
    for line in done.stdout.splitlines():
        try:
            entry = json.loads(line)
        except ValueError:
            continue
        if isinstance(entry, dict):
            out.append(entry)
    return out


def running(unit):
    """Whether this unit of the user runs now."""
    runtime = os.environ.get('XDG_RUNTIME_DIR') or f'/run/user/{os.getuid()}'
    try:
        done = subprocess.run(['systemctl', '--user', 'show', '-P', 'ActiveState', '--', unit], stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                              stderr=subprocess.DEVNULL, env={'PATH': '/usr/bin:/bin', 'XDG_RUNTIME_DIR': runtime}, timeout=10, check=False)
    except (OSError, subprocess.SubprocessError):
        return False
    return done.stdout.strip() in (b'active', b'activating', b'deactivating', b'reloading')


def boot():
    try:
        with open('/proc/sys/kernel/random/boot_id', encoding='ascii') as f:
            return f.read().strip().replace('-', '')
    except OSError:
        return ''


def _int(value):
    try:
        return int(value)
    except (TypeError, ValueError, OverflowError):
        return 0


def _moment(entry):
    """An entry's time: (seconds on the console's clock, seconds since its boot)."""
    return _int(entry.get('__REALTIME_TIMESTAMP')) // 1_000_000, _int(entry.get('__MONOTONIC_TIMESTAMP')) / 1e6


def _span(a, b, c, d):
    """How many seconds [a, b] and [c, d] share."""
    return max(0, min(b, d) - max(a, c))


class Plays:
    def __init__(self, folder, read=journal, active=running, boot_id=boot, clock=time.time):
        self.path = os.path.join(folder, NAME) if folder else ''
        self.read, self.active, self.boot_id, self.clock = read, active, boot_id, clock
        self.lock = threading.Lock()
        self.nothing = set()   # launches with no session outside Steam, not looked for twice while the plugin runs
        self.games, self.waiting = {}, []
        self._load()

    # ---- the file
    def _load(self):
        try:
            with open(self.path, encoding='utf-8') as f:
                raw = json.load(f)
        except (OSError, ValueError):
            return
        if not isinstance(raw, dict):
            return
        games = raw.get('games')
        for ident, g in (games.items() if isinstance(games, dict) else ()):
            if not (_int(ident) and isinstance(g, dict)):
                continue
            row = {'end': max(0, _int(g.get('end'))), 'before': max(0, _int(g.get('before'))), 'plays': []}
            for p in g.get('plays') if isinstance(g.get('plays'), list) else ():
                if isinstance(p, list) and len(p) == 3 and 0 < _int(p[0]) <= _int(p[1]) and 0 <= _int(p[2]) <= LONGEST:
                    row['plays'].append([_int(x) for x in p])
            steam = g.get('steam')
            if isinstance(steam, list) and len(steam) == 2:
                row['steam'] = [_int(x) for x in steam]
            self.games[str(_int(ident))] = row
        waiting = raw.get('waiting')
        self.waiting = [w for w in (waiting if isinstance(waiting, list) else ()) if isinstance(w, dict) and _int(w.get('appid')) and
                        UNIT.match(str(w.get('unit') or '')) and re.fullmatch(r'[0-9a-f]{32}', str(w.get('boot') or '')) and
                        _int(w.get('at')) > 0 and isinstance(w.get('mono'), (int, float))]

    def _save(self):
        if not self.path:
            return
        while len(self.games) > MOST_GAMES:   # the games left the longest ago first, one with minutes of its own last
            old = min(self.games, key=lambda k: (bool(self.games[k]['plays'] or self.games[k]['before']), self.games[k]['end']))
            del self.games[old]
        tmp = ''
        try:
            fd, tmp = tempfile.mkstemp(prefix=NAME + '.', suffix='.tmp', dir=os.path.dirname(self.path))
            with os.fdopen(fd, 'w', encoding='utf-8') as f:
                json.dump({'games': self.games, 'waiting': self.waiting}, f, separators=(',', ':'))
                f.flush()
                os.fsync(f.fileno())
            os.replace(tmp, self.path)
            tmp = ''
        except OSError:
            pass
        finally:
            if tmp:
                try:
                    os.unlink(tmp)
                except OSError:
                    pass

    # ---- what is known
    def _game(self, appid):
        return self.games.setdefault(str(appid), {'end': 0, 'before': 0, 'plays': []})

    def _left(self, game, end):
        """The game was left at `end`: the latest counts, unless what was kept is in the future (the clock was set back)."""
        now = self.clock()
        if end <= now + 60 and (end > game['end'] or game['end'] > now + 60):
            game['end'] = int(end)

    @staticmethod
    def _beyond(game, start, end, seconds):
        """The seconds of a session Steam did not count: without the part it saw itself."""
        steam = game.get('steam')
        return max(0, int(seconds) - (_span(start, end, *steam) if steam else 0))

    def add(self, appid, start, end, seconds=None):
        """A session played without Steam, once: one that overlaps a session kept is that same one."""
        start, end = int(start), int(end)
        seconds = max(0, end - start) if seconds is None else seconds
        if end < start:   # the clock was set back meanwhile: the end is the moment said, the time spent comes from the other clock
            start = end
        if start <= 0 or not 0 <= seconds <= LONGEST:
            return False
        game = self._game(appid)
        if any(p[0] <= end and start <= p[1] for p in game['plays']):
            return False
        game['plays'].append([start, end, self._beyond(game, start, end, seconds)])
        game['plays'].sort()
        while len(game['plays']) > MOST_PLAYS:
            game['before'] += game['plays'].pop(0)[2]
        self._left(game, end)
        return True

    def told(self, appid, start, end):
        """Steam told the end of a shortcut it had started: when it was left. Its minutes are Steam's own."""
        appid, start, end = _int(appid), _int(start), _int(end)
        with self.lock:
            if appid > 0 and 0 < start <= end <= self.clock() + 60 and end - start <= LONGEST:
                game = self._game(appid)
                game['steam'] = [start, end]
                self._left(game, end)
                self._save()
            return self._public()

    def _public(self):
        now = self.clock()
        out = {}
        for ident, g in self.games.items():
            end = g['end'] if g['end'] <= now + 60 else 0
            minutes = (g['before'] + sum(p[2] for p in g['plays'])) // 60
            if end or minutes:
                out[ident] = {'end': end, 'minutes': minutes}
        return {'games': out, 'running': bool(self.waiting)}

    # ---- the sessions Steam did not see
    def _end_of(self, w):
        """The end of a session begun: (end, seconds), None while it runs, False when nothing says it."""
        found = self.read([f"_BOOT_ID={w['boot']}", f"USER_UNIT={w['unit']}"])
        for entry in found:
            at, mono = _moment(entry)
            if entry.get('MESSAGE_ID') in ENDED and mono >= w['mono']:
                return at, mono - w['mono']
        here = self.boot_id()
        if not here or w['boot'] == here:
            return None if self.active(w['unit']) else False
        # that boot ended without a word on the game: the last thing it kept
        last = [_moment(e) for e in self.read([f"_BOOT_ID={w['boot']}", '-n', '1'])]
        return (last[-1][0], last[-1][1] - w['mono']) if last and last[-1][1] >= w['mono'] else False

    def _settle(self):
        """What was still running when it was last looked at. Whether something changed."""
        rest = []
        for w in self.waiting:
            end = self._end_of(w)
            if end is None:
                rest.append(w)
            elif end:
                self.add(_int(w['appid']), w['at'], end[0], end[1])
        changed = rest != self.waiting
        self.waiting = rest
        return changed

    def _begun(self, launched):
        """The game's unit started right after this launch, or None."""
        found = self.read([f'--since=@{launched - 1}', f'--until=@{launched + AFTER + 1}', f'MESSAGE_ID={STARTED}', 'JOB_TYPE=start'])
        for entry in found:
            unit = str(entry.get('USER_UNIT') or '')
            at, mono = _moment(entry)
            if UNIT.match(unit) and launched <= at <= launched + AFTER and re.fullmatch(r'[0-9a-f]{32}', str(entry.get('_BOOT_ID') or '')):
                return {'unit': unit, 'boot': entry['_BOOT_ID'], 'at': at, 'mono': mono}
        return None

    def ask(self, launches=None):
        """`launches`: [[appid, when Steam launched it], …], the shortcuts launched last (never one launched for a trial: the page
        leaves it out). What is known of every game afterwards."""
        now = self.clock()
        wanted = {}
        for one in list(launches or [])[:MOST_ASKED]:
            appid, at = (_int(one[0]), _int(one[1])) if isinstance(one, (list, tuple)) and len(one) == 2 else (0, 0)
            if appid > 0 and now - OLDEST < at <= now + 60:
                wanted[appid] = at
        with self.lock:
            changed = self._settle()
            for appid, at in wanted.items():
                if (appid, at) in self.nothing or any(_int(w['appid']) == appid and at <= w['at'] <= at + AFTER for w in self.waiting):
                    continue
                if any(at <= p[0] <= at + AFTER for p in self.games.get(str(appid), {}).get('plays', ())):
                    continue
                begun = self._begun(at)
                # the unit of another shortcut launched in between is that one's
                if begun and any(at < other <= begun['at'] for mate, other in wanted.items() if mate != appid):
                    begun = None
                if begun:
                    self.waiting = (self.waiting + [{'appid': appid, **begun}])[-4:]
                    self._settle()
                    changed = True
                elif now > at + AFTER:
                    self.nothing.add((appid, at))
            if changed:
                self._save()
            return self._public()
