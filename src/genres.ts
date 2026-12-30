// Découvrir's genres: their order, their names and the words a player types for them. The numbers are Steam's own tags, the same as
// the backend's (steamstore.BY_TAG, read in Steam's public list and tried in a real call). A tag puts games side by side; what a game's
// scene and sheet SAY of its genre stays its store's words (shared/storeText.ts).
// Nothing here imports Steam, Decky or React: this file also runs as it is under Node.

/** `mood`: a way to play together rather than a kind of game; `wide`: so many games bear it that it says little of one. */
export type Genre = { id: string; tag: number; fr: string; en: string; words: readonly string[]; mood?: true; wide?: true };
export const GENRES: readonly Genre[] = [
  { id: 'action', tag: 19, fr: 'Action', en: 'Action', words: ['action', 'beat them all', 'beat em up', 'hack and slash'], wide: true },
  { id: 'adventure', tag: 21, fr: 'Aventure', en: 'Adventure', words: ['aventure', 'adventure', 'point and click'], wide: true },
  { id: 'rpg', tag: 122, fr: 'Jeux de rôle', en: 'Role-playing', words: ['jeu de role', 'jeux de role', 'jdr', 'rpg', 'jrpg', 'role playing', 'role'] },
  { id: 'strategy', tag: 9, fr: 'Stratégie', en: 'Strategy', words: ['strategie', 'strategy', 'tactique', 'tactical', 'rts', '4x'] },
  { id: 'racing', tag: 699, fr: 'Course', en: 'Racing', words: ['course', 'courses', 'course automobile', 'voiture', 'voitures', 'racing', 'race', 'driving', 'conduite'] },
  { id: 'sports', tag: 701, fr: 'Sport', en: 'Sports', words: ['sport', 'sports', 'football', 'foot', 'soccer'] },
  { id: 'platformer', tag: 1625, fr: 'Plateformes', en: 'Platformers', words: ['plateforme', 'plateformes', 'plates formes', 'plate forme', 'platformer', 'platformers', 'platform'] },
  { id: 'shooter', tag: 1774, fr: 'Tir', en: 'Shooters', words: ['tir', 'fps', 'tps', 'shooter', 'shooters', 'shooting', 'shoot em up'] },
  { id: 'fighting', tag: 1743, fr: 'Combat', en: 'Fighting', words: ['combat', 'baston', 'fighting', 'versus'] },
  { id: 'puzzle', tag: 1664, fr: 'Réflexion', en: 'Puzzle', words: ['reflexion', 'puzzle', 'puzzles', 'casse tete', 'enigme', 'enigmes'] },
  { id: 'horror', tag: 1667, fr: 'Horreur', en: 'Horror', words: ['horreur', 'horror', 'survival horror', 'epouvante', 'peur'] },
  { id: 'simulation', tag: 599, fr: 'Simulation', en: 'Simulation', words: ['simulation', 'simulateur', 'simulator', 'gestion', 'management'] },
  { id: 'couch', tag: 7368, fr: 'À plusieurs sur le canapé', en: 'Couch multiplayer', words: ['canape', 'couch', 'ecran partage', 'split screen', 'multijoueur local', 'local multiplayer', 'coop locale', 'local coop', 'local co op', 'a plusieurs', 'party', 'party game'], mood: true },
  { id: 'coop', tag: 3843, fr: 'Coopération en ligne', en: 'Online co-op', words: ['coop', 'co op', 'cooperation', 'cooperatif', 'cooperative', 'coop en ligne', 'online coop', 'online co op'], mood: true },
];
/** Steam's free games: no genre, a list all the same, for « gratuit » typed in the search. */
export const FREE = { id: 'free', fr: 'Gratuits', en: 'Free to play', words: ['gratuit', 'gratuits', 'free', 'free to play', 'f2p'] } as const;
/** The genres the search's empty field proposes. */
export const FIRST = ['action', 'adventure', 'rpg', 'racing', 'platformer', 'couch'] as const;

const plain = (s: string) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
/** What a player types around a genre: « jeux de course », « jeu d’horreur », « racing games ». */
const bare = (q: string) => plain(q).replace(/^jeux? (?:de |d |du |en )?(?=\S)/, '').replace(/ games?$/, '');
/** The list a search names whole (« course », « jeux de course », « coop », « gratuit »), or none: « course » inside a title is a title. */
export function listAsked(q: string): { id: string; fr: string; en: string; genre: boolean } | undefined {
  const all = [plain(q), bare(q)].filter((x) => x.length > 1);
  const named = (l: readonly string[]) => all.some((x) => l.includes(x));
  const g = GENRES.find((x) => named(x.words));
  return g ? { id: g.id, fr: g.fr, en: g.en, genre: true } : named(FREE.words) ? { id: FREE.id, fr: FREE.fr, en: FREE.en, genre: false } : undefined;
}
const byTag = new Map(GENRES.map((g) => [g.tag, g.id])), byId = new Map(GENRES.map((g) => [g.id, g]));
export const genreOf = (id: string) => byId.get(id);
/** The genres of a game by its Steam tags, in their order (the strongest first), the first `most` tags read. */
export const genresOfTags = (tags: Iterable<unknown> | undefined | null, most = 20): string[] => [...new Set([...(tags || [])].slice(0, most).map((t) => byTag.get(Number(t))).filter((x): x is string => !!x))];
/** The genres a source names in words, in either language (« Platformer », « Course », « Role-playing (RPG) »). */
export function genresOfWords(words: readonly string[] | undefined | null): string[] {
  const out = new Set<string>();
  for (const w of words || []) for (const part of [w, ...String(w).split(/[/()]/)]) { const x = plain(part), g = x && GENRES.find((y) => !y.mood && (y.words.includes(x) || plain(y.fr) === x || plain(y.en) === x)); if (g) out.add(g.id); }
  return [...out];
}
/** `more` spread among `list`: one after every `each` of it, what is left at the end. */
export function woven<T>(list: readonly T[], more: readonly T[], each = 4): T[] {
  const wait = [...more], out: T[] = [];
  list.forEach((x, n) => { out.push(x); if ((n + 1) % each === 0 && wait.length) out.push(wait.shift()!); });
  return [...out, ...wait];
}
