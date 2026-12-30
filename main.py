"""NovaHome's backend says which version runs, and which of GameDeck's games on the home are not installed: Steam
takes every non-Steam shortcut for installed, GameDeck's launcher file tells (see novahome.gamedeck). Everything else
NovaHome shows comes from Steam itself. NovaHome updates itself from its releases (novahome.selfupdate, the
same module as MediaDeck's and ConsoleDeck's). The call bubble over a game is drawn by the frontend
(src/bubbleView.tsx); the backend no longer starts any window. « What's new » (novahome.news), when chosen."""
import _thread
import asyncio
import os
import signal
import sys
import time

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'py_modules'))

import decky  # noqa: E402

# The self-update first (standard library only): a release whose own modules are broken still starts this much, and is
# offered back (see selfupdate.py).
from novahome.selfupdate import SelfUpdateRpc, SelfUpdater  # noqa: E402

try:
    from novahome import __version__  # noqa: E402
    from novahome.gamedeck import not_installed as _not_installed  # noqa: E402
    from novahome.shortcuts import missing as _missing  # noqa: E402
    from novahome.matrix_store import PhoneDoor, Store, firewall  # noqa: E402
    from novahome.idle_lock import IdleLock  # noqa: E402
    from novahome import weather as _weather  # noqa: E402
    from novahome.news import News  # noqa: E402
    from novahome import locks as _locks  # noqa: E402
    from novahome import steamstore as _steamstore  # noqa: E402
    from novahome.storecache import StoreCache  # noqa: E402
    from novahome import skullkey as _skullkey  # noqa: E402
    from novahome.pagekeys import PageKeys  # noqa: E402
    from novahome.mic import Mic  # noqa: E402
    from novahome.plays import Plays  # noqa: E402
    BROKEN = ''
except Exception as _exc:  # noqa: BLE001 — told to the updater
    BROKEN = f'{type(_exc).__name__}: {_exc}'

# The default source of the updates: NovaHome's public repository.
UPDATES = {'provider': 'github', 'server': '', 'owner': 'GaetRekt', 'repo': 'NovaHome'}


async def _emit(payload):
    await decky.emit('selfupdate', payload)


END_WAIT = 2.5   # seconds given to the end of the plugin: Decky kills it after five


def _end(plugin):
    """The end of the plugin, once whatever asks for it (Decky's unload, or the signal below): never awaiting anything. Awaiting
    threads here left the 0.52.3 plugin killed on the console before its end ran (27/12/2026), while these steps took 0.1 s. What
    matters comes first: Découvrir's last facts (held back by the 20 s between two writes), the microphone given back; the parts
    that may wait on the system come last (systemd-inhibit up to 3 s, a key chord opening the Discord page's socket up to 9 s),
    and both end with the process anyway: the idle lock's pipe closes, so does the socket. A part that fails never stops the next."""
    if getattr(plugin, 'ended', False):
        return
    plugin.ended = True
    ends = (('store_cache', lambda o: o.save(force=True)), ('updater', lambda o: o.stop()), ('mic', lambda o: o.restore()),
            ('door', lambda o: o.close()), ('idle', lambda o: o.release()), ('page_keys', lambda o: o.close()))
    for name, end in ends:
        part = getattr(plugin, name, None)
        if part is not None:
            try:
                end(part)
            except Exception:  # noqa: BLE001 — a disk that refuses (Découvrir asks Steam again), a closed socket
                pass


def _end_on_sigterm(plugin):
    """Decky stops a plugin by SIGTERM, then closes its socket; its own handler waits for the loop's next turn. When the socket's
    end is read first, Decky's reading loop turns without ever giving the hand back: `_unload` never runs, and the plugin is killed
    five seconds later. A handler of Python's own runs between two instructions, whatever the loop does. It takes the place of
    Decky's for this signal: `_unload`'s work, then the end (an uninstall has nothing more to do here: no `_uninstall`)."""
    asked = []

    def stop(_signum, _frame):
        if asked:
            return
        asked.append(True)
        began, done = time.monotonic(), _thread.allocate_lock()
        done.acquire()

        def work():
            try:
                _end(plugin)
            finally:
                done.release()
        # a bare thread: threading's own start takes a lock the interrupted code may hold
        _thread.start_new_thread(work, ())
        ended = done.acquire(timeout=END_WAIT)
        try:
            decky.logger.info(f"NovaHome stopped: {'everything put away' if ended else 'not everything put away'} in {time.monotonic() - began:.1f} s")
        except Exception:  # noqa: BLE001 — a log that refuses never holds the end
            pass
        os._exit(0)
    try:
        signal.signal(signal.SIGTERM, stop)
    except ValueError:   # not the main thread: Decky's handler stays
        pass


class Plugin(SelfUpdateRpc):
    async def _main(self):
        self.ended = False
        _end_on_sigterm(self)
        self.updater = SelfUpdater.for_plugin(decky, 'NovaHome', UPDATES, required=('py_modules/novahome/selfupdate.py',))
        # Plugin._start(self): the same call whether Decky gives an instance or the class itself
        await self.updater.start_plugin(lambda: Plugin._start(self), BROKEN, emit=_emit)

    async def _start(self):
        # Matrix — the session kept in the settings folder (0600), the phone's one-shot door
        self.matrix = Store(decky.DECKY_PLUGIN_SETTINGS_DIR)
        self.door = PhoneDoor()
        self.idle = IdleLock('NovaHome')   # « in use » during a call (ConsoleDeck never restarts over it)
        self.news = News(decky.DECKY_PLUGIN_RUNTIME_DIR)   # « What's new », kept 6 h (news.py)
        # Découvrir: Steam's shelves and the facts of its games, kept 6 h in memory and on disk (steamstore.py, storecache.py)
        self.store_cache = StoreCache(decky.DECKY_PLUGIN_RUNTIME_DIR)
        self.steam_featured = _steamstore.Featured(cache=self.store_cache)
        # on disk only what the public shelves show (never a game searched for, never a game owned)
        self.steam_details = _steamstore.Details(cache=self.store_cache, public=self.steam_featured.public)
        self.steam_genres = _steamstore.Browse(cache=self.store_cache)
        self.steam_facts = _steamstore.Facts()
        self.steam_sheets = _steamstore.Sheets(facts=self.steam_facts)
        self.page_keys = PageKeys()   # Discord's page: three key chords and the wheel (pagekeys.py), nothing before one is pressed
        self.mic = Mic()   # a call on that page, and the console's microphone (mic.py)
        self.plays = Plays(decky.DECKY_PLUGIN_RUNTIME_DIR)   # when a game without Steam was left, the minutes Steam missed (plays.py)

    async def _unload(self):
        # In one step, never suspended (see _end)
        _end(self)

    async def version(self):
        return __version__

    async def not_installed(self, exes):
        return await asyncio.to_thread(_not_installed, exes)

    async def missing_exes(self, exes):
        """Which shortcut targets no longer exist (the home leaves those shortcuts out; nothing is changed)."""
        return await asyncio.to_thread(_missing, exes)

    # ---- the games without Steam: when each was really left, and the minutes played while Steam was stopped (plays.py)
    async def plays_ask(self, launches=None):
        return await asyncio.to_thread(self.plays.ask, launches)

    async def plays_told(self, appid, start, end):
        return await asyncio.to_thread(self.plays.told, appid, start, end)

    # ---- Matrix: the page asks; the token stays between the backend and the page that signs in with it
    async def matrix_state(self):
        return self.matrix.public()

    async def matrix_session(self):
        """The session itself, for the page's Matrix engine only (never shown, never logged)."""
        d = self.matrix.read()
        return d['session'] if d['enabled'] else None

    async def matrix_save(self, session):
        self.matrix.write(session=session, enabled=True)
        return self.matrix.public()

    async def matrix_set(self, enabled=None, server=None):
        change = {}
        if enabled is not None:
            change['enabled'] = bool(enabled)
        if server is not None:
            change['server'] = str(server)[:200]
        self.matrix.write(**change)
        return self.matrix.public()

    async def matrix_forget(self):
        self.matrix.forget()
        return self.matrix.public()

    async def matrix_door_open(self):
        url = await asyncio.to_thread(self.door.open)
        return {'url': url, 'firewall': await asyncio.to_thread(firewall), 'port': self.door.server.server_address[1] if self.door.server else 0}

    async def matrix_door_take(self):
        return {'token': self.door.take(), 'waiting': self.door.waiting}

    async def matrix_door_close(self):
        self.door.close()
        return True

    # ---- the weather, when chosen (weather.py: Open-Meteo, its two hosts only; silent on errors)
    async def weather_find(self, name, lang='fr'):
        return await asyncio.to_thread(_weather.find, name, lang)

    async def weather_now(self, lat, lon, unit='c'):
        return await asyncio.to_thread(_weather.now, lat, lon, unit)

    # ---- « What's new », when chosen (news.py: Steam's public news and the feeds added by hand; the page asks only
    # while the home is shown and no game runs)
    # ---- « Découvrir », the merged store. Steam's public store (steamstore.py: a search never kept, the new releases
    # kept 6 h) and SkullKey's library read only (skullkey.py: two tables of its databases, never a sign-in file)
    async def store_search(self, q, lang='fr', cc=''):
        try:
            return {'ok': True, 'items': await asyncio.to_thread(_steamstore.search, q, lang, cc)}
        except Exception:  # noqa: BLE001 — offline or Steam's answer changed: no result, said calmly by the page
            return {'ok': False, 'items': []}

    # `force`: « Réessayer » and « Interroger les sources à nouveau », or the network back: a failure is not waited for
    async def store_featured(self, lang='fr', cc='', force=False):
        return await asyncio.to_thread(self.steam_featured.get, lang, cc, force is True)

    async def store_browse(self, ident, lang='fr', cc='', force=False):
        # one of Découvrir's genres, or Steam's free games (steamstore.LISTS); `ok` false when Steam did not answer (the list kept
        # from before is given all the same)
        try:
            items, ok = await asyncio.to_thread(self.steam_genres.ask, str(ident), lang, cc, force is True)
            return {'ok': ok, 'items': items}
        except Exception:  # noqa: BLE001 — never an error for the page
            return {'ok': False, 'items': []}

    async def store_details(self, ids, lang='fr', cc='', force=False):
        # what the scene says of Steam's games (steamstore.details): asked in batches by the page for a shelf drawn, never
        # per press; `ok` false when a call failed (the games known are given all the same, the others asked again soon)
        try:
            items, ok = await asyncio.to_thread(self.steam_details.ask, list(ids or [])[:96], lang, cc, force is True)
            return {'ok': ok, 'items': items}
        except Exception:  # noqa: BLE001 — never an error for the page: no facts, said by nothing
            return {'ok': False, 'items': {}}

    async def store_facts(self, ids, lang='fr', cc='', force=False):
        # Steam's own genres and Metacritic's score (steamstore.facts: its store page), asked for the tile engaged and the
        # sheet opened, a few games a call, kept 6 h in memory only; `ok` false when a call failed
        try:
            items, ok = await asyncio.to_thread(self.steam_facts.ask, list(ids or [])[:16], lang, cc, force is True)
            return {'ok': ok, 'items': items}
        except Exception:  # noqa: BLE001 — never an error for the page
            return {'ok': False, 'items': {}}

    async def store_sheet(self, appid, lang='fr', cc='', force=False):
        # what a game's sheet alone says (steamstore.sheet: languages, long description, add-ons and their prices): asked
        # once when the sheet opens, kept 6 h in memory only; {} when Steam cannot answer
        try:
            sheet, ok = await asyncio.to_thread(self.steam_sheets.ask, int(appid), lang, cc, force is True)
            return {'ok': ok, 'sheet': sheet}
        except Exception:  # noqa: BLE001 — never an error for the page
            return {'ok': False, 'sheet': {}}

    async def skullkey_library(self, account=''):
        try:
            return await asyncio.to_thread(_skullkey.library, decky.DECKY_USER_HOME, account)
        except Exception:  # noqa: BLE001 — its database busy, or its files changed: not « no game » (the page keeps what it shows)
            return None

    async def news_list(self, apps, feeds):
        return await asyncio.to_thread(self.news.listing, apps, feeds)

    async def news_read(self, ident):
        return await asyncio.to_thread(self.news.read, ident)

    async def news_check(self, url):
        return await asyncio.to_thread(self.news.check, url)

    # ---- Discord's page (src/discord.ts): what Steam's on-screen keyboard cannot press there
    async def discord_key(self, name):
        return await asyncio.to_thread(self.page_keys.press, name)

    async def discord_scroll(self, dy, width, height):
        return await asyncio.to_thread(self.page_keys.scroll, dy, width, height)

    async def discord_call(self, apart=False):
        return await asyncio.to_thread(self.mic.state, apart is True)

    async def discord_mute(self, on):
        return await asyncio.to_thread(self.mic.mute, on is True)

    async def discord_mic_back(self):
        return await asyncio.to_thread(self.mic.restore)

    async def discord_done(self):
        # off Decky's loop: a chord opening the page's socket holds the lock up to 9 s, and every other call would wait
        await asyncio.to_thread(self.page_keys.close)
        return True

    # ---- what the other plugins hold (a friend's online game through DeckLink, a SplitDeck session, a transfer),
    # read from logind's locks for the Power sheet (locks.py: read only)
    async def power_locks(self):
        return await asyncio.to_thread(_locks.held)

    # ---- the console is in use during a call (idle_lock.py)
    async def in_use(self, on, why=''):
        # off Decky's loop: the release waits for systemd-inhibit up to 3 s, and a hold waits for that release
        return await asyncio.to_thread(self.idle.hold, why or 'Appel') if on else await asyncio.to_thread(self.idle.release)
