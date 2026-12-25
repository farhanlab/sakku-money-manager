import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import RestoreSheet from './RestoreSheet.svelte';

const preview = {
  schema_version: 1,
  nickname: 'Rani',
  wallet_count: 4,
  active_wallet_count: 3,
  category_count: 12,
  transaction_count: 20,
};

describe('RestoreSheet', () => {
  it('menampilkan ringkasan cadangan dan konfirmasi sebelum menimpa data', async () => {
    const onclose = vi.fn();
    const onconfirm = vi.fn().mockResolvedValue(undefined);

    render(RestoreSheet, {
      fileName: 'sakku-cadangan-2026-12-24.json',
      preview,
      onclose,
      onconfirm,
    });

    expect(screen.getByRole('heading', { name: 'Pulihkan Cadangan' })).toBeTruthy();
    expect(screen.getByText('sakku-cadangan-2026-12-24.json')).toBeTruthy();
    expect(screen.getByText('Rani')).toBeTruthy();
    expect(screen.getByText('3')).toBeTruthy();
    expect(screen.getByText('20')).toBeTruthy();
    expect(screen.getByText(/Data saat ini akan ditimpa/)).toBeTruthy();

    await fireEvent.click(screen.getByRole('button', { name: 'Timpa dengan Cadangan' }));

    await waitFor(() => expect(onconfirm).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(onclose).toHaveBeenCalledTimes(1));
  });

  it('menampilkan pesan lugas saat file cadangan tidak valid', async () => {
    const onclose = vi.fn();

    render(RestoreSheet, {
      fileName: 'salah.json',
      error: 'File bukan JSON yang valid.',
      onclose,
    });

    expect(screen.getByRole('heading', { name: 'Cadangan Tidak Valid' })).toBeTruthy();
    expect(screen.getByText('File bukan JSON yang valid.')).toBeTruthy();
    expect(screen.getByText(/Pilih file cadangan JSON/)).toBeTruthy();

    await fireEvent.click(screen.getByRole('button', { name: 'Mengerti' }));
    expect(onclose).toHaveBeenCalledTimes(1);
  });
});
