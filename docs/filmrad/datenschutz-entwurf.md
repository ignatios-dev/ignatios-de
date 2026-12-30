# Datenschutz: Entwurf fürs Filmrad

Vorschlag, keine Rechtsberatung. Nirgends eingebaut. `[Klammern]` musst du ausfüllen.

## Textbaustein

**Filmrad (/filmrad/)**

Beim Aufruf des Filmrads werden alle Inhalte, auch Filmposter und Schriften, vom Server dieser Website geladen.
Es werden keine Cookies gesetzt, kein Tracking eingesetzt und keine Verbindung zu TMDB oder Letterboxd aufgebaut.

*Gemerkte Filme:* Wenn du bei einem Film „Schon gesehen“ wählst, speichert dein Browser die Nummer dieses Films in
seinem lokalen Speicher (localStorage, Eintrag „filmrad.gesehen“).

*Letterboxd-Liste:* Wenn du eine watched.csv auswählst, wird sie nur in deinem Browser gelesen. Titel und Jahre
daraus werden im lokalen Speicher abgelegt (Eintrag „filmrad.letterboxd“), damit du sie nicht jedes Mal neu
auswählen musst. Die Datei wird nicht an mich oder Dritte übertragen.

Beides geschieht nur, wenn du die Funktion selbst nutzt, und ist dafür erforderlich (§ 25 Abs. 2 Nr. 2 TDDDG).
Die Einträge bleiben, bis du sie auf der Seite unter „Gesehene Filme ausblenden“ oder in deinem Browser löschst.

*Teilen:* Wenn du einen Film teilst, übergibt dein Browser den Link an die App, die du auswählst. Der Link enthält
nur Kategorie und Filmnummer.

**Server-Logs**

Beim Aufruf dieser Website verarbeitet der Hoster [Name, Anschrift] technisch notwendige Zugriffsdaten wie
IP-Adresse, Zeitpunkt, aufgerufene Adresse und Browserkennung, um die Seite auszuliefern und abzusichern.
Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO. Die Logs werden nach [Dauer] gelöscht.
[Prüfen: Auftragsverarbeitungsvertrag mit dem Hoster]

## Was eine Erklärung für die ganze Website noch bräuchte

Bisher gibt es nur die Erklärung der Poikilia-App. Dazu kommen Verantwortlicher, Betroffenenrechte und
Beschwerderecht wie dort, außerdem diese Verbindungen zu Dritten auf bestehenden Seiten:

- `/filme/` und Detailseiten: Bilder direkt von TMDB, Trailer von YouTube
- `/apartments/` und `/vocab/`: Schriften direkt von Google Fonts
- Blog: Vorschaubilder von YouTube, falls Beiträge Videos verlinken

Einfacher als sie zu beschreiben wäre es, Bilder und Schriften dort ebenfalls lokal auszuliefern.

## Nach dem Einbau

In `public/filmrad/index.html` den Platzhalter „Datenschutz (Seite fehlt noch)“ durch den Link ersetzen.
