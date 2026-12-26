import Link from "next/link";
import { Availability } from "../availability";

export const title = "Comment organiser les Messages enregistrés de Telegram et récupérer tes liens";
export const metaTitle = "Messages enregistrés Telegram : trier et exporter ses liens";
export const description =
  "Trie tes Messages enregistrés Telegram par échange, étiquette ou lien, puis exporte tous tes liens avec Telegram Desktop. Étapes, limites et délai de 24 h.";

export default function Body() {
  return (
    <>
      <p>
        <strong>
          Pour ranger tes Messages enregistrés, touche le titre et choisis « Voir comme échanges » : tout ce que tu as
          enregistré est regroupé selon sa provenance. Pour ne voir que les liens, ouvre les médias partagés de la discussion
          et choisis « Liens ». Pour récupérer les liens, exporte la discussion en JSON depuis Telegram Desktop.
        </strong>{" "}
        Les apps mobiles ne peuvent pas exporter : pour cette dernière étape, il te faut un ordinateur.
      </p>

      <h2>Trier ce qui s’y trouve déjà</h2>
      <p>
        Telegram a doté les Messages enregistrés de{" "}
        <a href="https://telegram.org/blog/new-saved-messages-and-9-more">leurs propres outils de rangement</a>. Ces trois-là
        sont les plus utiles quand la discussion déborde de liens :
      </p>
      <ul>
        <li>
          <strong>Voir comme échanges.</strong> Touche le titre des Messages enregistrés, ou le menu ⋯, pour changer
          d’affichage. Tout ce que tu as transféré est regroupé par personne, groupe ou canal d’origine, et tu peux épingler
          ceux qui te servent.
        </li>
        <li>
          <strong>Étiquettes.</strong> Ajoute une réaction emoji à un message enregistré : elle devient une étiquette, que tu
          peux nommer et utiliser comme filtre dans la recherche. Telegram a lancé les étiquettes comme une fonction Premium.
        </li>
        <li>
          <strong>Médias partagés.</strong> Chaque discussion a une section pour ses photos, ses fichiers et ses liens. Dans
          les Messages enregistrés, l’onglet « Liens » est le moyen le plus rapide de voir les URL sans les notes et les
          images qui les séparent.
        </li>
      </ul>
      <p>
        Pour quelques dizaines de liens, ça peut suffire. À partir de quelques centaines, ça se complique : tu cherches dans
        les messages, pas dans les pages vers lesquelles ils pointent. Une URL toute seule est donc difficile à retrouver, à
        moins de te souvenir d’un mot du message qui l’entourait.
      </p>

      <h2>Exporter les liens des Messages enregistrés</h2>
      <p>
        L’<a href="https://telegram.org/blog/export-and-more">outil d’exportation</a> de Telegram fait partie de Telegram
        Desktop, l’app disponible sur <a href="https://desktop.telegram.org">desktop.telegram.org</a>. L’autre app Telegram,
        celle du Mac App Store, ne l’a pas.
      </p>
      <ol>
        <li>Ouvre Telegram Desktop et va dans les Messages enregistrés.</li>
        <li>Ouvre le menu ⋮ et choisis « Exporter l’historique ».</li>
        <li>Décoche les photos, les vidéos et les fichiers. Seul le texte t’intéresse, et l’export ira bien plus vite.</li>
        <li>Dans le réglage du format, choisis « JSON lisible par machine ».</li>
        <li>Lance l’export. Le fichier qu’il te faut s’appelle result.json.</li>
      </ol>
      <h3>JSON ou HTML ?</h3>
      <p>
        Le HTML sert à lire : tu l’ouvres dans un navigateur et tu fais défiler. Le JSON sert à déménager, car il indique
        quelles parties de chaque message sont des liens et garde la date à laquelle tu les as enregistrés. Choisis le JSON
        si une autre app doit lire le fichier.
      </p>
      <h3>« Pour des raisons de sécurité » : pourquoi tu devras peut-être attendre</h3>
      <p>
        Si tu viens de te connecter à Telegram Desktop, l’export peut être refusé, avec une date à partir de laquelle
        réessayer. Ça te laisse le temps de réagir si quelqu’un d’autre a demandé tes données, et Telegram prévient tes autres
        appareils. L’attente est en général de 24 heures. Approuve la demande depuis ton téléphone si Telegram te le propose,
        ou reviens plus tard et relance l’export sur le même ordinateur.
      </p>

      <h2>Transformer l’export en bibliothèque</h2>
      <p>
        Un fichier JSON n’est pas agréable à parcourir. Tu peux le confier à un script, ou à une app qui sait le lire. Nous en
        développons une : AnyLink, une bibliothèque de liens pour iPhone. <Availability /> Voici ce que fait son outil
        d’importation avec result.json :
      </p>
      <ol>
        <li>Envoie result.json sur ton iPhone par AirDrop, ou enregistre-le dans iCloud Drive.</li>
        <li>Dans AnyLink, choisis Telegram sur l’écran d’importation, puis sélectionne le fichier.</li>
        <li>AnyLink vérifie chaque lien et te montre ceux qui sont morts, pour que tu les gardes ou les jettes.</li>
        <li>Le reste est regroupé en collections, que tu peux accepter ou modifier.</li>
      </ol>
      <p>Quelques détails à connaître avant de commencer :</p>
      <ul>
        <li>Le texte que tu as écrit autour d’un lien est conservé avec lui, ainsi que la date.</li>
        <li>Un lien enregistré deux fois n’est importé qu’une fois.</li>
        <li>Dans un export de toutes tes discussions, seuls les Messages enregistrés sont lus.</li>
        <li>Les photos, les messages vocaux et les notes sans lien ne suivent pas, les étiquettes de Telegram non plus.</li>
        <li>Un import peut contenir jusqu’à 5 000 liens.</li>
      </ul>
      <p>
        L’import est gratuit et ne demande pas de compte. La bibliothèque reste sur ton iPhone. Le serveur d’AnyLink voit quand
        même les liens pendant qu’il les vérifie et lit leurs titres, et le regroupement par IA n’envoie les titres et le texte
        des messages à Anthropic que si tu l’autorises. Si tu refuses, les liens sont regroupés par site.
      </p>

      <h2>Empêcher la pile de se reformer</h2>
      <p>
        Les Messages enregistrés font une bonne boîte de réception, parce que transférer est rapide. Deux habitudes suffisent
        pour qu’ils le restent : les exporter ou les vider tous les quelques mois, et envoyer les liens dont tu auras encore
        besoin dans un an vers un endroit conçu pour les garder. Notre{" "}
        <Link href="/fr/blog/best-app-to-save-links-on-iphone">comparatif des apps pour enregistrer des liens sur iPhone</Link>{" "}
        présente sept options, dont la plupart ne sont pas de nous.
      </p>

      <h2>Questions fréquentes</h2>
      <h3>Puis-je exporter les Messages enregistrés depuis mon iPhone ?</h3>
      <p>
        Pas avec l’outil d’exportation de Telegram. Il se trouve dans Telegram Desktop, sur Windows, Mac ou Linux.
      </p>
      <h3>L’export supprime-t-il quelque chose ?</h3>
      <p>
        Non. Il crée une copie sur ton ordinateur. Les messages restent dans Telegram tant que tu ne les supprimes pas.
      </p>
      <h3>Est-ce que d’autres personnes peuvent voir mes Messages enregistrés ?</h3>
      <p>
        Non, cette discussion n’est qu’à toi. Pour un fichier exporté, c’est différent : toute personne qui peut l’ouvrir peut
        le lire. Supprime-le donc quand tu as fini.
      </p>
    </>
  );
}
