# Sakku

[![Lisensi: MIT](https://img.shields.io/badge/Lisensi-MIT-FFD93D?style=flat-square&labelColor=111111)](LICENSE)
[![Rilis](https://img.shields.io/github/v/release/farhanlab/sakku-money-manager?style=flat-square&label=rilis&labelColor=111111&color=B892FF)](https://github.com/farhanlab/sakku-money-manager/releases/latest)
[![Tauri 2](https://img.shields.io/badge/Tauri-2-6CB4FF?style=flat-square&labelColor=111111)](https://tauri.app)
[![Svelte 5](https://img.shields.io/badge/Svelte-5-FF6B6B?style=flat-square&labelColor=111111)](https://svelte.dev)
[![Android Widget 4x2](https://img.shields.io/badge/Android-Widget%204x2-6BE585?style=flat-square&labelColor=111111)](src-tauri/gen/android/app/src/main/java/com/sakku/app/widget)

Catatan keuangan pribadi 100% offline untuk HP: semua data tersimpan di perangkat, tanpa akun, server, atau internet.

- **UI:** Svelte 5 + TypeScript + Vite + Tailwind CSS 4 (Neo Brutalism, solid flat tanpa background grid)
- **Core:** Rust + Tauri 2 (`sakku.json` + `sakku.json.bak`, simpan atomik, uang integer `i64`)
- **Android:** Kotlin native — widget 4x2 wide ultra-minimal + popup dialog `WidgetEntryActivity` + jembatan SAF `SakkuAndroid`

## Daftar isi

- [Pratinjau](#pratinjau)
- [Fitur inti](#fitur-inti)
- [Tech stack](#tech-stack)
- [Struktur folder](#struktur-folder)
- [Menjalankan](#menjalankan)
- [Android](#android)
- [Data & Cadangan](#data--cadangan-android)
- [Widget Android](#widget-android)
- [Tes](#tes)
- [Dokumentasi terkait](#dokumentasi-terkait)
- [Lisensi](#lisensi)

## Pratinjau

### Tampilan aplikasi

Tampilan final Neo Brutalism solid flat dari build terbaru dengan data contoh mode mock, tema terang dan gelap.

| Beranda | Riwayat | Catat Transaksi |
| :---: | :---: | :---: |
| [![Beranda](docs/preview/beranda.png)](docs/preview/beranda.png) | [![Riwayat](docs/preview/riwayat.png)](docs/preview/riwayat.png) | [![Catat Transaksi](docs/preview/catat-transaksi.png)](docs/preview/catat-transaksi.png) |
| Saldo, dompet, ringkasan bulan ini | Pencarian dan riwayat per hari | Bottom sheet Pengeluaran, Pemasukan, Transfer |

| Dompet | Rekap | Lainnya |
| :---: | :---: | :---: |
| [![Dompet](docs/preview/dompet.png)](docs/preview/dompet.png) | [![Rekap](docs/preview/rekap.png)](docs/preview/rekap.png) | [![Lainnya](docs/preview/lainnya.png)](docs/preview/lainnya.png) |
| Kelola dompet dan saldo awal | Ringkasan, chart SVG murni, proporsi kategori | 12 tile: backup, ekspor, widget, pengaturan |

| Pengaturan | Kategori | Mode Gelap |
| :---: | :---: | :---: |
| [![Pengaturan](docs/preview/pengaturan.png)](docs/preview/pengaturan.png) | [![Kategori](docs/preview/kategori.png)](docs/preview/kategori.png) | [![Mode Gelap](docs/preview/beranda-gelap.png)](docs/preview/beranda-gelap.png) |
| Awal Minggu, penyimpanan lokal, reset data | Kelola kategori pengeluaran dan pemasukan | Tema gelap dengan aksen yang sama |

### Widget Android 4×2

[![Widget Android 4x2 wide — Light dan Dark Mode](docs/preview/widget-showcase.png)](docs/preview/widget-showcase.png)

Widget 4×2 wide ultra-minimal: kartu kuning **Total Saldo**, tombol **- Pengeluaran** / **+ Pemasukan**, privasi widget tersembunyi yang terpisah dari aplikasi, dan tema mengikuti pengaturan.

## Fitur inti

- Total saldo semua dompet aktif dengan mode Terbuka/Tersembunyi (privasi aplikasi di-toggle lewat tap kartu saldo).
- Catat **Pengeluaran**, **Pemasukan**, **Transfer**, dan koreksi saldo lama (`Adjustment`) yang kompatibel dengan data lama.
- Kelola dompet dan kategori (arsip otomatis bila sudah dipakai transaksi).
- Riwayat per hari dengan filter jenis/dompet/kategori/tanggal, tombol filter ikon di kotak cari, pencarian catatan/kategori/dompet/nominal, edit, hapus + Urungkan.
- Rekap otomatis dengan mode Pengeluaran/Pemasukan/Keduanya, periode Hari/Minggu/Bulan/Custom (maks 186 hari), ringkasan, chart SVG murni, dan proporsi kategori.
- Tab Lainnya (grid 4×3) dengan Backup JSON, Impor JSON, Ekspor CSV, Mode, Widget, Pengaturan, serta tile roadmap `Segera`.
- Pengaturan: Awal Minggu, Penyimpanan Lokal, Tentang Sakku (versi), dan Reset Data dengan konfirmasi ganda.
- Widget homescreen Android 4x2 wide ultra-minimal dengan privasi widget terpisah dari aplikasi (`Rp ••••••` saat tersembunyi).

## Tech stack

| Lapisan | Teknologi |
|---|---|
| Shell | Tauri 2 |
| Core & storage | Rust (`serde`, `serde_json`, `uuid`, `chrono`, `thiserror`, `csv`) |
| UI | Svelte 5, TypeScript, Vite, Tailwind CSS 4 |
| Android widget | Kotlin + `RemoteViews` + Bitmap `Canvas` + JNI ke Rust core |
| Tes | `cargo test`, Vitest, `svelte-check` |

## Struktur folder

Repo memakai layout boilerplate mobile app Tauri 2 yang minimal: `app/` untuk entry point dan shell Svelte (navigasi, tema, halaman dev), `core/{ui,domain,data,state}` untuk komponen reusable, model & helper murni, akses API/native, dan state, `feature/*` untuk layar per fitur beserta komponennya, serta `src-tauri/` untuk Rust core, shell Tauri, dan proyek Android Kotlin.

```text
.github/                      CI (npm run verify + cargo test) dan template PR
.cargo/                       konfigurasi linker host Windows GNU
app/                          Entry point & shell aplikasi Svelte
  App.svelte, App.test.ts, main.ts, app.css
  dev/                        KitPage.svelte (#komponen), Toggle.svelte
  navigation/                 BottomNav, BackButton, SubpageHeader, SubpageLayout, routes
  theme/                      theme.ts
core/
  ui/                         Komponen UI reusable: Button, Card, Chip, Sheet, TextField, Icon, dll.
    stickers/                 SakkuLogo, sunglasses, category/wallet sticker
  icons.ts                    ikon SVG (dipakai core/ui/Icon.svelte)
  domain/                     Tipe kontrak API + helper murni: format, local-date, keypad,
                              recap, tone, transaction-display, wallet-presets
  data/                       Integrasi data & native
    api/                      index.ts, tauri.ts
      mock/                   commands/{transactions,wallets,categories,settings,backup,recap,widget,dev}.ts,
                              storage, seed, ledger, recap, snapshot, backup, ids, utils, index
      tests/                  transactions, wallets, categories, backup-csv, recap, widget,
                              performance, helpers
    native-files.ts           Jembatan SAF Android + fallback browser
    download.ts               Fallback unduhan web
  state/                      app-state.svelte.ts (+ test)
feature/                      Layar per fitur + komponen khusus fitur
  dashboard/                  Beranda.svelte
  wallet/                     Dompet.svelte + components/ (WalletSheet, DeleteWalletSheet,
                              AdjustBalanceSheet)
  transaction/                TransactionSheet.svelte, Riwayat.svelte + components/ (TransactionRow,
                              TransactionAmountHeader, TransactionWalletSection, FilterSheet,
                              HistoryRow)
  report/                     Rekap.svelte + chart.ts + components/ (RecapLineChart, RecapDonut)
  category/                   Kategori.svelte + components/ (CategorySheet)
  settings/                   Pengaturan.svelte + components/ (DeleteAllSheet, RestoreSheet)
  onboarding/                 Onboarding.svelte
  more/                       Lainnya.svelte + tiles.ts + components/ (MenuTile)
  widget/                     WidgetPreview.svelte, WidgetMedium.svelte
public/                       ikon & manifest web
design/                       DESIGN.md + referensi historis: atur, beranda, beranda-gelap,
                              catat-transaksi, dompet, lainnya, rekap, riwayat
docs/
  ARCHITECTURE.md             arsitektur, alur data, batas modul, generated vs tracked
  PRD.md                      PRD fitur & skema
  preview/                    screenshot UI & widget untuk README
src-tauri/
  src/
    lib.rs, main.rs, commands.rs, core_state.rs, storage.rs, widget.rs, jni_bridge.rs
    domain/                   mod, error, models, settings, history, recap, widget
    ledger/                   mod, balance, transactions/{mod,query,validation,mutations},
                              wallets, categories, settings, recap/{mod,date,buckets,pie}
    backup/                   mod, parse, csv
    tests/                    mod, support, ledger_tests, storage_tests, backup_tests,
                              widget_tests, recap_tests
  gen/android/app/src/main/
    java/com/sakku/app/       MainActivity.kt, SakkuFileBridge.kt
      generated/              file generated Tauri (jangan diedit manual)
      widget/                 SakkuWidget.kt, WidgetEntryActivity.kt, WidgetEntryUi.kt,
                              WidgetEntryStyle.kt, WidgetEntryModels.kt, WidgetNative.kt,
                              WidgetPrivacy.kt, WidgetMetrics.kt, render/*
    res/                      layout, font, values/dimens.xml, xml/appwidget info, mipmap
```

File boilerplate dan dokumentasi di root: `AGENTS.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, `LICENSE`, `.editorconfig`, `.gitignore`, `.gitattributes`. Folder generated/cache lokal (`node_modules/`, `dist/`, `src-tauri/target/`, build Gradle, keystore, dan data pengguna) tidak di-commit; daftarnya terdokumentasi di [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Menjalankan

Prasyarat: Node.js LTS. Untuk aplikasi Tauri desktop: Rust stabil dan WebView2.

```bash
npm install

# Pratinjau UI di browser (mock API + localStorage, tanpa Rust)
npm run dev
# buka http://127.0.0.1:5173

# Aplikasi Tauri desktop
npm run tauri dev

# Build aplikasi desktop
npm run tauri build
```

Di browser, data contoh tersimpan di `localStorage`. Kit komponen ada di `http://127.0.0.1:5173/#komponen`; pratinjau widget di `#widget`.

## Android

Prasyarat:

- JDK 17 dengan `JAVA_HOME` mengarah ke instalasi JDK.
- Android SDK dengan `ANDROID_HOME` (atau `ANDROID_SDK_ROOT`) mengarah ke SDK, dan `NDK_HOME` ke NDK `27.2.12479018`.
- Target Rust Android `aarch64-linux-android`, `armv7-linux-androideabi`, `i686-linux-android`, `x86_64-linux-android`

```bash
# Jalankan di HP/emulator (butuh adb)
npm run tauri android dev

# Build APK rilis bertanda tangan (arm64)
npm run android:apk
```

Hasil build:

- Output Gradle: `src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release.apk` (artefak lokal, di-gitignore).
- Build rilis ditandatangani skema APK Signature v2 dan **tidak meminta izin `INTERNET`** (hanya izin internal `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`). Izin `INTERNET` hanya ada di `src-tauri/gen/android/app/src/debug/AndroidManifest.xml` untuk dev server Vite.

### Rilis

APK siap pasang tersedia di halaman [GitHub Releases](https://github.com/farhanlab/sakku-money-manager/releases/latest): `sakku-1.0.0-arm64-release.apk` (arm64-v8a, 11,8 MB) beserta checksum `.sha256`. Aset rilis memakai build APK terbaru dari kode di repository ini.

**SHA-256:** `4A528000FE6E1AEBADF78810248CAFBFB97C0C1DD0D6F4BA36BF38D86F0471DF`

### Penandatanganan APK

- Keystore: `src-tauri/gen/android/sakku-release.keystore`
- Konfigurasi: `src-tauri/gen/android/keystore.properties`
- Alias: `sakku`
- Ganti keystore dan kata sandi sebelum publikasi publik; jangan bagikan `keystore.properties` atau file keystore.

## Data & Cadangan (Android)

- `MainActivity` memasang `SakkuAndroid` (`SakkuFileBridge`) sebagai jembatan native:
  - `saveTextFile` memakai SAF `ACTION_CREATE_DOCUMENT` untuk cadangan JSON/CSV.
  - `openTextFile` memakai SAF `ACTION_OPEN_DOCUMENT` untuk memilih file cadangan restore.
  - `resetWidgetState` mereset privasi widget ke default tersembunyi saat Hapus Semua Data.
- Setelah cadangan JSON berhasil disimpan, `settings.last_backup_at` dicatat; tile `Backup JSON` menampilkan pill tanggal singkat dan Pengaturan menampilkan waktu backup JSON terakhir.
- Restore memvalidasi file di Rust core, menampilkan ringkasan + konfirmasi, lalu menimpa data secara atomik dengan `.bak`.
- `Reset Data` di Pengaturan memerlukan konfirmasi ganda (ketik `HAPUS`, lalu konfirmasi akhir pada sheet `Hapus Semua Data`) dan menulis snapshot widget fresh tanpa nominal.
- CSV header: `Tanggal,Waktu,Jenis,Kategori,Dompet,Nominal,Catatan`.

## Widget Android

- Kode: `src-tauri/gen/android/app/src/main/java/com/sakku/app/widget/`:
  - `SakkuWidget.kt` — provider + layout 4x2; ukuran mengikuti `OPTION_APPWIDGET_SIZES` / min-max portrait-landscape; tema dari `settings.theme`, saldo via JNI `widgetDisplay(dataDir, hidden)`.
  - `render/` — `WidgetCanvasRenderer.kt`, `WidgetPalette.kt`, `WidgetGeometry.kt`, `WidgetDraw.kt`: geometri, palette, helper Canvas, render bingkai/hero/tombol; font `res/font/`; latar **solid tanpa grid**.
  - `WidgetPrivacy.kt` — SharedPreferences khusus widget `sakku_widget_prefs` key `widget_privacy_hidden` (default `true`), `WidgetPrivacyReceiver` toggle kartu kuning dengan debounce 350ms.
  - `WidgetEntryActivity.kt` + `WidgetEntryUi.kt`, `WidgetEntryStyle.kt`, `WidgetEntryModels.kt` — popup native translusen (Pengeluaran/Pemasukan, keypad `000`, dompet, kategori, catatan, banner saldo minus, simpan via JNI).
  - `WidgetNative.kt` — JNI `widgetDisplay`, `widgetOptions`, `widgetSaveTransaction`.
- Rust: `core_state.rs` (state bersama Tauri + JNI), `jni_bridge.rs`, `widget.rs`.
- Provider tunggal `SakkuMediumWidgetProvider`: bingkai solid + kartu kuning `Total Saldo` di atas + tombol `- Pengeluaran` / `+ Pemasukan` di bawah. Tap kartu = toggle privasi widget (bukan membuka aplikasi).
- Privasi widget 100% independen dari aplikasi; saat widget tersembunyi menampilkan `Rp ••••••` + kacamata dan nominal asli tidak dikirim ke renderer/`contentDescription`/log. Konstanta warna aksen dipusatkan di `WidgetPalette.kt`.
- Widget diperbarui saat tap privasi, aksi widget, `onResume`/`onStop`, opsi ukuran berubah, update sistem, dan tiap 30 menit.

## Tes

```bash
npm run verify   # check + test + build frontend
npm run check    # svelte-check + tsc
npm test         # Vitest (UI, mock API, deep link, performa 10.000 transaksi)
npm run build    # build frontend
cd src-tauri && cargo test   # seluruh tes Rust core (ledger, rekap, storage atomik, backup, widget)
```

Di Windows dengan toolchain GNU, `.cargo/config.toml` menambahkan `-Wl,--exclude-all-symbols` untuk tautan `cdylib` host tanpa memengaruhi build Android.

## Dokumentasi terkait

- [Arsitektur](docs/ARCHITECTURE.md) — struktur folder, alur data, batas modul, generated vs tracked.
- [PRD](docs/PRD.md) — fitur, alur, skema `sakku.json`, milestone.
- [Design reference](design/DESIGN.md) — token visual, aturan layout, status referensi desain.
- [Kontribusi](CONTRIBUTING.md) — alur kerja, konvensi commit, dan verifikasi.
- [Changelog](CHANGELOG.md) — riwayat perubahan penting.
- [Keamanan](SECURITY.md) — pelaporan celah keamanan dan privasi data.
- [AGENTS.md](AGENTS.md) — aturan engineering & invariant proyek.

## Lisensi

Proyek ini dilisensikan di bawah [MIT License](LICENSE).
