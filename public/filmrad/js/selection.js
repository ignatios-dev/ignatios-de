// Auswahl-Logik ohne DOM-Zugriffe.

/** Gleichverteilte Ganzzahl in [0, max) ohne Modulo-Verzerrung. */
export function randomInt(max, source = (buffer) => crypto.getRandomValues(buffer)) {
  if (!Number.isInteger(max) || max < 1) throw new RangeError("max muss eine positive Ganzzahl sein");
  const limit = Math.floor(2 ** 32 / max) * max;
  const buffer = new Uint32Array(1);
  do source(buffer);
  while (buffer[0] >= limit);
  return buffer[0] % max;
}

export function shuffle(items, random = randomInt) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Blendet gemerkte (`seenIds`) und importierte (`isWatched`) Filme aus. */
export function withoutSeen(films, seenIds, isWatched = () => false) {
  return films.filter((film) => !seenIds.has(film.tmdbId) && !isWatched(film));
}

/** Zieht bis zu `count` Filme und bevorzugt solche, die gerade nicht zu sehen sind. */
export function drawFilms(pool, count, current = [], random = randomInt) {
  const shown = new Set(current.map((film) => film.tmdbId));
  const fresh = shuffle(pool.filter((film) => !shown.has(film.tmdbId)), random);
  const rest = shuffle(pool.filter((film) => shown.has(film.tmdbId)), random);
  return shuffle([...fresh, ...rest].slice(0, count), random);
}

/** Nimmt einen Film aus dem Stapel und besetzt seinen Platz aus dem Pool neu, falls möglich. */
export function replaceFilm(current, removedId, pool, random = randomInt) {
  const shown = new Set(current.map((film) => film.tmdbId));
  const candidates = pool.filter((film) => !shown.has(film.tmdbId));
  const substitute = candidates.length ? candidates[random(candidates.length)] : null;
  return current.flatMap((film) => (film.tmdbId !== removedId ? [film] : substitute ? [substitute] : []));
}

/** Wiederholt alle Filme gleich oft, bis mindestens `minimum` Plätze belegt sind. */
export function fillSlots(films, minimum) {
  if (films.length === 0) return [];
  const rounds = Math.max(1, Math.ceil(minimum / films.length));
  return Array.from({ length: rounds }, () => films).flat();
}
