/** Kontrak tipe dan error publik Sakku. */

export type PrivacyMode = 'Visible' | 'Hidden';
export type ThemeMode = 'Light' | 'Dark' | 'System';
export type WeekStart = 'monday' | 'sunday';
export type CategoryKind = 'Income' | 'Expense';
export type TransactionKind = 'Income' | 'Expense' | 'Transfer' | 'Adjustment';
export type TransactionInputKind = Exclude<TransactionKind, 'Adjustment'>;

export const SCHEMA_VERSION = 1;
export const MAX_TRANSACTION_AMOUNT = 999_999_999_999;
export const MAX_NOTE_LENGTH = 200;

/** Dompet. Field mengikuti tabel `wallets` di PRD. */
export interface Wallet {
  id: string;
  name: string;
  initial_balance: number;
  icon: string;
  color: string;
  sort_order: number;
  archived_at: string | null;
  created_at: string;
}

/** Kategori. Field mengikuti tabel `categories` di PRD. */
export interface Category {
  id: string;
  name: string;
  kind: CategoryKind;
  icon: string;
  color: string;
  archived_at: string | null;
}

/** Transaksi. Field mengikuti tabel `transactions` di PRD. */
export interface Transaction {
  id: string;
  kind: TransactionKind;
  amount: number;
  wallet_id: string;
  to_wallet_id: string | null;
  fee: number;
  category_id: string | null;
  note: string | null;
  occurred_at: string;
  created_at: string;
  updated_at: string;
}

/** Preferensi pengguna. Field mengikuti tabel `settings` di PRD. */
export interface Settings {
  nickname: string;
  theme: ThemeMode;
  privacy_mode: PrivacyMode;
  month_start_day: number;
  week_start: WeekStart;
  last_wallet_id: string | null;
  last_backup_at: string | null;
  onboarded: boolean;
}

/** Isi file `sakku.json`. */
export interface SakkuData {
  schema_version: number;
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
  settings: Settings;
}

/** Dompet untuk ditampilkan: data dompet + saldo hasil hitungan core. */
export interface WalletWithBalance extends Wallet {
  balance: number;
}

/** Transaksi untuk ditampilkan: data transaksi + label turunan dari core. */
export interface TransactionView extends Transaction {
  wallet_name: string;
  to_wallet_name: string | null;
  category_name: string | null;
  category_icon: string | null;
  category_color: string | null;
}

/** Ringkasan saldo dan periode berjalan. Dihitung core. */
export interface Summary {
  total_balance: number;
  active_wallet_count: number;
  wallet_names: string[];
  month_income: number;
  month_expense: number;
  today_expense: number;
  period_start: string;
  period_end: string;
}

/** Data awal yang dibutuhkan layar pertama. */
export interface BootstrapData {
  settings: Settings;
  wallets: WalletWithBalance[];
  categories: Category[];
  summary: Summary;
  recent_transactions: TransactionView[];
}

export interface TransactionInput {
  kind: TransactionInputKind;
  amount: number;
  wallet_id: string;
  to_wallet_id?: string | null;
  fee?: number;
  category_id?: string | null;
  note?: string | null;
  occurred_at?: string | null;
}

export interface OverdraftCheck {
  will_go_negative: boolean;
  wallet_name: string | null;
  projected_balance: number | null;
}

export interface WalletInput {
  name: string;
  initial_balance: number;
  icon: string;
  color: string;
}

export interface WalletDeletionInfo {
  wallet_id: string;
  wallet_name: string;
  balance: number;
  has_transactions: boolean;
  transaction_count: number;
  has_balance: boolean;
  will_archive: boolean;
  other_wallets: { id: string; name: string }[];
}

export interface DeleteWalletInput {
  wallet_id: string;
  transfer_to_wallet_id?: string | null;
}

export interface DeleteWalletResult {
  archived: boolean;
  transferred_amount: number;
}

export interface AdjustmentPreview {
  wallet_id: string;
  wallet_name: string;
  current_balance: number;
  actual_balance: number;
  difference: number;
  will_change: boolean;
}

export interface AdjustmentResult {
  transaction: Transaction | null;
  difference: number;
}

export interface TransactionUpdateInput {
  kind: TransactionKind;
  amount: number;
  wallet_id: string;
  to_wallet_id?: string | null;
  fee?: number;
  category_id?: string | null;
  note?: string | null;
  occurred_at?: string | null;
}

export interface HistoryFilter {
  kind?: TransactionKind | 'all';
  wallet_id?: string | null;
  category_id?: string | null;
  /** Tanggal lokal inklusif, format YYYY-MM-DD. */
  date_from?: string | null;
  date_to?: string | null;
  /** Pencarian isi catatan, tanpa membedakan huruf besar/kecil. */
  search?: string | null;
}

export interface HistoryDayGroup {
  /** Tanggal lokal YYYY-MM-DD. */
  date: string;
  total_income: number;
  total_expense: number;
  transactions: TransactionView[];
}

export interface HistoryResult {
  groups: HistoryDayGroup[];
  total_count: number;
}

export type RecapMode = 'expense' | 'income' | 'both';
export type RecapPeriod = 'day' | 'week' | 'month' | 'custom';

export interface RecapInput {
  mode: RecapMode;
  period: RecapPeriod;
  start_ts: number;
  end_ts: number;
}

export type RecapGranularity = 'four_hour' | 'day' | 'week' | 'month';

export interface RecapSummary {
  total_expense: number;
  total_income: number;
  net: number;
  tx_count: number;
  avg_per_day: number;
}

export interface RecapLinePoint {
  key: string;
  label: string;
  expense: number;
  income: number;
}

export interface RecapPieSlice {
  category_id: string;
  name: string;
  color_hex: string;
  amount: number;
  percent: number;
}

export interface RecapResult {
  granularity: RecapGranularity;
  summary: RecapSummary;
  line_series: RecapLinePoint[];
  pie_expense: RecapPieSlice[];
  pie_income: RecapPieSlice[];
}

export interface StorageInfo {
  data_bytes: number;
  backup_bytes: number;
}

export interface CategoryInput {
  name: string;
  kind: CategoryKind;
  icon: string;
  color: string;
}

export interface CategoryUpdateInput {
  name: string;
  icon: string;
  color: string;
}

export interface CategoryDeletionInfo {
  category_id: string;
  category_name: string;
  transaction_count: number;
  will_archive: boolean;
}

export interface DeleteCategoryResult {
  archived: boolean;
}

export interface BackupPreview {
  schema_version: number;
  nickname: string;
  wallet_count: number;
  active_wallet_count: number;
  category_count: number;
  transaction_count: number;
}

/** Satu dompet aktif di snapshot widget (hanya id & nama, tanpa saldo). */
export interface WidgetWalletSnapshot {
  id: string;
  name: string;
}

/**
 * Snapshot widget homescreen. Saat mode aplikasi Tersembunyi, nominal mentah
 * (`balance`, `today_expense`) bernilai null dan teks `*_text` sudah tersamar.
 */
export interface WidgetSnapshot {
  date_key: string;
  privacy_mode: PrivacyMode;
  theme: ThemeMode;
  nickname: string;
  balance: number | null;
  balance_text: string;
  today_expense: number | null;
  today_expense_text: string;
  wallets: WidgetWalletSnapshot[];
  last_wallet_id: string | null;
  contains_sensitive_amounts: boolean;
  updated_at: string;
}

export class SakkuApiError extends Error {
  code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'SakkuApiError';
    this.code = code;
  }
}
