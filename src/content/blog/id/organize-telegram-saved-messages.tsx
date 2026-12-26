import Link from "next/link";
import { Availability } from "../availability";

export const title = "Cara merapikan Pesan Tersimpan Telegram dan mengeluarkan link-nya";
export const metaTitle = "Cara Merapikan Pesan Tersimpan Telegram & Ekspor Link";
export const description =
  "Rapikan Pesan Tersimpan Telegram dengan obrolan, tagar, dan tab tautan, lalu ekspor semua link lewat Telegram Desktop. Langkah, batasan, dan jeda 24 jam.";

export default function Body() {
  return (
    <>
      <p>
        <strong>
          Untuk merapikan Pesan Tersimpan, ketuk judulnya lalu pilih Lihat sebagai Obrolan. Isinya akan dikelompokkan
          menurut asalnya. Kalau hanya ingin melihat link, buka media bersama di obrolan itu dan pilih Tautan. Untuk
          mengeluarkan link-nya, ekspor obrolan sebagai JSON dari Telegram Desktop.
        </strong>{" "}
        Aplikasi di ponsel tidak bisa mengekspor, jadi langkah terakhir ini butuh komputer.
      </p>

      <h2>Rapikan yang sudah ada</h2>
      <p>
        Telegram membekali Pesan Tersimpan dengan{" "}
        <a href="https://telegram.org/blog/new-saved-messages-and-9-more">alat penataannya sendiri</a>. Tiga hal ini paling
        membantu kalau obrolannya penuh link:
      </p>
      <ul>
        <li>
          <strong>Lihat sebagai Obrolan.</strong> Ketuk judul Pesan Tersimpan, atau menu ⋯, untuk beralih. Semua yang kamu
          teruskan dikelompokkan menurut orang, grup, atau channel asalnya, dan yang sering dipakai bisa disematkan.
        </li>
        <li>
          <strong>Tagar.</strong> Beri reaksi emoji pada pesan tersimpan, dan reaksi itu menjadi tagar yang bisa kamu beri
          nama dan pakai sebagai filter saat mencari. Telegram memperkenalkan tagar ini sebagai fitur Premium.
        </li>
        <li>
          <strong>Media bersama.</strong> Setiap obrolan punya bagian khusus untuk foto, file, dan link. Di Pesan
          Tersimpan, tab tautannya adalah cara tercepat untuk melihat URL tanpa catatan dan gambar di sela-selanya.
        </li>
      </ul>
      <p>
        Untuk beberapa puluh link, itu mungkin sudah cukup. Kalau sudah ratusan, urusannya lebih sulit: yang kamu cari
        adalah isi pesan, bukan halaman yang ditujunya. Jadi URL tanpa keterangan susah ditemukan lagi, kecuali kamu ingat
        salah satu kata dalam pesannya.
      </p>

      <h2>Ekspor link dari Pesan Tersimpan</h2>
      <p>
        <a href="https://telegram.org/blog/export-and-more">Alat ekspor</a> Telegram ada di Telegram Desktop, aplikasi dari{" "}
        <a href="https://desktop.telegram.org">desktop.telegram.org</a>. Aplikasi Telegram lain yang tersedia di Mac App
        Store tidak memilikinya.
      </p>
      <ol>
        <li>Buka Telegram Desktop dan masuk ke Pesan Tersimpan.</li>
        <li>Buka menu ⋮ dan pilih Ekspor riwayat percakapan.</li>
        <li>Hapus centang foto, video, dan file. Kamu hanya butuh teksnya, dan ekspornya jadi jauh lebih cepat selesai.</li>
        <li>Di pengaturan format, pilih JSON, yang dapat dibaca mesin.</li>
        <li>Ekspor. File yang kamu perlukan bernama result.json.</li>
      </ol>
      <h3>JSON atau HTML?</h3>
      <p>
        HTML cocok untuk dibaca: buka di browser, lalu gulir. JSON cocok untuk dipindahkan, karena menandai bagian mana dari
        setiap pesan yang berupa link dan menyimpan tanggal kamu menyimpannya. Pilih JSON kalau file itu akan dibaca
        aplikasi lain.
      </p>
      <h3>“Demi alasan keamanan”: kenapa kamu mungkin harus menunggu</h3>
      <p>
        Kalau kamu baru saja masuk ke Telegram Desktop, ekspor bisa ditolak dan kamu diberi tanggal untuk mencoba lagi.
        Jeda ini memberimu waktu untuk bertindak seandainya orang lain yang meminta datamu, dan Telegram memberi tahu
        perangkatmu yang lain. Biasanya kamu perlu menunggu 24 jam. Setujui permintaannya dari ponsel kalau Telegram
        menawarkannya, atau kembali lagi nanti dan ulangi ekspor di komputer yang sama.
      </p>

      <h2>Ubah hasil ekspor jadi perpustakaan</h2>
      <p>
        File JSON tidak enak untuk ditelusuri. Kamu bisa mengolahnya dengan skrip, atau dengan aplikasi yang bisa
        membacanya. Kami membuat salah satunya: AnyLink, perpustakaan link untuk iPhone. <Availability /> Inilah yang
        dilakukan fitur impornya dengan result.json:
      </p>
      <ol>
        <li>Kirim result.json ke iPhone lewat AirDrop, atau simpan ke iCloud Drive.</li>
        <li>Di AnyLink, pilih Telegram di layar impor, lalu pilih file itu.</li>
        <li>
          AnyLink memeriksa setiap link dan menunjukkan mana yang sudah mati, supaya kamu bisa mempertahankannya atau
          memindahkannya ke Sampah.
        </li>
        <li>Sisanya dikelompokkan ke dalam koleksi, yang bisa kamu terima atau ubah.</li>
      </ol>
      <p>Beberapa hal yang perlu diketahui dulu:</p>
      <ul>
        <li>Teks yang kamu tulis di sekitar link ikut disimpan, begitu juga tanggalnya.</li>
        <li>Link yang sama dan tersimpan dua kali hanya masuk sekali.</li>
        <li>Dari ekspor semua obrolanmu, hanya Pesan Tersimpan yang dibaca.</li>
        <li>Foto, pesan suara, dan catatan tanpa link tidak ikut, begitu pula tagar dari Telegram.</li>
        <li>Satu kali impor memuat hingga 5.000 link.</li>
      </ul>
      <p>
        Impor gratis dan tidak perlu akun. Perpustakaannya tetap di iPhone-mu. Server AnyLink memang melihat link-link itu
        saat memeriksanya dan membaca judulnya, sedangkan pengelompokan dengan AI mengirim judul dan teks pesan ke Anthropic
        hanya kalau kamu mengizinkan. Kalau tidak, link dikelompokkan menurut situs.
      </p>

      <h2>Supaya tidak menumpuk lagi</h2>
      <p>
        Pesan Tersimpan cocok jadi kotak masuk karena meneruskan pesan ke sana cepat. Dua kebiasaan menjaganya tetap begitu:
        ekspor atau kosongkan setiap beberapa bulan, dan kirim link yang masih akan kamu perlukan setahun lagi ke tempat
        yang memang dibuat untuk menyimpannya.{" "}
        <Link href="/id/blog/best-app-to-save-links-on-iphone">Perbandingan aplikasi penyimpan link untuk iPhone</Link> dari
        kami membahas tujuh pilihan, dan sebagian besar bukan buatan kami.
      </p>

      <h2>Pertanyaan umum</h2>
      <h3>Bisakah mengekspor Pesan Tersimpan dari iPhone?</h3>
      <p>Tidak dengan alat ekspor bawaan Telegram. Alat itu ada di Telegram Desktop, untuk Windows, Mac, atau Linux.</p>
      <h3>Apakah ekspor menghapus sesuatu?</h3>
      <p>Tidak. Ekspor membuat salinan di komputermu. Pesannya tetap ada di Telegram sampai kamu menghapusnya.</p>
      <h3>Bisakah orang lain melihat Pesan Tersimpan saya?</h3>
      <p>
        Tidak, obrolan itu hanya milikmu. Lain halnya dengan file hasil ekspor: siapa pun yang bisa membukanya bisa
        membacanya, jadi hapus setelah selesai.
      </p>
    </>
  );
}
