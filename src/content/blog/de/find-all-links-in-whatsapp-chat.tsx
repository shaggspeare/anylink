import Link from "next/link";
import { Availability } from "../availability";

export const title = "Alle Links in einem WhatsApp-Chat finden und sichern";
export const metaTitle = "Alle Links im WhatsApp-Chat finden und exportieren";
export const description =
  "Alle Links aus einem WhatsApp-Chat am iPhone sehen, in allen Chats danach suchen und sie per Export herausholen. Und warum der Export blockiert sein kann.";

export default function Body() {
  return (
    <>
      <p>
        <strong>
          Öffne auf dem iPhone den Chat, tippe oben auf den Namen, dann auf „Medien, Links und Doks“ und wähle „Links“. Um
          alle Chats auf einmal zu durchsuchen, tippe im Tab „Chats“ auf die Suchleiste und wähle „Links“.
        </strong>{" "}
        Um die Links aus WhatsApp herauszuholen, exportiere den Chat ohne Medien und lies sie aus der Textdatei aus.
      </p>

      <h2>Links in einem einzelnen Chat ansehen</h2>
      <ol>
        <li>Öffne den Chat, egal ob mit einer Person, einer Gruppe oder mit dir selbst.</li>
        <li>Tippe oben auf den Namen.</li>
        <li>Tippe auf „Medien, Links und Doks“ und dann auf „Links“.</li>
      </ol>
      <p>
        Wenn du weißt, wer den Link geschickt hat, ist das der schnellste Weg. Tippe auf einen Link, um ihn zu öffnen, oder
        spring zur Nachricht, um zu sehen, was dazu geschrieben wurde.
      </p>

      <h2>Alle Chats nach Links durchsuchen</h2>
      <p>
        Wenn du dich an den Link erinnerst, aber nicht an den Chat, fang im Tab „Chats“ an. Tippe auf die Suchleiste und
        wähle den Filter „Links“. WhatsApp{" "}
        <a href="https://faq.whatsapp.com/1131773267485499">bietet diese Filter nur dort an</a>, nicht in der Suche innerhalb
        eines Chats. Die sucht nach einem Wort oder springt zu einem Datum.
      </p>
      <p>
        Außerdem hat WhatsApp eine Übersicht der{" "}
        <a href="https://faq.whatsapp.com/842274731791640">Medien aus allen Chats</a>, Links inklusive. Sie reicht 14 Tage
        zurück, taugt also für den Link von letzter Woche, nicht für den von letztem Jahr.
      </p>

      <h2>Chat exportieren und alle Links herausholen</h2>
      <p>
        Nur die Links exportieren kann WhatsApp nicht. Es kann aber{" "}
        <a href="https://faq.whatsapp.com/1180414079177245">den Chat exportieren</a>, und darin stehen die Links als
        einfacher Text. So geht’s auf dem iPhone:
      </p>
      <ol>
        <li>Öffne den Chat und tippe auf den Namen.</li>
        <li>Tippe auf „Chat exportieren“.</li>
        <li>Wähle „Ohne Medien“. Links sind Text, dir fehlt also nichts, und die Datei bleibt klein.</li>
        <li>Wähle „In Dateien sichern“.</li>
      </ol>
      <p>
        Du bekommst eine ZIP-Datei mit einer Textdatei darin, mit mindestens einer Zeile pro Nachricht. Den Text kannst du
        nach „http“ durchsuchen, oder du gibst die Datei an etwas weiter, das die Links heraussucht.
      </p>
      <h3>Wenn „Chat exportieren“ fehlt oder blockiert ist</h3>
      <p>
        Vielleicht hat jemand <a href="https://faq.whatsapp.com/715385484388016">„Eingeschränkter Chat“</a> aktiviert oder
        den Vorgänger „Erweiterter Chat-Datenschutz“. Beide hindern alle im Chat daran, ihn zu exportieren. In einer Gruppe
        bestimmen die Admins über die Einstellung, in einem Einzelchat könnt ihr es beide. Die Links lassen sich weiterhin
        öffnen und kopieren, aber nicht gesammelt exportieren. Und es ist nur fair, das als Wunsch der anderen Person zu
        verstehen.
      </p>

      <h2>Aus dem Export eine brauchbare Liste machen</h2>
      <p>
        Wir machen AnyLink, eine Link-Mediathek fürs iPhone, und sie liest diesen Export so, wie er ist. <Availability />
      </p>
      <ol>
        <li>Wähle auf dem Import-Bildschirm WhatsApp und dann die ZIP-Datei. Entpacken musst du nichts.</li>
        <li>AnyLink holt jeden Link heraus, der mit http oder www beginnt, und lässt Dopplungen weg.</li>
        <li>Es prüft, welche Links noch funktionieren, und lässt dich die toten behalten oder wegwerfen.</li>
        <li>Der Rest wird in Sammlungen sortiert, die du ändern kannst.</li>
      </ol>
      <p>
        Die Nachricht rund um jeden Link bleibt erhalten, denn „das ist der Ort, von dem ich dir erzählt habe“ ist oft der
        einzige Hinweis darauf, worum es geht. Die Namen der Absender fallen weg. Bei einer Gruppe kommen die Links von
        allen mit, nicht nur deine.
      </p>
      <p>
        Das ist kostenlos und geht ohne Konto, und die Mediathek bleibt auf deinem iPhone. Der Server von AnyLink sieht die
        Links, während er sie prüft und ihre Titel liest. Wenn du die KI-Gruppierung erlaubst, gehen die Titel und die
        Nachrichtentexte zum Sortieren an Anthropic. Wenn nicht, werden die Links nach Website gruppiert.
      </p>

      <h2>Wenn du dir selbst Links schickst</h2>
      <p>
        In einem Chat mit dir selbst ist ein Link schnell abgelegt, aber ein Jahr und Hunderte Nachrichten später schwer
        wiederzufinden. Die Gewohnheit musst du trotzdem nicht aufgeben. Exportiere den Chat ab und zu, oder sichere die
        wichtigen Links gleich in{" "}
        <Link href="/de/blog/best-app-to-save-links-on-iphone">einer App, die für Links gemacht ist</Link>. Liegt dein Stapel
        stattdessen in Telegram, gibt es{" "}
        <Link href="/de/blog/organize-telegram-saved-messages">für „Gespeichertes“ einen eigenen Weg</Link>.
      </p>

      <h2>Häufige Fragen</h2>
      <h3>Erfährt die andere Person, dass ich den Chat exportiert habe?</h3>
      <p>
        Auf der Hilfeseite von WhatsApp zum Export steht nichts von einer Benachrichtigung. Verhindern lässt sich der Export
        aber, und zwar mit „Eingeschränkter Chat“.
      </p>
      <h3>Kann ich einen exportierten Chat wieder in WhatsApp importieren?</h3>
      <p>
        Nein. Laut WhatsApp ist der Export eine Textdatei und kein Backup und lässt sich nicht wieder importieren.
      </p>
      <h3>Sind Nachrichten zur einmaligen Ansicht enthalten?</h3>
      <p>Nein. WhatsApp lässt sie beim Export weg.</p>
    </>
  );
}
