import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { beforeEach, describe, expect, it } from 'vitest';
import { api } from '../../core/data/api';
import { app } from '../../core/state/app-state.svelte';
import Pengaturan from './Pengaturan.svelte';

describe('Pengaturan', () => {
  beforeEach(async () => {
    await api.resetMockData();
    app.closeSheet();
    app.dismissToast();
    await app.load();
  });

  it('menampilkan bagian pengaturan yang tersisa tanpa Tema/Half Privacy', async () => {
    render(Pengaturan);

    expect(screen.getByRole('heading', { name: 'Pengaturan' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Kembali' }).getAttribute('href')).toBe('#lainnya');
    for (const heading of ['Awal Minggu', 'Penyimpanan Lokal', 'Tentang Sakku', 'Reset Data']) {
      expect(screen.getByRole('heading', { name: heading })).toBeTruthy();
    }
    expect(screen.queryByRole('heading', { name: 'Tema' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Half Privacy Aplikasi' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Zona Bahaya' })).toBeNull();
    expect(screen.queryByRole('switch', { name: 'Half Privacy Aplikasi' })).toBeNull();
    expect(screen.queryByText('Terang')).toBeNull();
    expect(screen.queryByText('Gelap')).toBeNull();

    expect(screen.getByText('Versi 1.0.0')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Reset Data' })).toBeTruthy();

    await waitFor(() => expect(screen.queryByText('Menghitung...')).toBeNull());
  });

  it('mengubah awal minggu lewat core', async () => {
    render(Pengaturan);

    await fireEvent.click(screen.getByRole('button', { name: 'Minggu' }));
    await waitFor(() => expect(app.bootstrap?.settings.week_start).toBe('sunday'));
    expect(screen.getByRole('button', { name: 'Minggu' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('Reset Data memakai konfirmasi ganda existing', async () => {
    render(Pengaturan);
    await fireEvent.click(screen.getByRole('button', { name: 'Reset Data' }));
    expect(await screen.findByRole('heading', { name: 'Hapus Semua Data' })).toBeTruthy();

    const dialog = screen.getByRole('dialog');
    await fireEvent.input(within(dialog).getByLabelText('Ketik "HAPUS" untuk konfirmasi'), {
      target: { value: 'HAPUS' },
    });
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Lanjutkan' }));
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Ya, Hapus Semua Data' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(app.bootstrap?.settings.onboarded).toBe(false);
    expect(app.bootstrap?.wallets).toEqual([]);
  });
});
