import { describe, expect, it, vi } from 'vitest';
import { api } from '../index';
import { categoryByName, setupMockApi, walletByName } from './helpers';

setupMockApi();

describe('mock API Sakku — widget', () => {
  it('snapshot widget aman saat tersembunyi dan berisi nominal saat terbuka', async () => {
    const hidden = await api.getWidgetSnapshot();
    expect(hidden).toMatchObject({
      date_key: '2026-12-24',
      privacy_mode: 'Hidden',
      theme: 'Light',
      nickname: 'Farhan',
      balance: null,
      balance_text: 'Rp ••••••',
      today_expense: null,
      today_expense_text: 'Rp ••••••',
      contains_sensitive_amounts: false,
    });
    expect(hidden.wallets.map((w) => w.name)).toEqual(['Cash', 'BCA', 'GoPay']);
    expect(hidden.wallets[0]).toMatchObject({ name: 'Cash' });
    expect(typeof hidden.wallets[0].id).toBe('string');
    expect(typeof hidden.last_wallet_id).toBe('string');
    expect(hidden.wallets[0]).not.toHaveProperty('balance');
    // Tidak ada nominal asli yang bocor ke snapshot saat mode tersembunyi.
    const storedHidden = localStorage.getItem('sakku.widget.v1') ?? '';
    expect(storedHidden).toContain('Rp ••••••');
    expect(storedHidden).not.toContain('4.250.000');
    expect(storedHidden).not.toContain('4250000');
    expect(storedHidden).not.toContain('75000');
    expect(storedHidden).toContain('"balance":null');
    expect(storedHidden).toContain('"today_expense":null');

    // Perubahan data dan mode privasi langsung memperbarui snapshot.
    const boot = await api.getBootstrap();
    const cash = walletByName(boot.wallets, 'Cash');
    const makan = categoryByName(boot.categories, 'Makan', 'Expense');
    await api.createTransaction({
      kind: 'Expense',
      amount: 5_000,
      wallet_id: cash.id,
      category_id: makan.id,
      occurred_at: new Date(2026, 11, 24, 14, 0, 0).toISOString(),
    });
    await api.updateSettings({ privacy_mode: 'Visible' });
    await api.updateSettings({ theme: 'Dark' });
    const visible = await api.getWidgetSnapshot();
    expect(visible).toMatchObject({
      date_key: '2026-12-24',
      privacy_mode: 'Visible',
      theme: 'Dark',
      nickname: 'Farhan',
      balance: 4_245_000,
      balance_text: 'Rp 4.245.000',
      today_expense: 80_000,
      today_expense_text: 'Rp 80.000',
      contains_sensitive_amounts: true,
    });
    expect(visible.wallets[0]).toMatchObject({ name: 'Cash' });
    expect(visible.wallets[0]).not.toHaveProperty('balance');
    expect(localStorage.getItem('sakku.widget.v1') ?? '').toContain('4.245.000');

    // Ganti hari: pengeluaran hari ini dihitung ulang untuk tanggal baru.
    vi.setSystemTime(new Date(2026, 11, 25, 0, 5, 0));
    const nextDay = await api.getWidgetSnapshot();
    expect(nextDay).toMatchObject({
      date_key: '2026-12-25',
      theme: 'Dark',
      balance: 4_245_000,
      balance_text: 'Rp 4.245.000',
      today_expense: 0,
      today_expense_text: 'Rp 0',
    });
    expect(localStorage.getItem('sakku.widget.v1') ?? '').toContain('2026-12-25');

    await api.updateSettings({ privacy_mode: 'Hidden' });
    const hiddenAgain = await api.getWidgetSnapshot();
    expect(hiddenAgain).toMatchObject({
      date_key: '2026-12-25',
      privacy_mode: 'Hidden',
      balance: null,
      balance_text: 'Rp ••••••',
      today_expense: null,
      today_expense_text: 'Rp ••••••',
      contains_sensitive_amounts: false,
    });
    expect(localStorage.getItem('sakku.widget.v1') ?? '').not.toContain('4.245.000');
  });
});
