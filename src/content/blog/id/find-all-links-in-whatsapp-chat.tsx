import Link from "next/link";
import { Availability } from "../availability";

export const title = "Cara menemukan semua link di chat WhatsApp dan menyimpannya";
export const metaTitle = "Cara Mencari Semua Link di Chat WhatsApp & Mengekspornya";
export const description =
  "Lihat semua link di chat WhatsApp di iPhone, cari link di semua chat, dan ekspor chat untuk mengambil link-nya. Plus alasan Ekspor chat bisa diblokir.";

export default function Body() {
  return (
    <>
      <p>
        <strong>
          Di iPhone, buka chat, ketuk namanya di bagian atas, lalu ketuk Media, tautan, dan dok dan pilih Tautan. Untuk
          mencari di semua chat sekaligus, ketuk kolom pencarian di tab Chat dan pilih Tautan.
        </strong>{" "}
        Untuk mengeluarkan link dari WhatsApp, ekspor chat tanpa media dan ambil link-nya dari file teks.
      </p>

      <h2>Lihat link di satu chat</h2>
      <ol>
        <li>Buka chat-nya, baik dengan seseorang, grup, maupun chat “Kirim pesan ke diri sendiri”.</li>
        <li>Ketuk nama di bagian atas.</li>
        <li>Ketuk Media, tautan, dan dok, lalu Tautan.</li>
      </ol>
      <p>
        Ini cara tercepat kalau kamu tahu siapa yang mengirim link-nya. Ketuk untuk membukanya, atau buka pesannya untuk
        melihat apa yang dikatakan tentang link itu.
      </p>

      <h2>Cari link di semua chat</h2>
      <p>
        Kalau kamu ingat link-nya tapi lupa chat-nya, mulai dari tab Chat. Ketuk kolom pencarian dan pilih filter Tautan.
        WhatsApp <a href="https://faq.whatsapp.com/1131773267485499">hanya menyediakan filter ini di sana</a>, bukan di
        pencarian dalam satu chat. Pencarian yang itu mencari kata atau melompat ke tanggal tertentu.
      </p>
      <p>
        WhatsApp juga punya tampilan <a href="https://faq.whatsapp.com/842274731791640">media dari semua chat</a>, termasuk
        link. Cakupannya 14 hari terakhir, jadi cocok untuk link minggu lalu, bukan link tahun lalu.
      </p>

      <h2>Ekspor chat untuk mengambil semua link-nya</h2>
      <p>
        WhatsApp tidak bisa mengekspor link saja. Yang bisa dilakukan adalah{" "}
        <a href="https://faq.whatsapp.com/1180414079177245">mengekspor percakapannya</a>, dan link ada di dalamnya sebagai
        teks biasa. Di iPhone:
      </p>
      <ol>
        <li>Buka chat dan ketuk namanya.</li>
        <li>Ketuk Ekspor chat.</li>
        <li>Pilih Tanpa media. Link berupa teks, jadi tidak ada yang kamu perlukan yang hilang dan ukuran file tetap kecil.</li>
        <li>Pilih Simpan ke File.</li>
      </ol>
      <p>
        Kamu mendapat file ZIP berisi file teks, dengan satu baris atau lebih untuk setiap pesan. Dari situ, kamu bisa
        mencari “http” di teksnya, atau memberikan file itu ke alat yang bisa mengambil link-nya.
      </p>
      <h3>Kalau Ekspor chat tidak ada atau diblokir</h3>
      <p>
        Mungkin ada yang mengaktifkan <a href="https://faq.whatsapp.com/715385484388016">Obrolan terbatas</a>, atau
        pendahulunya, Privasi obrolan tingkat lanjut. Keduanya membuat semua orang di chat tidak bisa mengekspornya. Di
        grup, pengaturan ini dipegang admin. Di chat berdua, siapa pun dari kalian bisa mengaturnya. Link-nya masih bisa
        dibuka dan disalin, tapi tidak ada cara untuk mengekspornya sekaligus, dan sudah sepantasnya itu dianggap sebagai
        keinginan lawan bicaramu.
      </p>

      <h2>Ubah hasil ekspor jadi daftar yang bisa dipakai</h2>
      <p>
        Kami membuat AnyLink, perpustakaan link untuk iPhone, dan aplikasi ini membaca hasil ekspor tersebut apa adanya.{" "}
        <Availability />
      </p>
      <ol>
        <li>Di layar impor, pilih WhatsApp, lalu pilih file ZIP-nya. Tidak perlu diekstrak.</li>
        <li>AnyLink mengambil setiap link yang diawali http atau www, dan membuang yang berulang.</li>
        <li>
          AnyLink memeriksa link mana yang masih berfungsi, dan kamu bisa mempertahankan yang sudah mati atau memindahkannya ke
          Sampah.
        </li>
        <li>Sisanya disusun ke dalam koleksi yang bisa kamu ubah.</li>
      </ol>
      <p>
        Pesan di sekitar setiap link ikut disimpan, karena “ini tempat yang aku ceritakan itu” sering kali jadi satu-satunya
        petunjuk tentang isinya. Nama pengirim dibuang. Di grup, link dari semua orang ikut masuk, bukan hanya punyamu.
      </p>
      <p>
        Fitur ini gratis, tanpa akun, dan perpustakaannya tetap di iPhone-mu. Server AnyLink melihat link-link itu saat
        memeriksanya dan membaca judulnya. Kalau kamu mengizinkan pengelompokan dengan AI, judul dan teks pesan dikirim ke
        Anthropic untuk disortir. Kalau tidak, link dikelompokkan menurut situs.
      </p>

      <h2>Kalau kamu mengirim link ke diri sendiri</h2>
      <p>
        Chat dengan diri sendiri itu tempat yang enak untuk menaruh link, tapi payah untuk menemukannya setahun kemudian,
        setelah ratusan link lain lewat. Kebiasaan ini tidak perlu ditinggalkan. Ekspor chat-nya sesekali, atau sejak awal
        simpan link yang penting di{" "}
        <Link href="/id/blog/best-app-to-save-links-on-iphone">aplikasi yang memang dibuat untuk menyimpan link</Link>.
        Kalau tumpukanmu ada di Telegram,{" "}
        <Link href="/id/blog/organize-telegram-saved-messages">Pesan Tersimpan punya jalan keluarnya sendiri</Link>.
      </p>

      <h2>Pertanyaan umum</h2>
      <h3>Apakah orang lain tahu kalau saya mengekspor chat?</h3>
      <p>
        Halaman bantuan WhatsApp tentang ekspor tidak menyebutkan adanya notifikasi. Namun, WhatsApp memungkinkan orang
        mencegah ekspor, lewat Obrolan terbatas.
      </p>
      <h3>Bisakah chat yang sudah diekspor dimasukkan lagi ke WhatsApp?</h3>
      <p>Tidak. Menurut WhatsApp, hasil ekspor adalah file teks, bukan cadangan, dan tidak bisa diimpor kembali.</p>
      <h3>Apakah pesan sekali lihat ikut diekspor?</h3>
      <p>Tidak. WhatsApp tidak menyertakannya dalam hasil ekspor.</p>
    </>
  );
}
