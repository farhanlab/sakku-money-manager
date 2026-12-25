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

Tampilan final Neo Brutalism solid flat dengan data contoh mode mock, tema terang dan gelap.

| Beranda | Riwayat | Catat Transaksi |
| :---: | :---: | :---: |
| [![Beranda](docs/preview/beranda.png)](docs/preview/beranda.png) | [![Riwayat](docs/preview/riwayat.png)](docs/preview/riwayat.png) | [![Catat Transaksi](docs/preview/catat-transaksi.png)](docs/preview/catat-transaksi.png) |
| Saldo, dompet, ringkasan bulan ini | Pencarian, filter, riwayat per hari | Bottom sheet Pengeluaran, Pemasukan, Transfer |

| Dompet | Atur | Mode Gelap |
| :---: | :---: | :---: |
| [![Dompet](docs/preview/dompet.png)](docs/preview/dompet.png) | [![Atur](docs/preview/atur.png)](docs/preview/atur.png) | [![Mode Gelap](docs/preview/beranda-gelap.png)](docs/preview/beranda-gelap.png) |
| Kelola dompet dan saldo awal | Preferensi, kategori, Data & Cadangan | Tema gelap dengan aksen yang sama |

### Widget Android 4×2

[![Widget Android 4x2 wide — Light dan Dark Mode](docs/preview/widget-showcase.png)](docs/preview/widget-showcase.png)

Widget 4×2 wide ultra-minimal: kartu kuning **Total Saldo**, tombol **- Pengeluaran** / **+ Pemasukan**, privasi widget tersembunyi yang terpisah dari aplikasi, dan tema mengikuti pengaturan.

## Fitur inti

- Total saldo semua dompet aktif dengan mode Terbuka/Tersembunyi (privasi aplikasi).
- Catat **Pengeluaran**, **Pemasukan**, **Transfer**, dan koreksi saldo lama (`Adjustment`) yang kompatibel dengan data lama.
- Kelola dompet dan kategori (arsip otomatis bila sudah dipakai transaksi).
- Riwayat per hari dengan filter jenis/dompet/kategori/tanggal, pencarian catatan, edit, hapus + Urungkan.
- Data & Cadangan native Android: cadangan JSON, restore dengan validasi + konfirmasi, ekspor CSV, hapus semua data dengan konfirmasi ganda.
- Widget homescreen Android 4x2 wide ultra-minimal dengan privasi widget terpisah dari aplikasi.

## Tech stack

| Lapisan | Teknologi |
|---|---|
| Shell | Tauri 2 |
| Core & storage | Rust (`serde`, `serde_json`, `uuid`, `chrono`, `thiserror`, `csv`) |
| UI | Svelte 5, TypeScript, Vite, Tailwind CSS 4 |
| Android widget | Kotlin + `RemoteViews` + Bitmap `Canvas` + JNI ke Rust core |
| Tes | `cargo test`, Vitest, `svelte-check` |

## Struktur folder

```text
src/
  App.svelte, main.ts, app.css
  screens/                  Beranda, Riwayat, Dompet, Kategori, Atur, Onboarding, WidgetPreview
  components/
    ui/, stickers/, layout/, transaction/, history/, wallet/, category/, settings/, widget/, kit/
  lib/
    api/
      index.ts, types.ts, tauri.ts
      mock/                 storage, seed, ledger, snapshot, backup, ids, utils, index
    app-state.svelte.ts, format.ts, routes.ts, theme.ts, tone.ts, icons.ts,
    keypad.ts, native-files.ts, download.ts, transaction-display.ts, wallet-presets.ts
src-tauri/
  src/
    lib.rs, main.rs, commands.rs, core_state.rs, domain.rs, storage.rs, widget.rs, jni_bridge.rs
    ledger/                 mod, balance, transactions, wallets, categories, settings
    backup/                 mod, parse, csv
    tests/                  mod, ledger_tests, storage_tests, backup_tests, widget_tests
  gen/android/app/src/main/
    java/com/sakku/app/     MainActivity.kt, SakkuFileBridge.kt
      widget/               SakkuWidget.kt, WidgetEntryActivity.kt, WidgetEntryUi.kt,
                            WidgetEntryStyle.kt, WidgetEntryModels.kt, WidgetNative.kt,
                            WidgetPrivacy.kt, WidgetMetrics.kt, render/*
    res/                    layout, font, values/dimens.xml, xml/appwidget info, mipmap
docs/sakku-PRD.md           PRD fitur & skema
docs/preview/               screenshot UI & widget final untuk README
design/DESIGN.md            token visual + status referensi desain
design/                     kode HTML referensi historis (screenshot ada di docs/preview/)
public/                     ikon & manifest web
release/                    APK rilis + checksum
```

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

Prasyarat yang sudah dipasang di mesin ini:

- JDK 17: `C:\Users\Acer\Android\jdk-17.0.21.1+2` (`JAVA_HOME`)
- Android SDK: `C:\Users\Acer\AppData\Local\Android\Sdk` (`ANDROID_HOME`), NDK `27.2.12479018` (`NDK_HOME`)
- Target Rust Android `aarch64-linux-android`, `armv7-linux-androideabi`, `i686-linux-android`, `x86_64-linux-android`

```bash
# Jalankan di HP/emulator (butuh adb)
npm run tauri android dev

# Build APK rilis bertanda tangan (arm64)
npx tauri android build --apk --target aarch64 --ci
```

Hasil build:

- Salinan siap pasang: `release/sakku-1.0.0-arm64-release.apk` (11,7 MB, arm64-v8a, `minSdk 26`, `targetSdk 37`)
- Output Gradle: `src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release.apk`
- SHA-256: `9A4E005F4DCEFCC462142E1D0E0F4BC20AD3EE22BFF91211C06AABA3333B2CC4` (`release/sakku-1.0.0-arm64-release.apk.sha256`)

Build rilis ditandatangani skema APK Signature v2 dan **tidak meminta izin `INTERNET`** (hanya izin internal `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`). Izin `INTERNET` hanya ada di `src/debug/AndroidManifest.xml` untuk dev server Vite.

### Rilis

APK siap pasang tersedia di halaman [GitHub Releases](https://github.com/farhanlab/sakku-money-manager/releases/latest): `sakku-1.0.0-arm64-release.apk` beserta checksum `.sha256`.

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
- Setelah cadangan JSON berhasil disimpan, Rust mencatat `settings.last_backup_at`; banner menampilkan `Terakhir dicadangkan: <tanggal>` atau kembali menjadi pengingat setelah 30 hari.
- Restore memvalidasi file di Rust core, menampilkan ringkasan + konfirmasi, lalu menimpa data secara atomik dengan `.bak`.
- Hapus Semua Data memerlukan konfirmasi ganda (ketik `HAPUS`, lalu konfirmasi akhir) dan menulis snapshot widget fresh tanpa nominal.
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
- Privasi widget 100% independen dari aplikasi; saat widget tersembunyi menampilkan `Rp ••••••••` + kacamata dan nominal asli tidak dikirim ke renderer/`contentDescription`/log.
- Widget diperbarui saat tap privasi, aksi widget, `onResume`/`onStop`, opsi ukuran berubah, update sistem, dan tiap 30 menit.

## Tes

```bash
npm run check    # svelte-check + tsc
npm test         # Vitest (UI, mock API, deep link, performa 10.000 transaksi)
npm run build    # build frontend
cd src-tauri && cargo test   # 12 tes Rust core (ledger, storage atomik, backup, widget)
```

Di Windows dengan toolchain GNU, `.cargo/config.toml` menambahkan `-Wl,--exclude-all-symbols` untuk tautan `cdylib` host tanpa memengaruhi build Android.

## Dokumentasi terkait

- [PRD](docs/sakku-PRD.md) — fitur, alur, arsitektur, skema `sakku.json`, milestone.
- [Design reference](design/DESIGN.md) — token visual, aturan layout, pemetaan kode HTML referensi ke screenshot `docs/preview/`.
- [AGENTS.md](AGENTS.md) — aturan engineering & invariant proyek.

## Lisensi

Proyek ini dilisensikan di bawah [MIT License](LICENSE).
