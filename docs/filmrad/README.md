# Filmrad

Hilft unter `/filmrad/` bei der Filmauswahl: Kategorie wählen, Stapel mischen, ein Film gewinnt.
Statische Seite ohne Framework und Backend. Die Filmdaten kommen beim Build von TMDB.

## Lokal ansehen

Voraussetzung: Node 22 oder neuer und `pnpm install`.

**1. Filmdaten erzeugen**, entweder erfundene Beispielfilme:

```bash
pnpm filmrad:beispiel
```

oder echte Filme. Den Key gibt es unter https://www.themoviedb.org/settings/api, API-Key und Lesezugriffstoken gehen beide:

```bash
read -rsp "TMDB-Key: " K && TMDB_API_KEY="$K" pnpm filmrad:daten; unset K
```

Die Daten landen in `public/filmrad/data/`. Der Ordner steht in `.gitignore`. **Nie committen.**

**2. Bauen und starten:**

```bash
pnpm build && python3 -m http.server 8093 --directory out
```

Dann http://localhost:8093/filmrad/ öffnen. `pnpm dev` geht auch, dort heißt die Adresse `/filmrad/index.html`.

**Tests:** `pnpm test`

## Deployment

| Workflow | Wann | Lädt hoch |
|---|---|---|
| `deploy.yml` | Push auf `main`, täglich bei neuen Filmen | Die Website samt Filmrad-Seite, ohne Filmdaten |
| `filmrad.yml` | montags, manuell, bei Änderungen am Abruf | Nur `/filmrad/data/` |

Beide führen eine eigene Statusdatei auf dem Server und löschen nur, was sie selbst hochgeladen haben.
Deshalb darf `dangerous-clean-slate` in keinem der beiden auf `true` stehen.

**Secrets:** `TMDB_API_KEY`, `FTP_SERVER`, `FTP_USERNAME`, `FTP_PASSWORD`. Alle vier nutzt schon `deploy.yml`.

**Vor dem ersten Livegang:** In `app/datenschutz/page.tsx` die beiden gelb markierten Stellen (`<Offen>`) ausfüllen.

**Erster Livegang:** Der Merge auf `main` startet beide Workflows. Bis der zweite fertig ist,
meldet die Seite, dass keine Filme geladen werden konnten.

**Wenn der Abruf fehlschlägt,** wird nichts hochgeladen und der alte Stand bleibt online. TMDB-Daten dürfen
höchstens 6 Monate vorgehalten werden, deshalb:
- zeigt die Seite Daten nach 170 Tagen nicht mehr an,
- ersetzt der Workflow sie ab 163 Tagen auf dem Server durch leere Dateien.

Wird der Workflow ganz abgeschaltet, `/filmrad/data/` auf dem Server von Hand löschen.

## Anpassen

Kategorien, Mindestzahl an Bewertungen und Stapelgröße stehen in `public/filmrad/js/config.js`.
Die Felder unter `query` sind Parameter von [TMDB Discover](https://developer.themoviedb.org/reference/discover-movie).

## Aufbau

| Datei in `public/filmrad/js/` | Aufgabe |
|---|---|
| `config.js` | Kategorien und Grenzwerte, auch vom Build genutzt |
| `data.js` | Lädt die JSON-Dateien |
| `selection.js` | Auslosung und Stapel, ohne DOM |
| `deck-timing.js`, `deck.js` | Zeitablauf und Animation des Stapels |
| `chip-bar.js` | Scrollbare Genre-Leiste |
| `poster.js` | Plakat-Ansicht |
| `csv-import.js`, `title-match.js` | Letterboxd-CSV lesen und abgleichen, ohne DOM |
| `storage.js` | localStorage |
| `app.js` | Verbindet alles |

`scripts/filmrad/` enthält den TMDB-Abruf: `build.mjs` (Start), `generate.mjs` (Ablauf), `tmdb.mjs` (API und
Datenmodell), `poster.mjs` (WebP und Farbe), `expire.mjs` (6-Monats-Grenze) und `beispiel/` (erfundene Filme).

## Schriften und Daten

League Gothic und Space Grotesk stehen unter der SIL Open Font License, die Texte liegen in `public/filmrad/fonts/`.
Filmdaten und Poster stammen von TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.
