# Arsitektur Sakku

Dokumen ini menjelaskan struktur proyek, batas modul, dan alur data Sakku. Acuan fitur dan skema data ada di [PRD.md](PRD.md); aturan engineering lengkap ada di [AGENTS.md](../AGENTS.md); token visual ada di [design/DESIGN.md](../design/DESIGN.md).

## Prinsip utama

- **Offline total:** tidak ada akun, server, analytics, atau request jaringan. Build rilis tidak meminta izin `INTERNET`.
- **Rust core adalah satu-satunya penulis data:** UI Svelte hanya membaca bootstrap/query dan memanggil command; Rust menulis `sakku.json` secara atomik dengan cadangan `sakku.json.bak`.
- **Uang memakai integer Rupiah `i64`:** tanpa float, memakai operasi `checked_add`.
- **Kontrak publik stabil:** nama command Tauri, key/skema `sakku.json`, `widget_snapshot.json`, package/class Android yang dirujuk manifest/JNI, dan ID SharedPreferences produksi tidak diubah tanpa persetujuan.
- **Kompatibilitas data lama:** `TransactionKind::Adjustment` tetap dideserialisasi dan ditampilkan sebagai `Koreksi Saldo`.

## Alur data

```text
Svelte UI (src/app, src/features, src/components)
        │
        ▼
src/services/api (Tauri invoke / mock API browser)
        │
        ▼
Rust commands (src-tauri/src/commands.rs)
        │
        ▼
domain + ledger + backup (validasi, saldo, rekap, cadangan)
        │
        ▼
storage.rs ──► sakku.json + sakku.json.bak (simpan atomik)

Widget Android (Kotlin) ──JNI──► jni_bridge.rs ──► core_state.rs ──► ledger/storage
```

Di browser/desktop preview, `src/services/api` memakai mock API dengan `localStorage`; di aplikasi Tauri/Android, jalur yang sama memanggil Rust core.

## Struktur folder yang dilacak Git

Struktur file source, dokumentasi, dan aset di folder lokal sama dengan yang ada di GitHub.

```text
.github/                  CI (npm run verify + cargo test) dan template PR
.cargo/                   konfigurasi linker host Windows GNU
design/                   DESIGN.md + referensi HTML/PNG historis
docs/
  ARCHITECTURE.md         dokumen ini
  PRD.md                  kebutuhan fitur, alur, skema data, milestone
  preview/                screenshot UI & widget untuk README
public/                   ikon & manifest web
src/                      frontend Svelte 5 + TypeScript (feature-first)
  app/                    shell, navigation, theme
  features/               layar per fitur + komponen khusus fitur
  components/             komponen UI & stiker bersama
  store/                  state aplikasi (app-state.svelte.ts)
  services/               API Tauri/mock, native file, fallback download
  utils/                  helper murni (format, tanggal, chart, keypad, dll.)
  constants/              ikon & konfigurasi tile
  dev/                    halaman komponen (#komponen)
src-tauri/                Rust core + shell Tauri 2 + proyek Android
  src/
    domain/               model, error, settings, history, recap, widget
    ledger/               saldo, transaksi, dompet, kategori, rekap
    backup/               validasi backup, ekspor/impor JSON & CSV
    tests/                unit test Rust + fixture bersama
    commands.rs, core_state.rs, storage.rs, widget.rs, jni_bridge.rs
  capabilities/           izin Tauri
  icons/                  ikon aplikasi
  gen/android/            proyek Android hasil generate Tauri
    app/src/main/java/com/sakku/app/
      MainActivity.kt, SakkuFileBridge.kt
      widget/             widget 4x2 + popup native + render Canvas
      generated/          generated Tauri (jangan diedit manual)
    app/src/main/res/     resource kustom Android
    ...                   file Gradle generated Tauri
```

## Folder lokal yang tidak di-commit

Folder berikut memang hanya ada di mesin lokal karena bersifat generated/cache/rahasia dan sudah masuk `.gitignore`:

- `node_modules/` — dependensi frontend
- `dist/` — hasil build frontend (dibuat oleh `npm run build`)
- `src-tauri/target/` — cache build Rust
- `src-tauri/gen/android/.gradle/`, `.kotlin/`, `.tauri/`, `build/`, `app/build/` — cache dan output Gradle, termasuk APK
- `src-tauri/gen/android/keystore.properties`, `*.jks`, `*.keystore`, `local.properties` — rahasia signing/konfigurasi lokal
- `sakku.json`, `sakku.json.bak`, `widget_snapshot*.json`, ekspor JSON/CSV — data pengguna

APK rilis dibangun dari `src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release.apk`, lalu diunggah ke GitHub Releases; tidak ada folder rilis lokal terpisah di repository.

## Frontend

- **Shell** (`src/app`): `App.svelte`, navigasi `BottomNav`, sub-halaman `SubpageLayout`/`SubpageHeader`, routing hash (`routes.ts`), dan tema.
- **Fitur** (`src/features/*`): setiap layar memiliki komponen khusus fitur di dalam foldernya; komponen lintas fitur hanya di `src/components`.
- **Layanan** (`src/services`): `api/` menyatukan tipe, adapter Tauri, dan mock API; `native-files.ts` menjembatani SAF Android dan fallback browser.
- **Store** (`src/store/app-state.svelte.ts`): state global, toast, tema, privasi, dan aksi yang memanggil API.
- **UI** tidak menghitung saldo akhir atau menulis storage.

## Core Rust

- **`domain/`** memuat model data, error, settings, history, recap, dan snapshot widget.
- **`ledger/`** berisi aturan bisnis: saldo, validasi & mutasi transaksi, dompet, kategori, pengaturan, dan rekap (`recap/{mod,date,buckets,pie}.rs`).
- **`backup/`** menangani validasi file cadangan serta ekspor/impor JSON dan CSV.
- **`commands.rs`** adalah batas Tauri; **`core_state.rs`** menyatukan state untuk Tauri dan JNI; **`storage.rs`** menulis `sakku.json` secara atomik dan menjaga `.bak`.
- **`widget.rs`** menyiapkan snapshot dan format nominal widget; **`jni_bridge.rs`** melayani panggilan dari Kotlin.

## Android dan widget

- Proyek Android berada di `src-tauri/gen/android/` sesuai konvensi Tauri 2.
- File generated Tauri (`generated/`, `tauri.settings.gradle`, `tauri.build.gradle.kts`, `tauri.properties`, `buildSrc/`, skrip Gradle root) jangan diedit manual.
- Kode hand-written ada di `app/src/main/java/com/sakku/app/` (`MainActivity.kt`, `SakkuFileBridge.kt`, `widget/**`) dan resource kustom di `app/src/main/res/`.
- Widget hanya satu provider: `SakkuMediumWidgetProvider` (4x2 wide). Render memakai Bitmap Canvas per komponen di `widget/render/`, warna aksen dipusatkan di `WidgetPalette.kt`.
- Privasi widget tersimpan terpisah di SharedPreferences `sakku_widget_prefs` (`widget_privacy_hidden`, default `true`); toggle lewat tap kartu kuning (`WidgetPrivacyReceiver`, debounce 350ms).
- Popup `WidgetEntryActivity` menulis transaksi lewat JNI `WidgetNative` ke Rust core yang sama.

Daftar lengkap batas generated vs hand-written dan invariant Android ada di [AGENTS.md](../AGENTS.md#widget-android).

## Verifikasi

```bash
npm run verify                                  # svelte-check + Vitest + build frontend
cargo test --manifest-path src-tauri/Cargo.toml # unit test Rust
cargo check --manifest-path src-tauri/Cargo.toml
npm run android:apk                             # build APK rilis arm64
```

Workflow CI di `.github/workflows/ci.yml` menjalankan verifikasi frontend dan Rust pada setiap push ke `main` dan pull request.
