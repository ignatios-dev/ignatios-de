// Liest watched.csv aus dem Letterboxd-Export. Nur Text rein, Liste raus:
// kein DOM, kein Netzwerk. Die Datei verlässt den Browser nicht.

const REQUIRED = ["Name", "Year", "Letterboxd URI"];

export class CsvError extends Error {}

/** CSV nach RFC 4180: Anführungszeichen, Kommas und Zeilenumbrüche in Feldern. */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  const input = text.replace(/^\uFEFF/, "");

  const endRow = () => {
    row.push(field);
    if (row.length > 1 || row[0] !== "") rows.push(row);
    row = [];
    field = "";
  };

  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (quoted) {
      if (char !== '"') field += char;
      else if (input[i + 1] === '"') {
        field += '"';
        i++;
      } else quoted = false;
    } else if (char === '"' && field === "") quoted = true;
    else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && input[i + 1] === "\n") i++;
      endRow();
    } else field += char;
  }
  if (quoted) throw new CsvError("Die Datei ist unvollständig. Exportiere sie bitte noch einmal.");
  if (field !== "" || row.length) endRow();
  return rows;
}

/** Gibt [{ name, year }] zurück oder wirft einen CsvError mit Text für Menschen. */
export function readWatched(text) {
  if (text.startsWith("PK")) throw new CsvError("Das ist die ZIP-Datei. Entpacke sie und wähle die watched.csv darin aus.");
  const [header, ...rows] = parseCsv(text);
  const columns = (header ?? []).map((name) => name.trim());
  const missing = REQUIRED.filter((name) => !columns.includes(name));
  if (missing.length) {
    throw new CsvError(`Das ist keine watched.csv von Letterboxd. Es fehlt: ${missing.join(", ")}.`);
  }
  const [name, year] = [columns.indexOf("Name"), columns.indexOf("Year")];
  const films = rows
    .map((row) => ({ name: row[name]?.trim() ?? "", year: Number.parseInt(row[year], 10) }))
    .filter((film) => film.name && Number.isInteger(film.year));
  if (!films.length) throw new CsvError("In der Datei stehen keine Filme mit Titel und Jahr.");
  return films;
}
