// Zentrale Konfiguration. Frei von DOM-Zugriffen, damit später auch das
// Build-Skript die Kategorien von hier lesen kann.

export const CATEGORIES = [
  { id: "bestbewertet", label: "Bestbewertet" },
  { id: "horror", label: "Horror" },
  { id: "scifi", label: "Sci-Fi" },
  { id: "thriller", label: "Thriller" },
  { id: "komoedie", label: "Komödie" },
  { id: "action", label: "Action" },
  { id: "animation", label: "Animation" },
  { id: "drama", label: "Drama" },
  { id: "80er", label: "80er" },
  { id: "90er", label: "90er" },
  { id: "unter-100", label: "Unter 100 Minuten" },
  { id: "geheimtipps", label: "Geheimtipps" },
];

/** So viele verschiedene Filme liegen höchstens auf dem Rad. */
export const WHEEL_SIZE = 10;

/**
 * Vom Rad ist nur ein Ausschnitt zu sehen. Mit weniger Plätzen stünde der
 * Zeiger im Leeren, deshalb werden wenige Filme gleichmäßig wiederholt.
 */
export const MIN_SLOTS = 6;
