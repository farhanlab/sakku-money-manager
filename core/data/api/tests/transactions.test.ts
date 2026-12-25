import { describe, expect, it } from 'vitest';
import { MAX_NOTE_LENGTH, SakkuApiError, api } from '../index';
import { categoryByName, setupMockApi, walletByName } from './helpers';

setupMockApi();

describe('mock API Sakku — transactions', () => {
  it('data contoh konsisten: saldo tiap dompet, total, ringkasan, dan 5 transaksi terakhir', async () => {
    const boot = await api.getBootstrap();

    expect(boot.settings.nickname).toBe('Farhan');
    expect(boot.settings.privacy_mode).toBe('Hidden');
    expect(boot.wallets.map((w) => [w.name, w.balance])).toEqual([
      ['Cash', 450_000],
      ['BCA', 3_200_000],
      ['GoPay', 600_000],
    ]);

    const sum = boot.wallets.reduce((total, w) => total + w.balance, 0);
    expect(sum).toBe(boot.summary.total_balance);
    expect(boot.summary.total_balance).toBe(4_250_000);
    expect(boot.summary.active_wallet_count).toBe(3);
    expect(boot.summary.month_income).toBe(5_200_000);
    expect(boot.summary.month_expense).toBe(950_000);
    expect(boot.summary.today_expense).toBe(75_000);

    expect(boot.categories.filter((c) => c.kind === 'Expense')).toHaveLength(7);
    expect(boot.categories.filter((c) => c.kind === 'Income')).toHaveLength(5);

    expect(boot.recent_transactions).toHaveLength(5);
    expect(boot.recent_transactions.map((t) => [t.kind, t.amount, t.wallet_name])).toEqual([
      ['Expense', 25_000, 'Cash'],
      ['Expense', 30_000, 'GoPay'],
      ['Expense', 20_000, 'Cash'],
      ['Income', 1_500_000, 'BCA'],
      ['Transfer', 200_000, 'BCA'],
    ]);

    const transfer = boot.recent_transactions[4];
    expect(transfer.to_wallet_name).toBe('GoPay');
    expect(transfer.fee).toBe(5_000);
    expect(boot.recent_transactions[0].category_name).toBe('Makan');
    expect(boot.recent_transactions[0].note).toBe('Warteg siang');
  });

  it('mencatat pengeluaran: saldo, total, ringkasan, dan dompet terakhir ikut berubah', async () => {
    const before = await api.getBootstrap();
    const bca = walletByName(before.wallets, 'BCA');
    const makan = categoryByName(before.categories, 'Makan', 'Expense');

    const created = await api.createTransaction({
      kind: 'Expense',
      amount: 40_000,
      wallet_id: bca.id,
      category_id: makan.id,
      note: '  Makan siang  ',
    });

    expect(created.amount).toBe(40_000);
    expect(created.note).toBe('Makan siang');
    expect(created.to_wallet_id).toBeNull();
    expect(created.fee).toBe(0);

    const after = await api.getBootstrap();
    expect(walletByName(after.wallets, 'BCA').balance).toBe(3_160_000);
    expect(after.summary.total_balance).toBe(4_210_000);
    expect(after.summary.month_expense).toBe(990_000);
    expect(after.settings.last_wallet_id).toBe(bca.id);
    expect(after.recent_transactions[0].id).toBe(created.id);
  });

  it('mencatat pemasukan dan mengabaikan kategori jenis lain', async () => {
    const before = await api.getBootstrap();
    const cash = walletByName(before.wallets, 'Cash');
    const gaji = categoryByName(before.categories, 'Gaji', 'Income');
    const makan = categoryByName(before.categories, 'Makan', 'Expense');

    await expect(
      api.createTransaction({
        kind: 'Income',
        amount: 10_000,
        wallet_id: cash.id,
        category_id: makan.id,
      }),
    ).rejects.toMatchObject({ code: 'CATEGORY_KIND_MISMATCH' });

    await api.createTransaction({
      kind: 'Income',
      amount: 100_000,
      wallet_id: cash.id,
      category_id: gaji.id,
    });

    const after = await api.getBootstrap();
    expect(walletByName(after.wallets, 'Cash').balance).toBe(550_000);
    expect(after.summary.total_balance).toBe(4_350_000);
    expect(after.summary.month_income).toBe(5_300_000);
  });

  it('transfer memindahkan nominal dan memotong biaya admin dari dompet asal', async () => {
    const before = await api.getBootstrap();
    const cash = walletByName(before.wallets, 'Cash');
    const gopay = walletByName(before.wallets, 'GoPay');

    const created = await api.createTransaction({
      kind: 'Transfer',
      amount: 100_000,
      wallet_id: cash.id,
      to_wallet_id: gopay.id,
      fee: 2_500,
      category_id: null,
    });

    expect(created.kind).toBe('Transfer');
    expect(created.category_id).toBeNull();
    expect(created.fee).toBe(2_500);

    const after = await api.getBootstrap();
    expect(walletByName(after.wallets, 'Cash').balance).toBe(347_500);
    expect(walletByName(after.wallets, 'GoPay').balance).toBe(700_000);
    // Biaya admin mengurangi total saldo, nominal transfer tidak.
    expect(after.summary.total_balance).toBe(4_247_500);
    expect(after.summary.month_income).toBe(5_200_000);
    expect(after.summary.month_expense).toBe(950_000);
  });

  it('validasi input transaksi lugas dan tidak menyimpan data rusak', async () => {
    const boot = await api.getBootstrap();
    const cash = walletByName(boot.wallets, 'Cash');
    const bca = walletByName(boot.wallets, 'BCA');
    const makan = categoryByName(boot.categories, 'Makan', 'Expense');

    await expect(
      api.createTransaction({ kind: 'Expense', amount: 0, wallet_id: cash.id, category_id: makan.id }),
    ).rejects.toMatchObject({ code: 'INVALID_AMOUNT' });

    await expect(
      api.createTransaction({ kind: 'Expense', amount: 1.5, wallet_id: cash.id, category_id: makan.id }),
    ).rejects.toMatchObject({ code: 'INVALID_AMOUNT' });

    await expect(
      api.createTransaction({ kind: 'Expense', amount: 1_000, wallet_id: cash.id }),
    ).rejects.toMatchObject({ code: 'CATEGORY_REQUIRED' });

    await expect(
      api.createTransaction({
        kind: 'Transfer',
        amount: 50_000,
        wallet_id: cash.id,
        to_wallet_id: cash.id,
      }),
    ).rejects.toMatchObject({ code: 'SAME_WALLET' });

    await expect(
      api.createTransaction({ kind: 'Transfer', amount: 50_000, wallet_id: cash.id }),
    ).rejects.toMatchObject({ code: 'TO_WALLET_REQUIRED' });

    await expect(
      api.createTransaction({
        kind: 'Expense',
        amount: 1_000,
        wallet_id: bca.id,
        category_id: makan.id,
        note: 'x'.repeat(MAX_NOTE_LENGTH + 1),
      }),
    ).rejects.toMatchObject({ code: 'NOTE_TOO_LONG' });

    await expect(
      api.createTransaction({ kind: 'Expense', amount: 1_000, wallet_id: 'tidak-ada', category_id: makan.id }),
    ).rejects.toBeInstanceOf(SakkuApiError);

    const after = await api.getBootstrap();
    expect(after.summary).toEqual(boot.summary);
  });

  it('peringatan saldo minus dihitung core tetapi transaksi tetap bisa disimpan', async () => {
    const boot = await api.getBootstrap();
    const cash = walletByName(boot.wallets, 'Cash');
    const makan = categoryByName(boot.categories, 'Makan', 'Expense');

    const safe = await api.checkOverdraft({
      kind: 'Expense',
      amount: 450_000,
      wallet_id: cash.id,
    });
    expect(safe.will_go_negative).toBe(false);
    expect(safe.projected_balance).toBe(0);

    const risky = await api.checkOverdraft({
      kind: 'Expense',
      amount: 450_001,
      wallet_id: cash.id,
    });
    expect(risky).toMatchObject({
      will_go_negative: true,
      wallet_name: 'Cash',
      projected_balance: -1,
    });

    const saved = await api.createTransaction({
      kind: 'Expense',
      amount: 500_000,
      wallet_id: cash.id,
      category_id: makan.id,
    });

    const after = await api.getBootstrap();
    expect(walletByName(after.wallets, 'Cash').balance).toBe(-50_000);
    expect(after.summary.total_balance).toBe(3_750_000);
    expect(after.recent_transactions[0].id).toBe(saved.id);
  });

  it('hapus transaksi lalu urungkan mengembalikan saldo semula', async () => {
    const boot = await api.getBootstrap();
    const latest = boot.recent_transactions[0];

    const deleted = await api.deleteTransaction(latest.id);
    expect(deleted.id).toBe(latest.id);

    const afterDelete = await api.getBootstrap();
    expect(walletByName(afterDelete.wallets, 'Cash').balance).toBe(475_000);
    expect(afterDelete.summary.total_balance).toBe(4_275_000);
    expect(afterDelete.summary.month_expense).toBe(925_000);
    expect(afterDelete.recent_transactions.some((t) => t.id === latest.id)).toBe(false);

    await api.restoreTransaction(deleted);

    const afterUndo = await api.getBootstrap();
    expect(walletByName(afterUndo.wallets, 'Cash').balance).toBe(450_000);
    expect(afterUndo.summary).toEqual(boot.summary);
    expect(afterUndo.recent_transactions[0].id).toBe(latest.id);
  });

  it('menyimpan preferensi lewat updateSettings', async () => {
    const updated = await api.updateSettings({ privacy_mode: 'Visible', theme: 'Dark' });
    expect(updated.privacy_mode).toBe('Visible');
    expect(updated.theme).toBe('Dark');

    const boot = await api.getBootstrap();
    expect(boot.settings.privacy_mode).toBe('Visible');
    expect(boot.settings.theme).toBe('Dark');

    await expect(api.updateSettings({ month_start_day: 29 })).rejects.toMatchObject({
      code: 'INVALID_MONTH_START',
    });
    await expect(api.updateSettings({ nickname: '   ' })).rejects.toMatchObject({
      code: 'NICKNAME_REQUIRED',
    });
  });

  it('resetMockData mengembalikan kondisi awal', async () => {
    const boot = await api.getBootstrap();
    const cash = walletByName(boot.wallets, 'Cash');
    const makan = categoryByName(boot.categories, 'Makan', 'Expense');
    await api.createTransaction({
      kind: 'Expense',
      amount: 10_000,
      wallet_id: cash.id,
      category_id: makan.id,
    });

    await api.resetMockData();
    const after = await api.getBootstrap();
    expect(after.summary.total_balance).toBe(4_250_000);
    expect(after.settings.nickname).toBe('Farhan');
  });

  it('getTransactions mengurutkan terbaru di atas', async () => {
    const list = await api.getTransactions();
    expect(list.length).toBe(16);
    for (let i = 1; i < list.length; i += 1) {
      expect(Date.parse(list[i - 1].occurred_at)).toBeGreaterThanOrEqual(
        Date.parse(list[i].occurred_at),
      );
    }
  });

  it('queryHistory mengelompokkan per hari, terbaru di atas, dengan total harian', async () => {
    const result = await api.queryHistory();
    expect(result.total_count).toBe(16);
    expect(result.groups.length).toBeGreaterThanOrEqual(2);

    const today = result.groups[0];
    expect(today.date).toBe('2026-12-24');
    expect(today.transactions).toHaveLength(3);
    expect(today.total_income).toBe(0);
    expect(today.total_expense).toBe(75_000);
    expect(today.transactions.map((t) => t.amount)).toEqual([25_000, 30_000, 20_000]);

    const yesterday = result.groups[1];
    expect(yesterday.date).toBe('2026-12-23');
    expect(yesterday.transactions).toHaveLength(3);
    // Transfer tidak dihitung sebagai pemasukan/pengeluaran harian.
    expect(yesterday.total_income).toBe(1_500_000);
    expect(yesterday.total_expense).toBe(45_000);
    expect(yesterday.transactions[0]).toMatchObject({
      kind: 'Income',
      amount: 1_500_000,
      category_name: 'Gaji',
    });
  });

  it('queryHistory memfilter jenis, dompet, kategori, tanggal, dan pencarian catatan', async () => {
    const boot = await api.getBootstrap();
    const gopay = walletByName(boot.wallets, 'GoPay');
    const cash = walletByName(boot.wallets, 'Cash');
    const makan = categoryByName(boot.categories, 'Makan', 'Expense');

    const income = await api.queryHistory({ kind: 'Income' });
    expect(income.total_count).toBe(4);
    expect(income.groups.flatMap((g) => g.transactions).every((t) => t.kind === 'Income')).toBe(true);

    const transfer = await api.queryHistory({ kind: 'Transfer' });
    expect(transfer.total_count).toBe(1);
    expect(transfer.groups[0].transactions[0]).toMatchObject({
      kind: 'Transfer',
      wallet_name: 'BCA',
      to_wallet_name: 'GoPay',
    });
    expect(transfer.groups[0].total_income).toBe(0);
    expect(transfer.groups[0].total_expense).toBe(0);

    expect((await api.queryHistory({ kind: 'Adjustment' })).total_count).toBe(0);

    const gopayHistory = await api.queryHistory({ wallet_id: gopay.id });
    expect(gopayHistory.total_count).toBe(6);
    expect(
      gopayHistory.groups
        .flatMap((g) => g.transactions)
        .every((t) => t.wallet_name === 'GoPay' || t.to_wallet_name === 'GoPay'),
    ).toBe(true);

    const makanHistory = await api.queryHistory({ category_id: makan.id });
    expect(makanHistory.total_count).toBe(1);
    expect(makanHistory.groups[0].transactions[0].note).toBe('Warteg siang');

    const search = await api.queryHistory({ search: '  KOPI ' });
    expect(search.total_count).toBe(1);
    expect(search.groups[0].transactions[0].note).toBe('Es kopi susu');
    expect((await api.queryHistory({ search: 'zzz' })).total_count).toBe(0);

    const range = await api.queryHistory({ date_from: '2026-12-23', date_to: '2026-12-24' });
    expect(range.total_count).toBe(6);
    expect(range.groups.map((g) => g.date)).toEqual(['2026-12-24', '2026-12-23']);

    const since = await api.queryHistory({ date_from: '2026-12-24' });
    expect(since.total_count).toBe(3);

    const until = await api.queryHistory({ date_to: '2026-12-23' });
    expect(until.total_count).toBe(13);
    expect(until.groups.some((g) => g.date === '2026-12-24')).toBe(false);

    const combined = await api.queryHistory({
      kind: 'Expense',
      wallet_id: cash.id,
      search: 'warteg',
    });
    expect(combined.total_count).toBe(1);

    await expect(api.queryHistory({ date_from: '2026-13-40' })).rejects.toMatchObject({
      code: 'INVALID_DATE_FILTER',
    });
    await expect(
      api.queryHistory({ date_from: '2026-12-24', date_to: '2026-12-01' }),
    ).rejects.toMatchObject({ code: 'INVALID_DATE_RANGE' });
  });

  it('edit transaksi memperbarui saldo, total, dan ringkasan', async () => {
    const boot = await api.getBootstrap();
    const recent = boot.recent_transactions[0]; // Makan 25.000 Cash
    const cash = walletByName(boot.wallets, 'Cash');

    const updated = await api.updateTransaction(recent.id, {
      kind: 'Expense',
      amount: 40_000,
      wallet_id: cash.id,
      category_id: recent.category_id,
      note: 'Makan siang',
    });
    expect(updated).toMatchObject({
      id: recent.id,
      amount: 40_000,
      note: 'Makan siang',
      occurred_at: recent.occurred_at,
      created_at: recent.created_at,
    });

    let after = await api.getBootstrap();
    expect(walletByName(after.wallets, 'Cash').balance).toBe(435_000);
    expect(after.summary.total_balance).toBe(4_235_000);
    expect(after.summary.month_expense).toBe(965_000);

    const gaji = categoryByName(after.categories, 'Gaji', 'Income');
    await expect(
      api.updateTransaction(recent.id, {
        kind: 'Income',
        amount: 100_000,
        wallet_id: cash.id,
        category_id: recent.category_id,
      }),
    ).rejects.toMatchObject({ code: 'CATEGORY_KIND_MISMATCH' });

    // Ubah pengeluaran menjadi pemasukan.
    await api.updateTransaction(recent.id, {
      kind: 'Income',
      amount: 100_000,
      wallet_id: cash.id,
      category_id: gaji.id,
      note: 'Bonus',
    });
    after = await api.getBootstrap();
    expect(walletByName(after.wallets, 'Cash').balance).toBe(575_000);
    expect(after.summary.total_balance).toBe(4_375_000);
    expect(after.summary.month_income).toBe(5_300_000);
    expect(after.summary.month_expense).toBe(925_000);
    expect(after.recent_transactions[0]).toMatchObject({
      kind: 'Income',
      amount: 100_000,
      category_name: 'Gaji',
      note: 'Bonus',
    });
  });

  it('edit transfer mengubah nominal dan biaya admin sesuai selisih', async () => {
    const boot = await api.getBootstrap();
    const transfer = boot.recent_transactions.find((t) => t.kind === 'Transfer')!;

    const updated = await api.updateTransaction(transfer.id, {
      kind: 'Transfer',
      amount: 150_000,
      wallet_id: transfer.wallet_id,
      to_wallet_id: transfer.to_wallet_id,
      fee: 2_500,
      note: 'Pindah dana',
    });
    expect(updated).toMatchObject({ amount: 150_000, fee: 2_500, note: 'Pindah dana' });

    const after = await api.getBootstrap();
    expect(walletByName(after.wallets, 'BCA').balance).toBe(3_252_500);
    expect(walletByName(after.wallets, 'GoPay').balance).toBe(550_000);
    expect(after.summary.total_balance).toBe(4_252_500);
    expect(after.summary.month_income).toBe(5_200_000);
    expect(after.summary.month_expense).toBe(950_000);
  });

  it('edit koreksi saldo dan validasi input edit', async () => {
    const boot = await api.getBootstrap();
    const cash = walletByName(boot.wallets, 'Cash');
    const adjusted = await api.adjustWalletBalance(cash.id, 500_000);
    const adjustment = adjusted.transaction!;
    expect(adjustment.amount).toBe(50_000);

    const updated = await api.updateTransaction(adjustment.id, {
      kind: 'Adjustment',
      amount: -25_000,
      wallet_id: cash.id,
      note: 'Koreksi kas',
    });
    expect(updated).toMatchObject({ kind: 'Adjustment', amount: -25_000, note: 'Koreksi kas' });

    const after = await api.getBootstrap();
    expect(walletByName(after.wallets, 'Cash').balance).toBe(425_000);
    expect(after.summary.total_balance).toBe(4_225_000);

    await expect(
      api.updateTransaction(adjustment.id, {
        kind: 'Adjustment',
        amount: 0,
        wallet_id: cash.id,
      }),
    ).rejects.toMatchObject({ code: 'INVALID_AMOUNT' });

    await expect(
      api.updateTransaction('tidak-ada', {
        kind: 'Expense',
        amount: 1_000,
        wallet_id: cash.id,
      }),
    ).rejects.toMatchObject({ code: 'TRANSACTION_NOT_FOUND' });

    await expect(
      api.updateTransaction(adjustment.id, {
        kind: 'Expense',
        amount: 0,
        wallet_id: cash.id,
      }),
    ).rejects.toMatchObject({ code: 'INVALID_AMOUNT' });
  });
});
