"""Shortcuts whose program no longer exists.

The home leaves out a non-Steam shortcut whose target is gone (for instance the
shortcuts of a launcher that has since been removed). Only an
absolute path is judged (a command such as « heroic » or « flatpak run … » is left alone), and never a target on a drive
that is not there: a game on an unplugged disk keeps its tile (GameDeck says « Storage offline » for its own). Reading only: nothing is changed, nothing is removed from Steam.
"""
import os

MOST = 256


def _path(exe):
    raw = str(exe or '').strip()
    if len(raw) >= 2 and raw[0] == raw[-1] == '"':
        raw = raw[1:-1].strip()
    if not raw.startswith('/') or '\0' in raw or len(raw) > 4096:
        return None
    return os.path.normpath(raw)


def drive_root(path, ismount=os.path.ismount):
    """The mount point of a removable drive the path lies under, else None: /run/media/<user>/<label>, /mnt/<label>,
    /media/<label> when it is itself a mount point, else /media/<user>/<label>."""
    parts = path.strip('/').split('/')
    if parts[:2] == ['run', 'media'] and len(parts) > 4:
        return '/' + '/'.join(parts[:4])
    if parts[:1] == ['mnt'] and len(parts) > 2:
        return '/' + '/'.join(parts[:2])
    if parts[:1] == ['media'] and len(parts) > 2:
        one = '/' + '/'.join(parts[:2])
        return one if ismount(one) or len(parts) == 3 else '/' + '/'.join(parts[:3])
    return None


def gone(exe):
    """True when the shortcut's target is an absolute path that no longer exists, on a disk that is there."""
    path = _path(exe)
    if not path:
        return False
    root = drive_root(path)
    if root is not None and not os.path.ismount(root):
        return False           # the drive is not plugged in (or not mounted): offline, not dead
    try:
        return not os.path.exists(path)
    except (OSError, ValueError):
        return False


def missing(exes):
    """For each target (at most MOST), whether its program is gone."""
    return [gone(e) for e in list(exes or [])[:MOST]]
