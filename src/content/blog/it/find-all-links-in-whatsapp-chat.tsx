import Link from "next/link";
import { Availability } from "../availability";

export const title = "Come trovare tutti i link di una chat WhatsApp e salvarli";
export const metaTitle = "Trovare tutti i link di una chat WhatsApp ed esportarli";
export const description =
  "Vedi tutti i link di una chat WhatsApp su iPhone, cercali in tutte le chat ed esporta una chat per estrarli. E perché Esporta chat può essere bloccato.";

export default function Body() {
  return (
    <>
      <p>
        <strong>
          Su iPhone, apri la chat, tocca il nome in alto, poi Media, link e documenti e scegli Link. Per cercare in tutte le
          chat insieme, tocca la barra di ricerca nella scheda Chat e scegli Link.
        </strong>{" "}
        Per portare i link fuori da WhatsApp, esporta la chat senza media e recuperali dal file di testo.
      </p>

      <h2>Vedi i link di una singola chat</h2>
      <ol>
        <li>Apri la chat: con una persona, di gruppo o quella con te stesso.</li>
        <li>Tocca il nome in alto.</li>
        <li>Tocca Media, link e documenti, poi Link.</li>
      </ol>
      <p>
        È la strada più rapida quando sai chi ha mandato il link. Toccane uno per aprirlo, oppure vai al messaggio per
        vedere cosa si era detto in proposito.
      </p>

      <h2>Cerca i link in tutte le chat</h2>
      <p>
        Se ricordi il link ma non la chat, parti dalla scheda Chat. Tocca la barra di ricerca e scegli il filtro Link.
        WhatsApp <a href="https://faq.whatsapp.com/1131773267485499">offre questi filtri solo lì</a>, non nella ricerca
        all’interno di una singola chat, che trova una parola o salta a una data.
      </p>
      <p>
        WhatsApp ha anche una vista con i <a href="https://faq.whatsapp.com/842274731791640">media di tutte le chat</a>,
        link compresi. Copre gli ultimi 14 giorni, quindi va bene per il link della settimana scorsa, non per quello
        dell’anno scorso.
      </p>

      <h2>Esporta una chat per estrarne tutti i link</h2>
      <p>
        WhatsApp non può esportare soltanto i link. Può però{" "}
        <a href="https://faq.whatsapp.com/1180414079177245">esportare la conversazione</a>, che li contiene come semplice
        testo. Su iPhone:
      </p>
      <ol>
        <li>Apri la chat e tocca il nome.</li>
        <li>Tocca Esporta chat.</li>
        <li>Scegli Senza media. I link sono testo, quindi non perdi niente che ti serva e il file resta piccolo.</li>
        <li>Scegli Salva su File.</li>
      </ol>
      <p>
        Ottieni un file ZIP con dentro un file di testo, con una o più righe per messaggio. A quel punto puoi cercare
        “http” nel testo, oppure passare il file a qualcosa che estragga i link.
      </p>
      <h3>Quando Esporta chat manca o è bloccato</h3>
      <p>
        Qualcuno potrebbe aver attivato <a href="https://faq.whatsapp.com/715385484388016">Chat con restrizioni</a>, o la
        funzione che l’ha preceduta, Privacy avanzata della chat. Entrambe impediscono a tutti i partecipanti di esportare
        la chat. In un gruppo l’impostazione è in mano agli amministratori. In una chat individuale può cambiarla ciascuno dei
        due. I link sono ancora lì, da aprire e copiare, ma non c’è modo di esportarli in blocco, ed è giusto considerarla
        una volontà dell’altra persona.
      </p>

      <h2>Trasforma l’esportazione in un elenco utilizzabile</h2>
      <p>
        Noi facciamo AnyLink, una libreria di link per iPhone, che legge questo file così com’è. <Availability />
      </p>
      <ol>
        <li>Nella schermata di importazione, scegli WhatsApp e seleziona lo ZIP. Non c’è niente da decomprimere.</li>
        <li>AnyLink estrae tutti i link che iniziano con http o www ed elimina i doppioni.</li>
        <li>Controlla quali link funzionano ancora e ti lascia tenere o cestinare quelli che non esistono più.</li>
        <li>Il resto viene smistato in raccolte che puoi modificare.</li>
      </ol>
      <p>
        Il messaggio intorno a ogni link viene conservato, perché “questo è il posto di cui ti parlavo” spesso è l’unico
        indizio per capire di cosa si tratta. I nomi dei mittenti vengono scartati. In un gruppo vengono importati i link
        di tutti, non solo i tuoi.
      </p>
      <p>
        È gratis, senza account, e la libreria resta sul tuo iPhone. Il server di AnyLink vede i link mentre li controlla e
        ne legge i titoli. Se permetti il raggruppamento con l’IA, i titoli e il testo dei messaggi vengono inviati ad
        Anthropic per essere smistati. Se non lo permetti, i link vengono raggruppati per sito.
      </p>

      <h2>Se mandi i link a te stesso</h2>
      <p>
        Una chat con te stesso è un buon posto dove buttare un link e un pessimo posto dove ritrovarlo un anno dopo, quando
        ne sono passati centinaia. Non devi per forza perdere l’abitudine. Esporta la chat ogni tanto, oppure salva
        direttamente quelli che contano in{" "}
        <Link href="/it/blog/best-app-to-save-links-on-iphone">un’app fatta per conservare i link</Link>. Se invece il tuo
        mucchio è su Telegram,{" "}
        <Link href="/it/blog/organize-telegram-saved-messages">i Messaggi salvati hanno una loro via d’uscita</Link>.
      </p>

      <h2>Domande frequenti</h2>
      <h3>L’altra persona sa che ho esportato la chat?</h3>
      <p>
        La pagina di assistenza di WhatsApp sull’esportazione non parla di notifiche. WhatsApp permette però di impedire
        l’esportazione, con Chat con restrizioni.
      </p>
      <h3>Posso reimportare in WhatsApp una chat esportata?</h3>
      <p>No. WhatsApp spiega che l’esportazione è un file di testo, non un backup, e non si può importare di nuovo.</p>
      <h3>I messaggi visualizzabili una volta sono inclusi?</h3>
      <p>No. WhatsApp li esclude dalle esportazioni.</p>
    </>
  );
}
