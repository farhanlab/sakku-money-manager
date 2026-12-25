/** Perhitungan saldo, ringkasan, riwayat, dan validasi input pada mock API. */

import { isSameLocalDay } from '../../../domain/format';
import { TONES } from '../../../domain/tone';
import {
  MAX_NOTE_LENGTH,
  MAX_TRANSACTION_AMOUNT,
  SakkuApiError,
  type Category,
  type CategoryInput,
  type CategoryKind,
  type HistoryDayGroup,
  type HistoryFilter,
  type HistoryResult,
  type SakkuData,
  type Summary,
  type Transaction,
  type TransactionInput,
  type TransactionView,
  type Wallet,
  type WalletDeletionInfo,
  type WalletInput,
  type WalletWithBalance,
} from '../../../domain/types';

export function checkedAdd(a: number, b: number): number {
  const result = a + b;
  if (!Number.isSafeInteger(result)) {
    throw new SakkuApiError('OVERFLOW', 'Nominal di luar batas aman.');
  }
  return result;
}

export function checkedBalance(value: number): number {
  if (!Number.isSafeInteger(value)) {
    throw new SakkuApiError('OVERFLOW', 'Saldo di luar batas aman.');
  }
  return value;
}

/** Saldo satu dompet: awal + pemasukan - pengeluaran +/- transfer +/- koreksi saldo. */
export function computeWalletBalance(wallet: Wallet, transactions: Transaction[]): number {
  let balance = wallet.initial_balance;
  for (const t of transactions) {
    if (t.kind === 'Income' && t.wallet_id === wallet.id) {
      balance = checkedAdd(balance, t.amount);
    } else if (t.kind === 'Expense' && t.wallet_id === wallet.id) {
      balance = checkedAdd(balance, -t.amount);
    } else if (t.kind === 'Adjustment' && t.wallet_id === wallet.id) {
      balance = checkedAdd(balance, t.amount);
    } else if (t.kind === 'Transfer') {
      if (t.wallet_id === wallet.id) balance = checkedAdd(balance, -(t.amount + t.fee));
      if (t.to_wallet_id === wallet.id) balance = checkedAdd(balance, t.amount);
    }
  }
  return checkedBalance(balance);
}

export function activeWallets(data: SakkuData): Wallet[] {
  return data.wallets
    .filter((w) => w.archived_at === null)
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at));
}

export function activeCategories(data: SakkuData): Category[] {
  return data.categories.filter((c) => c.archived_at === null);
}

export function periodBounds(now: Date, monthStartDay: number): { start: Date; end: Date } {
  const rawDay = Math.trunc(monthStartDay);
  const day = Math.min(28, Math.max(1, Number.isFinite(rawDay) ? rawDay : 1));
  const year = now.getFullYear();
  const month = now.getMonth();
  const start =
    now.getDate() >= day
      ? new Date(year, month, day, 0, 0, 0, 0)
      : new Date(year, month - 1, day, 0, 0, 0, 0);
  const end = new Date(start.getFullYear(), start.getMonth() + 1, day, 0, 0, 0, 0);
  return { start, end };
}

export function computeSummary(data: SakkuData, now = new Date()): Summary {
  const wallets = activeWallets(data);
  let total = 0;
  for (const wallet of wallets) {
    total = checkedAdd(total, computeWalletBalance(wallet, data.transactions));
  }

  const { start, end } = periodBounds(now, data.settings.month_start_day);
  let monthIncome = 0;
  let monthExpense = 0;
  let todayExpense = 0;

  for (const t of data.transactions) {
    if (t.kind !== 'Income' && t.kind !== 'Expense') continue;
    const when = new Date(t.occurred_at);
    if (Number.isNaN(when.getTime())) continue;
    if (when >= start && when < end) {
      if (t.kind === 'Income') monthIncome = checkedAdd(monthIncome, t.amount);
      else monthExpense = checkedAdd(monthExpense, t.amount);
    }
    if (t.kind === 'Expense' && isSameLocalDay(when, now)) {
      todayExpense = checkedAdd(todayExpense, t.amount);
    }
  }

  return {
    total_balance: total,
    active_wallet_count: wallets.length,
    wallet_names: wallets.map((w) => w.name),
    month_income: monthIncome,
    month_expense: monthExpense,
    today_expense: todayExpense,
    period_start: start.toISOString(),
    period_end: end.toISOString(),
  };
}

export function sortTransactions<T extends Transaction>(list: T[]): T[] {
  return list.slice().sort((a, b) => {
    const diff = Date.parse(b.occurred_at) - Date.parse(a.occurred_at);
    if (diff !== 0) return diff;
    return Date.parse(b.created_at) - Date.parse(a.created_at);
  });
}

export function toTransactionView(t: Transaction, data: SakkuData): TransactionView {
  const wallet = data.wallets.find((w) => w.id === t.wallet_id);
  const toWallet = t.to_wallet_id ? data.wallets.find((w) => w.id === t.to_wallet_id) : null;
  const category = t.category_id ? data.categories.find((c) => c.id === t.category_id) : null;
  return {
    ...t,
    wallet_name: wallet?.name ?? 'Dompet terhapus',
    to_wallet_name: toWallet?.name ?? null,
    category_name: category?.name ?? null,
    category_icon: category?.icon ?? null,
    category_color: category?.color ?? null,
  };
}

export function walletsWithBalance(data: SakkuData): WalletWithBalance[] {
  return activeWallets(data).map((w) => ({
    ...w,
    balance: computeWalletBalance(w, data.transactions),
  }));
}

/* -------------------------------------------------------------------------- */
/* Validasi input                                                              */
/* -------------------------------------------------------------------------- */

export function requireAmount(amount: number): void {
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new SakkuApiError('INVALID_AMOUNT', 'Nominal wajib lebih dari 0.');
  }
  if (amount > MAX_TRANSACTION_AMOUNT) {
    throw new SakkuApiError('AMOUNT_TOO_LARGE', 'Nominal melebihi batas Rp 999.999.999.999.');
  }
}

export function requireFee(fee: number): void {
  if (!Number.isSafeInteger(fee) || fee < 0) {
    throw new SakkuApiError('INVALID_FEE', 'Biaya admin tidak valid.');
  }
  if (fee > MAX_TRANSACTION_AMOUNT) {
    throw new SakkuApiError('FEE_TOO_LARGE', 'Biaya admin melebihi batas.');
  }
}

export function validateInput(data: SakkuData, input: TransactionInput): void {
  if (input.kind !== 'Income' && input.kind !== 'Expense' && input.kind !== 'Transfer') {
    throw new SakkuApiError('INVALID_KIND', 'Jenis transaksi tidak dikenal.');
  }
  requireAmount(input.amount);
  requireFee(input.fee ?? 0);

  if (input.note !== null && input.note !== undefined && input.note.length > MAX_NOTE_LENGTH) {
    throw new SakkuApiError('NOTE_TOO_LONG', 'Catatan maksimal 200 karakter.');
  }

  if (input.occurred_at) {
    const when = new Date(input.occurred_at);
    if (Number.isNaN(when.getTime())) {
      throw new SakkuApiError('INVALID_DATE', 'Tanggal transaksi tidak valid.');
    }
  }

  const wallet = data.wallets.find((w) => w.id === input.wallet_id && w.archived_at === null);
  if (!wallet) {
    throw new SakkuApiError('WALLET_NOT_FOUND', 'Dompet tidak ditemukan.');
  }

  if (input.kind === 'Transfer') {
    if (!input.to_wallet_id) {
      throw new SakkuApiError('TO_WALLET_REQUIRED', 'Pilih dompet tujuan.');
    }
    if (input.to_wallet_id === input.wallet_id) {
      throw new SakkuApiError('SAME_WALLET', 'Dompet asal dan tujuan harus berbeda.');
    }
    const target = data.wallets.find((w) => w.id === input.to_wallet_id && w.archived_at === null);
    if (!target) {
      throw new SakkuApiError('TO_WALLET_NOT_FOUND', 'Dompet tujuan tidak ditemukan.');
    }
    return;
  }

  if (!input.category_id) {
    throw new SakkuApiError('CATEGORY_REQUIRED', 'Pilih kategori dulu.');
  }
  const category = data.categories.find((c) => c.id === input.category_id && c.archived_at === null);
  if (!category) {
    throw new SakkuApiError('CATEGORY_NOT_FOUND', 'Kategori tidak ditemukan.');
  }
  if (category.kind !== input.kind) {
    throw new SakkuApiError('CATEGORY_KIND_MISMATCH', 'Kategori tidak sesuai dengan jenis transaksi.');
  }
}

export function normalizeWalletInput(data: SakkuData, input: WalletInput, excludeId?: string): WalletInput {
  const name = input.name.trim();
  if (!name) {
    throw new SakkuApiError('WALLET_NAME_REQUIRED', 'Nama dompet wajib diisi.');
  }
  if (name.length > 30) {
    throw new SakkuApiError('WALLET_NAME_TOO_LONG', 'Nama dompet maksimal 30 karakter.');
  }
  const duplicate = data.wallets.some(
    (w) =>
      w.archived_at === null &&
      w.id !== excludeId &&
      w.name.trim().toLowerCase() === name.toLowerCase(),
  );
  if (duplicate) {
    throw new SakkuApiError('WALLET_NAME_TAKEN', 'Nama dompet sudah dipakai.');
  }
  if (!Number.isSafeInteger(input.initial_balance) || input.initial_balance < 0) {
    throw new SakkuApiError('INVALID_INITIAL_BALANCE', 'Saldo awal harus bilangan bulat 0 atau lebih.');
  }
  if (input.initial_balance > MAX_TRANSACTION_AMOUNT) {
    throw new SakkuApiError(
      'INITIAL_BALANCE_TOO_LARGE',
      'Saldo awal melebihi batas Rp 999.999.999.999.',
    );
  }
  const color = input.color.trim();
  if (!(TONES as readonly string[]).includes(color)) {
    throw new SakkuApiError('INVALID_COLOR', 'Warna dompet tidak dikenal.');
  }
  return {
    name,
    initial_balance: input.initial_balance,
    icon: input.icon.trim() || 'wallet',
    color,
  };
}

export function requireActualBalance(actualBalance: number): void {
  if (!Number.isSafeInteger(actualBalance) || actualBalance < 0) {
    throw new SakkuApiError('INVALID_ACTUAL_BALANCE', 'Saldo asli harus bilangan bulat 0 atau lebih.');
  }
  if (actualBalance > MAX_TRANSACTION_AMOUNT) {
    throw new SakkuApiError(
      'ACTUAL_BALANCE_TOO_LARGE',
      'Saldo asli melebihi batas Rp 999.999.999.999.',
    );
  }
}

export function walletTransactionCount(data: SakkuData, walletId: string): number {
  return data.transactions.filter(
    (t) => t.wallet_id === walletId || t.to_wallet_id === walletId,
  ).length;
}

export function requireDateKey(value: string): string {
  const clean = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    throw new SakkuApiError('INVALID_DATE_FILTER', 'Format tanggal tidak valid.');
  }
  const [year, month, day] = clean.split('-').map(Number);
  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    throw new SakkuApiError('INVALID_DATE_FILTER', 'Tanggal tidak valid.');
  }
  return clean;
}

export function normalizeCategoryName(
  data: SakkuData,
  rawName: string,
  kind: CategoryKind,
  excludeId?: string,
): string {
  const name = rawName.trim();
  if (!name) {
    throw new SakkuApiError('CATEGORY_NAME_REQUIRED', 'Nama kategori wajib diisi.');
  }
  if (name.length > 30) {
    throw new SakkuApiError('CATEGORY_NAME_TOO_LONG', 'Nama kategori maksimal 30 karakter.');
  }
  const duplicate = data.categories.some(
    (c) =>
      c.archived_at === null &&
      c.id !== excludeId &&
      c.kind === kind &&
      c.name.trim().toLowerCase() === name.toLowerCase(),
  );
  if (duplicate) {
    throw new SakkuApiError('CATEGORY_NAME_TAKEN', 'Nama kategori sudah dipakai.');
  }
  return name;
}

export function normalizeCategoryColor(rawColor: string): string {
  const color = rawColor.trim();
  if (!(TONES as readonly string[]).includes(color)) {
    throw new SakkuApiError('INVALID_COLOR', 'Warna kategori tidak dikenal.');
  }
  return color;
}
