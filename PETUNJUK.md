# Petunjuk Penerapan — Student Adventure

Isi paket: `index.html` (game), `Code.gs` (backend Google Apps Script), dan folder `assets/` (sudah jadi).

## 1. Folder aset (sudah disiapkan)

Folder `assets/` pada paket ini dibuat dari `aset_game_SMA.rar` Anda. Gambar rangkaian sudah dipotong per frame dan dibersihkan, sehingga tidak ada gambar lain yang ikut muncul dan ukuran karakter stabil:

- Karakter (`berdiri`, `lari`, `lompat`, `nembak`): masing-masing 10 frame. Tidak ada gambar "jalan" di RAR, jadi berjalan memakai rangkaian `lari` dengan kecepatan lebih pelan.
- Musuh (`musuh1`): 12 frame. Koin dan hati satu gambar, dianimasikan lewat kode (berputar lembut, cahaya, denyut).
- Tanah pijakan: sheet berisi beberapa pulau; setiap pulau dipotong dan garis hijaunya dipakai sebagai pijakan kaki.
- Tombol: sheet tombol dipecah menjadi `home`, `close`, `info`, `music_on`, `music_off`, `start`, `kiri`, `kanan`, `lompat`, `nembak`, dan `next_level`. Lencana `level1` dan `level2` tampil di atas layar.

Foto `Duwika (1).jpg` dari RAR terbaru dipasang sebagai foto cadangan di `assets/pengembang/duwika.jpg`. Foto ini tampil di slide info bila link Drive pada sheet `pengembang` kosong atau gagal dimuat (untuk baris bernama Duwika, atau bila sheet hanya berisi satu pengembang). File `Vibrant School Campus Panorama.png` identik dengan `latar awal.png`, jadi tidak dipakai ulang.

Unggah folder `assets/` apa adanya ke GitHub. Nama file harus huruf kecil sama seperti di paket.

## 2. Siapkan Spreadsheet

1. Buka spreadsheet Anda di Google Drive. Jika judulnya berakhiran `.xlsx` (tampil label "XLSX"), pilih **File → Simpan sebagai Google Spreadsheet**, lalu pakai salinan baru itu.
2. Pastikan nama sheet: `level1`, `level2` (atau `level` untuk level 2), dan `pengembang`.
3. Header baris 1 sheet soal yang dikenali otomatis:
   - Soal: `Soal` / `Pertanyaan`
   - Pilihan: `A B C D` atau `Pilihan A…D` atau `Opsi A…D`
   - Kunci: `Kunci` / `Jawaban` / `Kunci Jawaban` (isinya huruf A–D, angka 1–4, atau teks pilihan yang benar)
4. Sheet `pengembang`: `Nama Pengembang, Instansi, Whatsapp, youtube, instagram, facebook, Tik Tok, foto`. Kolom foto berisi link Google Drive; file fotonya harus dibagikan **Siapa saja yang memiliki link (Viewer)**.
5. Salin ID spreadsheet dari URL: bagian di antara `/d/` dan `/edit`.

## 3. Pasang Apps Script

1. Di spreadsheet: **Ekstensi → Apps Script**.
2. Hapus isi `Code.gs` bawaan, tempel seluruh isi `Code.gs` dari paket ini.
3. Pada baris `SPREADSHEET_ID`, isi dengan ID spreadsheet Anda.
4. Pilih fungsi `uji` lalu klik **Jalankan**, dan setujui izin akses. Log harus menampilkan nama spreadsheet.
5. **Deploy → Deployment baru → Jenis: Aplikasi web**
   - Jalankan sebagai: **Saya**
   - Yang memiliki akses: **Siapa saja**
6. Salin **URL aplikasi web** (berakhiran `/exec`).
7. Tes di browser: `URL?action=questions&level=1` harus menampilkan JSON berisi soal.

Setiap kali Anda mengubah `Code.gs`, buat **deployment versi baru** (Kelola deployment → Edit → Versi baru → Deploy).

## 4. Hubungkan ke game

Di `index.html`, ganti:

```js
GAS_URL: "PASTE_URL_WEB_APP_ANDA_DI_SINI",
```

dengan URL `/exec` tadi. Jika `SHEET_ID` berbeda, ganti juga (hanya dipakai sebagai cadangan baca soal bila spreadsheet dibuka untuk umum).

## 5. Publikasi di GitHub Pages

1. Buat repository baru (Public), unggah `index.html` dan folder `assets/`.
2. **Settings → Pages → Build and deployment → Deploy from a branch → `main` / root → Save**.
3. Tunggu 1–2 menit, buka `https://username.github.io/nama-repo/`.

Game harus dibuka lewat GitHub Pages atau server lokal, bukan dengan klik dua kali `index.html` (`file://`), karena pemotongan frame gambar memerlukan akses canvas.

## 6. Cara kerja penilaian

- Skor: +100 per jawaban benar.
- Nilai = jawaban benar ÷ jumlah soal × 100.
- Nilai tersimpan hanya setelah semua soal satu level terjawab dan halaman hasil muncul. Nyawa habis berarti level diulang dan belum ada yang tersimpan.
- Sheet `Hasil` memuat satu baris per siswa per level (nama + kelas + absen + level yang sama akan diperbarui, tidak dobel). Sheet `Rekap` otomatis merangkum Nilai Level 1, Level 2, dan rata-rata.

## 7. Kontrol

Komputer: panah/A-D untuk bergerak (tahan untuk berlari), Spasi/↑/W untuk lompat, X/J/Z untuk menembak. HP: tombol layar sesuai gambar folder tombol; tampilan portrait akan meminta HP diputar ke landscape.

## Pemecahan masalah

- **Muncul "soal contoh"**: GAS_URL belum diisi, deployment belum "Siapa saja", atau nama sheet/header tidak cocok. Buka `URL?action=questions&level=1` untuk melihat pesan errornya.
- **Foto pengembang kosong**: file foto di Drive belum dibagikan publik.
- **Gambar tidak muncul**: periksa nama file dan huruf besar/kecil, lalu lihat tab Network/Console (F12).
- **Nilai tidak tersimpan**: pastikan deployment memakai akses "Siapa saja" dan versi terbaru; tombol "Coba lagi" muncul di halaman hasil.
