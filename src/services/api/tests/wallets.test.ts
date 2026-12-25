import { describe, expect, it } from 'vitest';
import { api } from '../index';
import { setupMockApi, walletByName } from './helpers';

setupMockApi();

describe('mock API Sakku — wallets', () => {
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
});
