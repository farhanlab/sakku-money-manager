# Sakku — Design Reference

Dokumen ini merangkum token visual dan status aset referensi di folder `design/`.
Implementasi kode (`src/app.css`, komponen Svelte, dan widget Kotlin) adalah sumber
kebenaran akhir bila ada perbedaan dengan file HTML/PNG lama.

## Keputusan desain aktif

- **Tanpa background grid/tekstur graph-paper** di seluruh UI aplikasi maupun widget.
  Kanvas halaman dan bingkai widget memakai warna solid flat.
- Gaya **Neo Brutalism**: border tebal, hard shadow tanpa blur, warna flat, angka besar.
- Semua teks di atas warna aksen (`#FFD93D`, `#6BE585`, `#FF6B6B`, `#6CB4FF`, `#B892FF`)
  wajib `#111111`.
- Tidak ada gradien dekoratif, glassmorphism, blurred shadow, chart, login, atau PIN.
- Margin halaman aplikasi seragam **16px** atas/bawah/kiri/kanan. Header layar memakai
  tinggi konsisten **80px** (16px + baris konten 48px + 16px), judul rata atas,
  konten memakai `gap-lg` 16px dan kartu `p-lg`.

## Token warna

| Token | Light | Dark |
|---|---|---|
| Surface | `#FFF6E5` | `#141414` |
| Container | `#FFFFFF` | `#1F1F1F` |
| On surface / outline / shadow | `#111111` | `#F5F5F5` |
| Muted | `#4A453C` | `#B8B8B8` |
| Primary (kuning) | `#FFD93D` | `#FFD93D` |
| Income (mint) | `#6BE585` | `#6BE585` |
| Expense (coral) | `#FF6B6B` | `#FF6B6B` |
| Transfer (biru) | `#6CB4FF` | `#6CB4FF` |
| Secondary (ungu) | `#B892FF` | `#B892FF` |

Teks di atas semua warna aksen selalu `#111111` pada kedua tema.

## Tipografi, radius, dan bayangan

- Display/angka: **Space Grotesk 700** (`font-display`).
- Body/label: **Plus Jakarta Sans** 500/600/700 (`font-body`).
- Radius: `12px` kartu/tombol, `16px` bingkai widget, `20px` sheet, `999px` chip.
- Border: `3px` untuk kartu/tombol utama, `2px` untuk elemen kecil.
- Hard shadow: `4px 4px 0` (default), `3px 3px 0` (key), `2px 2px 0` (small).
- Tekan tombol menggeser elemen dan menghilangkan shadow (tanpa animasi berat).

## Komponen aplikasi

- **Beranda:** kartu total kuning (tap toggle privasi aplikasi; ikon kacamata stiker
  saat tersembunyi), daftar dompet horizontal, ringkasan pemasukan/pengeluaran bulan
  ini, 5 transaksi terakhir.
- **Riwayat, Dompet, Atur, Kategori, Onboarding:** header rata atas 80px, konten
  solid flat, kartu `p-lg`, tidak ada background grid.
- **Bottom sheet:** panel solid `bg-surface`, border tebal, handle di atas, padding
  luar 16px, tombol tutup 48dp.
- **Bottom nav:** bar solid dengan tombol `+` kuning terangkat; margin luar 16px.
- **Istilah UI:** `Pengeluaran`, `Pemasukan`, `Transfer`; tidak ada pilihan
  `Penyesuaian` di tab/filter/menu. Record lama `Adjustment` tetap dibaca core sebagai
  `Koreksi Saldo` (kompatibilitas data).

## Widget Android final

Widget final adalah **4×2 wide ultra-minimal** (satu-satunya provider):
`SakkuMediumWidgetProvider`.

- Bingkai luar: bitmap solid tanpa grid, radius 16dp, border 3dp, hard shadow 4dp.
- Isi: **kartu kuning `Total Saldo`** di atas (tap kartu = toggle privasi widget,
  debounce 350ms; **bukan** membuka aplikasi) + dua tombol **`- Pengeluaran`**
  (coral) dan **`+ Pemasukan`** (mint) sejajar di bawah.
- Tema mengikuti `settings.theme` (`Light`/`Dark`/`System`).
- Font hero memakai ukuran yang sama untuk mode privasi tersembunyi/terbuka; nominal
  panjang dikompres horizontal agar tetap 1 baris.
- Privasi widget disimpan terpisah di SharedPreferences `sakku_widget_prefs`
  (`widget_privacy_hidden`, default tersembunyi), tidak mengikuti `privacy_mode`
  aplikasi. Saat tersembunyi tampil `Rp ••••••••` + kacamata; nominal asli tidak
  dikirim ke renderer/`contentDescription`/log.
- Tap tombol membuka popup native `WidgetEntryActivity` (tab Pengeluaran/Pemasukan,
  keypad + `000`, dompet, kategori, catatan maks 200, banner saldo minus, simpan
  lewat JNI Rust core).
- Ukuran bitmap mengikuti slot sebenarnya (`OPTION_APPWIDGET_SIZES` atau
  `MIN_WIDTH × MAX_HEIGHT` portrait / `MAX_WIDTH × MIN_HEIGHT` landscape).

## Status folder referensi

| Folder | Status | Catatan |
|---|---|---|
| `01_onboarding` | Referensi aktif (historis) | Gunakan struktur/komposisi; teks dan token ikuti kode terbaru. |
| `02_beranda_tersembunyi_default`, `03_beranda_terbuka`, `10_beranda_dark_mode_variant` | Referensi aktif (historis) | Jangan salin grid/istilah lama; kanvas final solid flat. |
| `04_catat_transaksi_bottom_sheet`, `05_riwayat`, `06_dompet`, `07_pengaturan_atur`, `09_empty_state_belum_ada_transaksi` | Referensi aktif (historis) | Gunakan hierarki dan komponen; teks mengikuti istilah terbaru. |
| `08_widget_homescreen_android` | **Usang/arsip** | Widget iterasi lama (bukan 4×2 ultra-minimal final). Jangan dijadikan acuan. |
| `12_beranda_graph_paper_grid` | **Usang/arsip** | Tekstur grid sudah dihapus dari seluruh UI. |
| `13_widget_4x2_graph_paper_grid` | **Usang/arsip** | Iterasi grid/preset/Sumber lama; widget final ada di kode Kotlin dan `SakkuWidgetRenderer`. |
| `terbaru widget` | Referensi komposisi terbaru (sebagian termuat) | Acuan kartu kuning + dua tombol; abaikan grid dan label lama di HTML; kode final memakai latar solid dan label `- Pengeluaran` / `+ Pemasukan`. |

Folder `design/` dipertahankan sebagai arsip referensi; jangan dihapus permanen tanpa
keputusan pemilik proyek. Jangan menyalin HTML Stitch mentah ke komponen produksi.
