// Zugriff auf TMDB und Umwandlung in das Datenmodell des Filmrads.

const API = "https://api.themoviedb.org/3";
const IMAGES = "https://image.tmdb.org/t/p/w780";
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/** Holt eine Antwort und wiederholt bei Drosselung, Serverfehlern und Netzproblemen. */
export async function request(url, options = {}, { attempts = 5, fetcher = fetch, pause = sleep } = {}) {
  const label = new URL(url).pathname; // ohne Query, dort kann der Key stehen
  for (let attempt = 1; ; attempt++) {
    let problem;
    let delay = 500 * 2 ** attempt;
    try {
      const response = await fetcher(url, { ...options, signal: AbortSignal.timeout(20_000) });
      if (response.ok) return response;
      problem = Object.assign(new Error(`${label}: HTTP ${response.status}`), { status: response.status });
      if (response.status !== 429 && response.status < 500) throw problem;
      delay = Math.max(delay, Number(response.headers.get("retry-after") ?? 0) * 1000);
    } catch (error) {
      if (error === problem) throw error;
      problem = new Error(`${label}: ${error.message}`);
    }
    if (attempt >= attempts) throw problem;
    await pause(Math.min(delay, 30_000));
  }
}

/** Wie in sync-films.mjs: v3-Key oder v4-Token. */
export function createTmdb(key) {
  const headers = { accept: "application/json" };
  if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`;
  return {
    async json(endpoint, params = {}) {
      const url = new URL(API + endpoint);
      for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);
      if (!headers.Authorization) url.searchParams.set("api_key", key);
      return (await request(url, { headers })).json();
    },
    async image(path) {
      return Buffer.from(await (await request(IMAGES + path)).arrayBuffer());
    },
  };
}

const translation = (movie, language) =>
  movie.translations?.translations?.find((entry) => entry.iso_639_1 === language)?.data ?? {};

/** FSK aus den deutschen Freigaben, Kinostart vor den übrigen. */
export function germanRating(movie) {
  const releases = movie.release_dates?.results?.find((entry) => entry.iso_3166_1 === "DE")?.release_dates ?? [];
  const valid = releases.filter(({ certification }) => ["0", "6", "12", "16", "18"].includes(certification));
  return (valid.find(({ type }) => type === 3) ?? valid[0])?.certification ?? null;
}

/** Erwartet /movie/{id} mit language=de-DE und credits, release_dates, translations. */
export function toFilm(movie) {
  const en = translation(movie, "en");
  const titleEn = en.title || (movie.original_language === "en" ? movie.original_title : null);
  // Ohne deutschen Titel liefert TMDB den Originaltitel, auch in fremder Schrift
  const readable = /\p{Script=Latin}|\d/u.test(movie.title ?? "");
  return {
    tmdbId: movie.id,
    title: (readable && movie.title) || titleEn || movie.title || movie.original_title,
    titleEn: titleEn || null,
    originalTitle: movie.original_title,
    year: Number(movie.release_date?.slice(0, 4)) || null,
    runtime: movie.runtime || null,
    genres: (movie.genres ?? []).map(({ name }) => name),
    directors: (movie.credits?.crew ?? []).filter(({ job }) => job === "Director").map(({ name }) => name),
    cast: (movie.credits?.cast ?? []).slice(0, 3).map(({ name }) => name),
    overview: movie.overview || en.overview || null,
    tagline: movie.tagline || en.tagline || null,
    voteAverage: movie.vote_average ?? null,
    fsk: germanRating(movie),
  };
}
