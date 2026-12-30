import test from "node:test";
import assert from "node:assert/strict";
import { CsvError, parseCsv, readWatched } from "../../public/filmrad/js/csv-import.js";
import { createMatcher, normalizeTitle, toEntries } from "../../public/filmrad/js/title-match.js";
import { withoutSeen } from "../../public/filmrad/js/selection.js";
import { toFilm } from "../../scripts/filmrad/tmdb.mjs";

const HEADER = "Date,Name,Year,Letterboxd URI";

test("CSV: Kommas, Anführungszeichen und Zeilenumbrüche in Feldern", () => {
  assert.deepEqual(parseCsv('a,"b, c","d ""e"" f"\r\n"x\ny",,z'), [["a", "b, c", 'd "e" f'], ["x\ny", "", "z"]]);
  assert.deepEqual(parseCsv("a,b\n\n\nc,d\n"), [["a", "b"], ["c", "d"]]);
  assert.deepEqual(parseCsv('5" Gipfel,x'), [['5" Gipfel', "x"]]);
  assert.deepEqual(parseCsv('a,""\n'), [["a", ""]]);
  assert.throws(() => parseCsv('a,"offen'), CsvError);
});

test("watched.csv: BOM, andere Spaltenfolge und kaputte Zeilen", () => {
  const films = readWatched(`\uFEFF${HEADER}\r\n2024-01-02,"The Good, the Bad and the Ugly",1966,https://boxd.it/x\r\n2024-01-03,Ohne Jahr,,https://boxd.it/y\r\nkurz\r\n`);
  assert.deepEqual(films, [{ name: "The Good, the Bad and the Ugly", year: 1966 }]);
  assert.deepEqual(readWatched("Year,Letterboxd URI,Name\n1999,u,Magnolia"), [{ name: "Magnolia", year: 1999 }]);
});

test("watched.csv: verständliche Fehler bei falschen Dateien", () => {
  assert.throws(() => readWatched("Date,Name,Rating\n1,a,5"), /Es fehlt: Year, Letterboxd URI/);
  assert.throws(() => readWatched(""), CsvError);
  assert.throws(() => readWatched("PK\u0003\u0004…"), /ZIP-Datei/);
  assert.throws(() => readWatched(HEADER), /keine Filme/);
});

test("Titel werden unabhängig von Akzenten, Satz- und Leerzeichen gleich", () => {
  for (const [a, b] of [["Amélie", "AMELIE"], ["Spider-Man: No Way Home", "Spider Man No Way Home"], ["Fast & Furious", "Fast and Furious"], ["WALL·E", "Wall-E"], ["Straße", "Strasse"], ["Ocean’s Eleven", "Ocean's Eleven"], ["Ø", "O"]])
    assert.equal(normalizeTitle(a), normalizeTitle(b), `${a} / ${b}`);
  assert.notEqual(normalizeTitle("Alien"), normalizeTitle("Aliens"));
  assert.notEqual(normalizeTitle("が"), normalizeTitle("か"), "japanische Zeichen bleiben verschieden");
  assert.equal(normalizeTitle("???"), "???");
});

test("Abgleich über alle Titelvarianten und Jahr ±1", () => {
  const film = { tmdbId: 1, title: "Die Verurteilten", titleEn: "The Shawshank Redemption", originalTitle: "Original", year: 1994 };
  const matches = (name, year) => createMatcher(toEntries([{ name, year }]))(film);
  for (const name of ["die verurteilten", "The Shawshank Redemption", "Original"]) assert.ok(matches(name, 1994), name);
  assert.ok(matches("Original", 1993) && matches("Original", 1995));
  assert.ok(!matches("Original", 1992) && !matches("Original", 1996) && !matches("Origin", 1994));
  assert.ok(!createMatcher([])({ ...film, titleEn: null, year: null }));
});

test("Ausblenden kombiniert Gemerkte und Import", () => {
  const films = [1, 2, 3].map((tmdbId) => ({ tmdbId, title: `F${tmdbId}`, year: 2000 }));
  assert.deepEqual(withoutSeen(films, new Set([1]), createMatcher([["f3", 2001]])).map((f) => f.tmdbId), [2]);
  assert.equal(withoutSeen(films, new Set()).length, 3);
});

test("Titel in fremder Schrift werden durch den englischen ersetzt", () => {
  const base = { id: 1, original_language: "ko", original_title: "도가니", translations: { translations: [{ iso_639_1: "en", data: { title: "Silenced" } }] } };
  assert.equal(toFilm({ ...base, title: "도가니" }).title, "Silenced");
  assert.equal(toFilm({ ...base, title: "Der Fall" }).title, "Der Fall");
  assert.equal(toFilm({ ...base, title: "도가니", translations: undefined }).title, "도가니");
});
