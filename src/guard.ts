// NovaHome takes Steam's home route; an error while it draws must give the console
// back its own home, never Decky's error page or a black screen. The boundary (homeGuard.tsx) calls `failed` once per
// error: the first one in this session gives the route back to Steam (`release`, the same as « NovaHome as home screen »
// off, without saving the choice: the next start of the plugin tries NovaHome again) and says so in one short
// notification. A second error before the route is back changes nothing more.
// Nothing here imports Steam or Decky: this file also runs as it is under Node.

export type Guard = { failed: (error: unknown) => boolean; down: () => boolean; reset: () => void };
export type GuardSay = { title: string; body: string };

/** The words of the notification, in the console's language. */
export const said = (french: boolean): GuardSay => (french
  ? { title: 'Accueil de Steam rétabli', body: 'L’accueil de la console a rencontré une erreur : celui de Steam le remplace jusqu’au prochain démarrage.' }
  : { title: 'Steam’s home is back', body: 'The console’s home ran into an error: Steam’s home replaces it until the next start.' });

/** A short line about the error for the log: its message only, never a stack or a path of the console. */
export function brief(error: unknown): string {
  try {
    const m = typeof error === 'string' ? error : (error as any)?.message;
    return String(m || 'error').replace(/\/home\/[^\s/]+/g, '~').replace(/\s+/g, ' ').trim().slice(0, 160);
  } catch { return 'error'; }
}

export function guard(release: () => void, notify: (s: GuardSay) => void, french: boolean, log: (line: string) => void = () => undefined): Guard {
  let off = false;
  return {
    failed(error: unknown) {
      try { log(brief(error)); } catch { /* no log */ }
      if (off) return false;
      off = true;
      try { release(); } catch { /* the route stays as it is */ }
      try { notify(said(french)); } catch { /* no toaster */ }
      return true;
    },
    down: () => off,
    reset() { off = false; },
  };
}
