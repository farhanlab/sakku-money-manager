import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { beforeEach, describe, expect, it } from 'vitest';
import { api } from '../../core/data/api';
import { app } from '../../core/state/app-state.svelte';
import Kategori from './Kategori.svelte';

describe('Kelola Kategori', () => {
  beforeEach(async () => {
    await api.resetMockData();
    app.closeSheet();
    app.dismissToast();
    await app.load();
  });

  it('menampilkan kategori bawaan pengeluaran dan pemasukan', () => {
    render(Kategori);

    expect(screen.getByRole('heading', { name: 'Kelola Kategori' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Pengeluaran' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Pemasukan' })).toBeTruthy();

    for (const name of ['Makan', 'Transport', 'Jajan', 'Tagihan', 'Belanja', 'Hiburan', 'Gaji', 'Uang saku', 'Hadiah']) {
      expect(screen.getByRole('button', { name })).toBeTruthy();
    }
    expect(screen.getAllByRole('button', { name: 'Lainnya' })).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Kembali' }).getAttribute('href')).toBe('#lainnya');
  });

  it('tombol kembali mengikuti back stack halaman asal, bukan hardcode Riwayat', async () => {
    history.replaceState(null, '', '#lainnya');
    window.location.hash = '#kategori';
    render(Kategori);

    const back = screen.getByRole('link', { name: 'Kembali' });
    expect(back.getAttribute('href')).toBe('#lainnya');
    await fireEvent.click(back);
    await waitFor(() => expect(window.location.hash).toBe('#lainnya'));
    history.replaceState(null, '', '#');
  });

  it('menambah kategori pengeluaran baru dengan ikon dan warna', async () => {
    render(Kategori);

    await fireEvent.click(screen.getByRole('button', { name: 'Tambah kategori pengeluaran' }));
    expect(await screen.findByRole('heading', { name: 'Tambah Kategori' })).toBeTruthy();

    // Nama kosong ditolak.
    await fireEvent.click(screen.getByRole('button', { name: '+ Tambah Kategori' }));
    expect(await screen.findByText('Nama kategori wajib diisi.')).toBeTruthy();

    await fireEvent.input(screen.getByLabelText('Nama kategori'), { target: { value: 'Kopi' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Ikon Jajan' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Warna Ungu' }));
    await fireEvent.click(screen.getByRole('button', { name: '+ Tambah Kategori' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByRole('button', { name: 'Kopi' })).toBeTruthy();
    expect(app.toast?.message).toBe('Kategori ditambahkan.');
    const kopi = app.bootstrap?.categories.find((c) => c.name === 'Kopi');
    expect(kopi).toMatchObject({ kind: 'Expense', icon: 'drink', color: 'secondary' });
  });

  it('mengubah kategori lalu mengarsipkan kategori yang sudah dipakai', async () => {
    render(Kategori);

    await fireEvent.click(screen.getByRole('button', { name: 'Makan' }));
    expect(await screen.findByRole('heading', { name: 'Ubah Kategori' })).toBeTruthy();

    await fireEvent.input(screen.getByLabelText('Nama kategori'), {
      target: { value: 'Makan Berat' },
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Simpan Perubahan' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByRole('button', { name: 'Makan Berat' })).toBeTruthy();
    expect(app.toast?.message).toBe('Kategori diperbarui.');

    await fireEvent.click(screen.getByRole('button', { name: 'Makan Berat' }));
    await screen.findByRole('heading', { name: 'Ubah Kategori' });
    await fireEvent.click(screen.getByRole('button', { name: 'Hapus Kategori' }));

    expect(await screen.findByText(/sudah dipakai di 1 transaksi/)).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: 'Ya, Hapus Kategori' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.queryByRole('button', { name: 'Makan Berat' })).toBeNull();
    expect(app.toast?.message).toBe('Kategori diarsipkan. Riwayatnya tetap tersimpan.');

    const history = await api.getTransactions();
    expect(history.find((t) => t.note === 'Warteg siang')?.category_name).toBe('Makan Berat');
  });

  it('menghapus permanen kategori yang belum dipakai transaksi', async () => {
    await api.createCategory({ name: 'Kopi', kind: 'Expense', icon: 'drink', color: 'secondary' });
    await app.refresh();
    render(Kategori);

    await fireEvent.click(screen.getByRole('button', { name: 'Kopi' }));
    await screen.findByRole('heading', { name: 'Ubah Kategori' });
    await fireEvent.click(screen.getByRole('button', { name: 'Hapus Kategori' }));

    expect(await screen.findByText(/belum dipakai di transaksi/)).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: 'Ya, Hapus Kategori' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.queryByRole('button', { name: 'Kopi' })).toBeNull();
    expect(app.toast?.message).toBe('Kategori dihapus.');
    expect(app.bootstrap?.categories.some((c) => c.name === 'Kopi')).toBe(false);
  });
});
