/** Helper tanggal lokal bersama untuk UI Rekap dan mock API. */

import type { WeekStart } from '../services/api';

export const MAX_CUSTOM_DAYS = 186;

export const MONTHS_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export const WEEKDAY_SHORT_ID = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
}

export function endOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
}

export function addLocalDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 0, 0, 0, 0);
}

export function startOfWeekLocal(date: Date, weekStart: WeekStart): Date {
  const start = startOfLocalDay(date);
  const day = start.getDay(); // 0 = Minggu
  const offset = weekStart === 'monday' ? (day + 6) % 7 : day;
  return addLocalDays(start, -offset);
}

export function startOfMonthLocal(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0, 0);
}

export function endOfMonthLocal(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
}

export function nextMonthLocal(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 1, 0, 0, 0, 0);
}

/** Kunci tanggal lokal "YYYY-MM-DD" dari Date. */
export function localDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function dateKeyUtcMs(key: string): number {
  const [year, month, day] = key.split('-').map(Number);
  return Date.UTC(year, (month ?? 1) - 1, day ?? 1);
}

/** Selisih hari kalender antara dua kunci YYYY-MM-DD. */
export function dateKeyDiffDays(startKey: string, endKey: string): number {
  return Math.round((dateKeyUtcMs(endKey) - dateKeyUtcMs(startKey)) / 86_400_000);
}

/** Selisih hari kalender lokal antara dua Date. */
export function localDateDiffDays(startDate: Date, endDate: Date): number {
  return dateKeyDiffDays(localDateKey(startDate), localDateKey(endDate));
}

export function shortDate(date: Date): string {
  return `${date.getDate()} ${MONTHS_SHORT_ID[date.getMonth()]}`;
}

export function weekdayShort(date: Date): string {
  return WEEKDAY_SHORT_ID[(date.getDay() + 6) % 7];
}
