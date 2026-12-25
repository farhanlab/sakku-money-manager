import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { beforeEach, describe, expect, it } from 'vitest';
import { api } from '../../core/data/api';
import { app } from '../../core/state/app-state.svelte';
import Riwayat from './Riwayat.svelte';

async function setupDemo() {
  await api.resetMockData();
  app.closeSheet();
  app.dismissToast();
  await app.load();
  await app.setPrivacy('Visible');
}

describe('Riwayat', () => {
  beforeEach(async () => {
    await setupDemo();
  });

  it('menampilkan daftar per hari dengan total harian dan transaksi terbaru di atas', async () => {
    render(Riwayat);

    expect(screen.getByRole('heading', { name: 'Riwayat Transaksi' })).toBeTruthy();
    const filterButton = screen.getByRole('button', { name: 'Filter' });
    expect(filterButton.textContent?.trim()).toBe('');
    expect(await screen.findByText('Warteg siang · Cash')).toBeTruthy();
    expect(screen.getByText('+ Rp 0 · - Rp 75.000')).toBeTruthy();
    expect(screen.getByText('+ Rp 1.500.000 · - Rp 45.000')).toBeTruthy();
    expect(screen.getByText('BCA ke GoPay')).toBeTruthy();
    expect(screen.getByText('Beli HP baru · BCA')).toBeTruthy();
    expect(screen.getAllByRole('heading', { name: /Hari ini/ }).length).toBeGreaterThanOrEqual(1);

    const editButtons = screen.getAllByRole('button', { name: /^Ubah transaksi / });
    expect(editButtons.length).toBe(16);
    expect(editButtons[0].getAttribute('aria-label')).toBe('Ubah transaksi Makan');
  });

  it('mencari isi catatan dan menampilkan state kosong yang bisa direset', async () => {
    render(Riwayat);
    await screen.findByText('Warteg siang · Cash');

    const search = screen.getByLabelText('Cari transaksi');
    await fireEvent.input(search, { target: { value: 'kopi' } });

    await waitFor(() => expect(screen.queryByText('Warteg siang · Cash')).toBeNull());
    expect(screen.getByText('Es kopi susu · GoPay')).toBeTruthy();

    await fireEvent.input(search, { target: { value: 'zzz' } });
    expect(await screen.findByText('Nggak ada transaksi yang cocok.')).toBeTruthy();

    await fireEvent.click(screen.getByRole('button', { name: 'Hapus Filter' }));
    expect(await screen.findByText('Warteg siang · Cash')).toBeTruthy();
    expect((search as HTMLInputElement).value).toBe('');
  });

  it('pencarian juga mencocokkan kategori, dompet, dan nominal', async () => {
    render(Riwayat);
    await screen.findByText('Warteg siang · Cash');

    const search = screen.getByLabelText('Cari transaksi');
    await fireEvent.input(search, { target: { value: 'BCA' } });
    await waitFor(() => expect(screen.queryByText('Warteg siang · Cash')).toBeNull());
    expect(await screen.findByText('Freelance desain · BCA')).toBeTruthy();

    await fireEvent.input(search, { target: { value: 'Makan' } });
    await waitFor(() => expect(screen.queryByText('Freelance desain · BCA')).toBeNull());
    expect(await screen.findByText('Warteg siang · Cash')).toBeTruthy();

    await fireEvent.input(search, { target: { value: '25.000' } });
    await waitFor(() => expect(screen.queryByText('Es kopi susu · GoPay')).toBeNull());
    expect(await screen.findByText('Warteg siang · Cash')).toBeTruthy();
  });

  it('chip jenis menyaring pengeluaran, pemasukan, dan transfer', async () => {
    render(Riwayat);
    await screen.findByText('Warteg siang · Cash');

    await fireEvent.click(screen.getByRole('button', { name: 'Transfer' }));
    await waitFor(() => expect(screen.queryByText('Warteg siang · Cash')).toBeNull());
    expect(screen.getByText('BCA ke GoPay')).toBeTruthy();
    expect(screen.queryByText('Es kopi susu · GoPay')).toBeNull();

    expect(screen.queryByRole('button', { name: 'Penyesuaian' })).toBeNull();
    await fireEvent.click(screen.getByRole('button', { name: 'Pemasukan' }));
    await waitFor(() => expect(screen.queryByText('BCA ke GoPay')).toBeNull());
    expect(screen.getByText('Freelance desain · BCA')).toBeTruthy();
    expect(screen.getByText('Gaji bulanan · BCA')).toBeTruthy();
    expect(screen.queryByText('Warteg siang · Cash')).toBeNull();
  });

  it('lembar filter menerapkan dompet, memvalidasi tanggal, dan bisa reset', async () => {
    render(Riwayat);
    await screen.findByText('Warteg siang · Cash');

    await fireEvent.click(screen.getByRole('button', { name: /^Filter/ }));
    expect(await screen.findByRole('heading', { name: 'Filter Riwayat' })).toBeTruthy();

    await fireEvent.click(screen.getByRole('button', { name: 'BCA' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Terapkan Filter' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(screen.queryByText('Warteg siang · Cash')).toBeNull());
    expect(screen.getByText('Freelance desain · BCA')).toBeTruthy();
    expect(screen.getByText(/Filter aktif:/).textContent).toContain('BCA');

    // Buka lagi, uji validasi rentang tanggal terbalik.
    await fireEvent.click(screen.getByRole('button', { name: /^Filter/ }));
    await screen.findByRole('heading', { name: 'Filter Riwayat' });
    await fireEvent.input(screen.getByLabelText('Dari tanggal'), {
      target: { value: '2026-12-24' },
    });
    await fireEvent.input(screen.getByLabelText('Sampai tanggal'), {
      target: { value: '2026-12-01' },
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Terapkan Filter' }));
    expect(
      await screen.findByText('Tanggal mulai tidak boleh setelah tanggal akhir.'),
    ).toBeTruthy();

    await fireEvent.click(screen.getByRole('button', { name: 'Reset Filter' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await screen.findByText('Warteg siang · Cash')).toBeTruthy();
  });

  it('mengetuk baris membuka lembar ubah transaksi', async () => {
    render(Riwayat);

    const editButton = await screen.findByRole('button', { name: 'Ubah transaksi Makan' });
    await fireEvent.click(editButton);

    expect(app.sheetOpen).toBe(true);
    expect(app.editingTransaction?.note).toBe('Warteg siang');
    expect(app.editingTransaction?.amount).toBe(25_000);
  });

  it('filter dompet awal dari prop menyaring riwayat dan menampilkan filter aktif', async () => {
    const gopay = app.bootstrap!.wallets.find((wallet) => wallet.name === 'GoPay')!;
    render(Riwayat, { initialWalletId: gopay.id });

    expect(await screen.findByText('Es kopi susu · GoPay')).toBeTruthy();
    expect(screen.queryByText('Warteg siang · Cash')).toBeNull();
    expect(screen.getByText(/Filter aktif:/).textContent).toContain('GoPay');
  });

  it('menampilkan state kosong saat belum ada transaksi', async () => {
    await api.startFreshInstall();
    await api.createWallet({ name: 'Cash', initial_balance: 0, icon: 'cash', color: 'income' });
    await api.updateSettings({ nickname: 'Rani', onboarded: true });
    await app.load();

    render(Riwayat);

    expect(await screen.findByText('Belum ada transaksi.')).toBeTruthy();
    expect(screen.queryByText(/masih suci/i)).toBeNull();
  });

  it('merender riwayat bertahap 100 baris untuk banyak transaksi', async () => {
    await api.seedStressData(150);
    app.closeSheet();
    app.dismissToast();
    await app.load();
    await app.setPrivacy('Visible');

    render(Riwayat);

    expect(await screen.findByText(/Transaksi uji 150/)).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Ubah transaksi / })).toHaveLength(100);

    await fireEvent.click(screen.getByRole('button', { name: 'Muat Lebih Banyak (50 lagi)' }));

    await waitFor(() =>
      expect(screen.getAllByRole('button', { name: /^Ubah transaksi / })).toHaveLength(150),
    );
    expect(screen.queryByRole('button', { name: /Muat Lebih Banyak/ })).toBeNull();
  }, 20_000);
});
