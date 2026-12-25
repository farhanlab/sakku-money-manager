import { describe, expect, it } from 'vitest';
import { createSeedData } from '../mock/seed';
import { buildRecap } from '../mock/recap';
import { validateCustomRange } from '../../../domain/recap';
import type { SakkuData } from '../../../domain/types';

const NOW = new Date(2026, 11, 24, 15, 0, 0);

function baseData(): SakkuData {
  return createSeedData(NOW);
}

function monthInput(start = new Date(2026, 11, 1, 0, 0, 0, 0), end = new Date(2026, 11, 31, 23, 59, 59, 999)) {
  return {
    mode: 'both' as const,
    period: 'month' as const,
    start_ts: start.getTime(),
    end_ts: end.getTime(),
  };
}

describe('mock getRecap', () => {
  it('menghitung ringkasan bulanan dan mengecualikan transfer', () => {
    const data = baseData();
    const recap = buildRecap(data, monthInput());
    expect(recap.summary.total_expense).toBe(950_000);
    expect(recap.summary.total_income).toBe(5_200_000);
    expect(recap.summary.net).toBe(4_250_000);
    // 9 pengeluaran + 4 pemasukan; transfer tidak dihitung.
    expect(recap.summary.tx_count).toBe(13);
    expect(recap.line_series).toHaveLength(31);
    expect(recap.line_series.reduce((sum, point) => sum + point.expense, 0)).toBe(950_000);
    expect(recap.line_series.reduce((sum, point) => sum + point.income, 0)).toBe(5_200_000);
    expect(recap.pie_expense[0].name).toBe('Belanja');
    expect(recap.pie_expense[0].amount).toBe(550_000);
    expect(recap.pie_expense.every((slice, index, all) => index === 0 || all[index - 1].amount >= slice.amount)).toBe(true);
    expect(recap.pie_income[0].name).toBe('Gaji');
    expect(recap.pie_income[0].amount).toBe(4_500_000);
    // Persentase terdefinisi dan tidak NaN.
    for (const slice of [...recap.pie_expense, ...recap.pie_income]) {
      expect(Number.isFinite(slice.percent)).toBe(true);
      expect(slice.percent).toBeGreaterThan(0);
      expect(slice.color_hex).toMatch(/^#[0-9A-F]{6}$/);
    }
  });

  it('periode kosong menghasilkan bucket nol tanpa NaN', () => {
    const empty: SakkuData = {
      ...baseData(),
      transactions: [],
    };
    const recap = buildRecap(empty, monthInput());
    expect(recap.summary).toEqual({
      total_expense: 0,
      total_income: 0,
      net: 0,
      tx_count: 0,
      avg_per_day: 0,
    });
    expect(recap.line_series).toHaveLength(31);
    expect(recap.line_series.every((point) => point.expense === 0 && point.income === 0)).toBe(true);
    expect(recap.pie_expense).toEqual([]);
    expect(recap.pie_income).toEqual([]);
  });

  it('menolak rentang terbalik dan custom lebih dari 186 hari', () => {
    const data = baseData();
    expect(() =>
      buildRecap(data, {
        mode: 'expense',
        period: 'day',
        start_ts: new Date(2026, 11, 25).getTime(),
        end_ts: new Date(2026, 11, 24).getTime(),
      }),
    ).toThrowError(/tidak boleh setelah/);

    expect(
      validateCustomRange('2026-01-01', '2026-07-06'),
    ).toBeNull();
    expect(validateCustomRange('2026-01-01', '2026-07-07')).toBe(
      'Rentang maksimal 6 bulan (186 hari).',
    );
    expect(() =>
      buildRecap(data, {
        mode: 'expense',
        period: 'custom',
        start_ts: new Date(2026, 0, 1).getTime(),
        end_ts: new Date(2026, 6, 7, 23, 59).getTime(),
      }),
    ).toThrowError(/186 hari/);
  });

  it('batas minggu mengikuti week_start monday vs sunday', () => {
    const data = baseData();
    const makan = data.categories.find((c) => c.name === 'Makan' && c.kind === 'Expense')!;
    const wallet = data.wallets[0];
    const sample = (id: string, amount: number, when: Date) => ({
      id,
      kind: 'Expense' as const,
      amount,
      wallet_id: wallet.id,
      to_wallet_id: null,
      fee: 0,
      category_id: makan.id,
      note: null,
      occurred_at: when.toISOString(),
      created_at: when.toISOString(),
      updated_at: when.toISOString(),
    });
    data.transactions = [
      sample('sun-20', 10_000, new Date(2026, 11, 20, 10, 0)),
      sample('mon-21', 20_000, new Date(2026, 11, 21, 10, 0)),
      sample('sun-27', 40_000, new Date(2026, 11, 27, 10, 0)),
    ];
    const input = {
      mode: 'expense' as const,
      period: 'week' as const,
      start_ts: new Date(2026, 11, 21, 0, 0).getTime(),
      end_ts: new Date(2026, 11, 27, 23, 59).getTime(),
    };
    data.settings.week_start = 'monday';
    const monday = buildRecap(data, input);
    expect(monday.line_series[0].key).toBe('2026-12-21');
    expect(monday.line_series[6].key).toBe('2026-12-27');
    expect(monday.summary.total_expense).toBe(60_000);

    data.settings.week_start = 'sunday';
    const sunday = buildRecap(data, input);
    expect(sunday.line_series[0].key).toBe('2026-12-20');
    expect(sunday.line_series[6].key).toBe('2026-12-26');
    expect(sunday.summary.total_expense).toBe(30_000);
  });
});
