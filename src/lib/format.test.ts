import { describe, expect, it } from 'vitest';
import {
  HIDDEN_AMOUNT,
  HIDDEN_AMOUNT_COMPACT,
  backupReminderText,
  formatClock,
  formatDateKey,
  formatDayLabel,
  formatListTime,
  formatMoney,
  formatRupiah,
  formatSheetDate,
  formatSignedMoney,
} from './format';

describe('formatRupiah', () => {
  it('mengelompokkan ribuan dengan titik', () => {
    expect(formatRupiah(0)).toBe('Rp 0');
    expect(formatRupiah(25_000)).toBe('Rp 25.000');
    expect(formatRupiah(4_250_000)).toBe('Rp 4.250.000');
    expect(formatRupiah(999_999_999_999)).toBe('Rp 999.999.999.999');
  });

  it('menangani nominal negatif', () => {
    expect(formatRupiah(-5_000)).toBe('- Rp 5.000');
  });
});

describe('mode privasi', () => {
  it('menyembunyikan nominal dengan titik bulat', () => {
    expect(formatMoney(4_250_000, 'Hidden')).toBe(HIDDEN_AMOUNT);
    expect(formatMoney(4_250_000, 'Hidden', true)).toBe(HIDDEN_AMOUNT_COMPACT);
    expect(formatMoney(4_250_000, 'Visible')).toBe('Rp 4.250.000');
    expect(formatMoney(0, 'Visible')).toBe('Rp 0');
  });

  it('selalu menampilkan tanda arah eksplisit untuk transaksi', () => {
    expect(formatSignedMoney(1_500_000, 'Income')).toBe('+ Rp 1.500.000');
    expect(formatSignedMoney(25_000, 'Expense')).toBe('- Rp 25.000');
    expect(formatSignedMoney(200_000, 'Transfer')).toBe('- Rp 200.000');
    expect(formatSignedMoney(1_000, 'Adjustment')).toBe('+ Rp 1.000');
    expect(formatSignedMoney(-1_000, 'Adjustment')).toBe('- Rp 1.000');
  });

  it('mode tersembunyi tetap menunjukkan arah tanpa membocorkan nominal', () => {
    expect(formatSignedMoney(25_000, 'Expense', 'Hidden')).toBe(`- ${HIDDEN_AMOUNT}`);
    expect(formatSignedMoney(1_500_000, 'Income', 'Hidden', true)).toBe(
      `+ ${HIDDEN_AMOUNT_COMPACT}`,
    );
    expect(formatSignedMoney(200_000, 'Transfer', 'Hidden', true)).toBe(
      `- ${HIDDEN_AMOUNT_COMPACT}`,
    );
  });
});

describe('label waktu', () => {
  const now = new Date(2026, 11, 24, 15, 0, 0);

  it('format jam lokal dua digit', () => {
    expect(formatClock(new Date(2026, 11, 24, 7, 3))).toBe('07:03');
  });

  it('chip waktu lembar input', () => {
    expect(formatSheetDate(new Date(2026, 11, 24, 12, 30), now)).toBe('Hari ini, 12:30');
    expect(formatSheetDate(new Date(2026, 11, 23, 9, 5), now)).toBe('Kemarin, 09:05');
    expect(formatSheetDate(new Date(2026, 11, 20, 8, 0), now)).toBe('20 Des, 08:00');
  });

  it('label grup riwayat', () => {
    expect(formatDayLabel(new Date(2026, 11, 24, 1, 0), now)).toBe('Hari ini, 24 Des');
    expect(formatDayLabel(new Date(2026, 11, 23, 1, 0), now)).toBe('Kemarin, 23 Des');
    expect(formatDayLabel(new Date(2026, 11, 20, 1, 0), now)).toBe('20 Des');
  });

  it('waktu ringkas baris transaksi', () => {
    expect(formatListTime(new Date(2026, 11, 24, 8, 20), now)).toBe('08:20');
    expect(formatListTime(new Date(2026, 11, 23, 16, 40), now)).toBe('Kemarin');
    expect(formatListTime(new Date(2026, 11, 20, 19, 0), now)).toBe('19:00');
  });

  it('label kunci tanggal filter', () => {
    expect(formatDateKey('2026-12-24')).toBe('24 Des 2026');
    expect(formatDateKey('2026-12-01')).toBe('1 Des 2026');
  });
});

describe('pengingat cadangan', () => {
  const now = new Date(2026, 11, 24, 15, 0, 0);

  it('menampilkan pengingat bila belum pernah atau sudah lewat 30 hari', () => {
    expect(backupReminderText(null, now)).toBe('Pengingat: cadangkan data setiap 30 hari.');
    expect(backupReminderText('2026-10-01T10:00:00.000Z', now)).toBe(
      'Pengingat: cadangkan data setiap 30 hari.',
    );
  });

  it('menampilkan tanggal cadangan terakhir bila masih dalam 30 hari', () => {
    const recent = new Date(2026, 11, 20, 9, 0, 0).toISOString();
    expect(backupReminderText(recent, now)).toBe('Terakhir dicadangkan: 20 Des 2026');
  });
});
