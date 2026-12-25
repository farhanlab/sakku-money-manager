# Sakku — Product Requirements Document

Dokumen ini adalah acuan fitur, alur, arsitektur, dan skema data Sakku. Untuk token
visual dan status aset referensi, lihat `design/DESIGN.md`.

## Daftar isi

- [1. Overview](#1-overview)
- [2. Requirements](#2-requirements)
- [3. Core Features](#3-core-features)
- [4. User Flow](#4-user-flow)
- [5. Architecture](#5-architecture)
- [6. Database Schema](#6-database-schema)
- [7. Tech Stack](#7-tech-stack)
- [8. Desain UI: Neo Brutalism](#8-desain-ui-neo-brutalism)
- [9. Tasks](#9-tasks)
- [10. Kriteria Selesai, Risiko, dan Keputusan Terbuka](#10-kriteria-selesai-risiko-dan-keputusan-terbuka)

## 1. Overview

**Masalah yang diselesaikan** Uang pribadi biasanya tersebar di dompet tunai, rekening bank, dan beberapa e-wallet. Untuk tahu total uang, orang harus membuka aplikasi satu per satu dan menjumlah sendiri. Pengeluaran kecil sering tidak tercatat, sehingga sulit menjawab pertanyaan sederhana: *"Uang saya sekarang berapa?"*, *"Bulan ini habis ke mana?"*. Angka saldo yang terpampang penuh juga bikin risih kalau HP dilihat orang.

**Tujuan utama aplikasi** Membangun Sakku, money manager pribadi untuk HP yang menyimpan semua data di perangkat, tanpa akun, server, atau internet:

1. Menampilkan **total saldo semua dompet** dalam sekali buka, dengan pilihan terbuka atau tersembunyi.
2. Mencatat transaksi dalam **maksimal 10 detik**: nominal, kategori, simpan.
3. Membebaskan pengguna **menambah dan menghapus dompet** (misalnya tambah DANA atau OVO, hapus ShopeePay), dan total saldo mengikuti otomatis.
4. Menyimpan **riwayat transaksi** lengkap dengan kategori dan catatan.
5. Menampilkan saldo lewat **widget homescreen**.

**Pengguna** Satu orang per perangkat, misalnya pelajar, mahasiswa, atau karyawan muda. Tidak ada login dan tidak ada multi-user.

**Ukuran keberhasilan (high-level)**

- Satu transaksi tercatat dalam 10 detik atau kurang.
- Saldo tampil kurang dari 1,5 detik setelah aplikasi dibuka di HP kelas menengah.
- Selisih total saldo dengan hitungan manual Rp 0.
- Permintaan jaringan 0.

---

## 2. Requirements

**Fungsional**

- Pengguna dapat menambah, mengubah, dan menghapus dompet dengan nama dan saldo awal.
- Pengguna dapat mencatat pemasukan, pengeluaran, dan transfer. Record lama jenis `Adjustment` tetap dibaca sebagai Koreksi Saldo agar data lama tidak rusak, tetapi tidak tersedia sebagai pilihan jenis/filter di UI.
- Setiap transaksi memuat minimal: nominal, tanggal dan jam, serta dompet. Pemasukan dan pengeluaran wajib punya kategori; catatan opsional.
- Total saldo dihitung otomatis dari semua dompet aktif.
- Saldo punya dua mode tampil: terbuka dan tersembunyi.
- Riwayat dapat difilter, dicari, diedit, dan dihapus.
- Data dapat dicadangkan dan dipulihkan lewat file.
- Widget homescreen menampilkan total saldo dan tombol catat cepat.

**Non-fungsional**

- Jalan 100% offline; build rilis tidak meminta izin internet.
- Uang disimpan sebagai bilangan bulat Rupiah, tanpa float.
- Simpan data bersifat atomik, sehingga file tidak rusak kalau aplikasi mati di tengah proses.
- Lancar untuk 10.000 transaksi.
- Target sentuh minimal 48 dp dan kontras teks minimal 4,5:1.
- Aplikasi langsung terbuka tanpa login, PIN, atau sidik jari.

**Di luar cakupan**

- Kunci PIN dan sidik jari.
- Koneksi ke bank atau e-wallet (saldo dan transaksi diinput manual).
- Sinkronisasi cloud, akun, dan multi-perangkat.
- Multi mata uang (hanya Rupiah), investasi, pajak, dan akuntansi.
- Menyusul di tahap berikutnya: budget per kategori, transaksi berulang, utang piutang, target tabungan, dan widget iOS.

---

## 3. Core Features

### 3.1 Beranda dan Total Saldo

- Kartu besar berisi total saldo semua dompet aktif.
- Kartu total berganti antara 2 mode saat diketuk, dan pilihan terakhir diingat: **Terbuka** (Rp 4.250.000) dan **Tersembunyi** sebagai default (`Rp ••••••`) dengan stiker kacamata yang sama persis dengan widget (`SunglassesSticker`, viewBox 56×44, miring 5°). Tidak ada tombol mata terpisah; tap kartu `Total Saldo` adalah kontrol Half Privacy aplikasi.
- Mode aplikasi berlaku untuk saldo dompet dan riwayat. Widget punya status privasi sendiri (default tersembunyi, tap kartu kuning untuk toggle) yang tidak mengikuti mode aplikasi.
- Kanvas aplikasi memakai latar solid flat tanpa background grid/tekstur.
- Di bawah kartu: daftar dompet geser samping, ringkasan pemasukan dan pengeluaran bulan ini, dan 5 transaksi terakhir.

### 3.2 Kelola Dompet (Tambah dan Hapus)

- Daftar dompet sepenuhnya diatur pengguna; tidak ada dompet yang wajib ada.
- Tambah dompet: pilih cepat (Cash, BCA, GoPay, DANA, OVO, ShopeePay) atau ketik nama sendiri, lalu isi saldo awal (boleh 0), ikon, dan warna. Nama harus unik di antara dompet aktif.
- Hapus dompet tanpa transaksi (misalnya ShopeePay yang tidak dipakai): hilang permanen.
- Hapus dompet yang punya transaksi: hilang dari daftar dan total saldo, riwayatnya tetap tersimpan (diarsipkan).
- Kalau saldonya masih ada, aplikasi menawarkan transfer dulu ke dompet lain.
- Saldo dompet = saldo awal + pemasukan − pengeluaran ± transfer ± koreksi saldo.
- Mengubah saldo awal langsung mengubah saldo dan total.

### 3.3 Catat Transaksi

- Satu tombol **+** membuka lembar input dengan 3 tab: Pengeluaran, Pemasukan, Transfer.
- Nominal wajib lebih dari 0, dengan keypad angka besar dan tombol 000.
- Pengeluaran dan Pemasukan: pilih 1 dompet dan 1 kategori.
- Transfer: dompet asal dan tujuan harus berbeda, biaya admin opsional.
- Tanggal dan jam default sekarang; catatan opsional maksimal 200 karakter.
- Pengeluaran yang membuat saldo minus diberi peringatan tetapi tetap bisa disimpan.
- Koreksi saldo dibuka dari aksi Sesuaikan di halaman dompet: isi saldo asli, aplikasi mencatat selisihnya sebagai record `Adjustment` internal. Pilihan jenis transaksi di UI hanya Pengeluaran, Pemasukan, dan Transfer.

### 3.4 Kategori

- Bawaan pengeluaran: Makan, Transport, Jajan, Tagihan, Belanja, Hiburan, Lainnya.
- Bawaan pemasukan: Gaji, Uang saku, Freelance, Hadiah, Lainnya.
- Bisa ditambah, diubah, dan dihapus. Kategori yang sudah dipakai diarsipkan.

### 3.5 Riwayat

- Dikelompokkan per hari, terbaru di atas, dengan total pemasukan dan pengeluaran harian.
- Tiap baris: ikon kategori, nama kategori, catatan, dompet, jam, nominal.
- Filter jenis (Pengeluaran, Pemasukan, Transfer), dompet, kategori, dan rentang tanggal; tombol filter berupa ikon di sebelah kotak pencarian. Pencarian mencocokkan catatan, nama kategori, nama dompet, dan nominal (digabung dengan filter lain).
- Ketuk untuk edit. Geser untuk hapus, dengan tombol Urungkan selama 5 detik.

### 3.6 Lainnya dan Pengaturan

- Navigasi utama 4 tab + FAB: `Beranda`, `Dompet`, `+`, `Rekap`, `Lainnya`. Sub-halaman: `Riwayat Transaksi`, `Kelola Kategori`, `Pengaturan`, `Widget`.
- Tab `Lainnya` berisi grid 4×3 dengan 12 tile: `Riwayat Transaksi`, `Kelola Kategori`, `Target Nabung` (Segera), `Anggaran` (Segera), `Transaksi Rutin` (Segera), `Mode`, `Backup JSON`, `Impor JSON`, `Ekspor CSV`, `Pengingat` (Segera), `Widget`, `Pengaturan`.
- `Mode` langsung menukar tema `Terang`/`Gelap`; Half Privacy aplikasi diatur dengan tap kartu `Total Saldo` di Beranda dan tetap terpisah dari privasi widget.
- Data & cadangan:
  - `Backup JSON` lewat SAF native Android `ACTION_CREATE_DOCUMENT`; sukses mencatat `settings.last_backup_at` dan tile menampilkan pill tanggal singkat.
  - `Impor JSON` lewat `ACTION_OPEN_DOCUMENT` dengan validasi + konfirmasi.
  - `Ekspor CSV` dengan header `Tanggal,Waktu,Jenis,Kategori,Dompet,Nominal,Catatan`.
  - Di browser/desktop tersedia fallback unduhan/pemilih file web.
- `Pengaturan` berisi:
  - `Awal Minggu`: `Senin`/`Minggu` (`settings.week_start`, default `monday`) yang memengaruhi filter Minggu di Rekap.
  - `Penyimpanan Lokal`: ukuran data lokal (`get_storage_info`) dan waktu backup JSON terakhir.
  - `Tentang Sakku`: info dan `Versi 1.0.0`.
  - `Reset Data`: konfirmasi ganda (ketik `HAPUS` pada sheet `Hapus Semua Data`, lalu konfirmasi akhir) yang mereset snapshot dan privasi widget native.

### 3.7 Widget Homescreen

- Hanya tersedia satu widget **4×2 wide ultra-minimal**, rasio ±2,3:1 (acuan kartu ±356×154 dp + clearance shadow 4dp), `targetCellWidth=4`, `targetCellHeight=2`, `minWidth/minHeight=250/110dp`, `minResizeWidth/minResizeHeight=250/110dp`, `maxResizeHeight=170dp`, `resizeMode=horizontal`. Ukuran bitmap mengikuti slot sebenarnya dari `OPTION_APPWIDGET_SIZES` (API 31+) atau pemetaan portrait `MIN_WIDTH × MAX_HEIGHT` / landscape `MAX_WIDTH × MIN_HEIGHT`; layout `match_parent` dengan padding 12dp/16dp, gap 8dp, tombol 51dp (48dp target sentuh + clearance shadow), dan hero mengisi sisa tinggi sehingga tidak gepeng/terpotong di launcher berbeda.
- Isi widget hanya potongan mini Beranda: bingkai krem/gelap solid + **kartu kuning `Total Saldo`** di atas (ketuk = toggle privasi widget dengan debounce 350ms, bukan membuka `MainActivity`) + dua tombol **`- Pengeluaran`** (coral) dan **`+ Pemasukan`** (mint) sejajar di bawah; tidak ada komponen tambahan lain.
- Kartu hero: solid `#FFD93D` tanpa grid, radius 12dp, border 3dp tinta, hard shadow 3dp tinta; label `Total Saldo` (Plus Jakarta Sans SemiBold 11sp auto-fit), pill `Minus` coral bila saldo negatif, nominal Space Grotesk Bold ±30sp auto-fit 1 baris terhadap lebar & tinggi slot (format `- Rp 115.000`), saat privasi widget tersembunyi tampil `Rp ••••••` + ikon kacamata miring. Saat widget tersembunyi, nominal asli tidak dikirim ke renderer, `contentDescription`, atau log; snapshot aplikasi tetap menyamarkan nominal mentah saat `settings.privacy_mode` Hidden.
- Tema widget dan dialog mengikuti `settings.theme` aplikasi (`Light`, `Dark`, atau `System` yang mengikuti mode malam HP): Light `#FFF6E5` + tinta/border/shadow `#111111`; Dark `#141414` + tinta/border/shadow `#F5F5F5` pada bingkai, kartu kuning, dan kedua tombol; teks di atas aksen selalu `#111111`. Privasi widget disimpan terpisah di SharedPreferences `sakku_widget_prefs` (`widget_privacy_hidden`, default `true`) sehingga tidak berubah saat privasi aplikasi diubah, dan sebaliknya. Widget menampilkan saldo dari Rust core lewat JNI `widgetDisplay(dataDir, hidden)`; snapshot aplikasi tetap menyamarkan nominal mentah saat `settings.privacy_mode` Hidden. Widget di-refresh otomatis saat privasi widget di-toggle, tema/data berubah (polling ringan snapshot saat app aktif + onResume/onStop/onConfigurationChanged).
- Tombol `- Pengeluaran` / `+ Pemasukan` membuka Dialog Activity native translusen (tanpa WebView) bertema sama: tab langsung terpilih (Pengeluaran/Pemasukan), keypad + `000`, dompet default `last_wallet_id` (fallback dompet aktif pertama), kategori aktif sesuai jenis, catatan opsional maks 200, banner `"Saldo dompet bakal minus. Tetap bisa disimpan."` bila Expense membuat saldo negatif, simpan atomik Rust core via JNI + Toast + refresh widget + `finish()`. Debounce 450ms + guard in-flight mencegah dialog ganda/penulisan ganda.
- Render visual memakai Bitmap Canvas per komponen (`widget/render/WidgetCanvasRenderer.kt` + helper `render/`) dengan font asli `res/font/` dan latar bitmap 1 layer solid tanpa grid, radius 16dp, border 3dp, hard shadow 4dp di dalam bitmap; hitbox klik tetap tepat pada `ImageView` masing-masing. Tap kartu kuning memakai broadcast `WidgetPrivacyReceiver` (debounce 350ms) untuk toggle `widget_privacy_hidden` dan render ulang; `contentDescription` hanya `Total Saldo` / `Total Saldo, saldo tersembunyi`. Konstanta warna aksen dipusatkan di `WidgetPalette.kt`.

### 3.8 Rekap

- Mode ringkasan: `Pengeluaran`, `Pemasukan`, atau `Keduanya`.
- Periode: `Hari`, `Minggu` (mengikuti `settings.week_start`), `Bulan`, dan `Custom` dengan validasi maksimal 6 bulan (186 hari).
- Kartu ringkasan, line chart, dan donut chart dibangun dengan SVG murni di Svelte tanpa library chart eksternal. Transfer dan koreksi saldo internal dikecualikan dari ringkasan, tren, dan proporsi kategori.
- Perhitungan uang di Rust core memakai integer `i64` melalui command `get_recap`; mode `Keduanya` menghitung `net = total_income - total_expense`; persentase pie aman saat total 0.
- Half Privacy aplikasi menyamarkan nominal pada ringkasan, tick sumbu Y, tooltip, total donut, dan rincian kategori menjadi `Rp ••••••` (6 titik); state widget Android tetap independen.

---

## 4. User Flow

**A. Pertama kali buka**

1. Layar sambutan menjelaskan bahwa data hanya tersimpan di HP.
2. Pengguna mengisi nama panggilan.
3. Pengguna membuat minimal 1 dompet dengan nama dan saldo awal.
4. Beranda terbuka dengan total saldo.

**B. Cek saldo**

1. Pengguna membuka aplikasi; saldo langsung tampil sesuai mode terakhir.
2. Ketuk kartu `Total Saldo` di Beranda untuk membuka/menutup Half Privacy aplikasi.
3. Ketuk kartu dompet untuk melihat riwayat dompet itu.
4. Buka tab `Rekap` untuk melihat ringkasan, tren, dan proporsi kategori otomatis.

**C. Mencatat pengeluaran atau pemasukan**

1. Ketuk **+** di aplikasi atau widget.
2. Pilih tab Pengeluaran atau Pemasukan.
3. Isi nominal, pilih kategori dan dompet (default: dompet terakhir), tambahkan catatan bila perlu.
4. Simpan. Saldo, total, riwayat, dan widget ikut berubah.

**D. Transfer antar dompet**

1. Ketuk **+**, pilih tab Transfer.
2. Pilih dompet asal dan tujuan, isi nominal dan biaya admin bila ada.
3. Simpan. Dompet asal berkurang nominal + biaya, tujuan bertambah nominal.

**E. Menambah dompet (misalnya DANA atau OVO)**

1. Buka tab Dompet, ketuk Tambah dompet.
2. Pilih DANA atau OVO, atau ketik nama lain.
3. Isi saldo awal, lalu simpan. Total saldo bertambah.

**F. Menghapus dompet (misalnya ShopeePay)**

1. Buka dompet ShopeePay, pilih Hapus.
2. Kalau masih ada saldo, pilih transfer dulu atau lanjut hapus.
3. Konfirmasi. Dompet hilang dari daftar dan total saldo dihitung ulang.

**G. Cadangkan dan pulihkan**

1. Buka tab `Lainnya`, ketuk tile `Backup JSON`; Android membuka SAF `ACTION_CREATE_DOCUMENT` untuk memilih lokasi file, lalu `last_backup_at` dicatat dan tile menampilkan pill tanggal singkat. Tile `Ekspor CSV` memakai alur SAF yang sama.
2. Di HP baru, ketuk tile `Impor JSON`; Android membuka SAF `ACTION_OPEN_DOCUMENT` untuk memilih file cadangan.
3. Rust core memvalidasi file, UI menampilkan jumlah dompet/kategori/transaksi, lalu meminta konfirmasi sebelum menimpa data secara atomik (dengan `.bak` dan rollback bila gagal).

---

## 5. Architecture

**Gambaran sistem** Aplikasi berjalan sepenuhnya di HP: antarmuka Svelte di dalam WebView, logika uang di Rust core, dan data di satu file lokal. Rust core adalah satu-satunya penulis data.

**Lapisan utama:**

- **UI (Svelte):** layar, form, dan animasi; tidak menghitung saldo.
- **Rust core:** validasi input, hitung saldo, filter riwayat, ringkasan, simpan, backup, dan migrasi. Terhubung ke UI lewat command Tauri dan ke widget Android lewat jembatan JNI (`jni_bridge`) dengan state bersama `Arc<Mutex<CoreState>>`, sehingga tetap menjadi satu-satunya penulis data.
- **Penyimpanan:** `sakku.json` di penyimpanan privat aplikasi, plus 1 salinan `.bak`; simpan atomik (file sementara -> flush -> rename).
- **Snapshot widget:** teks saldo dan angka pengeluaran hari ini ditulis tiap ada perubahan. Saat mode aplikasi `Hidden`, nominal mentah (`balance`, `today_expense`) tidak ditulis ke snapshot (null) dan teksnya tersamar. Tampilan widget Android sendiri memakai JNI `widgetDisplay(dataDir, hidden)` dengan `hidden` dari SharedPreferences widget, sehingga widget bisa terbuka walau aplikasi tersembunyi dan tidak membocorkan nominal saat widget tersembunyi. Saat Hapus Semua Data, Rust menulis snapshot fresh (null) dan bridge native mereset `widget_privacy_hidden` ke default tersembunyi.
- **Widget Android (Kotlin + RemoteViews + Canvas):** membaca tema dari snapshot, meminta data tampilan aman privasi ke Rust core lewat JNI, dan menulis transaksi cepat lewat JNI. Tombol `- Pengeluaran` dan `+ Pemasukan` membuka Dialog Activity native translusen (`WidgetEntryActivity` + `WidgetEntryUi`) tanpa memuat WebView; transaksi disimpan atomik oleh Rust core dan widget langsung diperbarui.
- **Jembatan file native:** `MainActivity` memasang `SakkuAndroid` (`SakkuFileBridge`) untuk SAF simpan/buka file dan reset state widget; `src/services/native-files.ts` memilih jalur native di Android dan fallback unduhan/input file di browser/desktop. File cadangan diproses Rust core (`export_backup`, `preview_backup`, `restore_backup`, `mark_backup_saved`).

**Modul Rust:** `domain/` (`mod`, `error`, `models`, `settings`, `history`, `recap`, `widget` — struct, enum, error, validasi skema), `ledger/` (saldo, transaksi `transactions/{mod,query,validation,mutations}`, dompet, kategori, pengaturan, `recap/{mod,date,buckets,pie}`), `storage` (muat, simpan atomik, backup, migrasi), `backup/` (validasi JSON dan CSV), `commands` (pintu UI ke core, termasuk `get_recap` dan `get_storage_info`), `widget` (snapshot + aksi tulis cepat), `core_state` (state proses bersama), `jni_bridge` (JNI Android), `tests/` (`support` fixture bersama + test per area).

---

## 6. Database Schema

Empat bagian inti dalam satu file `sakku.json` (tanpa server database), diserialisasi dengan serde.

**wallets** — daftar dompet yang bisa ditambah dan dihapus pengguna

| Field | Tipe | Kegunaan |
|---|---|---|
| id | Uuid | Identitas dompet |
| name | String | Unik di antara dompet aktif |
| initial_balance | i64 | Saldo awal dalam Rupiah |
| icon | String | Kode ikon stiker |
| color | String | Warna kartu |
| sort_order | u32 | Urutan tampil |
| archived_at | `Option<DateTime>` | Terisi kalau dompet dihapus tapi punya riwayat |
| created_at | DateTime | Waktu dibuat |

**categories** — jenis pemasukan dan pengeluaran

| Field | Tipe | Kegunaan |
|---|---|---|
| id | Uuid | Identitas kategori |
| name | String | Nama kategori |
| kind | enum Income, Expense | Dipakai untuk pemasukan atau pengeluaran |
| icon | String | Kode ikon |
| color | String | Warna |
| archived_at | `Option<DateTime>` | Disembunyikan dari pilihan |

**transactions** — satu baris = satu transaksi

| Field | Tipe | Kegunaan |
|---|---|---|
| id | Uuid | Identitas transaksi |
| kind | enum Income, Expense, Transfer, Adjustment | Jenis; `Adjustment` hanya kompatibilitas record lama (tampil sebagai Koreksi Saldo), tidak dipilih di UI |
| amount | i64 | Selalu positif, kecuali Adjustment boleh negatif |
| wallet_id | Uuid | Dompet utama atau dompet asal |
| to_wallet_id | `Option<Uuid>` | Hanya untuk Transfer |
| fee | i64 | Biaya admin, default 0 |
| category_id | `Option<Uuid>` | Wajib untuk Income dan Expense |
| note | `Option<String>` | Maks. 200 karakter |
| occurred_at | DateTime | Waktu kejadian, zona lokal |
| created_at | DateTime | Waktu input |
| updated_at | DateTime | Terakhir diubah |

**settings** — preferensi pengguna

| Field | Tipe | Kegunaan |
|---|---|---|
| nickname | String | Sapaan di beranda |
| theme | enum Light, Dark, System | Tema |
| privacy_mode | enum Visible, Hidden | Mode saldo |
| month_start_day | u8 (1–28) | Awal periode bulanan (filter periode core; tidak lagi tampil di layar Pengaturan) |
| week_start | enum `monday`, `sunday` | Awal minggu untuk filter `Minggu` di Rekap; default `monday` (field lama tanpa ini dimigrasi aman) |
| last_wallet_id | `Option<Uuid>` | Default di form |
| last_backup_at | `Option<String>` (ISO-8601) | Waktu cadangan JSON terakhir berhasil disimpan (default null; field lama tanpa ini dimigrasi aman) |
| onboarded | bool | Sudah lewat layar awal |

**Catatan desain**

- Saldo dan total tidak disimpan; keduanya selalu dihitung dari saldo awal dan transaksi.
- Simpan dilakukan dengan menulis file sementara, flush ke disk, lalu rename menggantikan file lama.
- Kalau file utama gagal dibaca, aplikasi memuat `.bak` dan memberi tahu pengguna.
- Perubahan struktur menaikkan `schema_version` dan menjalankan migrasi.
- Kalau data melewati puluhan ribu transaksi, modul storage bisa diganti SQLite.

---

## 7. Tech Stack

| Lapisan | Teknologi | Peran |
|---|---|---|
| Shell aplikasi | Tauri 2 | Android sekarang, iOS nanti |
| Core | Rust, serde, serde_json, uuid, chrono, thiserror, csv | Semua logika dan penyimpanan |
| UI | Svelte 5, TypeScript, Vite | Layar dan interaksi |
| Styling | Tailwind CSS | Neo brutalism |
| Widget | Kotlin native (`RemoteViews` + Bitmap `Canvas`) + JNI ke Rust core; tanpa plugin/Glance | Widget homescreen 4×2 + popup dialog |
| Tes | cargo test, Vitest | Logika uang dan komponen |

**Prinsip implementasi**

- Alat: Rust stable, Node.js LTS, Android Studio, Android SDK dan NDK, JDK 17.
- Target minimal Android 8.0 (API 26); build diverifikasi dengan `npx tauri android build --apk --target aarch64 --ci`.
- Tidak ada plugin widget eksternal; seluruh widget dan dialog native memakai kode Kotlin di `src-tauri/gen/android`. File generated Tauri (mis. `app/src/main/java/com/sakku/app/generated/`, `tauri.settings.gradle`, `tauri.build.gradle.kts`, `tauri.properties`) dibedakan dari kode hand-written (`MainActivity.kt`, `SakkuFileBridge.kt`, `widget/**`, resource kustom).
- Format Rupiah `Rp 1.250.000`, batas Rp 999.999.999.999 per transaksi, operasi memakai `checked_add`.
- Tanpa analytics dan izin internet. Catatan implementasi: `AndroidManifest.xml` saat ini belum menyetel `android:allowBackup="false"` (mengikuti default platform); perilaku ini tidak diubah dalam cleanup dan perlu keputusan terpisah. Pencadangan dilakukan manual lewat tile `Backup JSON` di tab Lainnya; banner pengingat 30 hari tidak lagi ditampilkan.
- Tes wajib: rumus saldo 4 jenis transaksi, edit dan hapus transaksi, arsip dompet, simpan atomik, pulihkan file rusak.
- Ukuran APK target di bawah 20 MB.

---

## 8. Desain UI: Neo Brutalism

Ciri utamanya garis hitam tebal, bayangan padat tanpa blur, warna flat yang nabrak, dan angka besar.

| Token | Nilai |
|---|---|
| Background | Krem #FFF6E5 (terang), #141414 (gelap) |
| Tinta dan border | #111111, tebal 3 px (mode gelap #F5F5F5) |
| Bayangan | 4 px 4 px 0, warna tinta |
| Aksen utama | Kuning #FFD93D |
| Pemasukan | Hijau mint #6BE585 |
| Pengeluaran | Coral #FF6B6B |
| Transfer | Biru #6CB4FF |
| Aksen sekunder | Ungu #B892FF |
| Radius | 12 px kartu/tombol, 16 dp bingkai widget, 999 px chip |
| Latar & margin app | Tanpa latar grid/tekstur graph-paper di semua UI; latar halaman solid mengikuti tema. Margin halaman seragam 16px atas/bawah/kiri/kanan, header layar tinggi konsisten 80px (16px + 48px + 16px) dengan judul rata atas, konten `gap-lg` 16px, kartu `p-lg` |
| Bingkai widget 4×2 | Bingkai luar satu bitmap solid tanpa grid: radius 16dp, border 3dp, hard shadow 4dp di dalam bitmap; kartu hero kuning & tombol solid; tema mengikuti `settings.theme` (Light/Dark/System) |
| Acuan desain | `docs/preview/` (screenshot final UI & widget) dan `design/DESIGN.md` (token + status referensi desain); latar final solid tanpa grid |
| Font judul dan angka | Space Grotesk 700 |
| Font isi | Plus Jakarta Sans 500 |

- Teks di atas warna aksen selalu hitam. Jenis transaksi ditandai warna **dan** tanda + atau −.
- Ikon stiker: SVG garis 2,5 px, isi flat, bayangan padat, miring 3–6 derajat.
- Ide ikon: Cash (uang kertas melet), Bank (gedung bermata), E-wallet (HP berpetir), Makan (mangkok mi), Transport (helm ojol), Jajan (boba), Gaji (amplop konfeti), saldo tersembunyi (kacamata hitam).
- Tombol ditekan geser 4 px dan bayangan hilang. Umpan balik getar belum diimplementasikan di kode saat ini.
- Microcopy santai: "Tercatat. Dompet aman?" dan pesan lugas lain; empty state transaksi berbunyi "Belum ada transaksi." dengan arahan memakai tombol +. Pesan error dan konfirmasi hapus memakai bahasa lugas.
- Navigasi: Beranda, Dompet, tombol `+` di tengah (membuka lembar input dari bawah), Rekap, Lainnya. Sub-halaman: Riwayat Transaksi, Kelola Kategori, Pengaturan, Widget; sub-halaman memakai header bersama `SubpageHeader` (tombol kembali, judul seragam).
- Widget memakai komponen native Kotlin/RemoteViews; border, kartu, tombol, kacamata, dan bayangan digambar lewat Bitmap Canvas dengan font dari `res/font/` (bukan ekspor ikon gambar).

---

## 9. Tasks

### M0. Setup dan spike widget

- Task-01 Inisialisasi proyek Tauri 2 + Svelte + TypeScript
- Task-02 Jalankan build kosong di HP Android asli
- Task-03 Pasang Tailwind dan token desain
- Task-04 Buat widget percobaan yang menampilkan teks dari aplikasi
- Task-05 Putuskan widget: Kotlin native (tanpa plugin eksternal)
- Task-06 Siapkan cargo test, Vitest, dan lint

### M1. Core Rust

- Task-07 Struct dan enum sesuai skema
- Task-08 Validasi dompet
- Task-09 Validasi transaksi per jenis
- Task-10 Hitung saldo per dompet
- Task-11 Hitung total saldo dompet aktif
- Task-12 Ringkasan bulanan dan hari ini
- Task-13 Simpan atomik dan salinan .bak
- Task-14 Muat data dan pemulihan file rusak
- Task-15 Mekanisme migrasi schema_version
- Task-16 Kategori bawaan saat pertama jalan
- Task-17 Command Tauri dan tipe error

### M2. Komponen UI

- Task-18 Tombol, kartu, chip, input neo brutalism
- Task-19 Navigasi bawah dan tombol +
- Task-20 Lembar input dari bawah
- Task-21 Keypad nominal dengan tombol 000
- Task-22 Format Rupiah dan dua mode privasi
- Task-23 Set ikon stiker dompet
- Task-24 Set ikon stiker kategori
- Task-25 Tema terang dan gelap
- Task-26 State kosong, error, dan toast Urungkan

### M3. Dompet dan beranda

- Task-27 Layar sambutan dan isi nama
- Task-28 Buat dompet pertama
- Task-29 Daftar dompet
- Task-30 Tambah (termasuk pilih cepat) dan ubah dompet
- Task-31 Hapus atau arsipkan dompet
- Task-32 Koreksi saldo dari halaman dompet (record `Adjustment` internal untuk kompatibilitas data lama)
- Task-33 Kartu total saldo dengan toggle privasi
- Task-34 Ringkasan bulan ini
- Task-35 5 transaksi terakhir

### M4. Transaksi dan riwayat

- Task-36 Form pengeluaran
- Task-37 Form pemasukan
- Task-38 Form transfer dan biaya admin
- Task-39 Peringatan saldo minus
- Task-40 Daftar riwayat per hari
- Task-41 Filter jenis (Pengeluaran/Pemasukan/Transfer), dompet, kategori, tanggal
- Task-42 Pencarian catatan
- Task-43 Edit transaksi
- Task-44 Hapus dengan Urungkan
- Task-45 Kelola kategori

### M5. Pengaturan dan data

- Task-46 Halaman pengaturan
- Task-47 Tanggal awal bulan
- Task-48 Ekspor CSV header `Tanggal,Waktu,Jenis,Kategori,Dompet,Nominal,Catatan` via SAF native
- Task-49 Cadangkan ke file via SAF native + catat `last_backup_at` + pill tanggal singkat di tile Backup JSON
- Task-50 Pulihkan via SAF native dengan validasi dan konfirmasi
- Task-51 Hapus semua data dengan konfirmasi ganda + reset snapshot/privasi widget dan pengingat backup

### M6. Widget dan rilis

- Task-52 Bentuk snapshot widget
- Task-53 Widget 4×2 wide ultra-minimal (satu-satunya widget Sakku: bingkai solid + kartu kuning Total Saldo + tombol - Pengeluaran / + Pemasukan)
- Task-54 Widget 4×2 wide ultra-minimal responsif terhadap slot sebenarnya (render Bitmap Canvas per komponen, tema mengikuti `settings.theme`, privasi widget terpisah + tap kartu toggle, dialog popup native dengan banner saldo minus)
- Task-55 Tombol widget membuka form native (Dialog Activity untuk `- Pengeluaran`/`+ Pemasukan`)
- Task-56 Perbarui widget saat data berubah dan ganti hari
- Task-57 Uji performa 10.000 transaksi
- Task-58 Uji aksesibilitas dan beberapa ukuran layar
- Task-59 Ikon aplikasi dan splash
- Task-60 Build APK rilis bertanda tangan

### M7. Rekap, Lainnya, dan Pemeliharaan

- Task-61 Rekap otomatis: filter mode/periode/custom maks 186 hari, ringkasan, line chart & donut SVG murni, command `get_recap` integer `i64`.
- Task-62 Restrukturisasi navigasi 5 slot + FAB, sub-halaman `Riwayat Transaksi` dengan pencarian multidimensi dan filter ikon di kotak cari.
- Task-63 Tab `Lainnya` grid 4×3 12 tile, `Pengaturan` (Awal Minggu, Penyimpanan Lokal via `get_storage_info`, Tentang Sakku + versi, Reset Data), dan cleanup dead code/refactor struktur modul.
- Task-64 Sinkronisasi dokumentasi dan konstanta warna widget di `WidgetPalette.kt`.

---

## 10. Kriteria Selesai, Risiko, dan Keputusan Terbuka

**Kriteria selesai MVP**

- Semua flow A sampai G jalan di HP asli dalam mode pesawat.
- Total saldo cocok dengan hitungan manual setelah tambah, edit, dan hapus.
- Mematikan aplikasi saat menyimpan tidak merusak data.
- Cadangan bisa dipulihkan di HP lain tanpa ada data hilang.
- Widget tidak menampilkan angka penuh saat privasi widget tersembunyi, nominal asli tidak bocor ke contentDescription/snapshot/log, dan snapshot aplikasi tidak menyimpan nominal asli saat `privacy_mode` Hidden.

**Risiko**

- Ukuran sel widget berbeda antar-launcher: bitmap mengikuti options/min-max dan dimensi dibagi lewat `res/values/dimens.xml`.
- Data hilang karena uninstall atau HP rusak: backup JSON manual tersedia lewat tile `Backup JSON` di Lainnya (pengingat otomatis belum aktif).
- Animasi berat di HP murah: bayangan tanpa blur, animasi hanya transform.

**Keputusan terbuka**

- Target saat ini: Android (iOS di luar cakupan implementasi saat ini).
