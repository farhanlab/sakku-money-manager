import { afterEach, beforeEach, vi } from 'vitest';
import { api, type Category, type WalletWithBalance } from '../index';

export function walletByName(wallets: WalletWithBalance[], name: string): WalletWithBalance {
  const found = wallets.find((w) => w.name === name);
  if (!found) throw new Error(`Dompet ${name} tidak ada`);
  return found;
}

export function categoryByName(categories: Category[], name: string, kind: Category['kind']): Category {
  const found = categories.find((c) => c.name === name && c.kind === kind);
  if (!found) throw new Error(`Kategori ${kind} ${name} tidak ada`);
  return found;
}

export function setupMockApi(): void {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 24, 15, 0, 0));
    await api.resetMockData();
  });

  afterEach(() => {
    vi.useRealTimers();
  });
}
