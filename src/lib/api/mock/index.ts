/** Implementasi mock API untuk pratinjau browser (paritas perilaku Rust core). */

import { toDateKey } from '../../format';
import {
  MAX_NOTE_LENGTH,
  MAX_TRANSACTION_AMOUNT,
  SakkuApiError,
  type AdjustmentPreview,
  type AdjustmentResult,
  type BackupPreview,
  type BootstrapData,
  type Category,
  type CategoryDeletionInfo,
  type CategoryInput,
  type CategoryUpdateInput,
  type DeleteCategoryResult,
  type DeleteWalletInput,
  type DeleteWalletResult,
  type HistoryDayGroup,
  type HistoryFilter,
  type HistoryResult,
  type OverdraftCheck,
  type SakkuData,
  type Settings,
  type Summary,
  type Transaction,
  type TransactionInput,
  type TransactionUpdateInput,
  type TransactionView,
  type Wallet,
  type WalletDeletionInfo,
  type WalletInput,
  type WalletWithBalance,
  type WidgetSnapshot,
} from '../types';
import { backupPreview, exportTransactionsCsvText, parseBackupState } from './backup';
import { newUuid, seedUuid } from './ids';
import {
  activeCategories,
  activeWallets,
  checkedAdd,
  computeSummary,
  computeWalletBalance,
  normalizeCategoryColor,
  normalizeCategoryName,
  normalizeWalletInput,
  requireActualBalance,
  requireDateKey,
  sortTransactions,
  toTransactionView,
  validateInput,
  walletTransactionCount,
  walletsWithBalance,
} from './ledger';
import { createFreshData, createSeedData } from './seed';
import { readWidgetSnapshot, writeWidgetSnapshot } from './snapshot';
import { getState, persist, setState } from './storage';
import { deepClone } from './utils';

async function getBootstrap(): Promise<BootstrapData> {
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

async function getSummary(): Promise<Summary> {
  return deepClone(computeSummary(getState()));
}

async function getWallets(): Promise<WalletWithBalance[]> {
  return deepClone(walletsWithBalance(getState()));
}

async function getCategories(): Promise<Category[]> {
  return deepClone(activeCategories(getState()));
}

async function getTransactions(): Promise<TransactionView[]> {
  const data = getState();
  return deepClone(sortTransactions(data.transactions).map((t) => toTransactionView(t, data)));
}

async function checkOverdraft(input: TransactionInput): Promise<OverdraftCheck> {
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

async function createTransaction(input: TransactionInput): Promise<Transaction> {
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

async function deleteTransaction(id: string): Promise<Transaction> {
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
async function restoreTransaction(transaction: Transaction): Promise<void> {
  const data = getState();
  if (data.transactions.some((t) => t.id === transaction.id)) return;
  data.transactions.push(deepClone(transaction));
  persist();
}

async function updateSettings(patch: Partial<Settings>): Promise<Settings> {
  const data = getState();
  const next: Settings = { ...data.settings };

  if (patch.nickname !== undefined) {
    const nickname = patch.nickname.trim();
    if (!nickname) throw new SakkuApiError('NICKNAME_REQUIRED', 'Nama panggilan tidak boleh kosong.');
    if (nickname.length > 40) throw new SakkuApiError('NICKNAME_TOO_LONG', 'Nama panggilan maksimal 40 karakter.');
    next.nickname = nickname;
  }
  if (patch.theme !== undefined) {
    if (patch.theme !== 'Light' && patch.theme !== 'Dark' && patch.theme !== 'System') {
      throw new SakkuApiError('INVALID_THEME', 'Tema tidak dikenal.');
    }
    next.theme = patch.theme;
  }
  if (patch.privacy_mode !== undefined) {
    if (patch.privacy_mode !== 'Visible' && patch.privacy_mode !== 'Hidden') {
      throw new SakkuApiError('INVALID_PRIVACY_MODE', 'Mode saldo tidak dikenal.');
    }
    next.privacy_mode = patch.privacy_mode;
  }
  if (patch.month_start_day !== undefined) {
    if (
      !Number.isInteger(patch.month_start_day) ||
      patch.month_start_day < 1 ||
      patch.month_start_day > 28
    ) {
      throw new SakkuApiError('INVALID_MONTH_START', 'Tanggal awal bulan harus 1 sampai 28.');
    }
    next.month_start_day = patch.month_start_day;
  }
  if (patch.last_wallet_id !== undefined) {
    if (patch.last_wallet_id !== null) {
      const exists = data.wallets.some((w) => w.id === patch.last_wallet_id && w.archived_at === null);
      if (!exists) throw new SakkuApiError('WALLET_NOT_FOUND', 'Dompet tidak ditemukan.');
    }
    next.last_wallet_id = patch.last_wallet_id;
  }
  if (patch.onboarded !== undefined) {
    next.onboarded = Boolean(patch.onboarded);
  }

  data.settings = next;
  persist();
  return deepClone(next);
}

async function createWallet(input: WalletInput): Promise<Wallet> {
  const data = getState();
  const clean = normalizeWalletInput(data, input);
  const nowIso = new Date().toISOString();
  const nextSort =
    data.wallets.reduce((highest, w) => Math.max(highest, w.sort_order), -1) + 1;

  const wallet: Wallet = {
    id: newUuid(),
    ...clean,
    sort_order: nextSort,
    archived_at: null,
    created_at: nowIso,
  };

  data.wallets.push(wallet);
  if (!data.settings.last_wallet_id) {
    data.settings.last_wallet_id = wallet.id;
  }
  persist();
  return deepClone(wallet);
}

async function updateWallet(id: string, input: WalletInput): Promise<Wallet> {
  const data = getState();
  const wallet = data.wallets.find((w) => w.id === id && w.archived_at === null);
  if (!wallet) {
    throw new SakkuApiError('WALLET_NOT_FOUND', 'Dompet tidak ditemukan.');
  }
  const clean = normalizeWalletInput(data, input, id);

  // Pastikan saldo baru tetap dalam batas integer aman sebelum menyimpan.
  computeWalletBalance({ ...wallet, ...clean }, data.transactions);
  Object.assign(wallet, clean);
  persist();
  return deepClone(wallet);
}

async function getWalletDeletionInfo(walletId: string): Promise<WalletDeletionInfo> {
  const data = getState();
  const wallet = data.wallets.find((w) => w.id === walletId && w.archived_at === null);
  if (!wallet) {
    throw new SakkuApiError('WALLET_NOT_FOUND', 'Dompet tidak ditemukan.');
  }

  const count = walletTransactionCount(data, walletId);
  const balance = computeWalletBalance(wallet, data.transactions);
  const otherWallets = activeWallets(data)
    .filter((w) => w.id !== walletId)
    .map((w) => ({ id: w.id, name: w.name }));

  return {
    wallet_id: wallet.id,
    wallet_name: wallet.name,
    balance,
    has_transactions: count > 0,
    transaction_count: count,
    has_balance: balance > 0,
    will_archive: count > 0,
    other_wallets: otherWallets,
  };
}

/**
 * Hapus dompet:
 * - tanpa transaksi: hilang permanen
 * - punya transaksi: diarsipkan, riwayat tetap tersimpan
 * - saldo > 0 dan transfer_to_wallet_id diisi: saldo dipindah dulu ke dompet tujuan
 */
async function deleteWallet(input: DeleteWalletInput): Promise<DeleteWalletResult> {
  const data = getState();
  const wallet = data.wallets.find((w) => w.id === input.wallet_id && w.archived_at === null);
  if (!wallet) {
    throw new SakkuApiError('WALLET_NOT_FOUND', 'Dompet tidak ditemukan.');
  }

  const balance = computeWalletBalance(wallet, data.transactions);
  const transferToId = input.transfer_to_wallet_id ?? null;
  let transferredAmount = 0;

  if (transferToId) {
    if (transferToId === wallet.id) {
      throw new SakkuApiError('SAME_WALLET', 'Dompet asal dan tujuan harus berbeda.');
    }
    const target = data.wallets.find((w) => w.id === transferToId && w.archived_at === null);
    if (!target) {
      throw new SakkuApiError('TO_WALLET_NOT_FOUND', 'Dompet tujuan tidak ditemukan.');
    }

    if (balance > 0) {
      const nowIso = new Date().toISOString();
      const transfer: Transaction = {
        id: newUuid(),
        kind: 'Transfer',
        amount: balance,
        wallet_id: wallet.id,
        to_wallet_id: target.id,
        fee: 0,
        category_id: null,
        note: 'Pindah saldo sebelum hapus',
        occurred_at: nowIso,
        created_at: nowIso,
        updated_at: nowIso,
      };
      computeWalletBalance(target, [...data.transactions, transfer]);
      data.transactions.push(transfer);
      transferredAmount = balance;
    }
  }

  const count = walletTransactionCount(data, wallet.id);
  let archived = false;
  if (count > 0) {
    wallet.archived_at = new Date().toISOString();
    archived = true;
  } else {
    data.wallets = data.wallets.filter((w) => w.id !== wallet.id);
  }

  if (data.settings.last_wallet_id === wallet.id) {
    data.settings.last_wallet_id = activeWallets(data)[0]?.id ?? null;
  }

  persist();
  return { archived, transferred_amount: transferredAmount };
}

async function previewAdjustment(walletId: string, actualBalance: number): Promise<AdjustmentPreview> {
  const data = getState();
  requireActualBalance(actualBalance);
  const wallet = data.wallets.find((w) => w.id === walletId && w.archived_at === null);
  if (!wallet) {
    throw new SakkuApiError('WALLET_NOT_FOUND', 'Dompet tidak ditemukan.');
  }

  const current = computeWalletBalance(wallet, data.transactions);
  const difference = actualBalance - current;
  return {
    wallet_id: wallet.id,
    wallet_name: wallet.name,
    current_balance: current,
    actual_balance: actualBalance,
    difference,
    will_change: difference !== 0,
  };
}

/** Koreksi saldo: catat selisih antara saldo asli dan saldo tercatat. */
async function adjustWalletBalance(
  walletId: string,
  actualBalance: number,
): Promise<AdjustmentResult> {
  const data = getState();
  const preview = await previewAdjustment(walletId, actualBalance);
  if (!preview.will_change) {
    return { transaction: null, difference: 0 };
  }

  const wallet = data.wallets.find((w) => w.id === walletId && w.archived_at === null)!;
  const nowIso = new Date().toISOString();
  const adjustment: Transaction = {
    id: newUuid(),
    kind: 'Adjustment',
    amount: preview.difference,
    wallet_id: wallet.id,
    to_wallet_id: null,
    fee: 0,
    category_id: null,
    note: null,
    occurred_at: nowIso,
    created_at: nowIso,
    updated_at: nowIso,
  };

  const resultBalance = computeWalletBalance(wallet, [...data.transactions, adjustment]);
  if (resultBalance !== actualBalance) {
    throw new SakkuApiError('ADJUSTMENT_FAILED', 'Koreksi saldo gagal dihitung.');
  }

  data.transactions.push(adjustment);
  persist();
  return { transaction: deepClone(adjustment), difference: preview.difference };
}

/** Edit transaksi: jenis, nominal, dompet, kategori, biaya, catatan, waktu. */
async function updateTransaction(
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
async function queryHistory(filter: HistoryFilter = {}): Promise<HistoryResult> {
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

  const views = sortTransactions(data.transactions)
    .map((t) => toTransactionView(t, data))
    .filter((t) => {
      if (kind !== 'all' && t.kind !== kind) return false;
      if (walletId && t.wallet_id !== walletId && t.to_wallet_id !== walletId) return false;
      if (categoryId && t.category_id !== categoryId) return false;
      if (needle && !(t.note ?? '').toLowerCase().includes(needle)) return false;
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

async function createCategory(input: CategoryInput): Promise<Category> {
  const data = getState();
  if (input.kind !== 'Income' && input.kind !== 'Expense') {
    throw new SakkuApiError('INVALID_KIND', 'Jenis kategori tidak dikenal.');
  }
  const name = normalizeCategoryName(data, input.name, input.kind);
  const color = normalizeCategoryColor(input.color);

  const category: Category = {
    id: newUuid(),
    name,
    kind: input.kind,
    icon: input.icon.trim() || 'more',
    color,
    archived_at: null,
  };
  data.categories.push(category);
  persist();
  return deepClone(category);
}

async function updateCategory(id: string, input: CategoryUpdateInput): Promise<Category> {
  const data = getState();
  const category = data.categories.find((c) => c.id === id && c.archived_at === null);
  if (!category) {
    throw new SakkuApiError('CATEGORY_NOT_FOUND', 'Kategori tidak ditemukan.');
  }
  const name = normalizeCategoryName(data, input.name, category.kind, id);
  const color = normalizeCategoryColor(input.color);
  Object.assign(category, {
    name,
    icon: input.icon.trim() || 'more',
    color,
  });
  persist();
  return deepClone(category);
}

async function getCategoryDeletionInfo(id: string): Promise<CategoryDeletionInfo> {
  const data = getState();
  const category = data.categories.find((c) => c.id === id && c.archived_at === null);
  if (!category) {
    throw new SakkuApiError('CATEGORY_NOT_FOUND', 'Kategori tidak ditemukan.');
  }
  const count = data.transactions.filter((t) => t.category_id === id).length;
  return {
    category_id: category.id,
    category_name: category.name,
    transaction_count: count,
    will_archive: count > 0,
  };
}

/** Hapus kategori: yang sudah dipakai transaksi diarsipkan, sisanya hilang permanen. */
async function deleteCategory(id: string): Promise<DeleteCategoryResult> {
  const data = getState();
  const category = data.categories.find((c) => c.id === id && c.archived_at === null);
  if (!category) {
    throw new SakkuApiError('CATEGORY_NOT_FOUND', 'Kategori tidak ditemukan.');
  }
  const used = data.transactions.some((t) => t.category_id === id);
  if (used) {
    category.archived_at = new Date().toISOString();
    persist();
    return { archived: true };
  }
  data.categories = data.categories.filter((c) => c.id !== id);
  persist();
  return { archived: false };
}

/**
 * Snapshot untuk widget native. Kalau tanggal sudah berganti atau mode saldo
 * berubah, snapshot dihitung ulang dan ditulis lagi.
 */
async function getWidgetSnapshot(): Promise<WidgetSnapshot> {
  const data = getState();
  const now = new Date();
  const todayKey = toDateKey(now);
  const stored = readWidgetSnapshot();
  if (
    stored &&
    stored.date_key === todayKey &&
    stored.privacy_mode === data.settings.privacy_mode
  ) {
    return deepClone(stored);
  }
  return deepClone(writeWidgetSnapshot(data, now));
}

async function exportBackup(): Promise<string> {
  return JSON.stringify(getState(), null, 2);
}

async function markBackupSaved(): Promise<Settings> {
  const data = getState();
  data.settings.last_backup_at = new Date().toISOString();
  persist();
  return deepClone(data.settings);
}

async function previewBackup(jsonText: string): Promise<BackupPreview> {
  return backupPreview(parseBackupState(jsonText));
}

/** Pulihkan seluruh data dari teks cadangan yang sudah divalidasi. */
async function restoreBackup(jsonText: string): Promise<void> {
  setState(parseBackupState(jsonText));
  persist();
}

async function exportTransactionsCsv(): Promise<string> {
  return exportTransactionsCsvText(getState());
}

/** Hapus semua data dan kembali ke kondisi instalasi baru (layar sambutan). */
async function deleteAllData(): Promise<void> {
  setState(createFreshData());
  persist();
}

/** Khusus uji performa: buat data dengan sejumlah transaksi (maks. 50.000). */
async function seedStressData(count: number): Promise<void> {
  const total = Math.max(0, Math.min(50_000, Math.trunc(count)));
  const now = new Date();
  const data = createFreshData(now);
  const created = new Date(now.getFullYear(), now.getMonth() - 2, 1, 9, 0, 0).toISOString();

  const wallet: Wallet = {
    id: seedUuid(1, 1),
    name: 'Cash',
    initial_balance: 1_000_000,
    icon: 'cash',
    color: 'income',
    sort_order: 0,
    archived_at: null,
    created_at: created,
  };
  data.wallets = [wallet];

  const makan = data.categories.find((c) => c.name === 'Makan' && c.kind === 'Expense')!;
  const gaji = data.categories.find((c) => c.name === 'Gaji' && c.kind === 'Income')!;

  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  base.setMinutes(base.getMinutes() - total * 3);

  const transactions: Transaction[] = [];
  for (let i = 0; i < total; i += 1) {
    const when = new Date(base.getTime() + i * 3 * 60 * 1000);
    const iso = when.toISOString();
    const isIncome = i % 10 === 0;
    transactions.push({
      id: seedUuid(4, i + 1),
      kind: isIncome ? 'Income' : 'Expense',
      amount: isIncome ? 200_000 : 10_000 + (i % 7) * 1_000,
      wallet_id: wallet.id,
      to_wallet_id: null,
      fee: 0,
      category_id: isIncome ? gaji.id : makan.id,
      note: `Transaksi uji ${i + 1}`,
      occurred_at: iso,
      created_at: iso,
      updated_at: iso,
    });
  }

  data.transactions = transactions;
  data.settings = {
    nickname: 'Uji Performa',
    theme: 'Light',
    privacy_mode: 'Hidden',
    month_start_day: 1,
    last_wallet_id: wallet.id,
    last_backup_at: null,
    onboarded: true,
  };
  setState(data);
  persist();
}

/** Khusus data contoh: kembalikan semuanya ke kondisi awal. */
async function resetMockData(): Promise<void> {
  setState(createSeedData());
  persist();
}

/** Khusus pratinjau: kosongkan data seperti instalasi baru (belum onboarding). */
async function startFreshInstall(): Promise<void> {
  setState(createFreshData());
  persist();
}

/** Di mode mock tidak ada file .bak yang perlu dilaporkan. */
async function getRecoveryWarning(): Promise<string | null> {
  return null;
}


export const mockApi = {
  getBootstrap,
  getSummary,
  getWallets,
  getCategories,
  getTransactions,
  checkOverdraft,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  restoreTransaction,
  queryHistory,
  createCategory,
  updateCategory,
  getCategoryDeletionInfo,
  deleteCategory,
  updateSettings,
  createWallet,
  updateWallet,
  getWalletDeletionInfo,
  deleteWallet,
  previewAdjustment,
  adjustWalletBalance,
  getWidgetSnapshot,
  exportBackup,
  markBackupSaved,
  previewBackup,
  restoreBackup,
  exportTransactionsCsv,
  deleteAllData,
  seedStressData,
  resetMockData,
  startFreshInstall,
  getRecoveryWarning,
};

export type SakkuApi = typeof mockApi;
