import Link from "next/link";
import { Availability } from "../availability";

export const title = "Jak uporządkować Zapisane wiadomości w Telegramie i wyciągnąć z nich linki";
export const metaTitle = "Zapisane wiadomości w Telegramie: porządek i eksport linków";
export const description =
  "Uporządkuj Zapisane wiadomości w Telegramie dzięki czatom, etykietom i karcie z linkami, a potem wyeksportuj wszystkie linki przez Telegram Desktop.";

export default function Body() {
  return (
    <>
      <p>
        <strong>
          Aby uporządkować Zapisane wiadomości, stuknij nazwę czatu i wybierz „Pokaż jako czaty” – wszystko, co masz
          zapisane, pogrupuje się według źródła. Aby zobaczyć same linki, otwórz multimedia czatu i przejdź na kartę
          „Linki”. A żeby wyciągnąć linki z Telegrama, wyeksportuj czat do formatu JSON w Telegram Desktop.
        </strong>{" "}
        W telefonie nie ma eksportu, więc do tego ostatniego potrzebny jest komputer.
      </p>

      <h2>Uporządkuj to, co już masz</h2>
      <p>
        Zapisane wiadomości mają w Telegramie{" "}
        <a href="https://telegram.org/blog/new-saved-messages-and-9-more">własne narzędzia do porządkowania</a>. Gdy czat
        jest pełen linków, najbardziej przydają się te trzy:
      </p>
      <ul>
        <li>
          <strong>Pokaż jako czaty.</strong> Aby przełączyć widok, stuknij nazwę „Zapisane wiadomości” albo menu ⋯.
          Wszystko, co zostało tam przekazane, pogrupuje się według osoby, grupy lub kanału, a najczęściej używane czaty
          można przypiąć.
        </li>
        <li>
          <strong>Etykiety.</strong> Dodaj do zapisanej wiadomości reakcję emoji, a stanie się ona etykietą, którą możesz
          nazwać i według której możesz filtrować w wyszukiwarce. Telegram wprowadził etykiety jako funkcję Premium.
        </li>
        <li>
          <strong>Multimedia czatu.</strong> Każdy czat ma sekcję ze zdjęciami, plikami i linkami. W Zapisanych
          wiadomościach karta z linkami to najszybszy sposób, żeby zobaczyć same adresy, bez notatek i obrazków między
          nimi.
        </li>
      </ul>
      <p>
        Przy kilkudziesięciu linkach to może w zupełności wystarczyć. Przy setkach robi się trudniej: przeszukujesz
        wiadomości, a nie strony, do których prowadzą, więc goły adres trudno odnaleźć, jeśli nie pamiętasz jakiegoś słowa
        z wiadomości obok.
      </p>

      <h2>Wyeksportuj linki z Zapisanych wiadomości</h2>
      <p>
        <a href="https://telegram.org/blog/export-and-more">Narzędzie do eksportu</a> jest częścią Telegram Desktop, czyli
        aplikacji ze strony <a href="https://desktop.telegram.org">desktop.telegram.org</a>. Osobna aplikacja Telegram z
        Mac App Store go nie ma.
      </p>
      <ol>
        <li>Otwórz Telegram Desktop i przejdź do Zapisanych wiadomości.</li>
        <li>Otwórz menu ⋮ i wybierz „Eksportuj historię czatu”.</li>
        <li>Odznacz zdjęcia, wideo i pliki. Potrzebujesz tylko tekstu, a eksport skończy się znacznie szybciej.</li>
        <li>W ustawieniu formatu wybierz „Maszynowy – JSON”.</li>
        <li>Uruchom eksport. Plik, którego potrzebujesz, nazywa się result.json.</li>
      </ol>
      <h3>JSON czy HTML?</h3>
      <p>
        HTML służy do czytania: otwierasz plik w przeglądarce i przewijasz. JSON służy do przenoszenia, bo zaznacza, które
        fragmenty wiadomości są linkami, i zachowuje daty ich zapisania. Jeśli plik ma odczytać inna aplikacja, wybierz
        JSON.
      </p>
      <h3>„Ze względów bezpieczeństwa”: dlaczego czasem trzeba poczekać</h3>
      <p>
        Tuż po zalogowaniu się do Telegram Desktop możesz zobaczyć odmowę eksportu i datę, kiedy warto wrócić. Dzięki temu
        masz czas zareagować, jeśli o Twoje dane poprosił ktoś inny, a Telegram powiadamia o tym pozostałe Twoje
        urządzenia. Zwykle czeka się 24 godziny. Zatwierdź prośbę w telefonie, jeśli Telegram daje taką możliwość, albo
        wróć później i powtórz eksport na tym samym komputerze.
      </p>

      <h2>Zamień eksport w bibliotekę</h2>
      <p>
        Przeglądanie pliku JSON to żadna przyjemność. Możesz go przekazać skryptowi albo aplikacji, która potrafi go
        odczytać. Jedną z nich tworzymy my: to AnyLink, biblioteka linków na iPhone’a. <Availability /> Oto co dzieje się z
        plikiem result.json podczas importu:
      </p>
      <ol>
        <li>Wyślij result.json na iPhone’a przez AirDrop albo zapisz go w iCloud Drive.</li>
        <li>W AnyLink wybierz Telegram na ekranie importu i wskaż plik.</li>
        <li>AnyLink sprawdzi każdy link i pokaże te, które już nie działają – możesz je zachować albo wyrzucić do kosza.</li>
        <li>Reszta zostanie pogrupowana w kolekcje, które możesz zaakceptować lub zmienić.</li>
      </ol>
      <p>Kilka szczegółów, które warto znać wcześniej:</p>
      <ul>
        <li>Tekst dopisany obok linku zostaje razem z nim, podobnie jak data.</li>
        <li>Link zapisany dwa razy zostanie zaimportowany raz.</li>
        <li>Z eksportu wszystkich czatów odczytywane są tylko Zapisane wiadomości.</li>
        <li>Zdjęcia, wiadomości głosowe i notatki bez linku nie są przenoszone, etykiety z Telegrama też nie.</li>
        <li>Jeden import mieści do 5000 linków.</li>
      </ul>
      <p>
        Import jest darmowy i nie wymaga konta. Biblioteka zostaje na Twoim iPhonie. Serwer AnyLink widzi jednak linki, gdy
        je sprawdza i odczytuje tytuły stron, a na potrzeby grupowania przez AI tytuły i treść wiadomości trafiają do
        Anthropic tylko za Twoją zgodą. Jeśli odmówisz, linki zostaną pogrupowane według stron, z których pochodzą.
      </p>

      <h2>Jak nie zebrać tego wszystkiego od nowa</h2>
      <p>
        Zapisane wiadomości sprawdzają się jako skrzynka odbiorcza, bo przekazanie czegoś trwa chwilę. Żeby nią pozostały,
        wystarczą dwa nawyki: co kilka miesięcy eksportuj je lub czyść, a linki, które przydadzą się za rok, odkładaj w
        miejsce stworzone do ich przechowywania. Nasze{" "}
        <Link href="/pl/blog/best-app-to-save-links-on-iphone">porównanie aplikacji do zapisywania linków na iPhonie</Link>{" "}
        obejmuje siedem opcji, w większości nie naszych.
      </p>

      <h2>Częste pytania</h2>
      <h3>Czy mogę wyeksportować Zapisane wiadomości z iPhone’a?</h3>
      <p>Nie za pomocą narzędzia Telegrama. Jest ono w Telegram Desktop na Windowsa, Maca i Linuksa.</p>
      <h3>Czy eksport coś usuwa?</h3>
      <p>Nie. Tworzy kopię na Twoim komputerze. Wiadomości zostają w Telegramie, dopóki ich nie usuniesz.</p>
      <h3>Czy inni widzą moje Zapisane wiadomości?</h3>
      <p>
        Nie, ten czat jest tylko Twój. Z wyeksportowanym plikiem jest inaczej: przeczyta go każdy, kto może go otworzyć,
        więc usuń go, gdy skończysz.
      </p>
    </>
  );
}
