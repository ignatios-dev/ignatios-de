// Datenzugriff: eine JSON-Datei pro Kategorie, erzeugt von scripts/filmrad/build.mjs.

import { MAX_AGE_DAYS } from "./config.js";

const BASE = new URL("../data/", import.meta.url);
const cache = new Map();

export function isExpired(generatedAt, now = Date.now()) {
  const age = now - Date.parse(generatedAt);
  return !(age < MAX_AGE_DAYS * 86_400_000); // auch bei fehlendem Datum abgelaufen
}

async function fetchCategory(id) {
  const response = await fetch(new URL(`${encodeURIComponent(id)}.json`, BASE), { cache: "no-cache" });
  if (!response.ok) throw new Error(`Filmdaten ${id}: HTTP ${response.status}`);
  const { generatedAt, films } = await response.json();
  if (isExpired(generatedAt)) throw new Error(`Filmdaten ${id}: älter als ${MAX_AGE_DAYS} Tage`);
  const absolute = (path) => (path ? new URL(path, BASE).href : null);
  return films.map((film) => ({ ...film, poster: absolute(film.poster), posterThumb: absolute(film.posterThumb) }));
}

export function loadCategory(id) {
  if (!cache.has(id)) {
    const pending = fetchCategory(id);
    pending.catch(() => cache.delete(id)); // nächster Versuch lädt neu
    cache.set(id, pending);
  }
  return cache.get(id);
}
