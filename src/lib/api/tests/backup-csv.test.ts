import { describe, expect, it } from 'vitest';
import { api } from '../index';
import { categoryByName, setupMockApi, walletByName } from './helpers';

setupMockApi();

describe('mock API Sakku — backup-csv', () => {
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
});
