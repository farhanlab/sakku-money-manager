import {
  SakkuApiError,
  type Settings,
  type StorageInfo,
} from '../../../../domain/types';
import { getState, persist } from '../storage';
import { deepClone } from '../utils';

export async function updateSettings(patch: Partial<Settings>): Promise<Settings> {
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
  if (patch.week_start !== undefined) {
    if (patch.week_start !== 'monday' && patch.week_start !== 'sunday') {
      throw new SakkuApiError('INVALID_WEEK_START', 'Awal minggu tidak dikenal.');
    }
    next.week_start = patch.week_start;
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

export async function getStorageInfo(): Promise<StorageInfo> {
  const json = JSON.stringify(getState());
  const bytes = new TextEncoder().encode(json).length;
  return { data_bytes: bytes, backup_bytes: 0 };
}
