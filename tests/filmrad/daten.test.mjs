import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { generate } from "../../scripts/filmrad/generate.mjs";
import { dominantColor } from "../../scripts/filmrad/poster.mjs";
import { germanRating, request, toFilm } from "../../scripts/filmrad/tmdb.mjs";
import { isExpired } from "../../public/filmrad/js/data.js";

const poster = await sharp({ create: { width: 780, height: 1170, channels: 3, background: "#c02020" } }).jpeg().toBuffer();
const movie = (id) => ({
  id, title: `Film ${id}`, original_title: `Movie ${id}`, original_language: "en", release_date: "1999-05-01", runtime: 95,
  genres: [{ name: "Drama" }], overview: "", tagline: "", vote_average: 7.5, poster_path: id % 5 ? `/p${id}.jpg` : null,
  credits: { crew: [{ job: "Producer", name: "P" }, { job: "Director", name: "R" }], cast: ["A", "B", "C", "D"].map((name) => ({ name })) },
  release_dates: { results: [{ iso_3166_1: "DE", release_dates: [{ type: 4, certification: "16" }, { type: 3, certification: "12" }] }] },
  translations: { translations: [{ iso_639_1: "en", data: { title: `Movie ${id}`, overview: "English text", tagline: "Hi" } }] },
});

function fakeTmdb(overrides = {}) {
  const calls = { details: [], queries: [] };
  return {
    calls,
    async json(endpoint, params) {
      if (endpoint === "/discover/movie") {
        calls.queries.push(params);
        const start = (params.with_genres === "2" ? 3 : 0) + (Number(params.page) - 1) * 4;
        return { total_pages: 3, results: [1, 2, 3, 4].map((n) => ({ id: start + n, adult: start + n === 8 })) };
      }
      const id = Number(endpoint.split("/").at(-1));
      calls.details.push(id);
      return movie(id);
    },
    image: async () => poster,
    ...overrides,
  };
}

async function run(tmdb) {
  const outDir = path.join(await fs.mkdtemp(path.join(os.tmpdir(), "filmrad-")), "data");
  const options = {
    tmdb, outDir, perCategory: 6, minimum: 3, baseQuery: { include_adult: "false" }, log: () => {},
    categories: [{ id: "a", query: { with_genres: "1" } }, { id: "b", query: { with_genres: "2" } }],
  };
  const read = async (name) => JSON.parse(await fs.readFile(path.join(outDir, name), "utf8"));
  return { result: await generate(options), outDir, read };
}

test("Build lädt jeden Film nur einmal und schreibt Dateien pro Kategorie", async () => {
  const tmdb = fakeTmdb();
  const { read, outDir } = await run(tmdb);
  const [a, b] = [await read("a.json"), await read("b.json")];
  assert.equal(a.films.length, 6);
  assert.ok(b.films.every((film) => film.tmdbId !== 8), "Adult-Titel ausgeschlossen");
  assert.equal(new Set(tmdb.calls.details).size, tmdb.calls.details.length, "keine doppelten Abrufe");
  assert.ok(tmdb.calls.queries.every((query) => query.include_adult === "false"));
  const [first] = a.films;
  assert.match(first.poster, /^posters\/1-[0-9a-f]{8}\.webp$/);
  assert.equal((await sharp(path.join(outDir, first.posterThumb)).metadata()).width, 400);
  assert.equal(a.films.find((film) => film.tmdbId === 5).poster, null);
  assert.ok((await read("meta.json")).films > 6);
});

test("Build bricht ab, statt unvollständige Daten zu liefern", async () => {
  await assert.rejects(run(fakeTmdb({ image: async () => { throw new Error("kaputt"); } })), /Postern fehlgeschlagen/);
  await assert.rejects(run(fakeTmdb({ json: async () => ({ total_pages: 1, results: [{ id: 1 }] }) })), /nur 1 Filme/);
  await assert.rejects(run(fakeTmdb({ json: async () => { throw new Error("HTTP 503"); } })), /503/);
});

test("Datenmodell mit deutschem Text, englischem Ersatz und FSK", () => {
  const film = toFilm(movie(7));
  assert.deepEqual([film.title, film.titleEn, film.originalTitle, film.year], ["Film 7", "Movie 7", "Movie 7", 1999]);
  assert.deepEqual([film.overview, film.tagline, film.fsk], ["English text", "Hi", "12"]);
  assert.deepEqual([film.directors, film.cast], [["R"], ["A", "B", "C"]]);
  assert.equal(germanRating({}), null);
});

test("Dominante Farbe bevorzugt kräftige Töne vor Schwarz", () => {
  const pixels = [...Array(600).fill([5, 5, 5]), ...Array(300).fill([200, 30, 30])].flat();
  assert.equal(dominantColor(pixels), "#c81e1e");
  assert.equal(dominantColor([]), null);
});

test("Abruf wiederholt bei 429, nicht bei 401, und verrät keinen Key", async () => {
  const answers = [429, 503, 200];
  const response = await request("https://x.test/a?api_key=GEHEIM", {}, { pause: async () => {}, fetcher: async () => new Response("{}", { status: answers.shift() }) });
  assert.equal(response.status, 200);
  let calls = 0;
  await assert.rejects(
    request("https://x.test/a?api_key=GEHEIM", {}, { pause: async () => {}, fetcher: async () => (calls++, new Response("", { status: 401 })) }),
    (error) => error.status === 401 && !error.message.includes("GEHEIM"),
  );
  assert.equal(calls, 1);
});

test("Daten verfallen vor Ablauf von 6 Monaten", () => {
  const now = Date.parse("2027-06-30T00:00:00Z");
  assert.equal(isExpired("2027-06-23T00:00:00Z", now), false);
  assert.equal(isExpired("2027-01-01T00:00:00Z", now), true);
  assert.equal(isExpired(undefined, now), true);
});
