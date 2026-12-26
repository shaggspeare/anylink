import Link from "next/link";
import { Availability } from "../availability";

export const title = "Como organizar as Mensagens Salvas do Telegram e recuperar seus links";
export const metaTitle = "Mensagens Salvas do Telegram: organize e exporte os links";
export const description =
  "Organize as Mensagens Salvas do Telegram com chats, etiquetas e a aba Links e exporte tudo pelo Telegram Desktop. Passos, limites e a espera de 24 horas.";

export default function Body() {
  return (
    <>
      <p>
        <strong>
          Para arrumar as Mensagens Salvas, toque no título da conversa e escolha Ver como Chats: tudo o que você salvou é
          agrupado pela origem. Para ver só os links, abra as mídias compartilhadas da conversa e escolha Links. Para tirar
          os links de lá, exporte a conversa em JSON pelo Telegram Desktop.
        </strong>{" "}
        Os apps de celular não exportam, então essa última parte precisa de um computador.
      </p>

      <h2>Organize o que já está lá</h2>
      <p>
        O Telegram deu às Mensagens Salvas{" "}
        <a href="https://telegram.org/blog/new-saved-messages-and-9-more">ferramentas próprias de organização</a>. Estas três
        são as que mais ajudam quando a conversa está cheia de links:
      </p>
      <ul>
        <li>
          <strong>Ver como Chats.</strong> Para mudar a visualização, toque no título das Mensagens Salvas ou no menu ⋯.
          Tudo o que você encaminhou fica agrupado pela pessoa, pelo grupo ou pelo canal de origem, e dá para fixar os que
          você usa.
        </li>
        <li>
          <strong>Etiquetas.</strong> Adicione uma reação com emoji a uma mensagem salva e ela vira uma etiqueta, que você
          pode nomear e usar como filtro na busca. O Telegram lançou as etiquetas como um recurso Premium.
        </li>
        <li>
          <strong>Mídias compartilhadas.</strong> Toda conversa tem uma seção com suas fotos, arquivos e links. Nas Mensagens
          Salvas, a aba Links é o jeito mais rápido de ver as URLs sem as notas e imagens que ficam entre elas.
        </li>
      </ul>
      <p>
        Para algumas dezenas de links, talvez isso baste. Quando eles chegam às centenas, complica: você busca nas mensagens,
        não nas páginas para onde elas apontam, então uma URL sozinha é difícil de reencontrar, a menos que você lembre uma
        palavra da mensagem que a acompanhava.
      </p>

      <h2>Exporte os links das Mensagens Salvas</h2>
      <p>
        A <a href="https://telegram.org/blog/export-and-more">ferramenta de exportação</a> do Telegram faz parte do Telegram
        Desktop, o app que você baixa em <a href="https://desktop.telegram.org">desktop.telegram.org</a>. O outro app do
        Telegram, o da Mac App Store, não tem essa ferramenta.
      </p>
      <ol>
        <li>Abra o Telegram Desktop e vá até Mensagens Salvas.</li>
        <li>Abra o menu ⋮ e escolha Exportar histórico do chat.</li>
        <li>Desmarque fotos, vídeos e arquivos. Você só quer o texto, e a exportação termina bem mais rápido.</li>
        <li>Na opção de formato, escolha JSON para leitura por máquinas.</li>
        <li>Exporte. O arquivo de que você precisa se chama result.json.</li>
      </ol>
      <h3>JSON ou HTML?</h3>
      <p>
        O HTML serve para ler: abra no navegador e role a página. O JSON serve para levar os dados a outro lugar, porque
        marca quais partes de cada mensagem são links e guarda a data em que você os salvou. Escolha JSON se outro app for
        ler o arquivo.
      </p>
      <h3>“Por motivos de segurança”: por que talvez você precise esperar</h3>
      <p>
        Se você acabou de entrar no Telegram Desktop, a exportação pode ser recusada, com uma data para você voltar. Isso dá
        tempo de reagir caso outra pessoa tenha pedido seus dados, e o Telegram avisa seus outros dispositivos. A espera
        costuma ser de 24 horas. Aprove o pedido pelo celular, se o Telegram oferecer essa opção, ou volte mais tarde e
        repita a exportação no mesmo computador.
      </p>

      <h2>Transforme a exportação em uma biblioteca</h2>
      <p>
        Navegar por um arquivo JSON não é nada agradável. Você pode entregá-lo a um script ou a um app que saiba ler esse
        formato. Nós fazemos um deles: o AnyLink, uma biblioteca de links para iPhone. <Availability /> Veja o que ele faz
        com o result.json na importação:
      </p>
      <ol>
        <li>Envie o result.json para o iPhone por AirDrop ou salve-o no iCloud Drive.</li>
        <li>No AnyLink, escolha Telegram na tela de importação e selecione o arquivo.</li>
        <li>O AnyLink verifica cada link e mostra os que não existem mais, para você manter ou descartar.</li>
        <li>Os que sobram são agrupados em coleções, que você pode aceitar ou mudar.</li>
      </ol>
      <p>Alguns detalhes que vale saber antes:</p>
      <ul>
        <li>O texto que você escreveu junto de um link é mantido com ele, assim como a data.</li>
        <li>O mesmo link salvo duas vezes entra uma vez só.</li>
        <li>Se você exportar todas as conversas, só as Mensagens Salvas são lidas.</li>
        <li>Fotos, mensagens de voz e notas sem link ficam de fora, assim como as etiquetas do Telegram.</li>
        <li>Cada importação comporta até 5.000 links.</li>
      </ul>
      <p>
        Importar é grátis e não exige conta. A biblioteca fica no seu iPhone. O servidor do AnyLink vê, sim, os links enquanto
        os verifica e lê os títulos, e o agrupamento com IA só envia os títulos e o texto das mensagens à Anthropic se você
        permitir. Se você disser não, os links são agrupados por site.
      </p>

      <h2>Não deixe a pilha voltar</h2>
      <p>
        As Mensagens Salvas funcionam como caixa de entrada porque encaminhar é rápido. Dois hábitos fazem com que continuem
        assim: exportar ou limpar tudo a cada poucos meses e mandar os links que você vai querer daqui a um ano para um lugar
        feito para guardá-los. Nosso{" "}
        <Link href="/pt-BR/blog/best-app-to-save-links-on-iphone">comparativo de apps para salvar links no iPhone</Link>{" "}
        traz sete opções, e a maioria não é nossa.
      </p>

      <h2>Perguntas frequentes</h2>
      <h3>Dá para exportar as Mensagens Salvas pelo iPhone?</h3>
      <p>
        Não com a ferramenta de exportação do próprio Telegram. Ela fica no Telegram Desktop, para Windows, Mac ou Linux.
      </p>
      <h3>Exportar apaga alguma coisa?</h3>
      <p>Não. A exportação cria uma cópia no seu computador. As mensagens continuam no Telegram até você apagá-las.</p>
      <h3>Outras pessoas podem ver minhas Mensagens Salvas?</h3>
      <p>
        Não, essa conversa é só sua. Já com o arquivo exportado é diferente: quem conseguir abri-lo consegue ler tudo, então
        apague-o quando terminar.
      </p>
    </>
  );
}
