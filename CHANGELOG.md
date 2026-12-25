# Changelog

Semua perubahan penting proyek dicatat di file ini. Format mengikuti [Keep a Changelog](https://keepachangelog.com/id/1.1.0/) dan versi mengikuti [Semantic Versioning](https://semver.org/lang/id/).

## [1.0.0] - 2026-12-25

### Added

- Aplikasi mobile offline Tauri 2 + Svelte 5 + Rust core untuk mencatat Pengeluaran, Pemasukan, dan Transfer.
- Navigasi utama Beranda, Dompet, Rekap, dan Lainnya dengan pengaturan tema terang/gelap.
- Layar Rekap dengan mode Pengeluaran/Pemasukan/Keduanya, periode Hari/Minggu/Bulan/Custom (maksimal 186 hari), chart SVG murni, dan proporsi kategori.
- Tab Lainnya berisi 12 tile, termasuk Backup JSON, Impor JSON, Ekspor CSV, Mode, Widget, Pengaturan, dan roadmap.
- Pengaturan Awal Minggu, Penyimpanan Lokal, Tentang Sakku, dan Reset Data dengan konfirmasi ganda.
- Half Privacy aplikasi lewat tap kartu Total Saldo dengan nominal tersamar `Rp ••••••`.
- Widget Android 4x2 wide ultra-minimal dengan privasi widget terpisah, popup catat transaksi native, dan render Bitmap Canvas.
- Dukungan cadangan JSON, restore dengan validasi Rust, ekspor CSV, dan jembatan file native SAF Android.

### Changed

- Struktur frontend dirapikan mengikuti pola boilerplate mobile app: `app/` (shell & entry point), `core/{ui,domain,data,state}`, dan `feature/*` (dashboard, wallet, transaction, report, category, settings, onboarding, more, widget).
- Modul Rust dipecah menjadi `domain`, `ledger`, `backup`, dan `tests` dengan kontrak publik tetap.
- Konstanta warna aksen widget Android dipusatkan di `WidgetPalette`.

### Documentation

- Menambahkan arsitektur proyek, panduan kontribusi, kebijakan keamanan, changelog, template PR, dan workflow CI.
- Memperbarui screenshot pratinjau di `docs/preview/` dan referensi desain di `design/`.

[1.0.0]: https://github.com/farhanlab/sakku-money-manager/releases/tag/v1.0.0
