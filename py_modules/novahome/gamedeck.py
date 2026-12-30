"""GameDeck's games that are not installed.

GameDeck shows its catalogue in Steam as non-Steam shortcuts. Steam takes every shortcut for installed, so the home
needs another sign. GameDeck gives each catalogue game one launcher, `~/.local/share/gamedeck/launchers/catalog-<id>.sh`,
which is the target of its shortcut. It writes the game's real start into that launcher when the game is installed and
puts back a fixed waiting text when the game is uninstalled. The waiting text starts nothing; it only notes the press
(`steam.catalog_stage` and `waiting_launchers.waiting_text` in GameDeck, unchanged since October 2026). GameDeck itself
recognises a launcher of a game that is not installed by these exact bytes (`waiting_launchers._ours`).

A shortcut counts as not installed only when its target is such a launcher and the file holds exactly that text. Any
doubt leaves the game as it was: an unreadable file, another launcher, a text GameDeck might write some day.
"""
import os
import stat

FOLDER = '/.local/share/gamedeck/launchers'
MOST = 64


def waiting_text(stem):
    """Byte for byte what GameDeck writes for a catalogue game that is not installed (its `waiting_text`)."""
    return ('#!/usr/bin/env bash\nset -e\n'
            'mkdir -p "$HOME/Games/GameDeck/Runtime"\n'
            f'date -Is > "$HOME/Games/GameDeck/Runtime/{stem}-install-required.txt"\n'
            "printf '%s\n' 'GameDeck: ce jeu n’est pas installé; ouvre la fiche et sélectionne Installer.' >&2\n"
            'exit 0\n')


def _stem(name):
    """The name of a catalogue launcher without « .sh », as GameDeck makes it (letters, digits and dashes, lower case,
    at most 60), or None."""
    if not name.endswith('.sh'):
        return None
    stem = name[:-3]
    ok = (stem.startswith('catalog-') and len(stem) <= 60 and stem == stem.lower() and not stem.endswith('-')
          and all(c.isalnum() or c == '-' for c in stem))
    return stem if ok else None


def launcher(exe):
    """The catalogue launcher a shortcut's target names (Steam keeps it in quotes), with its stem; else None."""
    raw = str(exe or '').strip()
    if len(raw) >= 2 and raw[0] == raw[-1] == '"':
        raw = raw[1:-1]
    if not raw.startswith('/') or '\0' in raw:
        return None
    path = os.path.normpath(raw)
    folder, name = os.path.split(path)
    stem = _stem(name)
    if stem is None or not (folder + '/').endswith(FOLDER + '/'):
        return None
    return path, stem


def waiting(exe):
    """True when the shortcut's target is a GameDeck catalogue launcher that holds exactly the waiting text."""
    found = launcher(exe)
    if not found:
        return False
    path, stem = found
    want = waiting_text(stem).encode('utf-8')
    try:
        fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    except OSError:
        return False
    try:
        if not stat.S_ISREG(os.fstat(fd).st_mode):
            return False
        return os.read(fd, len(want) + 1) == want
    except OSError:
        return False
    finally:
        os.close(fd)


def not_installed(exes):
    """For each shortcut target, whether it is a GameDeck game that is not installed (at most 64 asked at once)."""
    if not isinstance(exes, (list, tuple)):
        return []
    return [isinstance(e, str) and waiting(e) for e in exes[:MOST]]
