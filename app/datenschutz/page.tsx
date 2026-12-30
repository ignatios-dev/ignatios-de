import Link from "next/link";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { SectionLabel } from "@/components/SectionLabel";
import { ObfuscatedEmail } from "@/components/ObfuscatedEmail";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Datenschutz — Ignatios Waffenschmidt",
  description: "Datenschutzerklärung von ignatios.de",
  alternates: { canonical: "/datenschutz/" },
  robots: { index: true, follow: true },
};

const h2 = "text-[22px] md:text-[26px] font-bold mt-10 mb-3";
const p = "text-[16px] leading-[1.7] text-body-text m-0 mb-3";
const li = "text-[16px] leading-[1.7] text-body-text mb-2 list-disc";

export default function Datenschutz() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navigation />
      <main className="nb-dots">
        <article className="max-w-[820px] mx-auto px-6 py-16 md:px-12 md:py-[100px]">
          <SectionLabel>Rechtliches</SectionLabel>
          <h1 className="text-[30px] md:text-[46px] font-bold tracking-[-0.02em] mb-2">Datenschutz</h1>
          <p className="font-mono text-[13px] text-secondary mb-8">Stand: 30.12.2026</p>

          <h2 className={h2}>1. Kurz gesagt</h2>
          <p className={p}>
            Diese Website setzt keine Cookies, bindet keine Analyse-Dienste ein und zeigt keine Werbung. Einige Seiten
            laden Bilder oder Schriften von anderen Anbietern, die dabei deine IP-Adresse erhalten. Welche das sind,
            steht in Abschnitt 4.
          </p>

          <h2 className={h2}>2. Verantwortlicher</h2>
          <p className={p}>
            Ignatios Waffenschmidt
            <br />
            Friedrichstraße 50
            <br />
            79098 Freiburg im Breisgau
            <br />
            E-Mail: <ObfuscatedEmail className="nb-underline" />
          </p>

          <h2 className={h2}>3. Aufruf der Website</h2>
          <p className={p}>
            Die Website liegt bei der Alphadat EDV-Service GmbH, Frankenweg 58, 77767 Appenweier. Beim Aufruf verarbeitet
            der Server technisch notwendige Zugriffsdaten: IP-Adresse, Zeitpunkt, aufgerufene Adresse und Angaben zum Browser. Das
            ist nötig, um die Seite auszuliefern und vor Angriffen zu schützen (Art. 6 Abs. 1 lit. f DSGVO). Die
            Protokolle werden automatisch gelöscht, in der Regel innerhalb weniger Wochen. Länger bleiben sie nur
            gespeichert, soweit und solange das nötig ist, um einen Angriff oder eine Störung aufzuklären.
          </p>
          <p className={p}>
            Aus den Protokollen kann der Server einfache Statistiken erstellen, zum Beispiel wie oft eine Seite
            aufgerufen wurde. Das geschieht auf dem Server selbst, ohne Cookies und ohne Dienste von Dritten. Grundlage
            ist mein Interesse, die Nutzung der Website zu verstehen (Art. 6 Abs. 1 lit. f DSGVO).
          </p>

          <h2 className={h2}>4. Inhalte von anderen Anbietern</h2>
          <p className={p}>
            Auf diesen Seiten baut dein Browser eine Verbindung zu Dritten auf und überträgt dabei deine IP-Adresse und
            Angaben zum Browser, möglicherweise auch in die USA:
          </p>
          <ul className="pl-5 mb-3">
            <li className={li}>
              <strong>Startseite und Filme:</strong> Filmbilder kommen direkt von TMDB (
              <a href="https://www.themoviedb.org/privacy-policy">Datenschutz bei TMDB</a>).
            </li>
            <li className={li}>
              <strong>Einzelne Filmseiten:</strong> Das Vorschaubild des Trailers kommt von YouTube, einem Dienst der
              Google Ireland Limited. Das Video selbst lädt erst, wenn du es anklickst. YouTube kann dann auch Cookies
              setzen (<a href="https://policies.google.com/privacy">Datenschutz bei Google</a>).
            </li>
            <li className={li}>
              <strong>Oleander Apartments und Vokabeltrainer:</strong> Die Schriften kommen von Google Fonts, ebenfalls
              von der Google Ireland Limited.
            </li>
          </ul>
          <p className={p}>
            Grundlage ist mein Interesse an einer ansprechenden Darstellung (Art. 6 Abs. 1 lit. f DSGVO).
          </p>

          <h2 className={h2}>5. Was dein Browser speichert</h2>
          <p className={p}>
            Manche Seiten legen Angaben im lokalen Speicher deines Browsers ab (localStorage). Sie bleiben auf deinem
            Gerät, werden nicht an mich übertragen und sind nötig, damit die von dir genutzte Funktion arbeitet (§ 25
            Abs. 2 Nr. 2 TDDDG). Du kannst sie jederzeit in deinem Browser löschen.
          </p>
          <ul className="pl-5 mb-3">
            <li className={li}>
              <strong>Vokabeltrainer:</strong> dein Lernstand.
            </li>
            <li className={li}>
              <strong>Filmrad:</strong> Filme, die du als gesehen markierst, und auf Wunsch Titel und Jahre aus deiner
              Letterboxd-Liste. Die Datei wird nur in deinem Browser gelesen. Beides kannst du direkt auf der Seite
              löschen. Poster und Schriften liegen hier auf meinem eigenen Server.
            </li>
          </ul>

          <h2 className={h2}>6. Wenn du mir schreibst</h2>
          <p className={p}>
            Schreibst du mir eine E-Mail, verarbeite ich deine Nachricht nur, um zu antworten, und lösche sie, wenn die
            Sache erledigt ist und keine gesetzliche Aufbewahrungspflicht besteht (Art. 6 Abs. 1 lit. b und f DSGVO).
          </p>
          <p className={p}>
            Die Anfrageformulare speichern nichts auf dieser Website. Sie öffnen WhatsApp mit einem vorbereiteten Text,
            den du selbst abschickst. Dabei gelten die{" "}
            <a href="https://www.whatsapp.com/legal/privacy-policy-eea">Datenschutzhinweise von WhatsApp</a>. Wenn du
            WhatsApp nicht nutzen möchtest, schreib mir einfach eine E-Mail.
          </p>

          <h2 className={h2}>7. Poikilia</h2>
          <p className={p}>
            Für die Android-App Poikilia gilt eine <Link href="/poikilia/datenschutz/">eigene Datenschutzerklärung</Link>.
          </p>

          <h2 className={h2}>8. Deine Rechte</h2>
          <p className={p}>
            Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung und
            Datenübertragbarkeit. Einer Verarbeitung auf Grundlage von Art. 6 Abs. 1 lit. f DSGVO kannst du aus
            Gründen, die sich aus deiner besonderen Situation ergeben, <strong>widersprechen</strong>. Eine E-Mail
            genügt. Außerdem kannst du dich bei einer Datenschutz-Aufsichtsbehörde beschweren, etwa beim
            Landesbeauftragten für den Datenschutz und die Informationsfreiheit Baden-Württemberg.
          </p>
        </article>
      </main>
      <Footer />
    </div>
  );
}
