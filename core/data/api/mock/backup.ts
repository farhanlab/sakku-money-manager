/** Validasi cadangan JSON, preview, dan ekspor CSV pada mock API. */

import { toDateKey } from '../../../domain/format';
import {
  MAX_NOTE_LENGTH,
  MAX_TRANSACTION_AMOUNT,
  SCHEMA_VERSION,
  SakkuApiError,
  type BackupPreview,
  type Category,
  type CategoryKind,
  type SakkuData,
  type Settings,
  type Transaction,
  type TransactionKind,
  type ThemeMode,
  type PrivacyMode,
  type Wallet,
} from '../../../domain/types';
import { isPlainObject } from './utils';

export function isIsoDateText(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && !Number.isNaN(Date.parse(value));
}

export function backupFail(): never {
  throw new SakkuApiError('BACKUP_CONTENT_INVALID', 'Isi cadangan tidak valid.');
}

export function readBackupString(value: unknown, allowEmpty = false): string {
  if (typeof value !== 'string') backupFail();
  if (!allowEmpty && value.trim().length === 0) backupFail();
  return value;
}

export function readBackupInt(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) backupFail();
  return value;
}

export function readBackupDate(value: unknown): string {
  if (!isIsoDateText(value)) backupFail();
  return value;
}

export function readBackupOptionalDate(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  return readBackupDate(value);
}

export function readBackupOptionalString(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string') backupFail();
  return value;
}

/** Validasi file cadangan sebelum ditampilkan ke pengguna atau dipulihkan. */
export function parseBackupState(jsonText: string): SakkuData {
  let raw: unknown;
  try {
    raw = JSON.parse(jsonText);
  } catch {
    throw new SakkuApiError('BACKUP_INVALID_JSON', 'File bukan JSON yang valid.');
  }

  if (
    !isPlainObject(raw) ||
    raw.schema_version === undefined ||
    !Array.isArray(raw.wallets) ||
    !Array.isArray(raw.categories) ||
    !Array.isArray(raw.transactions) ||
    !isPlainObject(raw.settings)
  ) {
    throw new SakkuApiError('BACKUP_NOT_SAKKU', 'File cadangan bukan dari Sakku.');
  }

  if (raw.schema_version !== SCHEMA_VERSION) {
    throw new SakkuApiError('BACKUP_VERSION_UNSUPPORTED', 'Versi cadangan tidak didukung.');
  }

  const walletIds = new Set<string>();
  const wallets: Wallet[] = [];
  for (const item of raw.wallets) {
    if (!isPlainObject(item)) backupFail();
    const id = readBackupString(item.id);
    if (walletIds.has(id)) backupFail();
    const name = readBackupString(item.name).trim();
    if (name.length > 30) backupFail();
    const initialBalance = readBackupInt(item.initial_balance);
    if (initialBalance < 0 || initialBalance > MAX_TRANSACTION_AMOUNT) backupFail();
    const icon = readBackupString(item.icon);
    const color = readBackupString(item.color);
    const sortOrder = readBackupInt(item.sort_order);
    if (sortOrder < 0) backupFail();
    const archivedAt = readBackupOptionalDate(item.archived_at);
    const createdAt = readBackupDate(item.created_at);
    walletIds.add(id);
    wallets.push({
      id,
      name,
      initial_balance: initialBalance,
      icon,
      color,
      sort_order: sortOrder,
      archived_at: archivedAt,
      created_at: createdAt,
    });
  }

  const categoryIds = new Map<string, CategoryKind>();
  const categories: Category[] = [];
  for (const item of raw.categories) {
    if (!isPlainObject(item)) backupFail();
    const id = readBackupString(item.id);
    if (categoryIds.has(id)) backupFail();
    const name = readBackupString(item.name).trim();
    if (name.length > 30) backupFail();
    const kind = item.kind;
    if (kind !== 'Income' && kind !== 'Expense') backupFail();
    const icon = readBackupString(item.icon);
    const color = readBackupString(item.color);
    const archivedAt = readBackupOptionalDate(item.archived_at);
    categoryIds.set(id, kind);
    categories.push({ id, name, kind, icon, color, archived_at: archivedAt });
  }

  const txIds = new Set<string>();
  const transactions: Transaction[] = [];
  for (const item of raw.transactions) {
    if (!isPlainObject(item)) backupFail();
    const id = readBackupString(item.id);
    if (txIds.has(id)) backupFail();
    const kind = item.kind;
    if (kind !== 'Income' && kind !== 'Expense' && kind !== 'Transfer' && kind !== 'Adjustment') {
      backupFail();
    }
    const amount = readBackupInt(item.amount);
    if (Math.abs(amount) > MAX_TRANSACTION_AMOUNT) backupFail();
    if (kind === 'Adjustment') {
      if (amount === 0) backupFail();
    } else if (amount <= 0) {
      backupFail();
    }

    const walletId = readBackupString(item.wallet_id);
    if (!walletIds.has(walletId)) backupFail();

    const toWalletRaw = readBackupOptionalString(item.to_wallet_id);
    let toWalletId: string | null = null;
    if (kind === 'Transfer') {
      if (!toWalletRaw || !walletIds.has(toWalletRaw) || toWalletRaw === walletId) backupFail();
      toWalletId = toWalletRaw;
    }

    const fee = item.fee === undefined ? 0 : readBackupInt(item.fee);
    if (fee < 0 || fee > MAX_TRANSACTION_AMOUNT) backupFail();
    if (kind !== 'Transfer' && fee !== 0) backupFail();

    const categoryRaw = readBackupOptionalString(item.category_id);
    let categoryId: string | null = null;
    if (kind === 'Income' || kind === 'Expense') {
      if (!categoryRaw || categoryIds.get(categoryRaw) !== kind) backupFail();
      categoryId = categoryRaw;
    }

    const noteRaw = item.note === undefined ? null : item.note;
    let note: string | null = null;
    if (noteRaw !== null) {
      if (typeof noteRaw !== 'string' || noteRaw.length > MAX_NOTE_LENGTH) backupFail();
      note = noteRaw;
    }

    const occurredAt = readBackupDate(item.occurred_at);
    const createdAt = readBackupDate(item.created_at);
    const updatedAt = item.updated_at === undefined ? createdAt : readBackupDate(item.updated_at);
    txIds.add(id);
    transactions.push({
      id,
      kind,
      amount,
      wallet_id: walletId,
      to_wallet_id: toWalletId,
      fee,
      category_id: categoryId,
      note,
      occurred_at: occurredAt,
      created_at: createdAt,
      updated_at: updatedAt,
    });
  }

  const s = raw.settings;
  if (!isPlainObject(s)) backupFail();
  const nickname = readBackupString(s.nickname, true).trim();
  if (nickname.length > 40) backupFail();
  const theme = s.theme;
  if (theme !== 'Light' && theme !== 'Dark' && theme !== 'System') backupFail();
  const privacyMode = s.privacy_mode;
  if (privacyMode !== 'Visible' && privacyMode !== 'Hidden') backupFail();
  const monthStartDay = readBackupInt(s.month_start_day);
  if (monthStartDay < 1 || monthStartDay > 28) backupFail();
  const weekStartRaw = s.week_start;
  const weekStart =
    weekStartRaw === undefined || weekStartRaw === null
      ? 'monday'
      : weekStartRaw === 'monday' || weekStartRaw === 'sunday'
        ? weekStartRaw
        : backupFail();
  const lastRaw = readBackupOptionalString(s.last_wallet_id);
  const activeLast = lastRaw
    ? wallets.find((w) => w.id === lastRaw && w.archived_at === null)
    : undefined;
  const lastBackupRaw =
    s.last_backup_at === undefined || s.last_backup_at === null
      ? null
      : readBackupDate(s.last_backup_at);
  if (typeof s.onboarded !== 'boolean') backupFail();

  return {
    schema_version: SCHEMA_VERSION,
    wallets,
    categories,
    transactions,
    settings: {
      nickname,
      theme,
      privacy_mode: privacyMode,
      month_start_day: monthStartDay,
      week_start: weekStart,
      last_wallet_id: activeLast?.id ?? null,
      last_backup_at: lastBackupRaw,
      onboarded: s.onboarded,
    },
  };
}

export function backupPreview(state: SakkuData): BackupPreview {
  return {
    schema_version: state.schema_version,
    nickname: state.settings.nickname,
    wallet_count: state.wallets.length,
    active_wallet_count: state.wallets.filter((w) => w.archived_at === null).length,
    category_count: state.categories.length,
    transaction_count: state.transactions.length,
  };
}

export function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const text = String(value);
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function localDateTimeParts(iso: string): { tanggal: string; waktu: string } {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return { tanggal: iso, waktu: '' };
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return { tanggal: toDateKey(date), waktu: `${hh}:${mm}` };
}

const CSV_KIND_LABELS: Record<TransactionKind, string> = {
  Income: 'Pemasukan',
  Expense: 'Pengeluaran',
  Transfer: 'Transfer',
  Adjustment: 'Koreksi Saldo',
};

export function exportTransactionsCsvText(data: SakkuData): string {
  const walletName = (id: string | null): string =>
    id ? (data.wallets.find((w) => w.id === id)?.name ?? '') : '';
  const categoryName = (id: string | null): string =>
    id ? (data.categories.find((c) => c.id === id)?.name ?? '') : '';

  const rows = data.transactions
    .slice()
    .sort(
      (a, b) =>
        Date.parse(a.occurred_at) - Date.parse(b.occurred_at) ||
        Date.parse(a.created_at) - Date.parse(b.created_at),
    )
    .map((t) => {
      const { tanggal, waktu } = localDateTimeParts(t.occurred_at);
      const walletLabel =
        t.kind === 'Transfer' && t.to_wallet_id
          ? `${walletName(t.wallet_id)} ke ${walletName(t.to_wallet_id)}`
          : walletName(t.wallet_id);
      return [
        csvCell(tanggal),
        csvCell(waktu),
        csvCell(CSV_KIND_LABELS[t.kind]),
        csvCell(categoryName(t.category_id)),
        csvCell(walletLabel),
        csvCell(t.amount),
        csvCell(t.note ?? ''),
      ].join(',');
    });

  const header = 'Tanggal,Waktu,Jenis,Kategori,Dompet,Nominal,Catatan';
  return [header, ...rows].join('\r\n');
}
