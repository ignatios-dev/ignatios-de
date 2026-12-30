// Datenzugriff. Der Prototyp liest eine Datei mit Beispielfilmen; mit dem
// TMDB-Build wird daraus eine Datei pro Kategorie, die Schnittstelle bleibt.

const SOURCE = new URL("../sample/filme.json", import.meta.url);
let pending = null;

async function fetchAll() {
  const response = await fetch(SOURCE);
  if (!response.ok) throw new Error(`Filmdaten: HTTP ${response.status}`);
  const { films } = await response.json();
  return films;
}

export async function loadCategory(categoryId) {
  pending ??= fetchAll();
  try {
    const films = await pending;
    return films.filter((film) => film.categories.includes(categoryId));
  } catch (error) {
    pending = null; // nächster Versuch lädt neu
    throw error;
  }
}
