// Zentrale Konfiguration. Frei von DOM-Zugriffen: Die Seite liest hier die
// Kategorien, scripts/filmrad/build.mjs zusätzlich die TMDB-Abfragen dazu.

/** So viele Filme holt der Build je Kategorie. */
export const FILMS_PER_CATEGORY = 100;

/** Gilt für jede Abfrage: keine Adult-Titel, keine Kurzfilme, Dokus, Konzerte oder TV-Filme. */
export const BASE_QUERY = {
  include_adult: "false",
  include_video: "false",
  "with_runtime.gte": "60",
  without_genres: "99,10402,10770",
  sort_by: "vote_average.desc",
};

export const CATEGORIES = [
  { id: "bestbewertet", label: "Bestbewertet", query: { "vote_count.gte": "5000" } },
  { id: "horror", label: "Horror", query: { with_genres: "27", "vote_count.gte": "1500" } },
  { id: "scifi", label: "Sci-Fi", query: { with_genres: "878", "vote_count.gte": "2500" } },
  { id: "thriller", label: "Thriller", query: { with_genres: "53", "vote_count.gte": "2500" } },
  { id: "komoedie", label: "Komödie", query: { with_genres: "35", "vote_count.gte": "2500" } },
  { id: "action", label: "Action", query: { with_genres: "28", "vote_count.gte": "3000" } },
  { id: "animation", label: "Animation", query: { with_genres: "16", "vote_count.gte": "1500" } },
  { id: "drama", label: "Drama", query: { with_genres: "18", "vote_count.gte": "3000" } },
  { id: "80er", label: "80er", query: { "primary_release_date.gte": "1980-01-01", "primary_release_date.lte": "1989-12-31", "vote_count.gte": "1000" } },
  { id: "90er", label: "90er", query: { "primary_release_date.gte": "1990-01-01", "primary_release_date.lte": "1999-12-31", "vote_count.gte": "1500" } },
  { id: "unter-100", label: "Unter 100 Minuten", query: { "with_runtime.lte": "99", "vote_count.gte": "2000" } },
  { id: "geheimtipps", label: "Geheimtipps", query: { "vote_average.gte": "7.2", "vote_count.gte": "200", "vote_count.lte": "900" } },
];

/** So viele verschiedene Filme liegen höchstens im Stapel. */
export const DECK_SIZE = 10;

/** Mit weniger Karten gibt es keinen Stapel, dann liegt jeder Film gleich oft drin. */
export const MIN_CARDS = 6;

/** TMDB erlaubt höchstens 6 Monate Vorhaltung. Vorher zeigt die Seite nichts mehr an. */
export const MAX_AGE_DAYS = 170;
