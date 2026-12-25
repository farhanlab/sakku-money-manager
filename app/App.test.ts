import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import App from './App.svelte';
import { api } from '../core/data/api';
import { app } from '../core/state/app-state.svelte';

describe('Navigasi back stack aplikasi', () => {
  beforeEach(async () => {
    history.replaceState(null, '', '#lainnya');
    await api.resetMockData();
    app.closeSheet();
    app.dismissToast();
    await app.load();
  });

  afterEach(() => {
    history.replaceState(null, '', '#');
  });

  it('Lainnya -> Kelola Kategori -> Kembali harus kembali ke Lainnya tanpa loop', async () => {
    render(App);
    expect(await screen.findByRole('heading', { name: 'Lainnya' })).toBeTruthy();

    await fireEvent.click(screen.getByRole('button', { name: 'Kelola Kategori' }));
    expect(await screen.findByRole('heading', { name: 'Kelola Kategori' })).toBeTruthy();
    expect(window.location.hash).toBe('#kategori');

    await fireEvent.click(screen.getByRole('link', { name: 'Kembali' }));
    await waitFor(() => expect(window.location.hash).toBe('#lainnya'));
    expect(await screen.findByRole('heading', { name: 'Lainnya' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Riwayat Transaksi' })).toBeNull();
  });
});
