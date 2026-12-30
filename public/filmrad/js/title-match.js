// Gleicht Filme über Titel und Jahr ab, ohne DOM-Zugriffe.

/** „Amélie: Der Film & mehr“ und „amelie der film and mehr“ werden gleich. */
export function normalizeTitle(title) {
  const lower = title.toLowerCase();
  const plain = lower
    .replace(/ß/g, "ss")
    .replace(/æ/g, "ae")
    .replace(/œ/g, "oe")
    .replace(/ø/g, "o")
    .replace(/ł/g, "l")
    .replace(/&/g, " and ")
    .normalize("NFKD")
    .replace(/(\p{Script=Latin})\p{M}+/gu, "$1")
    .normalize("NFC")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "");
  return plain || lower.trim(); // Titel nur aus Satzzeichen
}

/** Macht aus der Import-Liste kompakte Paare zum Speichern. */
export const toEntries = (films) => films.map(({ name, year }) => [normalizeTitle(name), year]);

/** Prüft deutschen, englischen und Originaltitel, das Jahr darf um 1 abweichen. */
export function createMatcher(entries) {
  const years = new Map();
  for (const [title, year] of entries) {
    if (!years.has(title)) years.set(title, new Set());
    years.get(title).add(year);
  }
  return (film) =>
    [film.title, film.titleEn, film.originalTitle].filter(Boolean).some((title) => {
      const known = years.get(normalizeTitle(title));
      return Boolean(known) && [film.year - 1, film.year, film.year + 1].some((year) => known.has(year));
    });
}
