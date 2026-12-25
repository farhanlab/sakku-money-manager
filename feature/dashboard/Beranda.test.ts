import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { beforeEach, describe, expect, it } from 'vitest';
import { api } from '../../core/data/api';
import { app } from '../../core/state/app-state.svelte';
import Beranda from './Beranda.svelte';

describe('Beranda', () => {
  beforeEach(async () => {
    await api.resetMockData();
    app.closeSheet();
    app.dismissToast();
    await app.load();
  });

  it('menampilkan saldo tersembunyi default lalu terbuka dengan mengetuk kartu saldo', async () => {
    render(Beranda);

    expect(screen.getByRole('heading', { name: 'Halo, Farhan' })).toBeTruthy();
    expect(screen.getByText('Jangan lupa track keuangan lo')).toBeTruthy();
    expect(screen.getByText('Total Saldo')).toBeTruthy();
    expect(screen.queryByText('Total Saldo Aktif')).toBeNull();
    expect(screen.queryByText(/Mode tersembunyi/)).toBeNull();
    expect(screen.queryByText(/dompet aktif/)).toBeNull();

    expect(screen.queryByRole('button', { name: /Tampilkan nominal|Sembunyikan nominal/ })).toBeNull();
    await fireEvent.click(screen.getByRole('button', { name: 'Tampilkan saldo' }));

    await waitFor(() => expect(screen.getByText('Rp 4.250.000')).toBeTruthy());
    expect(screen.getByRole('button', { name: 'Sembunyikan saldo' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Tampilkan nominal|Sembunyikan nominal/ })).toBeNull();
    expect(screen.queryByText(/dompet aktif/)).toBeNull();
    expect(screen.getByText('Cash')).toBeTruthy();
    expect(screen.getByText('BCA')).toBeTruthy();
    expect(screen.getByText('GoPay')).toBeTruthy();
    expect(screen.getByText('Rp 450.000')).toBeTruthy();
    expect(screen.getByText('Rp 3.200.000')).toBeTruthy();
    expect(screen.getByText('Rp 600.000')).toBeTruthy();

    expect(screen.getByText('Pemasukan bulan ini')).toBeTruthy();
    expect(screen.getByText('+ Rp 5.200.000')).toBeTruthy();
    expect(screen.getByText('Pengeluaran bulan ini')).toBeTruthy();
    expect(screen.getByText('- Rp 950.000')).toBeTruthy();

    expect(screen.getByText('- Rp 25.000')).toBeTruthy();
    expect(screen.getByText('- Rp 30.000')).toBeTruthy();
    expect(screen.getByText('- Rp 20.000')).toBeTruthy();
    expect(screen.getByText('+ Rp 1.500.000')).toBeTruthy();
    expect(screen.getByText('- Rp 200.000')).toBeTruthy();
    expect(screen.getByText('Warteg siang · Cash')).toBeTruthy();
    expect(screen.getByText('BCA ke GoPay')).toBeTruthy();

    expect(screen.getByRole('link', { name: 'Kelola' }).getAttribute('href')).toBe('#dompet');
    expect(screen.getByRole('link', { name: 'Lihat semua' }).getAttribute('href')).toBe(
      '#riwayat',
    );
  });

  it('menampilkan state kosong setelah onboarding dan tombol catat membuka lembar input', async () => {
    await api.startFreshInstall();
    await api.createWallet({ name: 'Cash', initial_balance: 0, icon: 'cash', color: 'income' });
    await api.updateSettings({ nickname: 'Rani', onboarded: true });
    await app.load();

    render(Beranda);

    expect(screen.getByRole('heading', { name: 'Halo, Rani' })).toBeTruthy();
    expect(screen.getByText('Belum ada transaksi.')).toBeTruthy();
    expect(
      screen.getByText(
        'Ketuk tombol + untuk mencatat pengeluaran, pemasukan, atau transfer pertama kamu.',
      ),
    ).toBeTruthy();
    expect(screen.queryByText(/masih suci/i)).toBeNull();

    await fireEvent.click(screen.getByRole('button', { name: 'Catat Sekarang' }));
    expect(app.sheetOpen).toBe(true);
  });
});
