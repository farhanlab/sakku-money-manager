/** Penyimpanan state mock di localStorage + sinkronisasi snapshot widget. */

import { SCHEMA_VERSION, type SakkuData } from '../../../domain/types';
import { createSeedData } from './seed';
import { writeWidgetSnapshot } from './snapshot';
import { storageAvailable } from './utils';

const STORAGE_KEY = 'sakku.mock.v1';
let memoryState: SakkuData | null = null;

function looksLikeState(value: unknown): value is SakkuData {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<SakkuData>;
  if (v.schema_version !== SCHEMA_VERSION) return false;
  if (!Array.isArray(v.wallets) || !Array.isArray(v.categories) || !Array.isArray(v.transactions)) {
    return false;
  }
  const s = v.settings;
  if (!s || typeof s !== 'object' || typeof s.nickname !== 'string') return false;
  if (s.theme !== 'Light' && s.theme !== 'Dark' && s.theme !== 'System') return false;
  if (s.privacy_mode !== 'Visible' && s.privacy_mode !== 'Hidden') return false;
  return true;
}

function readPersisted(): SakkuData | null {
  if (!storageAvailable()) return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!looksLikeState(parsed)) return null;
    if (parsed.settings.week_start !== 'monday' && parsed.settings.week_start !== 'sunday') {
      parsed.settings.week_start = 'monday';
    }
    return parsed;
  } catch {
    return null;
  }
}

export function persist(): void {
  if (!memoryState) return;
  if (storageAvailable()) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryState));
    } catch {
      // Penyimpanan penuh atau diblokir: data mock tetap hidup di memori.
    }
  }
  // Setiap perubahan data atau preferensi menulis ulang snapshot widget.
  writeWidgetSnapshot(memoryState);
}

export function getState(): SakkuData {
  if (!memoryState) {
    memoryState = readPersisted() ?? createSeedData();
  }
  return memoryState;
}

export function setState(next: SakkuData | null): void {
  memoryState = next;
}
