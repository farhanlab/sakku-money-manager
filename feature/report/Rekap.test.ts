import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../../core/data/api';
import { app } from '../../core/state/app-state.svelte';
import { HIDDEN_AMOUNT } from '../../core/domain/format';
import Rekap from './Rekap.svelte';

async function setup(privacy: 'Visible' | 'Hidden' = 'Visible') {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 24, 15, 0, 0));
  await api.resetMockData();
  app.closeSheet();
  app.dismissToast();
  await app.load();
  await app.setPrivacy(privacy);
}

describe('Rekap', () => {
  beforeEach(async () => {
    await setup('Visible');
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('menampilkan ringkasan, tren, dan proporsi kategori pengeluaran', async () => {
    render(Rekap);

    expect(screen.getByRole('heading', { name: 'Rekap' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Pengeluaran' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(await screen.findByText('Total Pengeluaran')).toBeTruthy();
    expect(screen.getAllByText('Rp 950.000').length).toBeGreaterThan(0);
    expect(screen.getByText('9 transaksi')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Tren Pengeluaran' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Proporsi Kategori' })).toBeTruthy();
    expect(screen.getByText('Belanja')).toBeTruthy();
    expect(screen.getByText('Desember 2026')).toBeTruthy();

    await fireEvent.click(screen.getByRole('button', { name: 'Sebelumnya' }));
    expect(screen.getByText('November 2026')).toBeTruthy();
  });

  it('mode Keduanya menampilkan 3 metrik, legenda, dan tab kategori', async () => {
    render(Rekap);
    await screen.findByText('Total Pengeluaran');

    await fireEvent.click(screen.getByRole('button', { name: 'Keduanya' }));
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Tren Arus Kas' })).toBeTruthy(),
    );
    expect(screen.getByText('Selisih')).toBeTruthy();
    expect(screen.getAllByText('Rp 5.200.000').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Rp 4.250.000').length).toBeGreaterThan(0);
    expect(screen.getByRole('tab', { name: 'Kategori Keluar' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Kategori Masuk' })).toBeTruthy();

    await fireEvent.click(screen.getByRole('tab', { name: 'Kategori Masuk' }));
    expect(await screen.findByText('Gaji')).toBeTruthy();
  });

  it('Half Privacy mengikuti state global tanpa tombol mata lokal di Rekap', async () => {
    await app.setPrivacy('Hidden');
    render(Rekap);
    await screen.findByText('Total Pengeluaran');

    expect(screen.queryByRole('button', { name: /Tampilkan nominal|Sembunyikan nominal/ })).toBeNull();
    expect(screen.getAllByText(HIDDEN_AMOUNT).length).toBeGreaterThan(0);
    expect(screen.queryByText(/950\.000/)).toBeNull();

    // Perubahan state global (mis. dari tombol mata Beranda) langsung tercermin.
    await app.togglePrivacy();
    await waitFor(() => expect(screen.getAllByText('Rp 950.000').length).toBeGreaterThan(0));
  });

  it('rentang custom memvalidasi batas 186 hari dan menonaktifkan Terapkan', async () => {
    render(Rekap);
    await screen.findByText('Total Pengeluaran');

    await fireEvent.click(screen.getByRole('button', { name: 'Custom' }));
    const start = screen.getByLabelText('Tanggal Mulai');
    const end = screen.getByLabelText('Tanggal Selesai');
    const apply = screen.getByRole('button', { name: 'Terapkan' }) as HTMLButtonElement;

    await fireEvent.input(start, { target: { value: '2026-01-01' } });
    await fireEvent.input(end, { target: { value: '2026-07-07' } });
    expect(await screen.findByText('Rentang maksimal 6 bulan (186 hari).')).toBeTruthy();
    expect(apply.disabled).toBe(true);

    await fireEvent.input(end, { target: { value: '2026-07-06' } });
    await waitFor(() => expect(apply.disabled).toBe(false));
    expect(screen.queryByText('Rentang maksimal 6 bulan (186 hari).')).toBeNull();
  });
});
