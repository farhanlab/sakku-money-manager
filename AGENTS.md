# Sakku Project Rules

## Stack & sumber kebenaran

- Stack: Tauri 2, Rust (`serde`, `serde_json`, `uuid`, `chrono`, `thiserror`, `csv`), Svelte 5, TypeScript, Tailwind CSS 4, Kotlin Android.
- Struktur frontend: `app/` (entry point, shell, navigation, theme, dev), `core/ui` (komponen UI, stiker, ikon), `core/domain` (tipe kontrak & helper murni), `core/data` (API Tauri/mock, native file, download), `core/state` (app-state), `feature/*` (layar per fitur + komponen fitur: dashboard, wallet, transaction, report, category, settings, onboarding, more, widget). Core Rust di `src-tauri/src`; Kotlin Android di `src-tauri/gen/android/app/src/main/java/com/sakku/app`.
- Acuan arsitektur: `docs/ARCHITECTURE.md`. Acuan fitur & skema: `docs/PRD.md`. Acuan token/status desain: `design/DESIGN.md`; screenshot final build terbaru di `docs/preview/`, kode HTML referensi historis di `design/` (dikecualikan dari statistik bahasa lewat `.gitattributes`).
- Aplikasi 100% offline: tanpa request jaringan dan tanpa izin `INTERNET` di build rilis.

## Invariant arsitektur

- UI Svelte tidak menghitung saldo dan tidak menulis storage; Rust core adalah satu-satunya penulis `sakku.json`.
- Uang selalu integer Rupiah `i64` di Rust (tanpa float), memakai operasi `checked_add`.
- Simpan atomik: file sementara → flush → rename ke `sakku.json`, menjaga `sakku.json.bak`.
- Kompatibilitas data lama: `TransactionKind::Adjustment` tetap dideserialisasi Rust/JSON dan ditampilkan sebagai `Koreksi Saldo`; jangan hapus dukungannya meski tidak ada pilihan UI lama.
- Jangan rename kontrak publik tanpa persetujuan: nama Tauri command, key/skema `sakku.json`, `widget_snapshot.json`, nama package/class yang dirujuk `AndroidManifest.xml`/`appwidget-provider`, dan ID SharedPreferences produksi.

## Aturan UI & desain

- Gaya Neo Brutalism; teks di atas semua warna aksen (`#FFD93D`, `#6BE585`, `#FF6B6B`, `#6CB4FF`, `#B892FF`) wajib `#111111`.
- **Tanpa background grid/tekstur graph-paper** di app maupun widget; kanvas dan bingkai selalu solid flat (`#FFF6E5` terang, `#141414` gelap).
- Tidak ada gradien dekoratif, blurred shadow, glassmorphism, login, atau PIN. Chart pada layar Rekap memakai SVG murni di Svelte (tanpa library chart eksternal).
- Margin halaman seragam 16px; header layar 80px (16 + 48 + 16) dengan judul rata atas. Sub-halaman memakai `SubpageLayout`/`SubpageHeader` bersama (`items-center`, tombol kembali 48px, judul seragam); konten `gap-lg` 16px dan kartu `p-lg`.
- Istilah UI transaksi: `Pengeluaran`, `Pemasukan`, `Transfer`. Tidak boleh ada pilihan/tab/filter/menu `Penyesuaian` atau label `Keluar`/`Masuk` untuk jenis transaksi/filter. Pengecualian: tab mini proporsi kategori di Rekap memakai `Kategori Keluar` / `Kategori Masuk`.
- Half Privacy aplikasi di-toggle dengan tap kartu `Total Saldo` di Beranda; nominal tersamar memakai panjang tetap `Rp ••••••` (6 titik).
- Arah transaksi wajib menampilkan warna **dan** tanda `+`/`-`. Target sentuh minimal 48dp, kontras teks minimal 4.5:1.
- Ikon kacamata Beranda, pratinjau widget, dan widget memakai bentuk stiker yang sama (`SunglassesSticker` / `drawSunglasses`).

## Widget Android

- Hanya satu widget **4x2 wide ultra-minimal** (`SakkuMediumWidgetProvider`, layout `widget_sakku_medium.xml`): bingkai solid tanpa grid, kartu kuning `Total Saldo`, tombol `- Pengeluaran` / `+ Pemasukan`.
- Render Bitmap Canvas per komponen di `widget/render/` (font `res/font/`, border, hard shadow); ukuran slot mengikuti `OPTION_APPWIDGET_SIZES` atau pemetaan portrait `MIN_WIDTH × MAX_HEIGHT` / landscape `MAX_WIDTH × MIN_HEIGHT`; dimensi dibagi lewat `res/values/dimens.xml`.
- Tema mengikuti `settings.theme`; font hero sama untuk mode privasi tersembunyi/terbuka; nominal panjang dikompres horizontal. Konstanta warna aksen dipusatkan di `WidgetPalette.kt`.
- Privasi widget 100% terpisah lewat SharedPreferences `sakku_widget_prefs` (`widget_privacy_hidden`, default tersembunyi). Tap kartu kuning = toggle privasi (debounce 350ms) via `WidgetPrivacyReceiver`, bukan membuka `MainActivity`.
- Saat widget tersembunyi, nominal ditampilkan sebagai `Rp ••••••` (6 titik); nominal asli tidak boleh dikirim ke renderer, `contentDescription`, atau log.
- Popup native `WidgetEntryActivity` menulis transaksi lewat JNI `WidgetNative` ke Rust core yang sama (`core_state`).
- Batas generated vs hand-written di `src-tauri/gen/android/`: file generated Tauri (`app/src/main/java/com/sakku/app/generated/`, `tauri.settings.gradle`, `tauri.build.gradle.kts`, `tauri.properties`, `buildSrc/`, skrip Gradle root) jangan diedit manual; kode hand-written ada di `app/src/main/java/com/sakku/app/` (`MainActivity.kt`, `SakkuFileBridge.kt`, `widget/**`) dan resource kustom di `app/src/main/res/`. Jangan pindahkan package/class yang dirujuk manifest/appwidget/JNI.

## Data & Cadangan

- Android memakai alur native SAF via `SakkuAndroid` (`SakkuFileBridge`): `ACTION_CREATE_DOCUMENT` untuk cadangan JSON/CSV, `ACTION_OPEN_DOCUMENT` untuk restore. Fallback `Blob`/input file hanya untuk browser/desktop.
- Cadangan sukses mencatat `settings.last_backup_at`; tile `Backup JSON` menampilkan pill tanggal singkat dan Pengaturan menampilkan waktu backup JSON terakhir.
- `Reset Data` di Pengaturan memakai konfirmasi ganda (sheet `Hapus Semua Data`), menulis snapshot fresh, dan mereset privasi widget native.
- CSV header: `Tanggal,Waktu,Jenis,Kategori,Dompet,Nominal,Catatan`.

## Workflow & verifikasi

- Kerjakan satu task/small batch yang diminta; jangan commit otomatis tanpa instruksi.
- Untuk perubahan Rust: `cd src-tauri && cargo test` (dan `cargo clippy` bila tersedia).
- Untuk perubahan UI: `npm run check`, `npm test`, `npm run build`.
- Untuk perubahan Android: build Kotlin/APK (`npx tauri android build --apk --target aarch64 --ci`).
- Jangan menyalin HTML Stitch mentah; terjemahkan ke komponen Svelte + token Tailwind.
