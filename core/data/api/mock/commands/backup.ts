import type { BackupPreview, Settings } from '../../../../domain/types';
import { backupPreview, exportTransactionsCsvText, parseBackupState } from '../backup';
import { createFreshData } from '../seed';
import { getState, persist, setState } from '../storage';
import { deepClone } from '../utils';

export async function exportBackup(): Promise<string> {
  return JSON.stringify(getState(), null, 2);
}

export async function markBackupSaved(): Promise<Settings> {
  const data = getState();
  data.settings.last_backup_at = new Date().toISOString();
  persist();
  return deepClone(data.settings);
}

export async function previewBackup(jsonText: string): Promise<BackupPreview> {
  return backupPreview(parseBackupState(jsonText));
}

/** Pulihkan seluruh data dari teks cadangan yang sudah divalidasi. */
export async function restoreBackup(jsonText: string): Promise<void> {
  setState(parseBackupState(jsonText));
  persist();
}

export async function exportTransactionsCsv(): Promise<string> {
  return exportTransactionsCsvText(getState());
}

/** Hapus semua data dan kembali ke kondisi instalasi baru (layar sambutan). */
export async function deleteAllData(): Promise<void> {
  setState(createFreshData());
  persist();
}
