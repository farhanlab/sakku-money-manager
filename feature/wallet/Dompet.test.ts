import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { beforeEach, describe, expect, it } from 'vitest';
import { api } from '../../core/data/api';
import { app } from '../../core/state/app-state.svelte';
import Dompet from './Dompet.svelte';

async function setupDemo() {
  await api.resetMockData();
  app.closeSheet();
  app.dismissToast();
  await app.load();
  await app.setPrivacy('Visible');
}

describe('Dompet', () => {
  beforeEach(async () => {
    await setupDemo();
  });

  it('menampilkan ringkasan, kartu dompet, dan tambah cepat dari data core', () => {
    render(Dompet);

    expect(screen.getByRole('heading', { name: 'Dompet' })).toBeTruthy();
    expect(screen.getByText('Total 3 dompet aktif')).toBeTruthy();
    expect(screen.getByText('Rp 4.250.000')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Cash' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'BCA' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'GoPay' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Lihat riwayat Cash' }).getAttribute('href')).toMatch(
      /^#riwayat\?wallet=/,
    );
    expect(screen.getByText('Rp 450.000')).toBeTruthy();
    expect(screen.getByText('Rp 3.200.000')).toBeTruthy();
    expect(screen.getByText('Rp 600.000')).toBeTruthy();
    expect(screen.getByText('Saldo awal Rp 300.000')).toBeTruthy();

    expect(screen.queryByRole('heading', { name: 'Tambah cepat' })).toBeNull();
    expect(screen.queryByRole('button', { name: '+ DANA' })).toBeNull();
    expect(screen.queryByRole('button', { name: '+ Nama Lain' })).toBeNull();
  });

  it('tombol + Tambah membuka lembar tambah dompet kosong lalu menyimpan dompet baru', async () => {
    render(Dompet);

    await fireEvent.click(screen.getByRole('button', { name: '+ Tambah' }));
    expect(await screen.findByRole('heading', { name: 'Tambah Dompet' })).toBeTruthy();
    expect((screen.getByLabelText('Nama dompet') as HTMLInputElement).value).toBe('');

    await fireEvent.input(screen.getByLabelText('Nama dompet'), { target: { value: 'DANA' } });
    await fireEvent.click(screen.getByRole('button', { name: '+ Tambah Dompet' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByText('Total 4 dompet aktif')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'DANA' })).toBeTruthy();
    expect(app.toast?.message).toBe('Dompet ditambahkan.');
  });

  it('ubah dompet memperbarui nama dan tampilan kartu', async () => {
    render(Dompet);

    await fireEvent.click(screen.getAllByRole('button', { name: 'Ubah' })[1]);
    const nameInput = await screen.findByLabelText('Nama dompet');
    await fireEvent.input(nameInput, { target: { value: 'BCA Utama' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Simpan Perubahan' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByRole('heading', { name: 'BCA Utama' })).toBeTruthy();
    expect(app.toast?.message).toBe('Dompet diperbarui.');
  });

  it('sesuaikan saldo menghitung selisih lewat mock API lalu menyimpan', async () => {
    render(Dompet);

    await fireEvent.click(screen.getAllByRole('button', { name: 'Sesuaikan' })[0]);
    expect(await screen.findByRole('heading', { name: 'Sesuaikan Saldo' })).toBeTruthy();

    const input = screen.getByLabelText('Saldo asli') as HTMLInputElement;
    expect(input.value).toBe('450.000');
    expect(screen.getByText('Saldo sudah sesuai. Tidak ada yang dicatat.')).toBeTruthy();

    await fireEvent.input(input, { target: { value: '500000' } });
    expect(await screen.findByText('+ Rp 50.000')).toBeTruthy();
    expect(screen.getByText('Saldo bertambah, akan dicatat.')).toBeTruthy();

    await fireEvent.click(screen.getByRole('button', { name: 'Simpan Saldo' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByText('Rp 4.300.000')).toBeTruthy();
    expect(screen.getByText('Rp 500.000')).toBeTruthy();
    expect(app.toast?.message).toBe('Saldo disesuaikan.');
  });

  it('hapus dompet bertransaksi menawarkan transfer saldo lalu mengarsipkan', async () => {
    render(Dompet);

    await fireEvent.click(screen.getAllByRole('button', { name: 'Hapus' })[2]);
    expect(await screen.findByRole('heading', { name: 'Hapus Dompet' })).toBeTruthy();
    expect(await screen.findByText(/punya 6 transaksi/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Transfer & Hapus' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cash' }).getAttribute('aria-pressed')).toBe('true');

    await fireEvent.click(screen.getByRole('button', { name: 'Transfer & Hapus' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.queryByRole('heading', { name: 'GoPay' })).toBeNull();
    expect(screen.getByText('Total 2 dompet aktif')).toBeTruthy();
    expect(screen.getByText('Rp 1.050.000')).toBeTruthy();
    expect(screen.getByText('Rp 3.200.000')).toBeTruthy();
    expect(app.toast?.message).toBe('Dompet dihapus. Riwayatnya tetap tersimpan.');
  });

  it('hapus dompet tanpa transaksi bisa permanen tanpa transfer', async () => {
    await api.createWallet({
      name: 'ShopeePay',
      initial_balance: 75_000,
      icon: 'ewallet',
      color: 'expense',
    });
    await app.refresh();
    render(Dompet);

    await fireEvent.click(screen.getAllByRole('button', { name: 'Hapus' })[3]);
    expect(await screen.findByText(/belum punya transaksi/)).toBeTruthy();

    await fireEvent.click(screen.getByRole('button', { name: 'Tanpa transfer' }));
    expect(screen.getByRole('button', { name: 'Hapus Permanen' })).toBeTruthy();

    await fireEvent.click(screen.getByRole('button', { name: 'Hapus Permanen' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.queryByRole('heading', { name: 'ShopeePay' })).toBeNull();
    expect(screen.getByText('Total 3 dompet aktif')).toBeTruthy();
    expect(screen.getByText('Rp 4.250.000')).toBeTruthy();
    expect(app.toast?.message).toBe('Dompet dihapus.');
  });
});
