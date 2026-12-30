// Poster verkleinern und die dominante Farbe bestimmen.

import sharp from "sharp";

/** Häufigste Farbe aus RGB-Pixeln; kräftige Farben zählen mehr als Schwarz, Weiß und Grau. */
export function dominantColor(pixels) {
  const bins = new Map();
  for (let i = 0; i + 2 < pixels.length; i += 3) {
    const [r, g, b] = [pixels[i], pixels[i + 1], pixels[i + 2]];
    const max = Math.max(r, g, b);
    const saturation = max ? (max - Math.min(r, g, b)) / max : 0;
    const weight = 0.08 + saturation * (max / 255);
    const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
    const bin = bins.get(key) ?? [0, 0, 0, 0];
    bin[0] += weight;
    bin[1] += r * weight;
    bin[2] += g * weight;
    bin[3] += b * weight;
    bins.set(key, bin);
  }
  const [weight, ...sums] = [...bins.values()].reduce((best, bin) => (bin[0] > best[0] ? bin : best), [0, 0, 0, 0]);
  if (!weight) return null;
  return `#${sums.map((sum) => Math.round(sum / weight).toString(16).padStart(2, "0")).join("")}`;
}

export async function processPoster(buffer) {
  const [large, thumb, pixels] = await Promise.all([
    sharp(buffer).resize({ width: 780, withoutEnlargement: true }).webp({ quality: 76 }).toBuffer(),
    sharp(buffer).resize({ width: 400, withoutEnlargement: true }).webp({ quality: 72 }).toBuffer(),
    sharp(buffer).resize(60, 90, { fit: "fill" }).removeAlpha().toColourspace("srgb").raw().toBuffer(),
  ]);
  return { large, thumb, color: dominantColor(pixels) };
}
