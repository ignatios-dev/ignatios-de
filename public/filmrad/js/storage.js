// Gemerkte Filme. Ohne localStorage gilt die Liste nur für diesen Besuch.

const KEY = "filmrad.gesehen";
const seen = new Set(read());

function read() {
  try {
    const ids = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(ids) ? ids.filter(Number.isInteger) : [];
  } catch {
    return [];
  }
}

export const seenIds = () => seen;

export function markSeen(id) {
  seen.add(id);
  try {
    localStorage.setItem(KEY, JSON.stringify([...seen]));
  } catch {
    // Speicher gesperrt oder voll: für diesen Besuch reicht das Set
  }
}

export function clearSeen() {
  seen.clear();
  try {
    localStorage.removeItem(KEY);
  } catch {
    // siehe oben
  }
}
