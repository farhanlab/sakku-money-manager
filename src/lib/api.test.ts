import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  MAX_NOTE_LENGTH,
  SakkuApiError,
  api,
  type Category,
  type WalletWithBalance,
} from './api';

function walletByName(wallets: WalletWithBalance[], name: string): WalletWithBalance {
  const found = wallets.find((w) => w.name === name);
  if (!found) throw new Error(`Dompet ${name} tidak ada`);
  return found;
}

function categoryByName(categories: Category[], name: string, kind: Category['kind']): Category {
  const found = categories.find((c) => c.name === name && c.kind === kind);
  if (!found) throw new Error(`Kategori ${kind} ${name} tidak ada`);
  return found;
}

describe('mock API Sakku', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 24, 15, 0, 0));
    await api.resetMockData();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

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

  it('menambah dompet baru dan menolak nama yang sudah dipakai', async () => {
    const before = await api.getBootstrap();
    const created = await api.createWallet({
      name: '  DANA  ',
      initial_balance: 125_000,
      icon: 'ewallet',
      color: 'transfer',
    });
    expect(created.name).toBe('DANA');
    expect(created.sort_order).toBe(3);
    expect(created.archived_at).toBeNull();

    const after = await api.getBootstrap();
    expect(after.wallets.map((w) => w.name)).toEqual(['Cash', 'BCA', 'GoPay', 'DANA']);
    expect(walletByName(after.wallets, 'DANA').balance).toBe(125_000);
    expect(after.summary.total_balance).toBe(4_375_000);
    expect(after.summary.active_wallet_count).toBe(4);

    await expect(
      api.createWallet({ name: 'cash', initial_balance: 0, icon: 'cash', color: 'income' }),
    ).rejects.toMatchObject({ code: 'WALLET_NAME_TAKEN' });
    await expect(
      api.createWallet({ name: '   ', initial_balance: 0, icon: 'cash', color: 'income' }),
    ).rejects.toMatchObject({ code: 'WALLET_NAME_REQUIRED' });
    await expect(
      api.createWallet({ name: 'X', initial_balance: -1, icon: 'cash', color: 'income' }),
    ).rejects.toMatchObject({ code: 'INVALID_INITIAL_BALANCE' });
    await expect(
      api.createWallet({ name: 'Y', initial_balance: 1.5, icon: 'cash', color: 'income' }),
    ).rejects.toMatchObject({ code: 'INVALID_INITIAL_BALANCE' });
    await expect(
      api.createWallet({ name: 'Z', initial_balance: 0, icon: 'cash', color: 'pelangi' }),
    ).rejects.toMatchObject({ code: 'INVALID_COLOR' });

    expect((await api.getBootstrap()).summary.total_balance).toBe(before.summary.total_balance + 125_000);
  });

  it('mengubah dompet: saldo awal langsung mengubah saldo dan total', async () => {
    const boot = await api.getBootstrap();
    const cash = walletByName(boot.wallets, 'Cash');
    const bca = walletByName(boot.wallets, 'BCA');

    const updated = await api.updateWallet(cash.id, {
      name: 'Uang Tunai',
      initial_balance: 500_000,
      icon: 'wallet',
      color: 'primary',
    });
    expect(updated.name).toBe('Uang Tunai');

    const after = await api.getBootstrap();
    expect(walletByName(after.wallets, 'Uang Tunai').balance).toBe(650_000);
    expect(after.summary.total_balance).toBe(4_450_000);

    await expect(
      api.updateWallet(bca.id, {
        name: 'uang tunai',
        initial_balance: 1_000_000,
        icon: 'bank',
        color: 'transfer',
      }),
    ).rejects.toMatchObject({ code: 'WALLET_NAME_TAKEN' });

    const same = await api.updateWallet(bca.id, {
      name: 'BCA',
      initial_balance: 1_000_000,
      icon: 'bank',
      color: 'transfer',
    });
    expect(same.name).toBe('BCA');
  });

  it('hapus dompet tanpa transaksi: hilang permanen', async () => {
    const dana = await api.createWallet({
      name: 'DANA',
      initial_balance: 0,
      icon: 'ewallet',
      color: 'transfer',
    });

    const info = await api.getWalletDeletionInfo(dana.id);
    expect(info).toMatchObject({
      wallet_name: 'DANA',
      has_transactions: false,
      has_balance: false,
      will_archive: false,
    });
    expect(info.other_wallets.map((w) => w.name)).toEqual(['Cash', 'BCA', 'GoPay']);

    const result = await api.deleteWallet({ wallet_id: dana.id });
    expect(result).toEqual({ archived: false, transferred_amount: 0 });

    const after = await api.getBootstrap();
    expect(after.wallets.some((w) => w.id === dana.id)).toBe(false);
    expect(after.summary.total_balance).toBe(4_250_000);
  });

  it('hapus dompet bersaldo: saldo bisa dipindah dulu ke dompet lain', async () => {
    const before = await api.getBootstrap();
    const cash = walletByName(before.wallets, 'Cash');
    const shopee = await api.createWallet({
      name: 'ShopeePay',
      initial_balance: 75_000,
      icon: 'ewallet',
      color: 'expense',
    });

    const info = await api.getWalletDeletionInfo(shopee.id);
    expect(info).toMatchObject({
      balance: 75_000,
      has_balance: true,
      has_transactions: false,
      will_archive: false,
    });

    const result = await api.deleteWallet({
      wallet_id: shopee.id,
      transfer_to_wallet_id: cash.id,
    });
    expect(result).toEqual({ archived: true, transferred_amount: 75_000 });

    const after = await api.getBootstrap();
    expect(after.wallets.some((w) => w.id === shopee.id)).toBe(false);
    expect(walletByName(after.wallets, 'Cash').balance).toBe(525_000);
    expect(after.summary.total_balance).toBe(4_325_000);
    expect(after.recent_transactions[0].kind).toBe('Transfer');
    expect(after.recent_transactions[0].note).toBe('Pindah saldo sebelum hapus');

    const history = await api.getTransactions();
    expect(history.some((t) => t.wallet_id === shopee.id || t.to_wallet_id === shopee.id)).toBe(
      true,
    );
  });

  it('hapus dompet bertransaksi: diarsipkan, riwayat tetap ada, total berkurang', async () => {
    const before = await api.getBootstrap();
    const gopay = walletByName(before.wallets, 'GoPay');

    const info = await api.getWalletDeletionInfo(gopay.id);
    expect(info.has_transactions).toBe(true);
    expect(info.transaction_count).toBe(6);
    expect(info.will_archive).toBe(true);
    expect(info.has_balance).toBe(true);

    const result = await api.deleteWallet({ wallet_id: gopay.id });
    expect(result).toEqual({ archived: true, transferred_amount: 0 });

    const after = await api.getBootstrap();
    expect(after.wallets.map((w) => w.name)).toEqual(['Cash', 'BCA']);
    expect(after.summary.total_balance).toBe(3_650_000);
    expect(after.summary.active_wallet_count).toBe(2);

    const history = await api.getTransactions();
    expect(history.some((t) => t.wallet_name === 'GoPay')).toBe(true);
  });

  it('koreksi saldo mencatat selisih positif, negatif, dan tanpa selisih', async () => {
    const boot = await api.getBootstrap();
    const cash = walletByName(boot.wallets, 'Cash');

    const preview = await api.previewAdjustment(cash.id, 500_000);
    expect(preview).toMatchObject({
      current_balance: 450_000,
      actual_balance: 500_000,
      difference: 50_000,
      will_change: true,
    });

    const positive = await api.adjustWalletBalance(cash.id, 500_000);
    expect(positive.difference).toBe(50_000);
    expect(positive.transaction?.kind).toBe('Adjustment');
    expect(positive.transaction?.amount).toBe(50_000);
    expect(positive.transaction?.category_id).toBeNull();

    let after = await api.getBootstrap();
    expect(walletByName(after.wallets, 'Cash').balance).toBe(500_000);
    expect(after.summary.total_balance).toBe(4_300_000);
    expect(after.summary.month_expense).toBe(950_000);
    expect(after.summary.month_income).toBe(5_200_000);

    const negative = await api.adjustWalletBalance(cash.id, 425_000);
    expect(negative.difference).toBe(-75_000);
    expect(negative.transaction?.amount).toBe(-75_000);

    after = await api.getBootstrap();
    expect(walletByName(after.wallets, 'Cash').balance).toBe(425_000);
    expect(after.summary.total_balance).toBe(4_225_000);

    const unchanged = await api.adjustWalletBalance(cash.id, 425_000);
    expect(unchanged).toEqual({ transaction: null, difference: 0 });

    await expect(api.adjustWalletBalance(cash.id, -1)).rejects.toMatchObject({
      code: 'INVALID_ACTUAL_BALANCE',
    });
  });

  it('startFreshInstall menyiapkan instalasi baru tanpa dompet dan belum onboarding', async () => {
    await api.startFreshInstall();
    const boot = await api.getBootstrap();

    expect(boot.settings).toMatchObject({
      nickname: '',
      onboarded: false,
      privacy_mode: 'Hidden',
      last_wallet_id: null,
    });
    expect(boot.wallets).toEqual([]);
    expect(boot.recent_transactions).toEqual([]);
    expect(boot.categories.filter((c) => c.kind === 'Expense')).toHaveLength(7);
    expect(boot.categories.filter((c) => c.kind === 'Income')).toHaveLength(5);
    expect(boot.summary.total_balance).toBe(0);
    expect(boot.summary.active_wallet_count).toBe(0);

    const wallet = await api.createWallet({
      name: 'DANA',
      initial_balance: 50_000,
      icon: 'ewallet',
      color: 'transfer',
    });
    await api.updateSettings({ nickname: 'Rani', onboarded: true });

    const after = await api.getBootstrap();
    expect(after.settings).toMatchObject({
      nickname: 'Rani',
      onboarded: true,
      last_wallet_id: wallet.id,
    });
    expect(after.wallets).toHaveLength(1);
    expect(after.wallets[0]).toMatchObject({ name: 'DANA', balance: 50_000 });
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

  it('kelola kategori: tambah, ubah, dan arsipkan yang sudah dipakai', async () => {
    const created = await api.createCategory({
      name: '  Kopi  ',
      kind: 'Expense',
      icon: 'drink',
      color: 'secondary',
    });
    expect(created).toMatchObject({
      name: 'Kopi',
      kind: 'Expense',
      icon: 'drink',
      color: 'secondary',
      archived_at: null,
    });

    let categories = await api.getCategories();
    expect(categories.filter((c) => c.kind === 'Expense')).toHaveLength(8);

    await expect(
      api.createCategory({ name: 'kopi', kind: 'Expense', icon: 'drink', color: 'primary' }),
    ).rejects.toMatchObject({ code: 'CATEGORY_NAME_TAKEN' });
    await expect(
      api.createCategory({ name: '   ', kind: 'Expense', icon: 'drink', color: 'primary' }),
    ).rejects.toMatchObject({ code: 'CATEGORY_NAME_REQUIRED' });
    await expect(
      api.createCategory({ name: 'Teh', kind: 'Expense', icon: 'drink', color: 'pelangi' }),
    ).rejects.toMatchObject({ code: 'INVALID_COLOR' });

    // Nama sama di jenis berbeda tetap boleh.
    const incomeKopi = await api.createCategory({
      name: 'Kopi',
      kind: 'Income',
      icon: 'gift',
      color: 'income',
    });
    expect(incomeKopi.kind).toBe('Income');

    const renamed = await api.updateCategory(created.id, {
      name: 'Kopi Susu',
      icon: 'drink',
      color: 'primary',
    });
    expect(renamed).toMatchObject({ name: 'Kopi Susu', color: 'primary' });

    const makan = categoryByName(categories, 'Makan', 'Expense');
    await expect(
      api.updateCategory(created.id, { name: 'makan', icon: 'drink', color: 'primary' }),
    ).rejects.toMatchObject({ code: 'CATEGORY_NAME_TAKEN' });

    // Kategori belum terpakai: hilang permanen.
    const unusedInfo = await api.getCategoryDeletionInfo(created.id);
    expect(unusedInfo).toMatchObject({ transaction_count: 0, will_archive: false });
    expect(await api.deleteCategory(created.id)).toEqual({ archived: false });
    categories = await api.getCategories();
    expect(categories.some((c) => c.id === created.id)).toBe(false);

    // Kategori terpakai: diarsipkan, riwayat tetap menampilkan namanya.
    const usedInfo = await api.getCategoryDeletionInfo(makan.id);
    expect(usedInfo).toMatchObject({ transaction_count: 1, will_archive: true });
    expect(await api.deleteCategory(makan.id)).toEqual({ archived: true });

    categories = await api.getCategories();
    expect(categories.some((c) => c.id === makan.id)).toBe(false);
    const history = await api.getTransactions();
    const warteg = history.find((t) => t.note === 'Warteg siang')!;
    expect(warteg.category_name).toBe('Makan');

    // Nama kategori yang sudah diarsipkan boleh dibuat lagi.
    const again = await api.createCategory({
      name: 'Makan',
      kind: 'Expense',
      icon: 'food',
      color: 'primary',
    });
    expect(again.id).not.toBe(makan.id);
  });

  it('cadangkan, validasi, lalu pulihkan seluruh data dari JSON', async () => {
    const json = await api.exportBackup();
    const parsed = JSON.parse(json);
    expect(parsed.schema_version).toBe(1);
    expect(parsed.wallets).toHaveLength(3);
    expect(parsed.transactions).toHaveLength(16);
    expect(parsed.settings.nickname).toBe('Farhan');

    const preview = await api.previewBackup(json);
    expect(preview).toEqual({
      schema_version: 1,
      nickname: 'Farhan',
      wallet_count: 3,
      active_wallet_count: 3,
      category_count: 12,
      transaction_count: 16,
    });

    // Ubah isi cadangan: nama, mode saldo, dan tambah dompet DANA.
    parsed.settings.nickname = 'Rani';
    parsed.settings.privacy_mode = 'Visible';
    parsed.wallets.push({
      id: '00000000-0099-4000-8000-000000000099',
      name: 'DANA',
      initial_balance: 100_000,
      icon: 'ewallet',
      color: 'transfer',
      sort_order: 3,
      archived_at: null,
      created_at: new Date(2026, 11, 24, 9, 0, 0).toISOString(),
    });
    const modified = JSON.stringify(parsed);
    expect(await api.previewBackup(modified)).toMatchObject({
      nickname: 'Rani',
      wallet_count: 4,
      active_wallet_count: 4,
      transaction_count: 16,
    });

    // Rusak data saat ini dulu, lalu pulihkan.
    await api.updateSettings({ nickname: 'Lain', theme: 'Dark' });
    await api.createCategory({ name: 'Kopi', kind: 'Expense', icon: 'drink', color: 'secondary' });

    await api.restoreBackup(modified);

    const boot = await api.getBootstrap();
    expect(boot.settings).toMatchObject({
      nickname: 'Rani',
      privacy_mode: 'Visible',
      theme: 'Light',
      onboarded: true,
    });
    expect(boot.wallets.map((w) => w.name)).toEqual(['Cash', 'BCA', 'GoPay', 'DANA']);
    expect(walletByName(boot.wallets, 'DANA').balance).toBe(100_000);
    expect(boot.summary.total_balance).toBe(4_350_000);
    expect(boot.categories.some((c) => c.name === 'Kopi')).toBe(false);
    expect(boot.categories).toHaveLength(12);
    expect(boot.recent_transactions).toHaveLength(5);
  });

  it('menolak file cadangan tidak valid dengan pesan yang lugas', async () => {
    const json = await api.exportBackup();

    await expect(api.previewBackup('bukan json')).rejects.toMatchObject({
      code: 'BACKUP_INVALID_JSON',
      message: 'File bukan JSON yang valid.',
    });
    await expect(api.previewBackup('{}')).rejects.toMatchObject({ code: 'BACKUP_NOT_SAKKU' });

    const wrongVersion = JSON.parse(json);
    wrongVersion.schema_version = 99;
    await expect(api.previewBackup(JSON.stringify(wrongVersion))).rejects.toMatchObject({
      code: 'BACKUP_VERSION_UNSUPPORTED',
    });

    const missingWallet = JSON.parse(json);
    missingWallet.transactions[0].wallet_id = 'tidak-ada';
    await expect(api.previewBackup(JSON.stringify(missingWallet))).rejects.toMatchObject({
      code: 'BACKUP_CONTENT_INVALID',
    });

    const negativeExpense = JSON.parse(json);
    negativeExpense.transactions[0].amount = -25_000;
    await expect(api.previewBackup(JSON.stringify(negativeExpense))).rejects.toMatchObject({
      code: 'BACKUP_CONTENT_INVALID',
    });

    const badSettings = JSON.parse(json);
    badSettings.settings.month_start_day = 31;
    await expect(api.previewBackup(JSON.stringify(badSettings))).rejects.toMatchObject({
      code: 'BACKUP_CONTENT_INVALID',
    });

    const boot = await api.getBootstrap();
    expect(boot.settings.nickname).toBe('Farhan');
    expect(boot.summary.total_balance).toBe(4_250_000);
  });

  it('ekspor CSV berisi header, urutan kronologis, dan escaping yang benar', async () => {
    const boot = await api.getBootstrap();
    const cash = walletByName(boot.wallets, 'Cash');
    const makan = categoryByName(boot.categories, 'Makan', 'Expense');

    await api.createTransaction({
      kind: 'Expense',
      amount: 12_000,
      wallet_id: cash.id,
      category_id: makan.id,
      note: 'Kopi, "enak"\nsekali',
      occurred_at: new Date(2026, 11, 24, 13, 0, 0).toISOString(),
    });

    const csv = await api.exportTransactionsCsv();
    expect(csv.split('\r\n')[0]).toBe(
      'Tanggal,Waktu,Jenis,Kategori,Dompet,Nominal,Catatan',
    );
    expect(csv).toContain(
      '2026-12-24,13:00,Pengeluaran,Makan,Cash,12000,"Kopi, ""enak""\nsekali"',
    );
    expect(csv).toContain('2026-12-24,12:15,Pengeluaran,Makan,Cash,25000,Warteg siang');
    expect(csv).toContain('2026-12-23,16:40,Pemasukan,Gaji,BCA,1500000,Freelance desain');
    expect(csv).toContain('2026-12-23,14:10,Transfer,,BCA ke GoPay,200000,');
    expect(csv.indexOf('2026-11-15,17:30')).toBeGreaterThan(0);
    expect(csv.indexOf('2026-11-15,17:30')).toBeLessThan(csv.indexOf('2026-12-24,12:15'));
  });

  it('mencatat waktu cadangan terakhir dan mempertahankannya di file cadangan', async () => {
    expect((await api.getBootstrap()).settings.last_backup_at).toBeNull();
    const settings = await api.markBackupSaved();
    expect(settings.last_backup_at).toBe(new Date().toISOString());
    expect((await api.getBootstrap()).settings.last_backup_at).toBe(settings.last_backup_at);
    const parsed = JSON.parse(await api.exportBackup());
    expect(parsed.settings.last_backup_at).toBe(settings.last_backup_at);
    const preview = await api.previewBackup(JSON.stringify(parsed));
    expect(preview.nickname).toBe('Farhan');
  });

  it('deleteAllData menghapus semua data dan kembali ke instalasi baru', async () => {
    await api.markBackupSaved();
    await api.deleteAllData();
    const boot = await api.getBootstrap();

    expect(boot.settings).toMatchObject({
      nickname: '',
      onboarded: false,
      privacy_mode: 'Hidden',
      month_start_day: 1,
      last_wallet_id: null,
      last_backup_at: null,
    });
    const widgetStored = localStorage.getItem('sakku.widget.v1') ?? '';
    expect(widgetStored).toContain('"balance":null');
    expect(widgetStored).not.toContain('4.250.000');
    expect(widgetStored).not.toContain('4250000');
    expect(boot.wallets).toEqual([]);
    expect(boot.recent_transactions).toEqual([]);
    expect(boot.categories).toHaveLength(12);
    expect(boot.summary.total_balance).toBe(0);
  });

  it('snapshot widget aman saat tersembunyi dan berisi nominal saat terbuka', async () => {
    const hidden = await api.getWidgetSnapshot();
    expect(hidden).toMatchObject({
      date_key: '2026-12-24',
      privacy_mode: 'Hidden',
      theme: 'Light',
      nickname: 'Farhan',
      balance: null,
      balance_text: 'Rp ••••••••',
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
    expect(storedHidden).toContain('Rp ••••••••');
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
      balance_text: 'Rp ••••••••',
      today_expense: null,
      today_expense_text: 'Rp ••••••',
      contains_sensitive_amounts: false,
    });
    expect(localStorage.getItem('sakku.widget.v1') ?? '').not.toContain('4.245.000');
  });

  it('lancar memproses 10.000 transaksi untuk bootstrap, riwayat, CSV, dan widget', async () => {
    await api.seedStressData(10_000);

    const t0 = performance.now();
    const boot = await api.getBootstrap();
    const tBootstrap = performance.now() - t0;

    const t1 = performance.now();
    const history = await api.queryHistory();
    const tHistory = performance.now() - t1;

    const t2 = performance.now();
    const csv = await api.exportTransactionsCsv();
    const tCsv = performance.now() - t2;

    const t3 = performance.now();
    const snapshot = await api.getWidgetSnapshot();
    const tWidget = performance.now() - t3;

    expect(boot.recent_transactions).toHaveLength(5);
    expect(boot.wallets[0].balance).toBeGreaterThan(0);
    expect(history.total_count).toBe(10_000);
    expect(history.groups.length).toBeGreaterThan(1);
    expect(csv.split('\r\n')).toHaveLength(10_001);
    expect(snapshot).toMatchObject({
      balance_text: 'Rp ••••••••',
      contains_sensitive_amounts: false,
    });

    // Ambang longgar untuk CI; di mesin lokal biasanya jauh di bawah ini.
    expect(tBootstrap).toBeLessThan(2_000);
    expect(tHistory).toBeLessThan(3_000);
    expect(tCsv).toBeLessThan(4_000);
    expect(tWidget).toBeLessThan(2_000);
  }, 30_000);
});
