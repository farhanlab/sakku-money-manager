import type { WidgetSnapshot } from '../../../../domain/types';
import { toDateKey } from '../../../../domain/format';
import { readWidgetSnapshot, writeWidgetSnapshot } from '../snapshot';
import { getState } from '../storage';
import { deepClone } from '../utils';

/**
 * Snapshot untuk widget native. Kalau tanggal sudah berganti atau mode saldo
 * berubah, snapshot dihitung ulang dan ditulis lagi.
 */
export async function getWidgetSnapshot(): Promise<WidgetSnapshot> {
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
