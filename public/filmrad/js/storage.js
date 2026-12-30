// Gemerkte Filme und importierte Liste. Ohne localStorage gilt beides nur
// für diesen Besuch.

const SEEN = "filmrad.gesehen";
const WATCHED = "filmrad.letterboxd";

function read(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

/** Gibt zurück, ob der Browser den Wert dauerhaft gespeichert hat. */
function write(key, value) {
  try {
    if (value.length) localStorage.setItem(key, JSON.stringify(value));
    else localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

const seen = new Set(read(SEEN).filter(Number.isInteger));
let watched = read(WATCHED).filter((entry) => Array.isArray(entry) && typeof entry[0] === "string" && Number.isInteger(entry[1]));

export const seenIds = () => seen;
export const watchedEntries = () => watched;

export function markSeen(id) {
  seen.add(id);
  return write(SEEN, [...seen]);
}

export function clearSeen() {
  seen.clear();
  return write(SEEN, []);
}

export function saveWatched(entries) {
  watched = entries;
  return write(WATCHED, entries);
}
