import Link from "next/link";
import { Availability } from "../availability";

export const title = "Jak znaleźć wszystkie linki w czacie WhatsApp i je zapisać";
export const metaTitle = "Jak znaleźć wszystkie linki w czacie WhatsApp (i eksport)";
export const description =
  "Zobacz wszystkie linki z czatu WhatsApp na iPhonie, szukaj ich we wszystkich czatach i wyeksportuj czat. Oraz dlaczego eksport bywa zablokowany.";

export default function Body() {
  return (
    <>
      <p>
        <strong>
          Na iPhonie otwórz czat, stuknij jego nazwę u góry, a potem „Multimedia, linki i dokumenty” i wybierz „Linki”. Aby
          przeszukać wszystkie czaty naraz, stuknij pasek wyszukiwania na karcie „Czaty” i wybierz „Linki”.
        </strong>{" "}
        Aby wyciągnąć linki z WhatsAppa, wyeksportuj czat bez multimediów i odczytaj je z pliku tekstowego.
      </p>

      <h2>Linki w jednym czacie</h2>
      <ol>
        <li>Otwórz czat: z jakąś osobą, grupowy albo czat z samym sobą.</li>
        <li>Stuknij nazwę u góry.</li>
        <li>Stuknij „Multimedia, linki i dokumenty”, a potem „Linki”.</li>
      </ol>
      <p>
        To najszybszy sposób, jeśli wiesz, kto wysłał link. Stuknij go, żeby go otworzyć, albo przejdź do wiadomości, żeby
        zobaczyć, co o nim pisano.
      </p>

      <h2>Szukanie linków we wszystkich czatach</h2>
      <p>
        Jeśli pamiętasz link, ale nie czat, zacznij od karty „Czaty”. Stuknij pasek wyszukiwania i wybierz filtr „Linki”.
        WhatsApp <a href="https://faq.whatsapp.com/1131773267485499">ma te filtry tylko tam</a>, a nie w wyszukiwarce
        wewnątrz pojedynczego czatu. Ta szuka słowa albo przeskakuje do wybranej daty.
      </p>
      <p>
        WhatsApp pozwala też przejrzeć <a href="https://faq.whatsapp.com/842274731791640">multimedia ze wszystkich czatów</a>,
        w tym linki. Obejmuje to ostatnie 14 dni, więc znajdziesz tak link z zeszłego tygodnia, ale nie z zeszłego roku.
      </p>

      <h2>Wyeksportuj czat, żeby wyciągnąć z niego wszystkie linki</h2>
      <p>
        WhatsApp nie potrafi wyeksportować samych linków. Może za to{" "}
        <a href="https://faq.whatsapp.com/1180414079177245">wyeksportować rozmowę</a>, a linki są w niej zwykłym tekstem. Na
        iPhonie:
      </p>
      <ol>
        <li>Otwórz czat i stuknij jego nazwę.</li>
        <li>Stuknij „Eksportuj czat”.</li>
        <li>Wybierz „Bez multimediów”. Linki to tekst, więc nie stracisz nic potrzebnego, a plik będzie mały.</li>
        <li>Wybierz „Zachowaj w Plikach”.</li>
      </ol>
      <p>
        Dostaniesz plik ZIP z plikiem tekstowym w środku, w którym każda wiadomość zajmuje co najmniej jeden wiersz. Możesz
        teraz wyszukać w tekście „http” albo przekazać plik narzędziu, które samo wybierze linki.
      </p>
      <h3>Gdy opcji „Eksportuj czat” nie ma lub jest zablokowana</h3>
      <p>
        Być może włączona jest funkcja <a href="https://faq.whatsapp.com/715385484388016">„Czat z ograniczeniami”</a> albo jej
        poprzedniczka – „Zaawansowana ochrona prywatności w czatach”. Obie uniemożliwiają eksport wszystkim uczestnikom
        czatu. W grupie tym ustawieniem zarządzają administratorzy, a w rozmowie we dwoje może je zmienić każde z Was. Linki
        nadal da się otwierać i kopiować, ale nie wyeksportujesz ich hurtem i warto uznać to za życzenie drugiej osoby.
      </p>

      <h2>Zamień eksport w listę, z której da się korzystać</h2>
      <p>
        Tworzymy AnyLink, bibliotekę linków na iPhone’a, która odczytuje taki eksport bez żadnych przeróbek.{" "}
        <Availability />
      </p>
      <ol>
        <li>Na ekranie importu wybierz WhatsApp i wskaż plik ZIP. Niczego nie trzeba rozpakowywać.</li>
        <li>AnyLink wyciągnie wszystkie linki zaczynające się od http lub www i pominie powtórki.</li>
        <li>Sprawdzi, które linki wciąż działają, a te, które zniknęły, pozwoli zachować albo wyrzucić do kosza.</li>
        <li>Reszta trafi do kolekcji, które możesz zmienić.</li>
      </ol>
      <p>
        Wiadomość przy każdym linku zostaje, bo „to jest to miejsce, o którym Ci mówiłem” bywa jedyną wskazówką, co się pod
        nim kryje. Imiona nadawców są usuwane. Z grupy importowane są linki wszystkich uczestników, nie tylko Twoje.
      </p>
      <p>
        To nic nie kosztuje, nie wymaga konta, a biblioteka zostaje na Twoim iPhonie. Serwer AnyLink widzi linki, gdy je
        sprawdza i odczytuje tytuły stron. Jeśli zgodzisz się na grupowanie przez AI, tytuły i treść wiadomości trafią do
        Anthropic, żeby je posortować. Jeśli nie, linki zostaną pogrupowane według stron, z których pochodzą.
      </p>

      <h2>Jeśli wysyłasz linki do siebie</h2>
      <p>
        Czat z samym sobą to dobre miejsce, żeby wrzucić link, i kiepskie, żeby znaleźć go po roku, gdy przybyły po nim
        setki innych. Nie musisz rezygnować z tego nawyku. Od czasu do czasu eksportuj czat albo od razu zapisuj ważne linki
        w <Link href="/pl/blog/best-app-to-save-links-on-iphone">aplikacji stworzonej do ich przechowywania</Link>. A jeśli
        Twoje linki zalegają w Telegramie,{" "}
        <Link href="/pl/blog/organize-telegram-saved-messages">z Zapisanych wiadomości też da się je wyciągnąć</Link>.
      </p>

      <h2>Częste pytania</h2>
      <h3>Czy druga osoba dowie się, że eksportuję czat?</h3>
      <p>
        Strona pomocy WhatsAppa o eksporcie nie wspomina o powiadomieniu. WhatsApp pozwala jednak zablokować eksport za
        pomocą funkcji „Czat z ograniczeniami”.
      </p>
      <h3>Czy wyeksportowany czat można wczytać z powrotem do WhatsAppa?</h3>
      <p>Nie. WhatsApp podaje, że eksport to plik tekstowy, a nie kopia zapasowa, i nie da się go ponownie zaimportować.</p>
      <h3>Czy eksport obejmuje wiadomości do jednorazowego wyświetlenia?</h3>
      <p>Nie. WhatsApp pomija je przy eksporcie.</p>
    </>
  );
}
