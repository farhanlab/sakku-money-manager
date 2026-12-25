import { fireEvent, render, screen } from '@testing-library/svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api, type TransactionUpdateInput } from '../../core/data/api';
import TransactionSheet from './TransactionSheet.svelte';

describe('TransactionSheet', () => {
  beforeEach(async () => {
    await api.resetMockData();
  });

  it('menyimpan pengeluaran dengan nominal integer dan kategori terpilih', async () => {
    const boot = await api.getBootstrap();
    const onsave = vi.fn<(input: TransactionUpdateInput) => Promise<void>>().mockResolvedValue(undefined);
    const onclose = vi.fn();

    render(TransactionSheet, {
      wallets: boot.wallets,
      categories: boot.categories,
      lastWalletId: boot.settings.last_wallet_id,
      onsave,
      onclose,
    });

    await fireEvent.click(screen.getByRole('button', { name: '2' }));
    await fireEvent.click(screen.getByRole('button', { name: '5' }));
    await fireEvent.click(screen.getByRole('button', { name: '000' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Simpan Transaksi' }));

    expect(onsave).toHaveBeenCalledTimes(1);
    const input = onsave.mock.calls[0][0];
    expect(input.kind).toBe('Expense');
    expect(input.amount).toBe(25_000);
    expect(input.wallet_id).toBe(boot.wallets.find((w) => w.name === 'Cash')?.id);
    expect(input.category_id).toBe(boot.categories.find((c) => c.name === 'Makan')?.id);
    expect(input.to_wallet_id).toBeNull();
    expect(input.fee).toBe(0);
    expect(onclose).not.toHaveBeenCalled();
  });

  it('mengisi nominal preset dan dompet pilihan dari widget', async () => {
    const boot = await api.getBootstrap();
    const onsave = vi.fn<(input: TransactionUpdateInput) => Promise<void>>().mockResolvedValue(undefined);
    const bca = boot.wallets.find((w) => w.name === 'BCA');
    if (!bca) throw new Error('Dompet BCA tidak ada');

    render(TransactionSheet, {
      wallets: boot.wallets,
      categories: boot.categories,
      lastWalletId: boot.settings.last_wallet_id,
      initialAmount: 25_000,
      initialWalletId: bca.id,
      onsave,
      onclose: vi.fn(),
    });

    await fireEvent.click(screen.getByRole('button', { name: 'Simpan Transaksi' }));

    expect(onsave).toHaveBeenCalledTimes(1);
    expect(onsave.mock.calls[0][0].amount).toBe(25_000);
    expect(onsave.mock.calls[0][0].wallet_id).toBe(bca.id);
  });

  it('menolak nominal kosong dan menampilkan pesan lugas', async () => {
    const boot = await api.getBootstrap();
    const onsave = vi.fn().mockResolvedValue(undefined);

    render(TransactionSheet, {
      wallets: boot.wallets,
      categories: boot.categories,
      lastWalletId: boot.settings.last_wallet_id,
      onsave,
      onclose: vi.fn(),
    });

    await fireEvent.click(screen.getByRole('button', { name: 'Simpan Transaksi' }));

    expect(onsave).not.toHaveBeenCalled();
    expect(await screen.findByText('Nominal wajib lebih dari 0.')).toBeTruthy();
  });

  it('menampilkan peringatan saldo minus saat pengeluaran melebihi saldo dompet', async () => {
    const boot = await api.getBootstrap();
    const onsave = vi.fn().mockResolvedValue(undefined);

    render(TransactionSheet, {
      wallets: boot.wallets,
      categories: boot.categories,
      lastWalletId: boot.wallets.find((w) => w.name === 'Cash')?.id ?? null,
      onsave,
      onclose: vi.fn(),
    });

    for (const key of ['9', '0', '0', '000']) {
      await fireEvent.click(screen.getByRole('button', { name: key }));
    }

    expect(
      await screen.findByText('Saldo dompet bakal minus. Tetap bisa disimpan.'),
    ).toBeTruthy();
  });

  it('tab Transfer menampilkan dompet tujuan dan biaya admin', async () => {
    const boot = await api.getBootstrap();
    const onsave = vi.fn<(input: TransactionUpdateInput) => Promise<void>>().mockResolvedValue(undefined);

    render(TransactionSheet, {
      wallets: boot.wallets,
      categories: boot.categories,
      lastWalletId: boot.wallets.find((w) => w.name === 'BCA')?.id ?? null,
      onsave,
      onclose: vi.fn(),
    });

    await fireEvent.click(screen.getByRole('tab', { name: 'Transfer' }));

    expect(screen.getByText('Ke dompet:')).toBeTruthy();
    expect(screen.getByLabelText('Biaya admin (opsional)')).toBeTruthy();
    expect(screen.queryByRole('group', { name: 'Kategori' })).toBeNull();

    await fireEvent.click(screen.getByRole('button', { name: '1' }));
    await fireEvent.click(screen.getByRole('button', { name: '000' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Simpan Transaksi' }));

    expect(onsave).toHaveBeenCalledTimes(1);
    const input = onsave.mock.calls[0][0];
    expect(input.kind).toBe('Transfer');
    expect(input.amount).toBe(1000);
    expect(input.wallet_id).toBe(boot.wallets.find((w) => w.name === 'BCA')?.id);
    expect(input.to_wallet_id).toBe(boot.wallets.find((w) => w.name === 'Cash')?.id);
    expect(input.fee).toBe(0);
    expect(input.category_id).toBeNull();
  });

  it('mode ubah mengisi form dari transaksi lama lalu menyimpan perubahan', async () => {
    const boot = await api.getBootstrap();
    const tx = boot.recent_transactions[0]; // Makan 25.000 Cash
    const onsave = vi
      .fn<(input: TransactionUpdateInput) => Promise<void>>()
      .mockResolvedValue(undefined);
    const ondelete = vi.fn();

    render(TransactionSheet, {
      transaction: tx,
      wallets: boot.wallets,
      categories: boot.categories,
      lastWalletId: boot.settings.last_wallet_id,
      onsave,
      onclose: vi.fn(),
      ondelete,
    });

    expect(screen.getByRole('heading', { name: 'Ubah Transaksi' })).toBeTruthy();
    expect(screen.getByLabelText('Nominal').textContent).toContain('Rp 25.000');
    expect((screen.getByLabelText('Catatan (opsional)') as HTMLInputElement).value).toBe(
      'Warteg siang',
    );

    // Ubah nominal dari 25.000 menjadi 30.000.
    for (let i = 0; i < 5; i += 1) {
      await fireEvent.click(screen.getByRole('button', { name: 'Hapus angka' }));
    }
    await fireEvent.click(screen.getByRole('button', { name: '3' }));
    await fireEvent.click(screen.getByRole('button', { name: '0' }));
    await fireEvent.click(screen.getByRole('button', { name: '000' }));

    await fireEvent.click(screen.getByRole('button', { name: 'Simpan Perubahan' }));

    expect(onsave).toHaveBeenCalledTimes(1);
    expect(onsave.mock.calls[0][0]).toMatchObject({
      kind: 'Expense',
      amount: 30_000,
      wallet_id: tx.wallet_id,
      category_id: tx.category_id,
      note: 'Warteg siang',
      occurred_at: tx.occurred_at,
    });

    await fireEvent.click(screen.getByRole('button', { name: 'Hapus Transaksi' }));
    expect(ondelete).toHaveBeenCalledTimes(1);
  });

  it('mode ubah koreksi saldo lama memilih arah Kurangi/Tambah dan mengirim nominal bertanda', async () => {
    const bootBefore = await api.getBootstrap();
    const cash = bootBefore.wallets.find((w) => w.name === 'Cash')!;
    await api.adjustWalletBalance(cash.id, 500_000);
    const boot = await api.getBootstrap();
    const tx = (await api.getTransactions()).find((t) => t.kind === 'Adjustment')!;
    expect(tx.amount).toBe(50_000);

    const onsave = vi
      .fn<(input: TransactionUpdateInput) => Promise<void>>()
      .mockResolvedValue(undefined);

    render(TransactionSheet, {
      transaction: tx,
      wallets: boot.wallets,
      categories: boot.categories,
      onsave,
      onclose: vi.fn(),
    });

    expect(screen.getByRole('tablist', { name: 'Arah koreksi saldo' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Tambah' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByLabelText('Nominal').textContent).toContain('+ Rp 50.000');
    expect(screen.queryByRole('group', { name: 'Kategori' })).toBeNull();

    await fireEvent.click(screen.getByRole('tab', { name: 'Kurangi' }));
    expect(screen.getByLabelText('Nominal').textContent).toContain('- Rp 50.000');

    await fireEvent.click(screen.getByRole('button', { name: 'Simpan Perubahan' }));

    expect(onsave).toHaveBeenCalledTimes(1);
    expect(onsave.mock.calls[0][0]).toMatchObject({
      kind: 'Adjustment',
      amount: -50_000,
      wallet_id: cash.id,
      category_id: null,
      occurred_at: tx.occurred_at,
    });
  });
});
