// Geometrie und Bewegungsablauf des Rads. Reine Funktionen, Winkel in Grad.
// 0° ist oben beim Zeiger, positive Winkel laufen im Uhrzeigersinn.

export const mod = (value, n) => ((value % n) + n) % n;

/** Welcher Platz steht bei dieser Drehung unter dem Zeiger? */
export function slotAtPointer(rotation, count) {
  return mod(Math.round(-rotation / (360 / count)), count);
}

/** Enddrehung, bei der `slot` genau unter dem Zeiger steht. */
export function targetRotation({ from, slot, count, turns, direction }) {
  const aligned = -slot * (360 / count);
  const remainder = mod(direction * (aligned - from), 360);
  return from + direction * (turns * 360 + remainder);
}

// Tempo über die Zeit: kurz anfahren, dann lange ausrollen.
function speed(u) {
  const ramp = Math.min(u / 0.12, 1);
  return ramp * ramp * (3 - 2 * ramp) * (1 - u) ** 2.1;
}

const easeInOut = (t) => t * t * (3 - 2 * t);

/**
 * Drehwinkel an gleichmäßig verteilten Zeitpunkten: Ausholen, Lauf bis kurz
 * neben die Mitte des Gewinners (`offset`), dann Einrasten auf `to`.
 */
export function buildSpinPath({ from, to, windup = 0, offset = 0, samples = 300 }) {
  const windupEnd = windup ? Math.round(samples * 0.08) : 0;
  const settleStart = Math.round(samples * 0.91);
  const start = from - windup;
  const landing = to + offset;
  const path = [];

  for (let i = 0; i < windupEnd; i++) path.push(from - windup * easeInOut(i / windupEnd));

  const steps = settleStart - windupEnd;
  const travelled = [0];
  for (let i = 1; i <= steps; i++) travelled.push(travelled[i - 1] + speed((i - 0.5) / steps));
  for (const distance of travelled) path.push(start + (landing - start) * (distance / travelled[steps]));

  const settle = samples - settleStart;
  for (let i = 1; i <= settle; i++) path.push(landing + (to - landing) * easeInOut(i / settle));
  return path;
}

/** Winkel zum Fortschritt 0..1, linear zwischen den Stützstellen. */
export function samplePath(path, progress) {
  const position = Math.min(Math.max(progress, 0), 1) * (path.length - 1);
  const index = Math.min(Math.floor(position), path.length - 2);
  return path[index] + (path[index + 1] - path[index]) * (position - index);
}
