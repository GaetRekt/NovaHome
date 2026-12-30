"""What the Power sheet must say before Rest, Turn off or Restart, beyond Steam's own game and
download — a game or a transfer of the console's other plugins, which Steam does not see. Each of them holds a lock of
systemd-logind while it works (`systemd-inhibit --what=sleep:idle --mode=block --who=<plugin> --why=<reason>`):

  - DeckLink: « A friend's network game goes through DeckLink » while a friend's online game goes through this console
    (a tunnel open), « Downloading a DeckLink update » while it updates itself;
  - SplitDeck: « Session à plusieurs en cours » (« Session à deux en cours » before) while a game of two to four players runs;
  - ROMDeck: « Transfert de données en cours » while it downloads or copies;
  - GameDeck: « Téléchargement, installation ou déplacement de jeu en cours » (its transfers, also read from its feed).

The locks are only READ, from logind itself (ListInhibitors, the same question as `systemd-inhibit --list`), never taken
nor changed; nothing else of these plugins is read. [] when logind cannot be asked. Nothing here imports Decky: it runs under plain Python as it is."""
import json
import subprocess

KNOWN = ('DeckLink', 'SplitDeck', 'ROMDeck', 'GameDeck')
BUSCTL = ['/usr/bin/busctl', 'call', 'org.freedesktop.login1', '/org/freedesktop/login1',
          'org.freedesktop.login1.Manager', 'ListInhibitors', '--json=short']


def kind(who, why):
    """What a lock of one of these plugins means for the Power sheet: 'online' (a friend's network game through DeckLink),
    'together' (a SplitDeck session), 'retro' (a ROMDeck transfer), 'gamedeck' (a GameDeck transfer), '' otherwise (a
    DeckLink update: nothing a rest or a restart would break for anyone else)."""
    who, why = str(who or ''), str(why or '').lower()
    if who == 'DeckLink':
        return '' if 'update' in why else 'online'
    return {'SplitDeck': 'together', 'ROMDeck': 'retro', 'GameDeck': 'gamedeck'}.get(who, '')


def held(run=None):
    """The kinds of work held now by the console's plugins, each once, in a stable order: e.g. ['online', 'retro']."""
    try:
        out = (run or subprocess.run)(BUSCTL, capture_output=True, text=True, timeout=10).stdout
        rows = json.loads(out).get('data', [[]])[0]
    except (OSError, subprocess.SubprocessError, ValueError, AttributeError, IndexError, TypeError):
        return []
    found = set()
    for r in rows if isinstance(rows, list) else []:
        # (what, who, why, mode, uid, pid)
        if not isinstance(r, list) or len(r) < 4 or r[3] != 'block' or str(r[1]) not in KNOWN:
            continue
        k = kind(r[1], r[2])
        if k:
            found.add(k)
    return [k for k in ('online', 'together', 'retro', 'gamedeck') if k in found]
