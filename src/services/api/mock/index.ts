/** Implementasi mock API untuk pratinjau browser (paritas perilaku Rust core). */

import {
  deleteAllData,
  exportBackup,
  exportTransactionsCsv,
  markBackupSaved,
  previewBackup,
  restoreBackup,
} from './commands/backup';
import {
  createCategory,
  deleteCategory,
  getCategories,
  getCategoryDeletionInfo,
  updateCategory,
} from './commands/categories';
import {
  getRecoveryWarning,
  resetMockData,
  seedStressData,
  startFreshInstall,
} from './commands/dev';
import { getRecap } from './commands/recap';
import { getStorageInfo, updateSettings } from './commands/settings';
import {
  checkOverdraft,
  createTransaction,
  deleteTransaction,
  getBootstrap,
  getSummary,
  getTransactions,
  queryHistory,
  restoreTransaction,
  updateTransaction,
} from './commands/transactions';
import {
  adjustWalletBalance,
  createWallet,
  deleteWallet,
  getWalletDeletionInfo,
  getWallets,
  previewAdjustment,
  updateWallet,
} from './commands/wallets';
import { getWidgetSnapshot } from './commands/widget';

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
  getRecap,
  getStorageInfo,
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
