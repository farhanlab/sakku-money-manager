import { describe, expect, it } from 'vitest';
import {
  isNavRoute,
  parseCatatDeepLink,
  parseNominalDeepLink,
  parseRoute,
  parseWalletDeepLink,
  parseWalletFilter,
} from './routes';

describe('rute hash', () => {
  it('default ke beranda untuk hash kosong atau tidak dikenal', () => {
    expect(parseRoute('')).toBe('beranda');
    expect(parseRoute('#')).toBe('beranda');
    expect(parseRoute('#entah-apa')).toBe('beranda');
  });

  it('mengenali semua layar utama dan kit', () => {
    expect(parseRoute('#beranda')).toBe('beranda');
    expect(parseRoute('#/riwayat')).toBe('riwayat');
    expect(parseRoute('#dompet?dari=beranda')).toBe('dompet');
    expect(parseRoute('#rekap')).toBe('rekap');
    expect(parseRoute('#lainnya')).toBe('lainnya');
    expect(parseRoute('#pengaturan')).toBe('pengaturan');
    expect(parseRoute('#komponen')).toBe('komponen');
  });

  it('tautan lama #atur diarahkan ke sub-halaman Pengaturan', () => {
    expect(parseRoute('#atur')).toBe('pengaturan');
  });

  it('isNavRoute memisahkan empat tab utama dari sub-halaman', () => {
    expect(isNavRoute('beranda')).toBe(true);
    expect(isNavRoute('dompet')).toBe(true);
    expect(isNavRoute('rekap')).toBe(true);
    expect(isNavRoute('lainnya')).toBe(true);
    expect(isNavRoute('riwayat')).toBe(false);
    expect(isNavRoute('pengaturan')).toBe(false);
    expect(isNavRoute('komponen')).toBe(false);
    expect(isNavRoute('kategori')).toBe(false);
  });

  it('mengenali rute kelola kategori dan pratinjau widget', () => {
    expect(parseRoute('#kategori')).toBe('kategori');
    expect(parseRoute('#widget')).toBe('widget');
    expect(isNavRoute('widget')).toBe(false);
  });

  it('membaca deep link tombol widget ke tab lembar catat transaksi', () => {
    expect(parseCatatDeepLink('#beranda?catat=pengeluaran')).toBe('Expense');
    expect(parseCatatDeepLink('#beranda?catat=pemasukan')).toBe('Income');
    expect(parseCatatDeepLink('#beranda?catat=transfer')).toBe('Transfer');
    expect(parseCatatDeepLink('#beranda?foo=1&catat=pemasukan')).toBe('Income');
    expect(parseCatatDeepLink('#beranda?catat')).toBe('Expense');
    expect(parseCatatDeepLink('#beranda?catat=keluar')).toBeNull();
    expect(parseCatatDeepLink('#beranda?catat=masuk')).toBeNull();
    expect(parseCatatDeepLink('#beranda')).toBeNull();
    expect(parseCatatDeepLink('#widget')).toBeNull();
    expect(parseRoute('#beranda?catat=pemasukan')).toBe('beranda');
  });

  it('membaca nominal preset dari deep link widget', () => {
    expect(parseNominalDeepLink('#beranda?catat=pengeluaran&nominal=10000')).toBe(10_000);
    expect(parseNominalDeepLink('#beranda?nominal=50000&catat=pemasukan')).toBe(50_000);
    expect(parseNominalDeepLink('#beranda?nominal=0')).toBeNull();
    expect(parseNominalDeepLink('#beranda?nominal=abc')).toBeNull();
    expect(parseNominalDeepLink('#beranda?catat=pengeluaran')).toBeNull();
    expect(parseNominalDeepLink('#widget')).toBeNull();
  });

  it('membaca dompet pilihan dari deep link widget dan filter riwayat', () => {
    expect(parseWalletDeepLink('#beranda?catat=pengeluaran&wallet=w-cash')).toBe('w-cash');
    expect(parseWalletDeepLink('#beranda?wallet=abc-123&catat=pemasukan')).toBe('abc-123');
    expect(parseWalletDeepLink('#beranda?wallet=')).toBeNull();
    expect(parseWalletDeepLink('#beranda?catat=pengeluaran')).toBeNull();
    expect(parseWalletDeepLink('#widget')).toBeNull();
    expect(parseWalletFilter('#riwayat?wallet=w-bca')).toBe('w-bca');
    expect(parseWalletFilter('#riwayat')).toBeNull();
  });
});
