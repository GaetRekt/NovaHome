// Découvrir's search, its words decided once (pure, Node runs it as it is): the recent searches (5 at most, the newest
// first, in Steam's memory only while it runs — never written anywhere), the pale line that says a source did not answer (by its
// place, never a plugin's name; every source silent: offline).

/** The recent searches with `q` added: newest first, each once (case and spaces ignored), 2 characters at least, `most` kept. */
export function recentWith(list: readonly string[], q: string, most = 5): string[] {
  const t = String(q || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  const key = (s: string) => s.toLocaleLowerCase();
  if (t.length < 2) return [...list].slice(0, most);
  return [t, ...list.filter((s) => key(s) !== key(t))].slice(0, most);
}

/** Where the recent searches live: an object on Steam's window, which outlives the plugin (loaded again by an update, turned off
 *  and on) and ends with Steam — never a file nor the browser's storage. What stands there is checked at each reading. */
export function recentSearches(scope: any = globalThis): { list: () => string[]; keep: (l: readonly string[]) => void } {
  const key = Symbol.for('novahome.recentSearches');
  const list = () => { try { const l = scope[key]; return Array.isArray(l) ? l.filter((x: unknown): x is string => typeof x === 'string' && x.length >= 2 && x.length <= 80).slice(0, 5) : []; } catch { return []; } };
  return { list, keep: (l) => { try { scope[key] = [...l]; } catch { /* lasts no longer than the page */ } } };
}

/** The places' words, as the subject of a sentence (« Le Catalogue », « The Catalog »; `many`: a plural one), then where a search goes on. */
const SUBJECT: Record<string, { is: [string, string]; in: [string, string]; many?: true }> = { steam: { is: ['Le Magasin Steam', 'The Steam Store'], in: ['dans le Magasin Steam', 'the Steam Store'] },
  gamedeck: { is: ['Le Catalogue', 'The Catalog'], in: ['dans le Catalogue', 'the Catalog'] }, romdeck: { is: ['Les consoles', 'The consoles'], in: ['dans les consoles', 'the consoles'], many: true },
  skullkey: { is: ['Vos boutiques', 'Your stores'], in: ['dans vos boutiques', 'your stores'], many: true }, freeloader: { is: ['Les jeux offerts', 'The free games'], in: ['dans les jeux offerts', 'the free games'], many: true } };
const joined = (names: string[], fr: boolean) => (names.length < 2 ? names[0] || '' : `${names.slice(0, -1).join(', ')}${fr ? ' et ' : ' and '}${names[names.length - 1]}`);
/** Said while a slower source is still searched: the page goes on without it, its games come in when it answers. '' without any. */
export function lateLine(late: readonly string[], fr: boolean, nbsp = (s: string) => s): string {
  const names = [...new Set(late)].map((id) => SUBJECT[id]?.in[fr ? 0 : 1]).filter(Boolean) as string[];
  return names.length ? nbsp(fr ? `Recherche encore en cours ${joined(names, fr)}` : `Still searching ${joined(names, fr)}`) : '';
}
/** The line under the field for the sources that failed: '' when none did; the offline words when all did. */
export function silentLine(silent: readonly string[], asked: number, fr: boolean, nbsp = (s: string) => s): string {
  const ids = [...new Set(silent)].filter(Boolean);
  if (!ids.length || asked < 1) return '';
  if (ids.length >= asked) return nbsp(fr ? 'Hors ligne : la recherche ne couvre que les jeux déjà connus de la console.' : 'Offline: search only covers games the console already knows.');
  const said = ids.map((id) => SUBJECT[id]).filter(Boolean), names = said.map((x, n) => (n ? x.is[fr ? 0 : 1].replace(/^\S/, (c) => c.toLowerCase()) : x.is[fr ? 0 : 1]));
  if (!names.length) return '';
  const many = names.length > 1 || !!said[0].many;
  return nbsp(fr ? `${joined(names, fr)} ${many ? 'n’ont' : 'n’a'} pas répondu` : `${joined(names, fr)} did not answer`);
}

/** « Pays de la boutique : France (selon la connexion) » — the country's name in the language of Steam (its code when the
 *  name is not known), « inconnu » without a code. */
export function techCountry(cc: string, fr: boolean, nbsp = (s: string) => s): string {
  const code = /^[A-Z]{2}$/.test(String(cc || '')) ? cc : '';
  if (!code) return nbsp(fr ? 'Pays de la boutique : inconnu' : 'Store country: unknown');
  let name = code;
  try { name = new Intl.DisplayNames([fr ? 'fr' : 'en'], { type: 'region' }).of(code) || code; } catch { /* the code */ }
  return nbsp(fr ? `Pays de la boutique : ${name} (selon la connexion)` : `Store country: ${name} (from the connection)`);
}

/** « Données du Magasin Steam lues il y a 12 min » / « Steam Store data read 12 min ago »; « à l’instant » under a minute. */
export function freshWords(at: number, now: number, fr: boolean, nbsp = (s: string) => s): string {
  if (!(at > 0) || !(now >= at)) return '';
  const m = Math.floor((now - at) / 60000), h = Math.floor(m / 60), d = Math.floor(h / 24);
  const when = m < 1 ? (fr ? 'à l’instant' : 'just now') : m < 60 ? (fr ? `il y a ${m} min` : `${m} min ago`) : h < 24 ? (fr ? `il y a ${h} h` : `${h} h ago`)
    : (fr ? `il y a ${d} j` : `${d} d ago`);
  return nbsp(fr ? `Données du Magasin Steam lues ${when}` : `Steam Store data read ${when}`);
}

/** How well a title answers a search, the best first: 0 the same title, 1 the title starts with the words searched, 2 every
 *  word searched is a whole word of it, 3 the rest (a source's own guess: kept, after). `norm`: the store's normaliser. */
export function relevance(q: string, title: string, norm: (s: string) => string): number {
  const a = norm(q), b = norm(title);
  if (!a || !b) return 3;
  if (a === b) return 0;
  if (b.startsWith(a + ' ') || b === a) return 1;
  const words = new Set(b.split(' '));
  return a.split(' ').every((w) => words.has(w)) ? 2 : 3;
}
/** A title that says it is not the game itself: a hack, a demo, a teaser, a prototype, a pack of several. */
const NOT_ITSELF = /(?:^|[^\p{L}\p{N}])(?:hacks?|romhack|demo|démo|teaser|beta|prototype|proto|kiosk|trainer|sampler|bundle|pack|series|unofficial|unlicensed|fan[- ]?game)(?=$|[^\p{L}\p{N}])/iu;
export const notItself = (title: string) => NOT_ITSELF.test(String(title || ''));
/** What the store knows of a result: `pc` a game of the PC, `sold` by a store that names it (a Steam number) or owned, `here` made to
 *  run on this console by the Catalogue, `known` a game somebody identified or dated (a bootleg, a hack or a file nobody
 *  recognised is not), `named` by its number in a base of games, `bare` without a picture. What is not said counts for the game. */
export type Answers<T> = { pc?: (t: T) => boolean; sold?: (t: T) => boolean; here?: (t: T) => boolean; known?: (t: T) => boolean; named?: (t: T) => boolean; bare?: (t: T) => boolean };
/** Of a series this long, a file nobody recognised that bears its bare name (« Zelda » for the Atari 2600, « Mario » for the arcade) is no longer in front. */
export const SERIES = 3;
/** At most this many covers in a row of one line of games (« Mario & Luigi », « Mario Party ») while others wait. */
export const RUN = 3;
/** The line of games a title belongs to, for a search: its words up to the one that follows those searched (« mario & luigi »,
 *  « super mario galaxy », « call of duty black »); the whole title when it says nothing more. */
export function lineOfGames(q: string, title: string, norm: (s: string) => string): string {
  const a = norm(q).split(' ').filter(Boolean), b = norm(title).split(' ').filter(Boolean);
  const at = a.length ? b.findIndex((_, n) => a.every((w, k) => b[n + k] === w)) : -1;
  return at < 0 ? b.join(' ') : b.slice(0, at + a.length + 1).join(' ');
}
/** The same list with never more than RUN of one line in a row while another one waits; the order is kept otherwise. */
export function spreadLines<T>(list: readonly T[], line: (x: T) => string, most = RUN): T[] {
  const wait = [...list], out: T[] = [];
  let last = '', run = 0;
  while (wait.length) {
    const k = run >= most ? wait.findIndex((x) => line(x) !== last) : 0, [x] = wait.splice(k < 0 ? 0 : k, 1), l = line(x);
    run = l === last ? run + 1 : 1; last = l; out.push(x);
  }
  return out;
}
/** « resident evil 1 »: the first game of a series rarely bears its number. When no known game with a picture answers those very words
 *  and one bears the name without it (« Resident Evil »), the name is what is searched. */
export function firstOfSeries<T extends { title: string }>(q: string, tiles: readonly T[], norms: ((s: string) => string)[], is: Answers<T> = {}): string {
  const bare = String(q || '').trim().replace(/\s+(?:1|i)$/i, ''), sure = (t: T) => (is.known?.(t) ?? true) && !is.bare?.(t) && !notItself(t.title);
  if (bare === String(q || '').trim() || bare.length < 3) return q;
  const holds = (w: string, most: number) => tiles.some((t) => sure(t) && norms.some((f) => relevance(w, t.title, f) <= most));
  return !holds(q, 1) && holds(bare, 0) ? bare : q;
}
/** Search results, the game meant first. In order:
 *   0. the very title searched, a known game with its picture (« Undertale »; « Resident Evil 2 (1998) » answers « resident evil 2 »
 *      whole, its year left out: every normaliser given reads the title) — or the only thing that bears that name;
 *   1. the known games whose title holds every word, wherever it stands (« The Legend of Zelda: Ocarina of Time » is as much a
 *      Zelda as « Zelda II », « Super Mario 64 » as much a Mario as « Mario Party »), with their picture, in the order their source
 *      gave, the best known first: those on sale for the PC first when the series is sold there, then what the
 *      Catalogue makes run here, then the consoles' own; the PC games no store names (a fan's) after them when the series is not sold there;
 *   2. those without a picture, those nobody recognised, hacks and demos;  3. what is neither known nor pictured (`files`);
 *   4. a source's own guess, the known games with a picture first;  5. add-ons (`after`).
 *  No line of games takes more than RUN covers in a row (spreadLines). */
export function inTiers<T extends { title: string }>(asks: string, tiles: readonly T[], norms: ((s: string) => string)[], after: (t: T) => number = () => 0, is: Answers<T> = {}): { t: T; tier: number }[] {
  const q = firstOfSeries(asks, tiles, norms, is);
  const asked = notItself(q);
  const all = tiles.map((t, n) => {
    const r = Math.min(...norms.map((f) => relevance(q, t.title, f))), known = is.known?.(t) ?? true, bare = !!is.bare?.(t), pc = !!is.pc?.(t);
    return { t, n, r, a: after(t), pc, sold: pc && (is.sold?.(t) ?? true), here: !!is.here?.(t), named: is.named?.(t) ?? true, sure: known && !bare && (asked || !notItself(t.title)), some: known || !bare };
  });
  const series = all.filter((x) => !x.a && x.sure && (x.r === 1 || x.r === 2)).length >= SERIES;
  const games = all.some((x) => !x.a && x.r <= 2);   // none: the add-on itself was searched
  const tier = (x: (typeof all)[number]) => (x.a ? (games || x.r > 2 ? 5 : 1) : x.r > 2 ? (x.sure ? 4 : 4.5) : x.r === 0 && ((x.sure && (x.named || !series)) || (!series && !all.some((y) => !y.a && y.r === 0 && y.sure))) ? 0 : x.sure ? 1 : x.some ? 2 : 3);
  const placed = all.map((x) => ({ ...x, tier: tier(x) }));
  const best = (sold: boolean) => Math.min(9, ...placed.filter((x) => x.sold === sold && x.tier <= 1).map((x) => x.tier));
  // the series is sold for the PC: a game of it there answers as well as the best one of a console
  const front = best(true) <= best(false) && best(true) < 9;
  const kind = (x: (typeof placed)[number]) => (x.pc ? (x.sold ? 0 : front ? 1 : 4) : x.here ? 2 : 3);
  const place = (x: (typeof placed)[number]) => (front && x.sold && x.tier <= 1 ? -1 : x.tier);
  // among the known games a title that starts with the words is worth no more than another; elsewhere it still tells the better guess
  const close = (x: (typeof placed)[number]) => (x.tier === 1 ? Math.max(2, x.r) : x.r);
  placed.sort((x, y) => place(x) - place(y) || x.tier - y.tier || (x.tier < 4 ? kind(x) - kind(y) : 0) || close(x) - close(y) || x.n - y.n);
  const out: { t: T; tier: number }[] = [], norm = norms[norms.length - 1];
  for (let n = 0; n < placed.length;) {
    let end = n + 1;
    while (end < placed.length && placed[end].tier === placed[n].tier && kind(placed[end]) === kind(placed[n])) end++;
    out.push(...(placed[n].tier === 1 && norm ? spreadLines(placed.slice(n, end), (x) => lineOfGames(q, x.t.title, norm)) : placed.slice(n, end)));
    n = end;
  }
  return out.map((x) => ({ t: x.t, tier: x.tier }));
}
export const byAnswer = <T extends { title: string }>(q: string, tiles: readonly T[], norms: ((s: string) => string)[], after?: (t: T) => number, is?: Answers<T>): T[] => inTiers(q, tiles, norms, after, is).map((x) => x.t);
/** The results as the page shows them: the games, then — behind « Voir aussi N fichiers » — what nobody recognised and has no picture.
 *  Nothing else found: they are all shown. */
export function gamesAndFiles<T>(list: readonly { t: T; tier: number }[]): { games: T[]; files: T[] } {
  const file = (x: { tier: number }) => x.tier === 3 || x.tier === 4.5, games = list.filter((x) => !file(x));
  return games.length ? { games: games.map((x) => x.t), files: list.filter(file).map((x) => x.t) } : { games: list.map((x) => x.t), files: [] };
}
/** The results a player reads: once a game answers the words, an add-on of ANOTHER game is none (a pack of songs that names
 *  « Undertale » in the middle of its own title); those that start with the words stay, at the end. `list` is in order. */
export function withoutOthersAddOns<T extends { title: string }>(q: string, list: readonly T[], norms: ((s: string) => string)[], addOn: (t: T) => boolean): T[] {
  const r = (t: T) => Math.min(...norms.map((f) => relevance(q, t.title, f)));
  return list.some((t) => !addOn(t) && r(t) <= 2) ? list.filter((t) => !addOn(t) || r(t) <= 1) : [...list];
}
