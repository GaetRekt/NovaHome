"""« The console is in use », as MediaDeck says it during a film: while a call goes on, the plugin holds an « idle » lock
of systemd-logind (`systemd-inhibit --what=idle --mode=block`). ConsoleDeck reads these locks and never installs, restarts
or puts the console to sleep over them; any other program that respects logind does the same. The lock is a child process
that reads a pipe the plugin holds: it ends with `release()`, and by itself when the plugin goes, killed included (the pipe
closes) — never a console « in use » for nobody. A console without systemd-inhibit simply has no lock (nothing breaks)."""
import os
import shutil
import subprocess
import threading


class IdleLock:
    def __init__(self, who, start=subprocess.Popen):
        self.who = str(who)
        self.start = start
        self.proc = None
        self.lock = threading.Lock()

    @property
    def held(self):
        return self.proc is not None and self.proc.poll() is None

    def hold(self, why):
        with self.lock:
            if self.held:
                return True
            exe = shutil.which('systemd-inhibit', path='/usr/bin:/bin')
            if not exe:
                return False
            env = {'PATH': '/usr/bin:/bin'}
            runtime = os.environ.get('XDG_RUNTIME_DIR') or f'/run/user/{os.getuid()}'
            if os.path.isdir(runtime):
                env['XDG_RUNTIME_DIR'] = runtime
            try:
                self.proc = self.start([exe, '--what=idle', f'--who={self.who}', f'--why={str(why)[:80]}', '--mode=block', 'cat'],
                                       stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, env=env)
                return True
            except OSError:
                self.proc = None
                return False

    def release(self):
        with self.lock:
            proc, self.proc = self.proc, None
            if proc is not None and proc.stdin:
                try:
                    proc.stdin.close()
                except OSError:
                    pass
            if proc is not None and proc.poll() is None:
                proc.terminate()
                try:
                    proc.wait(timeout=3)
                except subprocess.TimeoutExpired:
                    proc.kill()
        return True
