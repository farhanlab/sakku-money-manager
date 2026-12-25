import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import BottomNav from './BottomNav.svelte';

describe('BottomNav', () => {
  it('menampilkan empat tab utama dan tombol catat transaksi di tengah', () => {
    render(BottomNav, { active: 'beranda', onplus: vi.fn() });

    const nav = screen.getByRole('navigation', { name: 'Navigasi utama' });
    expect(nav).toBeTruthy();

    for (const [label, href] of [
      ['Beranda', '#beranda'],
      ['Dompet', '#dompet'],
      ['Rekap', '#rekap'],
      ['Lainnya', '#lainnya'],
    ]) {
      const link = screen.getByRole('link', { name: label });
      expect(link.getAttribute('href')).toBe(href);
    }

    expect(screen.queryByRole('link', { name: 'Riwayat' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Atur' })).toBeNull();

    expect(screen.getByRole('link', { name: 'Beranda' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: 'Rekap' }).getAttribute('aria-current')).toBeNull();
    expect(screen.getByRole('button', { name: 'Catat Transaksi' })).toBeTruthy();
  });

  it('tombol + memanggil onplus', async () => {
    const onplus = vi.fn();
    render(BottomNav, { active: 'dompet', onplus });

    await fireEvent.click(screen.getByRole('button', { name: 'Catat Transaksi' }));
    expect(onplus).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('link', { name: 'Dompet' }).getAttribute('aria-current')).toBe('page');
  });
});
