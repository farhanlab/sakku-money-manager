import { describe, expect, it } from 'vitest';
import { api } from '../index';
import { setupMockApi } from './helpers';

setupMockApi();

describe('mock API Sakku — performance', () => {
  it('lancar memproses 10.000 transaksi untuk bootstrap, riwayat, CSV, dan widget', async () => {
    await api.seedStressData(10_000);

    const t0 = performance.now();
    const boot = await api.getBootstrap();
    const tBootstrap = performance.now() - t0;

    const t1 = performance.now();
    const history = await api.queryHistory();
    const tHistory = performance.now() - t1;

    const t2 = performance.now();
    const csv = await api.exportTransactionsCsv();
    const tCsv = performance.now() - t2;

    const t3 = performance.now();
    const snapshot = await api.getWidgetSnapshot();
    const tWidget = performance.now() - t3;

    expect(boot.recent_transactions).toHaveLength(5);
    expect(boot.wallets[0].balance).toBeGreaterThan(0);
    expect(history.total_count).toBe(10_000);
    expect(history.groups.length).toBeGreaterThan(1);
    expect(csv.split('\r\n')).toHaveLength(10_001);
    expect(snapshot).toMatchObject({
      balance_text: 'Rp ••••••',
      contains_sensitive_amounts: false,
    });

    // Ambang longgar untuk CI; di mesin lokal biasanya jauh di bawah ini.
    expect(tBootstrap).toBeLessThan(2_000);
    expect(tHistory).toBeLessThan(3_000);
    expect(tCsv).toBeLessThan(4_000);
    expect(tWidget).toBeLessThan(2_000);
  }, 30_000);
});
