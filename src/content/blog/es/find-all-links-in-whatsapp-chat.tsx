import Link from "next/link";
import { Availability } from "../availability";

export const title = "Cómo encontrar todos los enlaces de un chat de WhatsApp y guardarlos";
export const metaTitle = "Ver todos los enlaces de un chat de WhatsApp y exportarlos";
export const description =
  "Mira todos los enlaces de un chat de WhatsApp en iPhone, búscalos en todos los chats y expórtalos. Y por qué a veces no se puede exportar.";

export default function Body() {
  return (
    <>
      <p>
        <strong>
          En iPhone, abre el chat, toca el nombre en la parte superior, luego Archivos, enlaces y documentos, y elige
          Enlaces. Para buscar en todos los chats a la vez, toca la barra de búsqueda de la pestaña Chats y elige Enlaces.
        </strong>{" "}
        Para sacar los enlaces de WhatsApp, exporta el chat sin archivos multimedia y recógelos del archivo de texto.
      </p>

      <h2>Ver los enlaces de un chat</h2>
      <ol>
        <li>Abre el chat, ya sea con una persona, de un grupo o el que tienes contigo.</li>
        <li>Toca el nombre en la parte superior.</li>
        <li>Toca Archivos, enlaces y documentos, y luego Enlaces.</li>
      </ol>
      <p>
        Es lo más rápido cuando sabes quién envió el enlace. Toca uno para abrirlo o ve al mensaje para ver qué se dijo
        sobre él.
      </p>

      <h2>Buscar enlaces en todos los chats</h2>
      <p>
        Si recuerdas el enlace pero no el chat, empieza por la pestaña Chats. Toca la barra de búsqueda y elige el filtro
        Enlaces. WhatsApp <a href="https://faq.whatsapp.com/1131773267485499">solo ofrece estos filtros ahí</a>, no en la
        búsqueda dentro de un chat concreto, que sirve para buscar una palabra o saltar a una fecha.
      </p>
      <p>
        WhatsApp también tiene una vista con los{" "}
        <a href="https://faq.whatsapp.com/842274731791640">archivos de todos los chats</a>, enlaces incluidos. Abarca los
        últimos 14 días, así que sirve para el enlace de la semana pasada, no para el del año pasado.
      </p>

      <h2>Exporta un chat para sacar todos sus enlaces</h2>
      <p>
        WhatsApp no puede exportar solo los enlaces. Lo que sí puede es{" "}
        <a href="https://faq.whatsapp.com/1180414079177245">exportar la conversación</a>, y los enlaces van dentro como
        texto sin formato. En iPhone:
      </p>
      <ol>
        <li>Abre el chat y toca el nombre.</li>
        <li>Toca Exportar chat.</li>
        <li>
          Elige Sin archivos multimedia. Los enlaces son texto, así que no pierdes nada que necesites y el archivo ocupa
          poco.
        </li>
        <li>Elige Guardar en Archivos.</li>
      </ol>
      <p>
        Obtienes un ZIP con un archivo de texto dentro, con una o más líneas por mensaje. A partir de ahí puedes buscar
        “http” en el texto o pasarle el archivo a algo que extraiga los enlaces.
      </p>
      <h3>Cuando Exportar chat no aparece o está bloqueado</h3>
      <p>
        Puede que alguien haya activado <a href="https://faq.whatsapp.com/715385484388016">Chat limitado</a> o su
        predecesora, Privacidad avanzada del chat. Las dos impiden que cualquiera de los participantes exporte el chat. En
        un grupo, el ajuste lo controlan los administradores. En un chat individual, cualquiera de los dos. Los enlaces
        siguen ahí para abrirlos y copiarlos, pero no hay forma de exportarlos en bloque, y lo justo es entenderlo como un
        deseo de la otra persona.
      </p>

      <h2>Convierte la exportación en una lista útil</h2>
      <p>
        Nosotros hacemos AnyLink, una biblioteca de enlaces para iPhone que lee esta exportación tal cual. <Availability />
      </p>
      <ol>
        <li>En la pantalla de importación, elige WhatsApp y selecciona el ZIP. No hay que descomprimir nada.</li>
        <li>AnyLink extrae todos los enlaces que empiezan por http o www y elimina los repetidos.</li>
        <li>Comprueba cuáles siguen funcionando y te deja conservar o descartar los que ya no existen.</li>
        <li>El resto se ordena en colecciones que puedes cambiar.</li>
      </ol>
      <p>
        El mensaje que acompaña a cada enlace se conserva, porque “este es el sitio del que te hablé” suele ser la única
        pista de qué es. Los nombres de los remitentes se eliminan. En un grupo entran los enlaces de todos, no solo los
        tuyos.
      </p>
      <p>
        Es gratis, sin cuenta, y la biblioteca se queda en tu iPhone. El servidor de AnyLink ve los enlaces mientras los
        comprueba y lee sus títulos. Si permites la agrupación con IA, los títulos y el texto de los mensajes se envían a
        Anthropic para ordenarlos. Si no, los enlaces se agrupan por sitio web.
      </p>

      <h2>Si te envías enlaces a ti mismo</h2>
      <p>
        Un chat contigo es un buen lugar para soltar un enlace y un mal lugar para encontrarlo un año después, cuando ya han
        pasado cientos por delante. No tienes que renunciar a la costumbre. Exporta el chat de vez en cuando, o guarda
        directamente los importantes en{" "}
        <Link href="/es/blog/best-app-to-save-links-on-iphone">una app hecha para conservar enlaces</Link>. Si donde se te
        acumulan es en Telegram,{" "}
        <Link href="/es/blog/organize-telegram-saved-messages">Mensajes guardados tiene su propia salida</Link>.
      </p>

      <h2>Preguntas frecuentes</h2>
      <h3>¿La otra persona sabe que he exportado el chat?</h3>
      <p>
        La página de ayuda de WhatsApp sobre la exportación no menciona ninguna notificación. Lo que sí permite WhatsApp es
        impedir que se exporte, con Chat limitado.
      </p>
      <h3>¿Puedo volver a meter en WhatsApp un chat exportado?</h3>
      <p>
        No. WhatsApp indica que la exportación es un archivo de texto, no una copia de seguridad, y que no se puede volver a
        importar.
      </p>
      <h3>¿Se incluyen los mensajes de visualización única?</h3>
      <p>No. WhatsApp los deja fuera de las exportaciones.</p>
    </>
  );
}
