/** Rekap otomatis untuk mock API (paritas perilaku Rust core). */

import {
  MAX_CUSTOM_DAYS,
  MONTHS_SHORT_ID,
  addLocalDays,
  localDateDiffDays,
  localDateKey,
  nextMonthLocal,
  shortDate,
  startOfLocalDay,
  startOfWeekLocal,
  weekdayShort,
} from '../../../domain/local-date';
import {
  SakkuApiError,
  type RecapGranularity,
  type RecapInput,
  type RecapLinePoint,
  type RecapPieSlice,
  type RecapResult,
  type SakkuData,
  type Transaction,
  type WeekStart,
} from '../../../domain/types';
import { checkedAdd } from './ledger';

interface BucketDef {
  key: string;
  label: string;
  startMs: number;
  endMs: number;
}

interface PieAgg {
  name: string;
  color_hex: string;
  amount: number;
}

function colorHex(token: string | null | undefined): string {
  const clean = (token ?? '').trim();
  if (clean.startsWith('#')) return clean;
  switch (clean.toLowerCase()) {
    case 'primary':
      return '#FFD93D';
    case 'income':
      return '#6BE585';
    case 'expense':
      return '#FF6B6B';
    case 'transfer':
      return '#6CB4FF';
    case 'secondary':
      return '#B892FF';
    default:
      return '#B892FF';
  }
}

function dayBucket(date: Date, key: string, label: string): BucketDef {
  const start = startOfLocalDay(date);
  const end = addLocalDays(start, 1);
  return { key, label, startMs: start.getTime(), endMs: end.getTime() };
}

function buildBuckets(
  period: RecapInput['period'],
  startDate: Date,
  endDate: Date,
  weekStart: WeekStart,
): { granularity: RecapGranularity; buckets: BucketDef[] } {
  if (period === 'day') {
    const base = startOfLocalDay(startDate);
    const buckets: BucketDef[] = [];
    for (let i = 0; i < 6; i += 1) {
      const hour = i * 4;
      const start = new Date(base.getFullYear(), base.getMonth(), base.getDate(), hour, 0, 0, 0);
      const end =
        hour + 4 >= 24
          ? addLocalDays(base, 1)
          : new Date(base.getFullYear(), base.getMonth(), base.getDate(), hour + 4, 0, 0, 0);
      const label = String(hour).padStart(2, '0');
      buckets.push({ key: label, label, startMs: start.getTime(), endMs: end.getTime() });
    }
    return { granularity: 'four_hour', buckets };
  }

  if (period === 'week') {
    const ws = startOfWeekLocal(startDate, weekStart);
    const buckets: BucketDef[] = [];
    for (let i = 0; i < 7; i += 1) {
      const date = addLocalDays(ws, i);
      buckets.push(dayBucket(date, localDateKey(date), weekdayShort(date)));
    }
    return { granularity: 'day', buckets };
  }

  if (period === 'month') {
    const first = new Date(startDate.getFullYear(), startDate.getMonth(), 1, 0, 0, 0, 0);
    const next = nextMonthLocal(first);
    const buckets: BucketDef[] = [];
    for (let date = first; date < next; date = addLocalDays(date, 1)) {
      buckets.push(dayBucket(date, localDateKey(date), String(date.getDate())));
    }
    return { granularity: 'day', buckets };
  }

  const start = startOfLocalDay(startDate);
  const end = startOfLocalDay(endDate);
  const span = Math.max(0, localDateDiffDays(start, end));
  if (span <= 62) {
    const buckets: BucketDef[] = [];
    for (let date = start; date <= end; date = addLocalDays(date, 1)) {
      buckets.push(dayBucket(date, localDateKey(date), shortDate(date)));
    }
    return { granularity: 'day', buckets };
  }

  const ws = startOfWeekLocal(start, weekStart);
  let weekCount = 0;
  for (let cursor = ws; cursor <= end; cursor = addLocalDays(cursor, 7)) weekCount += 1;
  if (weekCount <= 12) {
    const buckets: BucketDef[] = [];
    for (let cursor = ws; cursor <= end; cursor = addLocalDays(cursor, 7)) {
      const bucketStart = startOfLocalDay(cursor);
      const bucketEnd = addLocalDays(bucketStart, 7);
      buckets.push({
        key: localDateKey(cursor),
        label: shortDate(cursor),
        startMs: bucketStart.getTime(),
        endMs: bucketEnd.getTime(),
      });
    }
    return { granularity: 'week', buckets };
  }

  const buckets: BucketDef[] = [];
  let first = new Date(start.getFullYear(), start.getMonth(), 1, 0, 0, 0, 0);
  while (first <= end) {
    const next = nextMonthLocal(first);
    buckets.push({
      key: `${first.getFullYear()}-${String(first.getMonth() + 1).padStart(2, '0')}`,
      label: `${MONTHS_SHORT_ID[first.getMonth()]} ${first.getFullYear()}`,
      startMs: first.getTime(),
      endMs: next.getTime(),
    });
    first = next;
  }
  return { granularity: 'month', buckets };
}

function addPie(map: Map<string, PieAgg>, tx: Transaction, data: SakkuData): void {
  const categoryId = tx.category_id ?? '__uncategorized__';
  const category = tx.category_id
    ? data.categories.find((item) => item.id === tx.category_id)
    : undefined;
  let entry = map.get(categoryId);
  if (!entry) {
    entry = {
      name: category?.name ?? 'Lainnya',
      color_hex: category ? colorHex(category.color) : '#B892FF',
      amount: 0,
    };
    map.set(categoryId, entry);
  }
  entry.amount = checkedAdd(entry.amount, tx.amount);
}

function buildPie(map: Map<string, PieAgg>, total: number): RecapPieSlice[] {
  if (total <= 0 || map.size === 0) return [];
  const slices: RecapPieSlice[] = [];
  for (const [categoryId, agg] of map) {
    const raw = (agg.amount / total) * 100;
    const percent = Number.isFinite(raw) ? raw : 0;
    slices.push({
      category_id: categoryId,
      name: agg.name,
      color_hex: agg.color_hex,
      amount: agg.amount,
      percent,
    });
  }
  slices.sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name));
  return slices;
}

export function buildRecap(data: SakkuData, input: RecapInput): RecapResult {
  const { mode, period, start_ts, end_ts } = input;
  if (start_ts > end_ts) {
    throw new SakkuApiError(
      'INVALID_RANGE',
      'Tanggal mulai tidak boleh setelah tanggal selesai.',
    );
  }
  const startLocal = new Date(start_ts);
  const endLocal = new Date(end_ts);
  if (Number.isNaN(startLocal.getTime()) || Number.isNaN(endLocal.getTime())) {
    throw new SakkuApiError('INVALID_RANGE', 'Rentang waktu tidak valid.');
  }
  const startDate = startOfLocalDay(startLocal);
  const endDate = startOfLocalDay(endLocal);
  if (period === 'custom' && localDateDiffDays(startDate, endDate) > MAX_CUSTOM_DAYS) {
    throw new SakkuApiError('RANGE_TOO_LONG', 'Rentang maksimal 6 bulan (186 hari).');
  }

  let bucketStartDate = startDate;
  let bucketEndDate = endDate;
  const custom = period === 'custom';
  if (period === 'week') {
    bucketStartDate = startOfWeekLocal(startDate, data.settings.week_start);
    bucketEndDate = addLocalDays(bucketStartDate, 6);
  } else if (period === 'month') {
    bucketStartDate = new Date(startDate.getFullYear(), startDate.getMonth(), 1, 0, 0, 0, 0);
    bucketEndDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0, 0, 0, 0, 0);
  }

  const { granularity, buckets } = buildBuckets(
    period,
    bucketStartDate,
    bucketEndDate,
    data.settings.week_start,
  );

  const filterStartMs = custom ? start_ts : startOfLocalDay(bucketStartDate).getTime();
  const filterEndMs = custom
    ? end_ts
    : addLocalDays(startOfLocalDay(bucketEndDate), 1).getTime() - 1;

  const daysCount = Math.max(
    1,
    period === 'day'
      ? 1
      : period === 'week'
        ? 7
        : period === 'month'
          ? localDateDiffDays(bucketStartDate, bucketEndDate) + 1
          : localDateDiffDays(startDate, endDate) + 1,
  );

  const series: RecapLinePoint[] = buckets.map((bucket) => ({
    key: bucket.key,
    label: bucket.label,
    expense: 0,
    income: 0,
  }));

  let totalExpense = 0;
  let totalIncome = 0;
  let countExpense = 0;
  let countIncome = 0;
  const pieExpenseMap = new Map<string, PieAgg>();
  const pieIncomeMap = new Map<string, PieAgg>();

  for (const tx of data.transactions) {
    if (tx.kind !== 'Income' && tx.kind !== 'Expense') continue;
    const when = new Date(tx.occurred_at);
    const ts = when.getTime();
    if (Number.isNaN(ts) || ts < filterStartMs || ts > filterEndMs) continue;
    const index = buckets.findIndex((bucket) => ts >= bucket.startMs && ts < bucket.endMs);
    if (index === -1) continue;
    if (tx.kind === 'Expense') {
      totalExpense = checkedAdd(totalExpense, tx.amount);
      countExpense += 1;
      series[index].expense = checkedAdd(series[index].expense, tx.amount);
      addPie(pieExpenseMap, tx, data);
    } else {
      totalIncome = checkedAdd(totalIncome, tx.amount);
      countIncome += 1;
      series[index].income = checkedAdd(series[index].income, tx.amount);
      addPie(pieIncomeMap, tx, data);
    }
  }

  const net = checkedAdd(totalIncome, -totalExpense);
  const txCount =
    mode === 'expense' ? countExpense : mode === 'income' ? countIncome : countExpense + countIncome;
  const avgPerDay =
    mode === 'expense'
      ? Math.trunc(totalExpense / daysCount)
      : mode === 'income'
        ? Math.trunc(totalIncome / daysCount)
        : Math.trunc(net / daysCount);

  return {
    granularity,
    summary: {
      total_expense: totalExpense,
      total_income: totalIncome,
      net,
      tx_count: txCount,
      avg_per_day: avgPerDay,
    },
    line_series: series,
    pie_expense: buildPie(pieExpenseMap, totalExpense),
    pie_income: buildPie(pieIncomeMap, totalIncome),
  };
}
