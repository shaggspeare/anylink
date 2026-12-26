import Link from "next/link";
import { Availability } from "../availability";

export const title = "Como encontrar todos os links de uma conversa do WhatsApp e salvá-los";
export const metaTitle = "Como achar todos os links de uma conversa do WhatsApp";
export const description =
  "Veja todos os links de uma conversa do WhatsApp no iPhone, busque em todas as conversas e exporte os links. E por que às vezes não dá para exportar.";

export default function Body() {
  return (
    <>
      <p>
        <strong>
          No iPhone, abra a conversa, toque no nome no topo, depois em Mídia, links e docs e escolha Links. Para buscar em
          todas as conversas de uma vez, toque na barra de pesquisa da aba Conversas e escolha Links.
        </strong>{" "}
        Para tirar os links do WhatsApp, exporte a conversa sem mídia e pegue-os no arquivo de texto.
      </p>

      <h2>Veja os links de uma conversa</h2>
      <ol>
        <li>Abra a conversa, seja com uma pessoa, em grupo ou aquela com você mesmo.</li>
        <li>Toque no nome no topo.</li>
        <li>Toque em Mídia, links e docs e depois em Links.</li>
      </ol>
      <p>
        É o caminho mais rápido quando você sabe quem mandou o link. Toque em um para abrir ou vá até a mensagem para ver o
        que foi dito sobre ele.
      </p>

      <h2>Busque links em todas as conversas</h2>
      <p>
        Se você lembra do link, mas não da conversa, comece pela aba Conversas. Toque na barra de pesquisa e escolha o filtro
        Links. O WhatsApp <a href="https://faq.whatsapp.com/1131773267485499">só oferece esses filtros ali</a>, não na
        pesquisa dentro de uma conversa, que procura uma palavra ou pula para uma data.
      </p>
      <p>
        O WhatsApp também tem uma tela com a{" "}
        <a href="https://faq.whatsapp.com/842274731791640">mídia de todas as conversas</a>, links incluídos. Ela cobre os
        últimos 14 dias, então serve para o link da semana passada, não para o do ano passado.
      </p>

      <h2>Exporte uma conversa para extrair todos os links</h2>
      <p>
        O WhatsApp não consegue exportar só os links. Mas consegue{" "}
        <a href="https://faq.whatsapp.com/1180414079177245">exportar a conversa</a>, e os links vão nela como texto simples.
        No iPhone:
      </p>
      <ol>
        <li>Abra a conversa e toque no nome.</li>
        <li>Toque em Exportar conversa.</li>
        <li>Escolha Sem mídia. Links são texto, então você não perde nada de que precisa e o arquivo fica pequeno.</li>
        <li>Escolha Salvar em Arquivos.</li>
      </ol>
      <p>
        Você recebe um arquivo ZIP com um arquivo de texto dentro, com uma ou mais linhas por mensagem. A partir daí, pode
        procurar por “http” no texto ou entregar o arquivo a algo que extraia os links.
      </p>
      <h3>Quando Exportar conversa não aparece ou está bloqueado</h3>
      <p>
        Alguém pode ter ativado a <a href="https://faq.whatsapp.com/715385484388016">Conversa restrita</a> ou sua
        antecessora, a Privacidade avançada da conversa. As duas impedem que qualquer participante exporte a conversa. Em um
        grupo, quem controla essa configuração são os admins. Em uma conversa individual, qualquer um dos dois. Os links
        continuam lá para abrir e copiar, mas não há como exportá-los de uma vez, e o justo é encarar isso como uma vontade
        da outra pessoa.
      </p>

      <h2>Transforme a exportação em uma lista útil</h2>
      <p>
        Nós fazemos o AnyLink, uma biblioteca de links para iPhone, e ele lê essa exportação do jeito que ela vem.{" "}
        <Availability />
      </p>
      <ol>
        <li>Na tela de importação, escolha WhatsApp e selecione o ZIP. Não precisa descompactar nada.</li>
        <li>O AnyLink extrai todos os links que começam com http ou www e elimina os repetidos.</li>
        <li>Ele verifica quais ainda funcionam e deixa você manter ou descartar os que não existem mais.</li>
        <li>O resto é organizado em coleções que você pode mudar.</li>
      </ol>
      <p>
        A mensagem que acompanha cada link é mantida, porque “esse é o lugar de que te falei” muitas vezes é a única pista do
        que ele é. Os nomes de quem enviou são descartados. Em um grupo, entram os links de todo mundo, não só os seus.
      </p>
      <p>
        É grátis, sem conta, e a biblioteca fica no seu iPhone. O servidor do AnyLink vê os links enquanto os verifica e lê os
        títulos. Se você permitir o agrupamento com IA, os títulos e o texto das mensagens vão para a Anthropic para serem
        organizados. Se não permitir, os links são agrupados por site.
      </p>

      <h2>Se você manda links para si mesmo</h2>
      <p>
        Uma conversa consigo é um bom lugar para largar um link e um péssimo lugar para achá-lo um ano depois, quando centenas
        de outros já passaram. Você não precisa abandonar o hábito. Exporte a conversa de vez em quando ou salve os que
        importam direto em{" "}
        <Link href="/pt-BR/blog/best-app-to-save-links-on-iphone">um app feito para guardar links</Link>. Se a sua pilha está
        no Telegram,{" "}
        <Link href="/pt-BR/blog/organize-telegram-saved-messages">as Mensagens Salvas têm sua própria saída</Link>.
      </p>

      <h2>Perguntas frequentes</h2>
      <h3>A outra pessoa fica sabendo que exportei a conversa?</h3>
      <p>
        A página de ajuda do WhatsApp sobre exportação não menciona nenhuma notificação. O que o WhatsApp permite é impedir a
        exportação, com a Conversa restrita.
      </p>
      <h3>Dá para colocar uma conversa exportada de volta no WhatsApp?</h3>
      <p>Não. O WhatsApp diz que a exportação é um arquivo de texto, não um backup, e não pode ser importada de novo.</p>
      <h3>As mensagens de visualização única são incluídas?</h3>
      <p>Não. O WhatsApp as deixa de fora das exportações.</p>
    </>
  );
}
