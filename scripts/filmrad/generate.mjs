// Baut den kompletten Datensatz. Wirft bei allem, was ein unvollständiges
// Ergebnis bedeuten würde, damit der Workflow dann nichts hochlädt.

import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { toFilm } from "./tmdb.mjs";
import { processPoster } from "./poster.mjs";

/** Arbeitet eine Liste mit begrenzter Parallelität ab. */
export async function mapLimit(items, limit, work) {
  const results = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await work(items[index]);
    }
  }));
  return results;
}

async function discover(tmdb, query, count) {
  const ids = new Set();
  for (let page = 1; ids.size < count; page++) {
    const result = await tmdb.json("/discover/movie", { ...query, language: "de-DE", page: String(page) });
    for (const movie of result.results) if (!movie.adult) ids.add(movie.id);
    if (page >= result.total_pages || result.results.length === 0) break;
  }
  return [...ids].slice(0, count);
}

export async function generate({ tmdb, categories, baseQuery, perCategory, outDir, minimum = 20, now = new Date(), log = console.log }) {
  const lists = await mapLimit(categories, 4, async ({ id, query }) => {
    const ids = await discover(tmdb, { ...baseQuery, ...query }, perCategory);
    if (ids.length < minimum) throw new Error(`Kategorie ${id}: nur ${ids.length} Filme, erwartet mindestens ${minimum}`);
    log(`${id}: ${ids.length} Filme`);
    return ids;
  });

  // Jeder Film wird nur einmal geladen, auch wenn er in mehreren Kategorien steht
  const uniqueIds = [...new Set(lists.flat())];
  await fs.rm(outDir, { recursive: true, force: true });
  await fs.mkdir(path.join(outDir, "posters"), { recursive: true });

  let missingPosters = 0;
  const films = new Map();
  await mapLimit(uniqueIds, 8, async (id) => {
    let movie;
    try {
      movie = await tmdb.json(`/movie/${id}`, { language: "de-DE", append_to_response: "credits,release_dates,translations" });
    } catch (error) {
      if (error.status === 404) return; // seit der Abfrage gelöscht
      throw error;
    }
    if (movie.adult) return;
    const film = { ...toFilm(movie), poster: null, posterThumb: null, color: null };
    if (movie.poster_path) {
      try {
        const { large, thumb, color } = await processPoster(await tmdb.image(movie.poster_path));
        // Neues Poster, neuer Dateiname: so greift kein alter Browser-Cache
        const name = `posters/${id}-${createHash("sha256").update(movie.poster_path).digest("hex").slice(0, 8)}`;
        await fs.writeFile(path.join(outDir, `${name}.webp`), large);
        await fs.writeFile(path.join(outDir, `${name}-klein.webp`), thumb);
        Object.assign(film, { poster: `${name}.webp`, posterThumb: `${name}-klein.webp`, color });
      } catch (error) {
        missingPosters++;
        log(`Poster fehlt für ${id}: ${error.message}`);
      }
    }
    films.set(id, film);
  });

  if (missingPosters > uniqueIds.length * 0.05) throw new Error(`${missingPosters} von ${uniqueIds.length} Postern fehlgeschlagen`);

  const generatedAt = now.toISOString();
  const write = (name, data) => fs.writeFile(path.join(outDir, name), JSON.stringify(data));
  for (const [index, { id }] of categories.entries()) {
    const list = lists[index].map((filmId) => films.get(filmId)).filter(Boolean);
    if (list.length < minimum) throw new Error(`Kategorie ${id}: nach dem Laden nur ${list.length} Filme`);
    await write(`${id}.json`, { generatedAt, films: list });
  }
  await write("meta.json", { generatedAt, films: films.size });
  return { films: films.size, missingPosters };
}
