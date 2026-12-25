/** Data contoh dan kondisi instalasi baru untuk mock API. */

import {
  SCHEMA_VERSION,
  type Category,
  type CategoryKind,
  type SakkuData,
  type Transaction,
  type TransactionKind,
  type Wallet,
} from '../../../domain/types';
import { seedUuid } from './ids';

function atMonthDay(now: Date, daysAgo: number, hours: number, minutes: number): Date {
  const day = Math.max(1, now.getDate() - daysAgo);
  return new Date(now.getFullYear(), now.getMonth(), day, hours, minutes, 0, 0);
}

function atPreviousMonthDay(now: Date, day: number, hours: number, minutes: number): Date {
  return new Date(now.getFullYear(), now.getMonth() - 1, day, hours, minutes, 0, 0);
}

export function createSeedData(now = new Date()): SakkuData {
  const created = new Date(now.getFullYear(), now.getMonth() - 2, 1, 9, 0, 0, 0).toISOString();

  const wallets: Wallet[] = [
    {
      id: seedUuid(1, 1),
      name: 'Cash',
      initial_balance: 300_000,
      icon: 'cash',
      color: 'income',
      sort_order: 0,
      archived_at: null,
      created_at: created,
    },
    {
      id: seedUuid(1, 2),
      name: 'BCA',
      initial_balance: 1_000_000,
      icon: 'bank',
      color: 'transfer',
      sort_order: 1,
      archived_at: null,
      created_at: created,
    },
    {
      id: seedUuid(1, 3),
      name: 'GoPay',
      initial_balance: 250_000,
      icon: 'ewallet',
      color: 'secondary',
      sort_order: 2,
      archived_at: null,
      created_at: created,
    },
  ];

  const cat = (
    n: number,
    name: string,
    kind: CategoryKind,
    icon: string,
    color: string,
  ): Category => ({
    id: seedUuid(2, n),
    name,
    kind,
    icon,
    color,
    archived_at: null,
  });

  const categories: Category[] = [
    cat(1, 'Makan', 'Expense', 'food', 'primary'),
    cat(2, 'Transport', 'Expense', 'transport', 'income'),
    cat(3, 'Jajan', 'Expense', 'drink', 'secondary'),
    cat(4, 'Tagihan', 'Expense', 'bill', 'transfer'),
    cat(5, 'Belanja', 'Expense', 'shopping', 'expense'),
    cat(6, 'Hiburan', 'Expense', 'fun', 'primary'),
    cat(7, 'Lainnya', 'Expense', 'more', 'transfer'),
    cat(8, 'Gaji', 'Income', 'salary', 'income'),
    cat(9, 'Uang saku', 'Income', 'allowance', 'primary'),
    cat(10, 'Freelance', 'Income', 'freelance', 'transfer'),
    cat(11, 'Hadiah', 'Income', 'gift', 'secondary'),
    cat(12, 'Lainnya', 'Income', 'more', 'income'),
  ];

  const walletId = (name: 'Cash' | 'BCA' | 'GoPay'): string =>
    wallets.find((w) => w.name === name)!.id;
  const categoryId = (name: string, kind: CategoryKind): string =>
    categories.find((c) => c.name === name && c.kind === kind)!.id;

  let txCounter = 0;
  const tx = (
    kind: TransactionKind,
    amount: number,
    wallet: 'Cash' | 'BCA' | 'GoPay',
    when: Date,
    extra: {
      to?: 'Cash' | 'BCA' | 'GoPay';
      fee?: number;
      category?: { name: string; kind: CategoryKind };
      note?: string;
    } = {},
  ): Transaction => {
    txCounter += 1;
    const iso = when.toISOString();
    return {
      id: seedUuid(3, txCounter),
      kind,
      amount,
      wallet_id: walletId(wallet),
      to_wallet_id: extra.to ? walletId(extra.to) : null,
      fee: extra.fee ?? 0,
      category_id: extra.category ? categoryId(extra.category.name, extra.category.kind) : null,
      note: extra.note ?? null,
      occurred_at: iso,
      created_at: iso,
      updated_at: iso,
    };
  };

  const expense = (
    category: string,
    amount: number,
    wallet: 'Cash' | 'BCA' | 'GoPay',
    when: Date,
    note: string | null,
  ) =>
    tx('Expense', amount, wallet, when, {
      category: { name: category, kind: 'Expense' },
      note: note ?? undefined,
    });

  const income = (
    category: string,
    amount: number,
    wallet: 'Cash' | 'BCA' | 'GoPay',
    when: Date,
    note: string | null,
  ) =>
    tx('Income', amount, wallet, when, {
      category: { name: category, kind: 'Income' },
      note: note ?? undefined,
    });

  // Bulan lalu: tidak termasuk ringkasan periode berjalan.
  const lastMonthPhone = expense('Belanja', 1_500_000, 'BCA', atPreviousMonthDay(now, 20, 15, 0), 'Beli HP baru');
  const lastMonthTea = expense('Jajan', 45_000, 'GoPay', atPreviousMonthDay(now, 15, 17, 30), 'Es teh');

  const transactions: Transaction[] = [
    // Hari ini
    expense('Makan', 25_000, 'Cash', atMonthDay(now, 0, 12, 15), 'Warteg siang'),
    expense('Jajan', 30_000, 'GoPay', atMonthDay(now, 0, 10, 5), 'Es kopi susu'),
    expense('Transport', 20_000, 'Cash', atMonthDay(now, 0, 8, 20), 'Bensin'),

    // Kemarin
    expense('Tagihan', 45_000, 'BCA', atMonthDay(now, 1, 9, 0), 'Paket data'),
    tx('Transfer', 200_000, 'BCA', atMonthDay(now, 1, 14, 10), { to: 'GoPay', fee: 5_000 }),
    income('Gaji', 1_500_000, 'BCA', atMonthDay(now, 1, 16, 40), 'Freelance desain'),

    // Awal bulan ini
    expense('Belanja', 55_000, 'Cash', atMonthDay(now, 2, 17, 20), 'Belanja bulanan'),
    expense('Belanja', 350_000, 'BCA', atMonthDay(now, 6, 19, 15), 'Beli sepatu'),
    income('Hadiah', 450_000, 'GoPay', atMonthDay(now, 10, 20, 0), 'Hadiah ulang tahun'),
    expense('Tagihan', 200_000, 'BCA', atMonthDay(now, 12, 9, 30), 'Listrik'),
    expense('Hiburan', 80_000, 'GoPay', atMonthDay(now, 16, 20, 30), 'Nonton'),
    expense('Belanja', 145_000, 'GoPay', atMonthDay(now, 19, 18, 45), 'Skincare'),
    income('Uang saku', 250_000, 'Cash', atMonthDay(now, 21, 7, 30), 'Uang saku bulanan'),
    income('Gaji', 3_000_000, 'BCA', atMonthDay(now, 23, 9, 0), 'Gaji bulanan'),

    lastMonthPhone,
    lastMonthTea,
  ];

  return {
    schema_version: SCHEMA_VERSION,
    wallets,
    categories,
    transactions,
    settings: {
      nickname: 'Farhan',
      theme: 'Light',
      privacy_mode: 'Hidden',
      month_start_day: 1,
      week_start: 'monday',
      last_wallet_id: walletId('Cash'),
      last_backup_at: null,
      onboarded: true,
    },
  };
}

/** Kondisi instalasi baru: belum ada dompet, belum onboarding, kategori bawaan siap. */
export function createFreshData(now = new Date()): SakkuData {
  const categories = createSeedData(now).categories;
  return {
    schema_version: SCHEMA_VERSION,
    wallets: [],
    categories,
    transactions: [],
    settings: {
      nickname: '',
      theme: 'Light',
      privacy_mode: 'Hidden',
      month_start_day: 1,
      week_start: 'monday',
      last_wallet_id: null,
      last_backup_at: null,
      onboarded: false,
    },
  };
}
