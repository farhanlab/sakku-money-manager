/** Adaptor command Tauri untuk runtime aplikasi. */

import { invoke } from '@tauri-apps/api/core';
import {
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
  type HistoryResult,
  type OverdraftCheck,
  type RecapInput,
  type RecapResult,
  type Settings,
  type StorageInfo,
  type Summary,
  type Transaction,
  type TransactionInput,
  type TransactionView,
  type Wallet,
  type WalletDeletionInfo,
  type WalletInput,
  type WalletWithBalance,
  type WidgetSnapshot,
} from '../../domain/types';
import type { SakkuApi } from './mock';

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

async function callTauri<T>(command: string, args?: Record<string, unknown>): Promise<T> {
  try {
    return await invoke<T>(command, args);
  } catch (error) {
    if (error && typeof error === 'object' && 'message' in error) {
      const payload = error as { code?: unknown; message?: unknown };
      throw new SakkuApiError(
        typeof payload.code === 'string' ? payload.code : 'TAURI_ERROR',
        typeof payload.message === 'string'
          ? payload.message
          : 'Terjadi kesalahan. Coba lagi.',
      );
    }
    if (typeof error === 'string') throw new SakkuApiError('TAURI_ERROR', error);
    throw new SakkuApiError('TAURI_ERROR', 'Terjadi kesalahan. Coba lagi.');
  }
}

const mockOnly = async (): Promise<never> => {
  throw new SakkuApiError(
    'MOCK_ONLY',
    'Fitur pratinjau ini hanya tersedia di mode browser.',
  );
};

export const tauriApi: SakkuApi = {
  getBootstrap: () => callTauri<BootstrapData>('get_bootstrap'),
  getSummary: () => callTauri<Summary>('get_summary'),
  getWallets: () => callTauri<WalletWithBalance[]>('get_wallets'),
  getCategories: () => callTauri<Category[]>('get_categories'),
  getTransactions: () => callTauri<TransactionView[]>('get_transactions'),
  checkOverdraft: (input) => callTauri<OverdraftCheck>('check_overdraft', { input }),
  createTransaction: (input) => callTauri<Transaction>('create_transaction', { input }),
  updateTransaction: (id, input) =>
    callTauri<Transaction>('update_transaction', { id, input }),
  deleteTransaction: (id) => callTauri<Transaction>('delete_transaction', { id }),
  restoreTransaction: async (transaction) => {
    await callTauri<void>('restore_transaction', { transaction });
  },
  queryHistory: (filter = {}) =>
    callTauri<HistoryResult>('query_history', {
      filter: {
        kind: filter.kind === 'all' ? null : (filter.kind ?? null),
        wallet_id: filter.wallet_id ?? null,
        category_id: filter.category_id ?? null,
        date_from: filter.date_from ?? null,
        date_to: filter.date_to ?? null,
        search: filter.search ?? null,
      },
    }),
  getRecap: (input: RecapInput) =>
    callTauri<RecapResult>('get_recap', {
      mode: input.mode,
      period: input.period,
      start_ts: input.start_ts,
      end_ts: input.end_ts,
    }),
  getStorageInfo: () => callTauri<StorageInfo>('get_storage_info'),
  createCategory: (input) => callTauri<Category>('create_category', { input }),
  updateCategory: (id, input) => callTauri<Category>('update_category', { id, input }),
  getCategoryDeletionInfo: (id) =>
    callTauri<CategoryDeletionInfo>('get_category_deletion_info', { id }),
  deleteCategory: (id) => callTauri<DeleteCategoryResult>('delete_category', { id }),
  updateSettings: (patch) => callTauri<Settings>('update_settings', { patch }),
  createWallet: (input) => callTauri<Wallet>('create_wallet', { input }),
  updateWallet: (id, input) => callTauri<Wallet>('update_wallet', { id, input }),
  getWalletDeletionInfo: (walletId) =>
    callTauri<WalletDeletionInfo>('get_wallet_deletion_info', { id: walletId }),
  deleteWallet: (input) => callTauri<DeleteWalletResult>('delete_wallet', { input }),
  previewAdjustment: (walletId, actualBalance) =>
    callTauri<AdjustmentPreview>('preview_adjustment', {
      wallet_id: walletId,
      actual_balance: actualBalance,
    }),
  adjustWalletBalance: (walletId, actualBalance) =>
    callTauri<AdjustmentResult>('adjust_wallet_balance', {
      wallet_id: walletId,
      actual_balance: actualBalance,
    }),
  getWidgetSnapshot: () => callTauri<WidgetSnapshot>('get_widget_snapshot'),
  exportBackup: () => callTauri<string>('export_backup'),
  markBackupSaved: () => callTauri<Settings>('mark_backup_saved'),
  previewBackup: (jsonText) => callTauri<BackupPreview>('preview_backup', { json_text: jsonText }),
  restoreBackup: async (jsonText) => {
    await callTauri<void>('restore_backup', { json_text: jsonText });
  },
  exportTransactionsCsv: () => callTauri<string>('export_transactions_csv'),
  deleteAllData: async () => {
    await callTauri<void>('delete_all_data');
  },
  seedStressData: () => mockOnly(),
  resetMockData: () => mockOnly(),
  startFreshInstall: () => mockOnly(),
  getRecoveryWarning: () => callTauri<string | null>('get_recovery_warning'),
};
