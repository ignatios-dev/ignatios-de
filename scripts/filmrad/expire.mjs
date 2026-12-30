// Läuft nur, wenn der Abruf fehlgeschlagen ist. Normalerweise bleiben dann die
// alten Daten online. Kurz vor der 6-Monats-Grenze von TMDB erzeugt dieses
// Skript einen leeren Datensatz, der die alten Daten auf dem Server ersetzt.

import fs from "node:fs/promises";
import path from "node:path";
import { CATEGORIES, MAX_AGE_DAYS } from "../../public/filmrad/js/config.js";

const outDir = path.resolve(process.argv[2]);
const response = await fetch("https://ignatios.de/filmrad/data/meta.json", { cache: "no-store" });
let expired = false;

if (response.status === 404) console.log("Noch keine Filmdaten online.");
else if (!response.ok) throw new Error(`meta.json: HTTP ${response.status}`);
else {
  const { generatedAt, films } = await response.json();
  const days = (Date.now() - Date.parse(generatedAt)) / 86_400_000;
  // Eine Woche Reserve, weil der Workflow nur wöchentlich läuft
  expired = films > 0 && !(days < MAX_AGE_DAYS - 7);
  console.log(`Daten online sind ${Math.floor(days)} Tage alt${expired ? " und werden entfernt" : ", sie bleiben"}.`);
}

if (expired) {
  const generatedAt = new Date().toISOString();
  await fs.rm(outDir, { recursive: true, force: true });
  await fs.mkdir(outDir, { recursive: true });
  for (const { id } of CATEGORIES) await fs.writeFile(path.join(outDir, `${id}.json`), JSON.stringify({ generatedAt, films: [] }));
  await fs.writeFile(path.join(outDir, "meta.json"), JSON.stringify({ generatedAt, films: 0 }));
}
if (process.env.GITHUB_OUTPUT) await fs.appendFile(process.env.GITHUB_OUTPUT, `expired=${expired}\n`);
