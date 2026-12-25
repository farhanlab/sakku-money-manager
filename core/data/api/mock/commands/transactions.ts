import { toDateKey } from '../../../../domain/format';
import {
  MAX_NOTE_LENGTH,
  MAX_TRANSACTION_AMOUNT,
  SakkuApiError,
  type BootstrapData,
  type HistoryDayGroup,
  type HistoryFilter,
  type HistoryResult,
  type OverdraftCheck,
  type Summary,
  type Transaction,
  type TransactionInput,
  type TransactionUpdateInput,
  type TransactionView,
} from '../../../../domain/types';
import { newUuid } from '../ids';
import {
  activeCategories,
  checkedAdd,
  computeSummary,
  computeWalletBalance,
  requireDateKey,
  sortTransactions,
  toTransactionView,
  validateInput,
  walletsWithBalance,
} from '../ledger';
import { getState, persist } from '../storage';
import { deepClone } from '../utils';

export async function getBootstrap(): Promise<BootstrapData> {
  const data = getState();
  const views = sortTransactions(data.transactions).map((t) => toTransactionView(t, data));
  return deepClone({
    settings: data.settings,
    wallets: walletsWithBalance(data),
    categories: activeCategories(data),
    summary: computeSummary(data),
    recent_transactions: views.slice(0, 5),
  });
}

export async function getSummary(): Promise<Summary> {
  return deepClone(computeSummary(getState()));
}

export async function getTransactions(): Promise<TransactionView[]> {
  const data = getState();
  return deepClone(sortTransactions(data.transactions).map((t) => toTransactionView(t, data)));
}

export async function checkOverdraft(input: TransactionInput): Promise<OverdraftCheck> {
  const data = getState();
  const empty: OverdraftCheck = {
    will_go_negative: false,
    wallet_name: null,
    projected_balance: null,
  };
  if (!Number.isSafeInteger(input.amount) || input.amount <= 0) return empty;
  if (input.kind !== 'Expense' && input.kind !== 'Transfer') return empty;

  const wallet = data.wallets.find((w) => w.id === input.wallet_id && w.archived_at === null);
  if (!wallet) return empty;

  const balance = computeWalletBalance(wallet, data.transactions);
  const fee = input.kind === 'Transfer' ? Math.max(0, Math.trunc(input.fee ?? 0)) : 0;
  const projected = checkedAdd(balance, -(input.amount + fee));
  return {
    will_go_negative: projected < 0,
    wallet_name: wallet.name,
    projected_balance: projected,
  };
}

export async function createTransaction(input: TransactionInput): Promise<Transaction> {
  const data = getState();
  validateInput(data, input);

  const now = new Date();
  const nowIso = now.toISOString();
  const occurredAt = input.occurred_at ? new Date(input.occurred_at) : now;
  const note = input.note?.trim() ? input.note.trim() : null;
  const isTransfer = input.kind === 'Transfer';

  const transaction: Transaction = {
    id: newUuid(),
    kind: input.kind,
    amount: input.amount,
    wallet_id: input.wallet_id,
    to_wallet_id: isTransfer ? (input.to_wallet_id ?? null) : null,
    fee: isTransfer ? (input.fee ?? 0) : 0,
    category_id: isTransfer ? null : (input.category_id ?? null),
    note,
    occurred_at: occurredAt.toISOString(),
    created_at: nowIso,
    updated_at: nowIso,
  };

  // Pastikan penambahan tidak melampaui batas integer aman sebelum menyimpan.
  computeWalletBalance(
    data.wallets.find((w) => w.id === transaction.wallet_id)!,
    [...data.transactions, transaction],
  );
  if (transaction.to_wallet_id) {
    computeWalletBalance(
      data.wallets.find((w) => w.id === transaction.to_wallet_id)!,
      [...data.transactions, transaction],
    );
  }

  data.transactions.push(transaction);
  data.settings.last_wallet_id = transaction.wallet_id;
  persist();
  return deepClone(transaction);
}

export async function deleteTransaction(id: string): Promise<Transaction> {
  const data = getState();
  const index = data.transactions.findIndex((t) => t.id === id);
  if (index === -1) {
    throw new SakkuApiError('TRANSACTION_NOT_FOUND', 'Transaksi tidak ditemukan.');
  }
  const [removed] = data.transactions.splice(index, 1);
  persist();
  return deepClone(removed);
}

/** Mengembalikan transaksi yang baru dihapus (tombol Urungkan). */
export async function restoreTransaction(transaction: Transaction): Promise<void> {
  const data = getState();
  if (data.transactions.some((t) => t.id === transaction.id)) return;
  data.transactions.push(deepClone(transaction));
  persist();
}

/** Edit transaksi: jenis, nominal, dompet, kategori, biaya, catatan, waktu. */
export async function updateTransaction(
  id: string,
  input: TransactionUpdateInput,
): Promise<Transaction> {
  const data = getState();
  const existing = data.transactions.find((t) => t.id === id);
  if (!existing) {
    throw new SakkuApiError('TRANSACTION_NOT_FOUND', 'Transaksi tidak ditemukan.');
  }

  const now = new Date();
  const nowIso = now.toISOString();
  let occurredAt = new Date(existing.occurred_at);
  if (input.occurred_at !== undefined && input.occurred_at !== null) {
    occurredAt = new Date(input.occurred_at);
    if (Number.isNaN(occurredAt.getTime())) {
      throw new SakkuApiError('INVALID_DATE', 'Tanggal transaksi tidak valid.');
    }
  }

  const kind = input.kind;
  if (kind !== 'Income' && kind !== 'Expense' && kind !== 'Transfer' && kind !== 'Adjustment') {
    throw new SakkuApiError('INVALID_KIND', 'Jenis transaksi tidak dikenal.');
  }

  if (input.note !== null && input.note !== undefined && input.note.length > MAX_NOTE_LENGTH) {
    throw new SakkuApiError('NOTE_TOO_LONG', 'Catatan maksimal 200 karakter.');
  }
  const note = input.note?.trim() ? input.note.trim() : null;

  if (kind === 'Adjustment') {
    if (!Number.isSafeInteger(input.amount) || input.amount === 0) {
      throw new SakkuApiError('INVALID_AMOUNT', 'Nominal koreksi tidak boleh 0.');
    }
    if (Math.abs(input.amount) > MAX_TRANSACTION_AMOUNT) {
      throw new SakkuApiError('AMOUNT_TOO_LARGE', 'Nominal melebihi batas Rp 999.999.999.999.');
    }
    if ((input.fee ?? 0) !== 0) {
      throw new SakkuApiError('INVALID_FEE', 'Koreksi saldo tidak memakai biaya admin.');
    }
  } else {
    validateInput(data, {
      kind,
      amount: input.amount,
      wallet_id: input.wallet_id,
      to_wallet_id: input.to_wallet_id,
      fee: input.fee,
      category_id: input.category_id,
      note: input.note,
      occurred_at: occurredAt.toISOString(),
    });
  }

  const wallet = data.wallets.find((w) => w.id === input.wallet_id && w.archived_at === null);
  if (!wallet) {
    throw new SakkuApiError('WALLET_NOT_FOUND', 'Dompet tidak ditemukan.');
  }

  const isTransfer = kind === 'Transfer';
  const candidate: Transaction = {
    id: existing.id,
    kind,
    amount: input.amount,
    wallet_id: input.wallet_id,
    to_wallet_id: isTransfer ? (input.to_wallet_id ?? null) : null,
    fee: isTransfer ? (input.fee ?? 0) : 0,
    category_id: kind === 'Income' || kind === 'Expense' ? (input.category_id ?? null) : null,
    note,
    occurred_at: occurredAt.toISOString(),
    created_at: existing.created_at,
    updated_at: nowIso,
  };

  // Pastikan saldo dompet terdampak tetap dalam batas integer aman.
  const nextTransactions = data.transactions.map((t) => (t.id === id ? candidate : t));
  computeWalletBalance(wallet, nextTransactions);
  if (candidate.to_wallet_id) {
    const target = data.wallets.find((w) => w.id === candidate.to_wallet_id)!;
    computeWalletBalance(target, nextTransactions);
  }
  if (existing.wallet_id !== candidate.wallet_id) {
    // Dompet lama juga terdampak saat transaksi dipindah dompet.
    const oldWallet = data.wallets.find((w) => w.id === existing.wallet_id);
    if (oldWallet) computeWalletBalance(oldWallet, nextTransactions);
  }

  Object.assign(existing, candidate);
  persist();
  return deepClone(existing);
}

/** Riwayat terfilter, dikelompokkan per hari (terbaru di atas) oleh core. */
export async function queryHistory(filter: HistoryFilter = {}): Promise<HistoryResult> {
  const data = getState();
  const from = filter.date_from?.trim() ? requireDateKey(filter.date_from) : null;
  const to = filter.date_to?.trim() ? requireDateKey(filter.date_to) : null;
  if (from && to && from > to) {
    throw new SakkuApiError('INVALID_DATE_RANGE', 'Tanggal mulai tidak boleh setelah tanggal akhir.');
  }

  const kind = filter.kind ?? 'all';
  const walletId = filter.wallet_id ?? null;
  const categoryId = filter.category_id ?? null;
  const needle = (filter.search ?? '').trim().toLowerCase();
  const searchDigits = needle.replace(/\D/g, '');

  const views = sortTransactions(data.transactions)
    .map((t) => toTransactionView(t, data))
    .filter((t) => {
      if (kind !== 'all' && t.kind !== kind) return false;
      if (walletId && t.wallet_id !== walletId && t.to_wallet_id !== walletId) return false;
      if (categoryId && t.category_id !== categoryId) return false;
      if (needle) {
        const matchesText =
          (t.note ?? '').toLowerCase().includes(needle) ||
          (t.category_name ?? '').toLowerCase().includes(needle) ||
          t.wallet_name.toLowerCase().includes(needle) ||
          (t.to_wallet_name ?? '').toLowerCase().includes(needle);
        const matchesAmount = searchDigits.length > 0 && String(t.amount).includes(searchDigits);
        if (!matchesText && !matchesAmount) return false;
      }
      if (from || to) {
        const when = new Date(t.occurred_at);
        if (Number.isNaN(when.getTime())) return false;
        const key = toDateKey(when);
        if (from && key < from) return false;
        if (to && key > to) return false;
      }
      return true;
    });

  const groups: HistoryDayGroup[] = [];
  for (const view of views) {
    const when = new Date(view.occurred_at);
    if (Number.isNaN(when.getTime())) continue;
    const key = toDateKey(when);
    let group = groups[groups.length - 1];
    if (!group || group.date !== key) {
      group = { date: key, total_income: 0, total_expense: 0, transactions: [] };
      groups.push(group);
    }
    group.transactions.push(view);
    if (view.kind === 'Income') {
      group.total_income = checkedAdd(group.total_income, view.amount);
    } else if (view.kind === 'Expense') {
      group.total_expense = checkedAdd(group.total_expense, view.amount);
    }
  }

  return deepClone({ groups, total_count: views.length });
}
