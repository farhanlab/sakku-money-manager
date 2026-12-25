/** Helper tanggal & rentang untuk layar Rekap (waktu lokal perangkat). */

import type { RecapGranularity, RecapPeriod, WeekStart } from '../services/api';
import { formatDateKey, parseDateKey } from './format';
import {
  MAX_CUSTOM_DAYS,
  MONTHS_SHORT_ID,
  addLocalDays,
  dateKeyDiffDays,
  endOfLocalDay,
  endOfMonthLocal,
  startOfLocalDay,
  startOfMonthLocal,
  startOfWeekLocal,
} from './local-date';

export { MAX_CUSTOM_DAYS, dateKeyDiffDays };
export { addLocalDays, endOfLocalDay, endOfMonthLocal, startOfLocalDay, startOfMonthLocal, startOfWeekLocal };

export const MONTHS_FULL_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export interface DateRange {
  start: Date;
  end: Date;
}

export type RecapCustomRange = { startKey: string; endKey: string };

export function validateCustomRange(startKey: string, endKey: string): string | null {
  if (!startKey || !endKey) return 'Pilih tanggal mulai dan selesai.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startKey) || !/^\d{4}-\d{2}-\d{2}$/.test(endKey)) {
    return 'Tanggal tidak valid.';
  }
  if (startKey > endKey) return 'Tanggal mulai tidak boleh setelah tanggal selesai.';
  if (dateKeyDiffDays(startKey, endKey) > MAX_CUSTOM_DAYS) {
    return 'Rentang maksimal 6 bulan (186 hari).';
  }
  return null;
}

export function customDateRange(range: RecapCustomRange): DateRange | null {
  if (validateCustomRange(range.startKey, range.endKey)) return null;
  const start = parseDateKey(range.startKey);
  const end = parseDateKey(range.endKey);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  return { start: startOfLocalDay(start), end: endOfLocalDay(end) };
}

export function periodDateRange(
  period: RecapPeriod,
  anchor: Date,
  weekStart: WeekStart,
  custom: RecapCustomRange | null = null,
): DateRange {
  if (period === 'day') {
    return { start: startOfLocalDay(anchor), end: endOfLocalDay(anchor) };
  }
  if (period === 'week') {
    const start = startOfWeekLocal(anchor, weekStart);
    return { start, end: endOfLocalDay(addLocalDays(start, 6)) };
  }
  if (period === 'month') {
    return { start: startOfMonthLocal(anchor), end: endOfMonthLocal(anchor) };
  }
  if (custom) {
    const range = customDateRange(custom);
    if (range) return range;
  }
  return { start: startOfMonthLocal(anchor), end: endOfLocalDay(anchor) };
}

export function formatFullDate(date: Date): string {
  return `${date.getDate()} ${MONTHS_FULL_ID[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatDateRange(start: Date, end: Date): string {
  const sameYear = start.getFullYear() === end.getFullYear();
  const sameMonth = sameYear && start.getMonth() === end.getMonth();
  const sameDay =
    sameMonth &&
    start.getDate() === end.getDate();
  if (sameDay) return formatFullDate(start);
  if (sameMonth) {
    return `${start.getDate()} – ${end.getDate()} ${MONTHS_SHORT_ID[start.getMonth()]} ${start.getFullYear()}`;
  }
  if (sameYear) {
    return `${start.getDate()} ${MONTHS_SHORT_ID[start.getMonth()]} – ${end.getDate()} ${MONTHS_SHORT_ID[end.getMonth()]} ${start.getFullYear()}`;
  }
  return `${start.getDate()} ${MONTHS_SHORT_ID[start.getMonth()]} ${start.getFullYear()} – ${end.getDate()} ${MONTHS_SHORT_ID[end.getMonth()]} ${end.getFullYear()}`;
}

export function recapPeriodLabel(
  period: RecapPeriod,
  anchor: Date,
  weekStart: WeekStart,
  custom: RecapCustomRange | null = null,
): string {
  if (period === 'day') return formatFullDate(anchor);
  if (period === 'week') {
    const range = periodDateRange('week', anchor, weekStart);
    return formatDateRange(range.start, range.end);
  }
  if (period === 'month') {
    return `${MONTHS_FULL_ID[anchor.getMonth()]} ${anchor.getFullYear()}`;
  }
  if (custom) {
    const range = customDateRange(custom);
    if (range) return formatDateRange(range.start, range.end);
  }
  return '';
}

export function recapTooltipLabel(key: string, granularity: RecapGranularity): string {
  if (granularity === 'four_hour') {
    const hour = Number(key);
    const endHour = (hour + 4) % 24;
    return `${String(hour).padStart(2, '0')}:00–${String(endHour).padStart(2, '0')}:00`;
  }
  if (granularity === 'month' && /^\d{4}-\d{2}$/.test(key)) {
    const [year, month] = key.split('-').map(Number);
    return `${MONTHS_FULL_ID[(month ?? 1) - 1]} ${year}`;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(key)) {
    return formatDateKey(key);
  }
  return key;
}
