// Ablauf des Stapels als reine Funktionen: wann welche Karte fällt.

/**
 * Startzeiten der Karten in Millisekunden. Erst Dauerfeuer, dann werden die
 * Abstände immer länger. Die letzte Karte fällt genau bei `duration`.
 */
export function dealTimes({ duration, fastest = 75, slowest = 640 }) {
  const times = [];
  for (let t = 0; t < duration; ) {
    times.push(t);
    t += fastest + (slowest - fastest) * (t / duration) ** 3.2;
  }
  // Auf die Gesamtdauer strecken, damit der Schluss nicht zufällig abreißt
  const last = times.at(-1);
  return last > 0 ? times.map((t) => (t * duration) / last) : [duration];
}

/** Reihenfolge der Karten: reihum durch den Stapel, zuletzt der Gewinner. */
export function dealOrder({ winner, count, deals }) {
  return Array.from({ length: deals }, (_, i) => (((winner - (deals - 1 - i)) % count) + count) % count);
}
