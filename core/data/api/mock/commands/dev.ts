import type { Transaction, Wallet } from '../../../../domain/types';
import { seedUuid } from '../ids';
import { createFreshData, createSeedData } from '../seed';
import { persist, setState } from '../storage';

/** Khusus uji performa: buat data dengan sejumlah transaksi (maks. 50.000). */
export async function seedStressData(count: number): Promise<void> {
  const total = Math.max(0, Math.min(50_000, Math.trunc(count)));
  const now = new Date();
  const data = createFreshData(now);
  const created = new Date(now.getFullYear(), now.getMonth() - 2, 1, 9, 0, 0).toISOString();

  const wallet: Wallet = {
    id: seedUuid(1, 1),
    name: 'Cash',
    initial_balance: 1_000_000,
    icon: 'cash',
    color: 'income',
    sort_order: 0,
    archived_at: null,
    created_at: created,
  };
  data.wallets = [wallet];

  const makan = data.categories.find((c) => c.name === 'Makan' && c.kind === 'Expense')!;
  const gaji = data.categories.find((c) => c.name === 'Gaji' && c.kind === 'Income')!;

  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  base.setMinutes(base.getMinutes() - total * 3);

  const transactions: Transaction[] = [];
  for (let i = 0; i < total; i += 1) {
    const when = new Date(base.getTime() + i * 3 * 60 * 1000);
    const iso = when.toISOString();
    const isIncome = i % 10 === 0;
    transactions.push({
      id: seedUuid(4, i + 1),
      kind: isIncome ? 'Income' : 'Expense',
      amount: isIncome ? 200_000 : 10_000 + (i % 7) * 1_000,
      wallet_id: wallet.id,
      to_wallet_id: null,
      fee: 0,
      category_id: isIncome ? gaji.id : makan.id,
      note: `Transaksi uji ${i + 1}`,
      occurred_at: iso,
      created_at: iso,
      updated_at: iso,
    });
  }

  data.transactions = transactions;
  data.settings = {
    nickname: 'Uji Performa',
    theme: 'Light',
    privacy_mode: 'Hidden',
    month_start_day: 1,
    week_start: 'monday',
    last_wallet_id: wallet.id,
    last_backup_at: null,
    onboarded: true,
  };
  setState(data);
  persist();
}

/** Khusus data contoh: kembalikan semuanya ke kondisi awal. */
export async function resetMockData(): Promise<void> {
  setState(createSeedData());
  persist();
}

/** Khusus pratinjau: kosongkan data seperti instalasi baru (belum onboarding). */
export async function startFreshInstall(): Promise<void> {
  setState(createFreshData());
  persist();
}

/** Di mode mock tidak ada file .bak yang perlu dilaporkan. */
export async function getRecoveryWarning(): Promise<string | null> {
  return null;
}
