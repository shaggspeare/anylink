import Link from "next/link";
import { Availability } from "../availability";

export const title = "Cómo organizar los Mensajes guardados de Telegram y sacar tus enlaces";
export const metaTitle = "Organizar Mensajes guardados de Telegram y exportar enlaces";
export const description =
  "Ordena los Mensajes guardados de Telegram con chats, etiquetas y la pestaña Enlaces, y expórtalos con Telegram Desktop. Pasos, límites y espera de 24 h.";

export default function Body() {
  return (
    <>
      <p>
        <strong>
          Para poner orden en Mensajes guardados, toca el título del chat y elige Ver como chats: todo lo que guardaste se
          agrupa según su procedencia. Para ver solo los enlaces, abre la multimedia compartida del chat y elige Enlaces.
          Para sacarlos de ahí, exporta el chat en JSON desde Telegram Desktop.
        </strong>{" "}
        Las apps del teléfono no pueden exportar, así que para esto último necesitas un ordenador.
      </p>

      <h2>Ordena lo que ya tienes</h2>
      <p>
        Telegram ha dado a Mensajes guardados{" "}
        <a href="https://telegram.org/blog/new-saved-messages-and-9-more">sus propias herramientas para organizarse</a>.
        Estas tres son las que más ayudan cuando el chat está lleno de enlaces:
      </p>
      <ul>
        <li>
          <strong>Ver como chats.</strong> Para cambiar de vista, toca el título de Mensajes guardados o el menú ⋯. Todo lo
          que reenviaste queda agrupado por la persona, el grupo o el canal del que vino, y puedes fijar los que más uses.
        </li>
        <li>
          <strong>Etiquetas.</strong> Añade una reacción con emoji a un mensaje guardado y se convierte en una etiqueta a
          la que puedes poner nombre y que sirve de filtro en la búsqueda. Telegram presentó las etiquetas como una función
          Premium.
        </li>
        <li>
          <strong>Multimedia compartida.</strong> Cada chat tiene una sección con sus fotos, archivos y enlaces. En Mensajes
          guardados, la pestaña Enlaces es la forma más rápida de ver las URL sin las notas e imágenes que hay entre ellas.
        </li>
      </ul>
      <p>
        Para unas decenas de enlaces, puede que no necesites más. Cuando ya son cientos, se complica: buscas en los
        mensajes, no en las páginas a las que llevan, así que una URL suelta es difícil de encontrar salvo que recuerdes
        alguna palabra del mensaje que la acompañaba.
      </p>

      <h2>Exporta los enlaces de Mensajes guardados</h2>
      <p>
        La <a href="https://telegram.org/blog/export-and-more">herramienta de exportación</a> de Telegram forma parte de
        Telegram Desktop, la app que se descarga en <a href="https://desktop.telegram.org">desktop.telegram.org</a>. La otra
        app de Telegram, la del Mac App Store, no la tiene.
      </p>
      <ol>
        <li>Abre Telegram Desktop y ve a Mensajes guardados.</li>
        <li>Abre el menú ⋮ y elige Exportar chat.</li>
        <li>Desmarca fotos, vídeos y archivos. Solo te interesa el texto, y la exportación termina mucho antes.</li>
        <li>En el ajuste de formato, elige JSON legible por máquinas.</li>
        <li>Exporta. El archivo que necesitas se llama result.json.</li>
      </ol>
      <h3>¿JSON o HTML?</h3>
      <p>
        El HTML es para leer: lo abres en un navegador y te desplazas por él. El JSON es para trasladar los datos, porque
        indica qué partes de cada mensaje son enlaces y conserva la fecha en que los guardaste. Elige JSON si el archivo lo
        va a leer otra app.
      </p>
      <h3>“Por motivos de seguridad”: por qué quizá tengas que esperar</h3>
      <p>
        Si acabas de iniciar sesión en Telegram Desktop, puede que se rechace la exportación y se te indique una fecha para
        volver a intentarlo. Eso te da tiempo a reaccionar si fue otra persona quien pidió tus datos, y Telegram avisa a tus
        demás dispositivos. Lo habitual es esperar 24 horas. Aprueba la solicitud desde el teléfono si Telegram te lo
        ofrece, o vuelve más tarde y repite la exportación en el mismo ordenador.
      </p>

      <h2>Convierte la exportación en una biblioteca</h2>
      <p>
        Un archivo JSON no es agradable de consultar. Puedes pasárselo a un script o a una app que sepa leerlo. Nosotros
        hacemos una: AnyLink, una biblioteca de enlaces para iPhone. <Availability /> Esto es lo que hace con result.json al
        importarlo:
      </p>
      <ol>
        <li>Envía result.json a tu iPhone por AirDrop o guárdalo en iCloud Drive.</li>
        <li>En AnyLink, elige Telegram en la pantalla de importación y selecciona el archivo.</li>
        <li>AnyLink comprueba cada enlace y te muestra los que ya no existen, para que los conserves o los descartes.</li>
        <li>Los que quedan se agrupan en colecciones, que puedes aceptar o cambiar.</li>
      </ol>
      <p>Algunos detalles que conviene saber antes:</p>
      <ul>
        <li>El texto que escribiste junto a un enlace se conserva con él, igual que la fecha.</li>
        <li>Si guardaste el mismo enlace dos veces, entra una sola vez.</li>
        <li>Si exportas todos tus chats, solo se lee Mensajes guardados.</li>
        <li>Las fotos, los mensajes de voz y las notas sin enlace se quedan fuera, y también las etiquetas de Telegram.</li>
        <li>Cada importación admite hasta 5000 enlaces.</li>
      </ul>
      <p>
        Importar es gratis y no requiere cuenta. La biblioteca se queda en tu iPhone. El servidor de AnyLink sí ve los
        enlaces mientras los comprueba y lee sus títulos, y la agrupación con IA envía los títulos y el texto de los
        mensajes a Anthropic solo si lo permites. Si dices que no, los enlaces se agrupan por sitio web.
      </p>

      <h2>Evita que se vuelvan a acumular</h2>
      <p>
        Mensajes guardados funciona como bandeja de entrada porque reenviar es rápido. Dos hábitos hacen que siga siendo
        solo eso: exportarlo o vaciarlo cada pocos meses, y mandar los enlaces que vayas a querer dentro de un año a un
        sitio pensado para conservarlos. Nuestra{" "}
        <Link href="/es/blog/best-app-to-save-links-on-iphone">comparativa de apps para guardar enlaces en iPhone</Link>{" "}
        repasa siete opciones, la mayoría ajenas.
      </p>

      <h2>Preguntas frecuentes</h2>
      <h3>¿Puedo exportar Mensajes guardados desde el iPhone?</h3>
      <p>
        No con la herramienta de exportación de Telegram. Está en Telegram Desktop, para Windows, Mac o Linux.
      </p>
      <h3>¿Se borra algo al exportar?</h3>
      <p>No. Se crea una copia en tu ordenador. Los mensajes siguen en Telegram hasta que los elimines.</p>
      <h3>¿Pueden ver otras personas mis Mensajes guardados?</h3>
      <p>
        No, ese chat es solo tuyo. Con el archivo exportado es distinto: cualquiera que pueda abrirlo puede leerlo, así que
        bórralo cuando hayas terminado.
      </p>
    </>
  );
}
