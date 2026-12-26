import Link from "next/link";
import { Availability } from "../availability";

export const title = "Gespeicherte Nachrichten in Telegram ordnen und deine Links herausholen";
export const metaTitle = "Telegram: Gespeicherte Nachrichten ordnen, Links exportieren";
export const description =
  "„Gespeichertes“ in Telegram nach Chats, Tags und Links sortieren, dann alle Links mit Telegram Desktop exportieren. Schritte, Grenzen, 24 Stunden Wartezeit.";

export default function Body() {
  return (
    <>
      <p>
        <strong>
          Um „Gespeichertes“ aufzuräumen, tippe oben auf den Titel und wähle „Chatansicht“. Dann ist alles danach gruppiert,
          woher es kam. Willst du nur Links sehen, öffne die geteilten Medien des Chats und wähle „Links“. Um die Links
          herauszuholen, exportiere den Chat mit Telegram Desktop als JSON.
        </strong>{" "}
        Die Handy-Apps können nicht exportieren, für den letzten Schritt brauchst du also einen Computer.
      </p>

      <h2>Sortieren, was schon da ist</h2>
      <p>
        Telegram hat „Gespeichertes“{" "}
        <a href="https://telegram.org/blog/new-saved-messages-and-9-more">eigene Werkzeuge zum Ordnen</a> spendiert. Diese
        drei helfen am meisten, wenn der Chat voller Links ist:
      </p>
      <ul>
        <li>
          <strong>Chatansicht.</strong> Zum Umschalten tippst du auf den Titel von „Gespeichertes“ oder auf das Menü ⋯.
          Alles, was du weitergeleitet hast, wird nach der Person, der Gruppe oder dem Kanal gruppiert, aus dem es stammt.
          Was du oft brauchst, kannst du anheften.
        </li>
        <li>
          <strong>Tags.</strong> Reagierst du auf eine gespeicherte Nachricht mit einem Emoji, wird daraus ein Tag, dem du
          einen Namen geben und nach dem du in der Suche filtern kannst. Eingeführt hat Telegram die Tags als
          Premium-Funktion.
        </li>
        <li>
          <strong>Geteilte Medien.</strong> Jeder Chat hat einen Bereich für seine Fotos, Dateien und Links. In
          „Gespeichertes“ kommst du über den Tab „Links“ am schnellsten an die URLs, ohne Notizen und Bilder dazwischen.
        </li>
      </ul>
      <p>
        Bei ein paar Dutzend Links reicht das vielleicht schon. Bei Hunderten wird es schwieriger: Du durchsuchst
        Nachrichten, nicht die Seiten, auf die sie verweisen. Eine nackte URL findest du also kaum wieder, wenn dir kein
        Wort aus der Nachricht drumherum einfällt.
      </p>

      <h2>Links aus „Gespeichertes“ exportieren</h2>
      <p>
        Die <a href="https://telegram.org/blog/export-and-more">Exportfunktion</a> von Telegram steckt in Telegram Desktop,
        der App von <a href="https://desktop.telegram.org">desktop.telegram.org</a>. In der separaten Telegram-App aus dem
        Mac App Store fehlt sie.
      </p>
      <ol>
        <li>Öffne Telegram Desktop und geh zu „Gespeichertes“.</li>
        <li>Öffne das Menü ⋮ und wähle „Chatverlauf exportieren“.</li>
        <li>Wähle Fotos, Videos und Dateien ab. Du brauchst nur den Text, und der Export ist viel schneller fertig.</li>
        <li>Wähle beim Format „JSON-Format (ideal für Entwickler)“.</li>
        <li>Starte den Export. Die Datei, die du brauchst, heißt result.json.</li>
      </ol>
      <h3>JSON oder HTML?</h3>
      <p>
        HTML ist zum Lesen da: im Browser öffnen und scrollen. JSON ist zum Umziehen da, denn darin ist markiert, welche
        Teile einer Nachricht Links sind, und das Datum, an dem du sie gespeichert hast, bleibt erhalten. Nimm JSON, wenn
        eine andere App die Datei lesen soll.
      </p>
      <h3>„Aus Sicherheitsgründen“: Warum du vielleicht warten musst</h3>
      <p>
        Wenn du dich gerade erst bei Telegram Desktop angemeldet hast, kann der Export abgelehnt werden, und du bekommst
        ein Datum genannt, ab dem es geht. So hast du Zeit zu reagieren, falls jemand anderes deine Daten angefordert hat,
        und Telegram benachrichtigt deine anderen Geräte. Meist beträgt die Wartezeit 24 Stunden. Bestätige die Anfrage auf
        deinem Handy, falls Telegram das anbietet, oder komm später wieder und starte den Export am selben Computer noch
        einmal.
      </p>

      <h2>Aus dem Export eine Mediathek machen</h2>
      <p>
        Durch eine JSON-Datei stöbert niemand gern. Du kannst sie einem Skript geben oder einer App, die sie lesen kann.
        Eine davon machen wir: AnyLink, eine Link-Mediathek fürs iPhone. <Availability /> Das macht der Import mit
        result.json:
      </p>
      <ol>
        <li>Sende result.json per AirDrop an dein iPhone oder sichere die Datei in iCloud Drive.</li>
        <li>Wähle in AnyLink auf dem Import-Bildschirm Telegram und dann die Datei.</li>
        <li>AnyLink prüft jeden Link und zeigt dir die toten, damit du sie behalten oder wegwerfen kannst.</li>
        <li>Der Rest wird in Sammlungen gruppiert, die du übernehmen oder ändern kannst.</li>
      </ol>
      <p>Ein paar Dinge solltest du vorher wissen:</p>
      <ul>
        <li>Der Text, den du zu einem Link geschrieben hast, bleibt bei ihm, das Datum auch.</li>
        <li>Ein doppelt gespeicherter Link kommt nur einmal an.</li>
        <li>Aus einem Export aller deiner Chats wird nur „Gespeichertes“ gelesen.</li>
        <li>Fotos, Sprachnachrichten und Notizen ohne Link bleiben zurück, ebenso die Tags aus Telegram.</li>
        <li>Ein Import fasst bis zu 5.000 Links.</li>
      </ul>
      <p>
        Der Import ist kostenlos und braucht kein Konto. Die Mediathek bleibt auf deinem iPhone. Der Server von AnyLink
        sieht die Links allerdings, während er sie prüft und ihre Titel liest. Und die KI-Gruppierung sendet Titel und
        Nachrichtentexte an Anthropic, aber nur, wenn du es erlaubst. Lehnst du ab, werden die Links stattdessen nach
        Website gruppiert.
      </p>

      <h2>Damit der Stapel nicht wieder wächst</h2>
      <p>
        „Gespeichertes“ taugt als Eingangskorb, weil Weiterleiten so schnell geht. Zwei Gewohnheiten sorgen dafür, dass es
        dabei bleibt: Exportiere oder leere den Chat alle paar Monate, und leg Links, die du in einem Jahr noch brauchst,
        an einem Ort ab, der dafür gemacht ist. Unser{" "}
        <Link href="/de/blog/best-app-to-save-links-on-iphone">Vergleich von Apps zum Speichern von Links auf dem iPhone</Link>{" "}
        stellt sieben Möglichkeiten vor, die meisten davon nicht von uns.
      </p>

      <h2>Häufige Fragen</h2>
      <h3>Kann ich „Gespeichertes“ auf dem iPhone exportieren?</h3>
      <p>
        Nicht mit der Exportfunktion von Telegram selbst. Die gibt es in Telegram Desktop, für Windows, Mac und Linux.
      </p>
      <h3>Wird beim Exportieren etwas gelöscht?</h3>
      <p>
        Nein. Auf deinem Computer entsteht eine Kopie. Die Nachrichten bleiben in Telegram, bis du sie löschst.
      </p>
      <h3>Können andere sehen, was ich in „Gespeichertes“ ablege?</h3>
      <p>
        Nein, der Chat gehört nur dir. Bei der exportierten Datei ist das anders: Wer sie öffnen kann, kann sie auch lesen.
        Lösch sie also, wenn du fertig bist.
      </p>
    </>
  );
}
