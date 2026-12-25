import type { PrivacyMode, TransactionKind } from '../services/api';
import { MONTHS_SHORT_ID } from './local-date';

export { MONTHS_SHORT_ID } from './local-date';

/** Half Privacy aplikasi selalu memakai panjang titik tetap 6. */
export const HIDDEN_AMOUNT = 'Rp ••••••';
export const HIDDEN_AMOUNT_COMPACT = 'Rp ••••••';
/** Widget Android punya format privasi sendiri (6 titik) yang terpisah dari aplikasi. */
export const WIDGET_HIDDEN_AMOUNT = 'Rp ••••••';

const rupiahFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
  useGrouping: true,
});

/** 1250000 -> "1.250.000" (tanpa "Rp"). */
export function groupDigits(amount: number): string {
  if (!Number.isFinite(amount)) return '0';
  return rupiahFormatter.format(Math.abs(Math.trunc(amount)));
}

/** 1250000 -> "Rp 1.250.000". Nominal negatif -> "-Rp 1.250.000". */
export function formatRupiah(amount: number): string {
  if (!Number.isFinite(amount)) return 'Rp 0';
  const value = Math.trunc(amount);
  const body = `Rp ${groupDigits(value)}`;
  return value < 0 ? `- ${body}` : body;
}

/** Format saldo dengan mode privasi. Mode tersembunyi memakai "Rp ••••••". */
export function formatMoney(amount: number, privacy: PrivacyMode = 'Visible', compact = false): string {
  if (privacy === 'Hidden') return compact ? HIDDEN_AMOUNT_COMPACT : HIDDEN_AMOUNT;
  return formatRupiah(amount);
}

export function signForTransaction(kind: TransactionKind, amount: number): '+' | '-' {
  if (kind === 'Income') return '+';
  if (kind === 'Expense' || kind === 'Transfer') return '-';
  return amount < 0 ? '-' : '+';
}

/**
 * Nominal transaksi dengan arah eksplisit: "+ Rp 1.500.000" atau "- Rp 25.000".
 * Warna dan tanda selalu tampil bersamaan (lihat AGENTS.md).
 */
export function formatSignedMoney(
  amount: number,
  kind: TransactionKind,
  privacy: PrivacyMode = 'Visible',
  compact = false,
): string {
  const sign = signForTransaction(kind, amount);
  if (privacy === 'Hidden') {
    return `${sign} ${compact ? HIDDEN_AMOUNT_COMPACT : HIDDEN_AMOUNT}`;
  }
  return `${sign} Rp ${groupDigits(amount)}`;
}

export function isSameLocalDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function formatClock(value: Date | string): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '--:--';
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

/** Label tanggal ringkas untuk chip waktu di lembar input: "Hari ini, 12:30". */
export function formatSheetDate(value: Date, now: Date = new Date()): string {
  const time = formatClock(value);
  if (isSameLocalDay(value, now)) return `Hari ini, ${time}`;
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (isSameLocalDay(value, yesterday)) return `Kemarin, ${time}`;
  const day = value.getDate();
  const month = MONTHS_SHORT_ID[value.getMonth()];
  const year = value.getFullYear() !== now.getFullYear() ? ` ${value.getFullYear()}` : '';
  return `${day} ${month}${year}, ${time}`;
}

/** Waktu ringkas baris transaksi: jam untuk hari ini, "Kemarin", atau jam untuk hari lain. */
export function formatListTime(value: Date | string, now: Date = new Date()): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '';
  if (isSameLocalDay(date, now)) return formatClock(date);
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (isSameLocalDay(date, yesterday)) return 'Kemarin';
  return formatClock(date);
}

/** Kunci tanggal lokal "YYYY-MM-DD" dari Date, untuk nama file dan filter. */
export function toDateKey(value: Date): string {
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${value.getFullYear()}-${month}-${day}`;
}

/** Ubah kunci tanggal lokal "YYYY-MM-DD" menjadi Date lokal (tengah malam). */
export function parseDateKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

/** Label kunci tanggal lokal "YYYY-MM-DD" menjadi "24 Des 2026". */
export function formatDateKey(key: string): string {
  const date = parseDateKey(key);
  if (Number.isNaN(date.getTime())) return key;
  return `${date.getDate()} ${MONTHS_SHORT_ID[date.getMonth()]} ${date.getFullYear()}`;
}

/** Tanggal singkat untuk pill tile cadangan, mis. "25 Des". */
export function formatShortDate(value: Date | string): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getDate()} ${MONTHS_SHORT_ID[date.getMonth()]}`;
}

/** Ukuran file ringkas untuk info penyimpanan lokal. */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const rounded = unit === 0 ? Math.round(value) : Math.round(value * 10) / 10;
  return `${String(rounded).replace('.', ',')} ${units[unit]}`;
}

/** Label tanggal ringkas untuk grup riwayat: "Hari ini, 24 Des". */
export function formatDayLabel(value: Date, now: Date = new Date()): string {
  const day = value.getDate();
  const month = MONTHS_SHORT_ID[value.getMonth()];
  const year = value.getFullYear() !== now.getFullYear() ? ` ${value.getFullYear()}` : '';
  const base = `${day} ${month}${year}`;
  if (isSameLocalDay(value, now)) return `Hari ini, ${base}`;
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (isSameLocalDay(value, yesterday)) return `Kemarin, ${base}`;
  return base;
}
