// Erzeugt die Filmdaten für /filmrad/.
//
//   node scripts/filmrad/build.mjs [ordner]              echte Daten, braucht TMDB_API_KEY
//   node scripts/filmrad/build.mjs --beispiel [ordner]   erfundene Filme, ohne TMDB
//
// Standardordner ist public/filmrad/data (nicht im Repo, nur für lokal).

import fs from "node:fs/promises";
import path from "node:path";
import { BASE_QUERY, CATEGORIES, FILMS_PER_CATEGORY } from "../../public/filmrad/js/config.js";

const args = process.argv.slice(2);
const sample = args.includes("--beispiel");
const outDir = path.resolve(args.find((arg) => !arg.startsWith("--")) ?? "public/filmrad/data");

if (sample) {
  const source = path.join(import.meta.dirname, "beispiel");
  const { films } = JSON.parse(await fs.readFile(path.join(source, "filme.json"), "utf8"));
  const generatedAt = new Date().toISOString();
  await fs.rm(outDir, { recursive: true, force: true });
  await fs.cp(path.join(source, "posters"), path.join(outDir, "posters"), { recursive: true });
  for (const { id } of CATEGORIES) {
    const list = films.filter((film) => film.categories.includes(id));
    await fs.writeFile(path.join(outDir, `${id}.json`), JSON.stringify({ generatedAt, films: list }));
  }
  console.log(`Beispieldaten liegen in ${outDir}`);
} else {
  const key = process.env.TMDB_API_KEY;
  if (!key) {
    console.error("TMDB_API_KEY fehlt. Für erfundene Beispielfilme: --beispiel");
    process.exit(1);
  }
  // Erst hier laden, damit --beispiel ohne sharp auskommt
  const [{ createTmdb }, { generate }] = await Promise.all([import("./tmdb.mjs"), import("./generate.mjs")]);
  const result = await generate({
    tmdb: createTmdb(key), categories: CATEGORIES, baseQuery: BASE_QUERY, perCategory: FILMS_PER_CATEGORY, outDir,
  });
  console.log(`${result.films} Filme gespeichert, ${result.missingPosters} ohne Poster wegen Fehlern.`);
}
