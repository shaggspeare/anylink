import Link from "next/link";
import { Availability } from "../availability";

export const title = "Comment retrouver tous les liens d’une discussion WhatsApp et les enregistrer";
export const metaTitle = "Retrouver et exporter les liens d’une discussion WhatsApp";
export const description =
  "Vois tous les liens d’une discussion WhatsApp sur iPhone, cherche dans toutes les autres et exporte-les. Et pourquoi l’export peut être bloqué.";

export default function Body() {
  return (
    <>
      <p>
        <strong>
          Sur iPhone, ouvre la discussion, touche son nom en haut, puis « Médias, liens et documents », et choisis « Liens ».
          Pour chercher dans toutes les discussions à la fois, touche la barre de recherche de l’onglet « Discussions » et
          choisis « Liens ».
        </strong>{" "}
        Pour sortir les liens de WhatsApp, exporte la discussion sans les médias et récupère-les dans le fichier texte.
      </p>

      <h2>Voir les liens d’une seule discussion</h2>
      <ol>
        <li>Ouvre la discussion, que ce soit avec une personne, un groupe ou toi-même.</li>
        <li>Touche le nom en haut.</li>
        <li>Touche « Médias, liens et documents », puis « Liens ».</li>
      </ol>
      <p>
        C’est le plus rapide quand tu sais qui a envoyé le lien. Touches-en un pour l’ouvrir, ou va jusqu’au message pour voir
        ce qui en a été dit.
      </p>

      <h2>Chercher un lien dans toutes les discussions</h2>
      <p>
        Si tu te souviens du lien mais pas de la discussion, pars de l’onglet « Discussions ». Touche la barre de recherche et
        choisis le filtre « Liens ». WhatsApp{" "}
        <a href="https://faq.whatsapp.com/1131773267485499">ne propose ces filtres qu’à cet endroit</a>, pas dans la recherche
        à l’intérieur d’une discussion. Celle-ci cherche un mot ou va directement à une date.
      </p>
      <p>
        WhatsApp a aussi une vue des <a href="https://faq.whatsapp.com/842274731791640">médias de toutes les discussions</a>,
        liens compris. Elle couvre les 14 derniers jours : parfait pour le lien de la semaine dernière, pas pour celui de
        l’année dernière.
      </p>

      <h2>Exporter une discussion pour en sortir tous les liens</h2>
      <p>
        WhatsApp ne peut pas exporter uniquement les liens. Il peut en revanche{" "}
        <a href="https://faq.whatsapp.com/1180414079177245">exporter la discussion</a>, et les liens y figurent en texte brut.
        Sur iPhone :
      </p>
      <ol>
        <li>Ouvre la discussion et touche son nom.</li>
        <li>Touche « Exporter la discussion ».</li>
        <li>Choisis « Sans médias ». Les liens sont du texte : tu ne perds rien d’utile et le fichier reste léger.</li>
        <li>Choisis « Enregistrer dans Fichiers ».</li>
      </ol>
      <p>
        Tu obtiens un fichier ZIP qui contient un fichier texte, avec une ligne ou plus par message. Tu peux ensuite y chercher
        « http », ou donner le fichier à un outil qui en extrait les liens.
      </p>
      <h3>Quand « Exporter la discussion » est absent ou bloqué</h3>
      <p>
        Quelqu’un a peut-être activé <a href="https://faq.whatsapp.com/715385484388016">« Discussion restreinte »</a>, ou
        l’option qui l’a précédée, « Confidentialité avancée de la discussion ». Les deux empêchent tous les participants
        d’exporter la discussion. Dans un groupe, ce sont les admins qui contrôlent ce réglage. Dans une discussion à deux,
        chacun de vous peut le faire. Tu peux toujours ouvrir et copier les liens, mais il n’y a aucun moyen de les exporter en
        bloc, et il est juste d’y voir le souhait de l’autre personne.
      </p>

      <h2>Transformer l’export en une liste utilisable</h2>
      <p>
        Nous développons AnyLink, une bibliothèque de liens pour iPhone, et elle lit cet export tel quel. <Availability />
      </p>
      <ol>
        <li>Sur l’écran d’importation, choisis WhatsApp, puis le fichier ZIP. Il n’y a rien à décompresser.</li>
        <li>AnyLink extrait tous les liens qui commencent par http ou www, et écarte les doublons.</li>
        <li>L’app vérifie quels liens fonctionnent encore, et te laisse garder ou jeter ceux qui sont morts.</li>
        <li>Le reste est rangé dans des collections que tu peux modifier.</li>
      </ol>
      <p>
        Le message qui entoure chaque lien est conservé, car « c’est l’endroit dont je t’ai parlé » est souvent le seul indice
        sur ce qu’il contient. Les noms des expéditeurs sont retirés. Dans un groupe, les liens de tout le monde sont importés,
        pas seulement les tiens.
      </p>
      <p>
        C’est gratuit, sans compte, et la bibliothèque reste sur ton iPhone. Le serveur d’AnyLink voit les liens pendant qu’il
        les vérifie et lit leurs titres. Si tu autorises le regroupement par IA, les titres et le texte des messages sont
        envoyés à Anthropic pour être triés. Sinon, les liens sont regroupés par site.
      </p>

      <h2>Si tu t’envoies des liens à toi-même</h2>
      <p>
        Une discussion avec toi-même est un bon endroit pour déposer un lien, et un mauvais pour le retrouver un an plus tard,
        après des centaines d’autres messages. Tu n’as pas besoin de perdre cette habitude. Exporte la discussion de temps en
        temps, ou enregistre directement les liens importants dans{" "}
        <Link href="/fr/blog/best-app-to-save-links-on-iphone">une app faite pour garder des liens</Link>. Et si ta pile est
        plutôt dans Telegram,{" "}
        <Link href="/fr/blog/organize-telegram-saved-messages">les Messages enregistrés ont leur propre porte de sortie</Link>.
      </p>

      <h2>Questions fréquentes</h2>
      <h3>L’autre personne sait-elle que j’ai exporté la discussion ?</h3>
      <p>
        La page d’aide de WhatsApp sur l’export ne mentionne aucune notification. WhatsApp permet en revanche d’empêcher les
        exports, avec « Discussion restreinte ».
      </p>
      <h3>Puis-je réimporter une discussion exportée dans WhatsApp ?</h3>
      <p>
        Non. WhatsApp précise que l’export est un fichier texte, pas une sauvegarde, et qu’il ne peut pas être réimporté.
      </p>
      <h3>Les messages à vue unique sont-ils inclus ?</h3>
      <p>Non. WhatsApp les exclut des exports.</p>
    </>
  );
}
