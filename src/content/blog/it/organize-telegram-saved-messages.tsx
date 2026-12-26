import Link from "next/link";
import { Availability } from "../availability";

export const title = "Come organizzare i Messaggi salvati di Telegram e recuperare i tuoi link";
export const metaTitle = "Messaggi salvati di Telegram: ordinarli ed esportare i link";
export const description =
  "Ordina i Messaggi salvati di Telegram con chat, tag e scheda Link, poi esporta tutti i link con Telegram Desktop. Passaggi, limiti e l’attesa di 24 ore.";

export default function Body() {
  return (
    <>
      <p>
        <strong>
          Per mettere ordine nei Messaggi salvati, tocca il titolo della chat e scegli Mostra come chat: tutto quello che
          hai salvato viene raggruppato in base alla provenienza. Per vedere solo i link, apri i contenuti condivisi della
          chat e scegli Link. Per portare fuori i link, esporta la chat in JSON da Telegram Desktop.
        </strong>{" "}
        Le app per telefono non possono esportare, quindi per quest’ultima parte serve un computer.
      </p>

      <h2>Metti ordine in quello che c’è già</h2>
      <p>
        Telegram ha dotato i Messaggi salvati di{" "}
        <a href="https://telegram.org/blog/new-saved-messages-and-9-more">strumenti propri per organizzarli</a>. Quando la
        chat è piena di link, i più utili sono questi tre:
      </p>
      <ul>
        <li>
          <strong>Mostra come chat.</strong> Per cambiare vista, tocca il titolo dei Messaggi salvati oppure il menu ⋯.
          Tutto ciò che hai inoltrato viene raggruppato per persona, gruppo o canale di provenienza, e puoi fissare in alto
          quelli che usi.
        </li>
        <li>
          <strong>Tag.</strong> Aggiungi una reazione emoji a un messaggio salvato e diventa un tag, a cui puoi dare un
          nome e che puoi usare come filtro nella ricerca. Telegram ha introdotto i tag come funzione Premium.
        </li>
        <li>
          <strong>Contenuti condivisi.</strong> Ogni chat ha una sezione con le sue foto, i suoi file e i suoi link. Nei
          Messaggi salvati, la scheda Link è il modo più rapido per vedere gli URL senza le note e le immagini in mezzo.
        </li>
      </ul>
      <p>
        Per qualche decina di link può bastare. Quando diventano centinaia si complica: la ricerca guarda nei messaggi, non
        nelle pagine a cui rimandano, quindi un URL da solo è difficile da ritrovare, a meno di ricordare una parola del
        messaggio che lo accompagnava.
      </p>

      <h2>Esporta i link dai Messaggi salvati</h2>
      <p>
        Lo <a href="https://telegram.org/blog/export-and-more">strumento di esportazione</a> di Telegram fa parte di
        Telegram Desktop, l’app che si scarica da <a href="https://desktop.telegram.org">desktop.telegram.org</a>. L’altra
        app di Telegram, quella del Mac App Store, non ce l’ha.
      </p>
      <ol>
        <li>Apri Telegram Desktop e vai nei Messaggi salvati.</li>
        <li>Apri il menu ⋮ e scegli Esporta cronologia chat.</li>
        <li>Deseleziona foto, video e file. Ti serve solo il testo, e l’esportazione finisce molto prima.</li>
        <li>Nell’impostazione del formato, scegli JSON per i computer.</li>
        <li>Esporta. Il file che ti serve si chiama result.json.</li>
      </ol>
      <h3>JSON o HTML?</h3>
      <p>
        L’HTML serve per leggere: lo apri in un browser e scorri. Il JSON serve per spostare i dati, perché indica quali
        parti di ogni messaggio sono link e conserva la data in cui li hai salvati. Scegli JSON se il file dovrà leggerlo
        un’altra app.
      </p>
      <h3>“Per motivi di sicurezza”: perché potresti dover aspettare</h3>
      <p>
        Se hai appena effettuato l’accesso a Telegram Desktop, l’esportazione può essere rifiutata, con una data a partire
        dalla quale riprovare. Così hai il tempo di reagire se a chiedere i tuoi dati è stato qualcun altro, e Telegram
        avvisa gli altri tuoi dispositivi. Di solito l’attesa è di 24 ore. Approva la richiesta dal telefono, se Telegram
        te lo propone, oppure torna più tardi e ripeti l’esportazione sullo stesso computer.
      </p>

      <h2>Trasforma l’esportazione in una libreria</h2>
      <p>
        Un file JSON non è piacevole da sfogliare. Puoi darlo in pasto a uno script, o a un’app che lo sappia leggere. Una
        la facciamo noi: AnyLink, una libreria di link per iPhone. <Availability /> Ecco cosa fa con result.json quando lo
        importi:
      </p>
      <ol>
        <li>Invia result.json al tuo iPhone con AirDrop, oppure salvalo su iCloud Drive.</li>
        <li>In AnyLink, scegli Telegram nella schermata di importazione e seleziona il file.</li>
        <li>AnyLink controlla ogni link e ti mostra quelli che non esistono più, così puoi tenerli o cestinarli.</li>
        <li>Quelli che restano vengono raggruppati in raccolte, che puoi accettare o modificare.</li>
      </ol>
      <p>Qualche dettaglio da sapere prima:</p>
      <ul>
        <li>Il testo che hai scritto intorno a un link viene conservato insieme al link, con la data.</li>
        <li>Un link salvato due volte viene importato una volta sola.</li>
        <li>Se hai esportato tutte le chat, vengono letti solo i Messaggi salvati.</li>
        <li>Foto, messaggi vocali e note senza link restano fuori, e così anche i tag di Telegram.</li>
        <li>Ogni importazione può contenere fino a 5000 link.</li>
      </ul>
      <p>
        Importare è gratis e non richiede un account. La libreria resta sul tuo iPhone. Il server di AnyLink però vede i
        link mentre li controlla e ne legge i titoli, e il raggruppamento con l’IA invia i titoli e il testo dei messaggi
        ad Anthropic solo se lo permetti. Se dici di no, i link vengono raggruppati per sito.
      </p>

      <h2>Evita che il mucchio si riformi</h2>
      <p>
        I Messaggi salvati funzionano bene come posta in arrivo, perché inoltrare è un attimo. Due abitudini fanno sì che
        restino tali: esportarli o svuotarli ogni qualche mese, e mandare i link che vorrai ritrovare tra un anno in un
        posto fatto per conservarli. Il nostro{" "}
        <Link href="/it/blog/best-app-to-save-links-on-iphone">confronto tra le app per salvare link su iPhone</Link>{" "}
        prende in esame sette opzioni, quasi tutte non nostre.
      </p>

      <h2>Domande frequenti</h2>
      <h3>Posso esportare i Messaggi salvati dall’iPhone?</h3>
      <p>
        Non con lo strumento di esportazione di Telegram: si trova in Telegram Desktop, su Windows, Mac o Linux.
      </p>
      <h3>L’esportazione cancella qualcosa?</h3>
      <p>No. Crea una copia sul tuo computer. I messaggi restano su Telegram finché non li elimini.</p>
      <h3>Gli altri possono vedere i miei Messaggi salvati?</h3>
      <p>
        No, quella chat è solo tua. Per il file esportato è diverso: chiunque riesca ad aprirlo può leggerlo, quindi
        eliminalo quando hai finito.
      </p>
    </>
  );
}
