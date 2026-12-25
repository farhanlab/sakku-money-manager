import { beforeEach, describe, expect, it } from 'vitest';
import { api } from '../services/api';
import { app } from './app-state.svelte';

describe('app store', () => {
  beforeEach(async () => {
    await api.resetMockData();
    app.closeSheet();
    app.dismissToast();
    await app.load();
  });

  it('hapus transaksi menampilkan toast Urungkan dan mengembalikan saldo saat diurungkan', async () => {
    const tx = app.bootstrap!.recent_transactions[0];

    await app.deleteTransactionWithUndo(tx);

    expect(app.toast?.message).toBe('Transaksi dihapus');
    expect(app.toast?.actionLabel).toBe('Urungkan');
    expect(app.bootstrap?.summary.total_balance).toBe(4_275_000);
    expect(app.bootstrap?.recent_transactions.some((t) => t.id === tx.id)).toBe(false);

    await app.toast?.onaction?.();

    expect(app.bootstrap?.summary.total_balance).toBe(4_250_000);
    expect(app.bootstrap?.recent_transactions[0].id).toBe(tx.id);
    expect(app.toast?.message).toBe('Transaksi dikembalikan.');
  });

  it('membuka lembar ubah lalu menyimpan perubahan transaksi', async () => {
    const tx = app.bootstrap!.recent_transactions[0];

    app.openEditSheet(tx);
    expect(app.sheetOpen).toBe(true);
    expect(app.editingTransaction?.id).toBe(tx.id);

    await app.updateTransaction(tx.id, {
      kind: 'Expense',
      amount: 30_000,
      wallet_id: tx.wallet_id,
      category_id: tx.category_id,
      note: 'Warteg malam',
    });

    expect(app.sheetOpen).toBe(false);
    expect(app.editingTransaction).toBeNull();
    expect(app.toast?.message).toBe('Perubahan tersimpan.');
    expect(app.bootstrap?.summary.total_balance).toBe(4_245_000);
    expect(app.bootstrap?.recent_transactions[0]).toMatchObject({
      amount: 30_000,
      note: 'Warteg malam',
    });
  });
});
