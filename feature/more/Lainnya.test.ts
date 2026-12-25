import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../../core/data/api';
import { app } from '../../core/state/app-state.svelte';
import { downloadTextFile } from '../../core/data/download';
import { formatShortDate } from '../../core/domain/format';
import Lainnya from './Lainnya.svelte';

vi.mock('../../core/data/download', () => ({
  downloadTextFile: vi.fn(() => true),
}));

type BridgeWindow = Window & {
  SakkuAndroid?: Record<string, unknown>;
  __sakkuNativeFileResult?: (payloadJson: string) => void;
};

describe('Lainnya', () => {
  beforeEach(async () => {
    vi.mocked(downloadTextFile).mockClear();
    const win = window as BridgeWindow;
    delete win.SakkuAndroid;
    delete win.__sakkuNativeFileResult;
    history.replaceState(null, '', '#lainnya');
    await api.resetMockData();
    app.closeSheet();
    app.dismissToast();
    await app.load();
  });

  afterEach(() => {
    const win = window as BridgeWindow;
    delete win.SakkuAndroid;
    delete win.__sakkuNativeFileResult;
    history.replaceState(null, '', '#');
  });

  it('menampilkan 12 tile grid sesuai urutan tanpa tile terlarang', () => {
    render(Lainnya);
    expect(screen.getByRole('heading', { name: 'Lainnya' })).toBeTruthy();

    const menu = screen.getByLabelText('Menu lainnya');
    const buttons = within(menu).getAllByRole('button');
    expect(buttons).toHaveLength(12);
    const labels = [
      'Riwayat Transaksi',
      'Kelola Kategori',
      'Target Nabung',
      'Anggaran',
      'Transaksi Rutin',
      'Mode',
      'Backup JSON',
      'Impor JSON',
      'Ekspor CSV',
      'Pengingat',
      'Widget',
      'Pengaturan',
    ];
    buttons.forEach((button, index) => {
      expect(button.textContent).toContain(labels[index]);
    });

    expect(screen.queryByText('Cari')).toBeNull();
    expect(screen.queryByText('Half Privacy')).toBeNull();
    expect(screen.queryByText('Tentang')).toBeNull();
    expect(screen.queryByText('Kunci App')).toBeNull();
    expect(screen.queryByText(/No backup detected/)).toBeNull();
  });

  it('tile Segera membuka modal info roadmap', async () => {
    render(Lainnya);
    await fireEvent.click(screen.getByRole('button', { name: /Target Nabung/ }));
    expect(await screen.findByRole('heading', { name: 'Target Nabung' })).toBeTruthy();
    expect(screen.getByText(/sedang disiapkan/)).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: 'Mengerti' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('tile Mode langsung menukar tema Terang/Gelap', async () => {
    render(Lainnya);
    const modeButton = screen.getByRole('button', { name: /Mode/ });
    expect(modeButton.textContent).toContain('Terang');
    await fireEvent.click(modeButton);
    await waitFor(() => expect(app.bootstrap?.settings.theme).toBe('Dark'));
    expect(modeButton.textContent).toContain('Gelap');
  });

  it('Backup JSON menyimpan file dan menampilkan pill tanggal cadangan', async () => {
    render(Lainnya);
    await fireEvent.click(screen.getByRole('button', { name: /Backup JSON/ }));
    await waitFor(() => expect(downloadTextFile).toHaveBeenCalledTimes(1));
    const [name, , mime] = vi.mocked(downloadTextFile).mock.calls[0];
    expect(name).toMatch(/^sakku-cadangan-\d{4}-\d{2}-\d{2}\.json$/);
    expect(mime).toBe('application/json');
    expect(app.toast?.message).toBe('Cadangan tersimpan.');
    expect(app.bootstrap?.settings.last_backup_at).toBeTruthy();
    const pill = formatShortDate(new Date());
    expect(screen.getByRole('button', { name: /Backup JSON/ }).textContent).toContain(pill);
  });

  it('Ekspor CSV memakai format CSV existing dan mengunduh file', async () => {
    render(Lainnya);
    await fireEvent.click(screen.getByRole('button', { name: /Ekspor CSV/ }));
    await waitFor(() => expect(downloadTextFile).toHaveBeenCalledTimes(1));
    const [name, content, mime] = vi.mocked(downloadTextFile).mock.calls[0];
    expect(name).toMatch(/^sakku-transaksi-\d{4}-\d{2}-\d{2}\.csv$/);
    expect(mime).toContain('text/csv');
    expect(content).toContain('Tanggal,Waktu,Jenis,Kategori,Dompet,Nominal,Catatan');
    expect(content).toContain('Warteg siang');
    expect(app.toast?.message).toBe('CSV diekspor.');
  });

  it('Impor JSON memilih file native, menampilkan preview, lalu memulihkan data', async () => {
    const json = await api.exportBackup();
    const win = window as BridgeWindow;
    win.SakkuAndroid = {
      saveTextFile: vi.fn(),
      openTextFile: vi.fn((requestId: string) => {
        queueMicrotask(() => {
          win.__sakkuNativeFileResult?.(
            JSON.stringify({
              requestId,
              ok: true,
              fileName: 'sakku-cadangan-2026-12-24.json',
              content: json,
            }),
          );
        });
      }),
    };
    render(Lainnya);
    await fireEvent.click(screen.getByRole('button', { name: 'Impor JSON' }));
    expect(await screen.findByRole('heading', { name: 'Pulihkan Cadangan' })).toBeTruthy();
    expect(screen.getByText('sakku-cadangan-2026-12-24.json')).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: 'Timpa dengan Cadangan' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(app.toast?.message).toBe('Data dipulihkan.');
  });

  it('tile navigasi mengarah ke sub-halaman terkait', async () => {
    render(Lainnya);
    await fireEvent.click(screen.getByRole('button', { name: 'Riwayat Transaksi' }));
    expect(window.location.hash).toBe('#riwayat');
    await fireEvent.click(screen.getByRole('button', { name: 'Kelola Kategori' }));
    expect(window.location.hash).toBe('#kategori');
    await fireEvent.click(screen.getByRole('button', { name: 'Pengaturan' }));
    expect(window.location.hash).toBe('#pengaturan');
    await fireEvent.click(screen.getByRole('button', { name: 'Widget' }));
    expect(window.location.hash).toBe('#widget');
  });
});
