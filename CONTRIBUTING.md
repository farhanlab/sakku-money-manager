# Panduan Kontribusi

Terima kasih telah ingin berkontribusi ke Sakku. Proyek ini adalah aplikasi catatan keuangan pribadi yang 100% offline, jadi perubahan harus menjaga privasi data, kestabilan penyimpanan lokal, dan kompatibilitas cadangan.

## Prasyarat

- Node.js LTS
- Rust stabil
- Untuk Android: JDK 17, Android SDK, NDK `27.2.12479018`, dan target Rust Android
- Untuk aplikasi desktop Tauri: WebView2 (Windows) atau dependensi Tauri sesuai platform

## Alur kerja

1. Buat branch dari `main`.
2. Lakukan perubahan kecil yang fokus pada satu topik.
3. Jalankan verifikasi yang relevan.
4. Buka pull request dengan mengisi template yang tersedia.

## Verifikasi

```bash
npm install
npm run verify
cd src-tauri && cargo test
```

Bila menyentuh Kotlin, Android, atau widget:

```bash
npm run android:apk
```

## Batas arsitektur

- UI Svelte tidak menghitung saldo dan tidak menulis storage; Rust core adalah satu-satunya penulis `sakku.json`.
- Uang selalu integer Rupiah `i64` di Rust tanpa float.
- Simpan atomik wajib memakai file sementara, flush, lalu rename ke `sakku.json` dengan cadangan `sakku.json.bak`.
- Jangan mengubah kontrak publik tanpa persetujuan: command Tauri, skema `sakku.json`, `widget_snapshot.json`, package/class Android yang dirujuk manifest/JNI, dan ID SharedPreferences produksi.
- Aplikasi harus tetap 100% offline; build rilis tidak boleh meminta izin `INTERNET`.
- File generated Tauri di `src-tauri/gen/android/` jangan diedit manual.

Detail lengkap ada di [AGENTS.md](AGENTS.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), dan [docs/PRD.md](docs/PRD.md).

## Konvensi commit

Gunakan format Conventional Commit dengan kalimat setelah titik dua diawali huruf kapital, misalnya:

```text
Feat(rekap): Tambah filter periode minggu
Fix(widget): Perbaiki privasi enam titik
Docs: Perbarui panduan kontribusi
```

## Keamanan dan data pribadi

- Jangan commit file `sakku.json`, cadangan JSON/CSV, keystore, `keystore.properties`, atau data keuangan pribadi.
- Laporkan celah keamanan sesuai [SECURITY.md](SECURITY.md), bukan lewat issue publik.
