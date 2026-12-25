import { describe, expect, it } from 'vitest';
import {
  transactionColor,
  transactionIcon,
  transactionSubtitle,
  transactionTitle,
} from './transaction-display';

const base = {
  category_name: 'Makan',
  category_icon: 'food',
  category_color: 'primary',
  note: 'Warteg siang',
  wallet_name: 'Cash',
  to_wallet_name: null,
};

describe('label transaksi', () => {
  it('pengeluaran memakai nama kategori, catatan, dan dompet', () => {
    const tx = { ...base, kind: 'Expense' as const };
    expect(transactionTitle(tx)).toBe('Makan');
    expect(transactionSubtitle(tx)).toBe('Warteg siang · Cash');
    expect(transactionIcon(tx)).toBe('food');
    expect(transactionColor(tx)).toBe('primary');
  });

  it('pengeluaran tanpa catatan hanya menampilkan dompet', () => {
    const tx = { ...base, kind: 'Expense' as const, note: null };
    expect(transactionSubtitle(tx)).toBe('Cash');
  });

  it('transfer memakai rute dompet asal ke tujuan', () => {
    const tx = {
      ...base,
      kind: 'Transfer' as const,
      category_name: null,
      category_icon: null,
      category_color: null,
      note: null,
      wallet_name: 'BCA',
      to_wallet_name: 'GoPay',
    };
    expect(transactionTitle(tx)).toBe('Transfer');
    expect(transactionSubtitle(tx)).toBe('BCA ke GoPay');
    expect(transactionIcon(tx)).toBe('transfer');
    expect(transactionColor(tx)).toBe('transfer');
  });

  it('koreksi saldo lama memakai label dan ikon sendiri', () => {
    const tx = { ...base, kind: 'Adjustment' as const, note: null };
    expect(transactionTitle(tx)).toBe('Koreksi Saldo');
    expect(transactionSubtitle(tx)).toBe('Cash');
    expect(transactionIcon(tx)).toBe('more');
    expect(transactionColor(tx)).toBe('secondary');
  });
});
