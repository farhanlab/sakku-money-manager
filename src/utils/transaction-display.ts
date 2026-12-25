import type { TransactionView } from '../services/api';

type TransactionLike = Pick<
  TransactionView,
  'kind' | 'category_name' | 'category_icon' | 'category_color' | 'note' | 'wallet_name' | 'to_wallet_name'
>;

export function transactionTitle(tx: TransactionLike): string {
  if (tx.kind === 'Transfer') return 'Transfer';
  if (tx.kind === 'Adjustment') return 'Koreksi Saldo';
  return tx.category_name ?? 'Tanpa kategori';
}

export function transactionSubtitle(tx: TransactionLike): string {
  if (tx.kind === 'Transfer') {
    const route = `${tx.wallet_name} ke ${tx.to_wallet_name ?? 'Dompet terhapus'}`;
    return tx.note ? `${route} · ${tx.note}` : route;
  }
  return [tx.note, tx.wallet_name].filter(Boolean).join(' · ');
}

export function transactionIcon(tx: TransactionLike): string {
  if (tx.kind === 'Transfer') return 'transfer';
  if (tx.kind === 'Adjustment') return 'more';
  return tx.category_icon ?? 'more';
}

export function transactionColor(tx: TransactionLike): string {
  if (tx.kind === 'Transfer') return 'transfer';
  if (tx.kind === 'Adjustment') return 'secondary';
  return tx.category_color ?? 'primary';
}
