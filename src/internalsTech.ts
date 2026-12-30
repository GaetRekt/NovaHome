// « Détails techniques », one press away in the settings — which client of Steam runs, which
// DFL Decky gives, and what the shared steamInternals found this load and how (global, export, scope, alias, none), with
// the time each search took. The words of a function, never a plugin's name. Never a word of it elsewhere.
import { clientKind, deckyDfl, status, type Env } from './ui/steamInternals';

export type TechLine = { label: string; value: string };

/** The lines of the page: the client and the DFL first, then one line per search of this load (the alphabetical order of
 *  their names). `none` is said as it is: what the console could not find shows here first. */
export function internalsLines(fr: boolean, env?: Env): TechLine[] {
  const out: TechLine[] = [];
  try {
    const kind = clientKind(env);
    const client = kind === 'esm' ? (fr ? 'nouveau client (modules ESM)' : 'new client (ESM modules)')
      : kind === 'webpack' ? (fr ? 'ancien client (webpack)' : 'previous client (webpack)') : (fr ? 'inconnu' : 'unknown');
    out.push({ label: fr ? 'Client de Steam' : 'Steam client', value: `${client} · DFL ${deckyDfl(env) || '—'}` });
    const found = Object.entries(status(env)).sort((a, b) => (a[1].via === 'none' ? 0 : 1) - (b[1].via === 'none' ? 0 : 1) || a[0].localeCompare(b[0]));
    for (const [k, f] of found) out.push({ label: k, value: `${f.via}${typeof f.ms === 'number' ? ` · ${String(f.ms).replace('.', fr ? ',' : '.')} ms` : ''}` });
    if (!found.length) out.push({ label: fr ? 'Recherches' : 'Searches', value: fr ? 'aucune encore pendant ce chargement' : 'none yet during this load' });
  } catch { out.push({ label: fr ? 'Client de Steam' : 'Steam client', value: '—' }); }
  return out;
}
