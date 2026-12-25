import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../lib/api';
import { app } from '../lib/app-state.svelte';
import { downloadTextFile } from '../lib/download';
import Atur from './Atur.svelte';

vi.mock('../lib/download', () => ({
  downloadTextFile: vi.fn(() => true),
}));

type BridgeWindow = Window & {
  SakkuAndroid?: Record<string, unknown>;
  __sakkuNativeFileResult?: (payloadJson: string) => void;
};

describe('Atur', () => {
  beforeEach(async () => {
    vi.mocked(downloadTextFile).mockClear();
    const win = window as BridgeWindow;
    delete win.SakkuAndroid;
    delete win.__sakkuNativeFileResult;
    await api.resetMockData();
    app.closeSheet();
    app.dismissToast();
    await app.load();
  });

  afterEach(() => {
    const win = window as BridgeWindow;
    delete win.SakkuAndroid;
    delete win.__sakkuNativeFileResult;
  });

  it('menampilkan semua bagian pengaturan sesuai data core', () => {
    render(Atur);

    expect(screen.getByRole('heading', { name: 'Atur' })).toBeTruthy();
    for (const heading of ['Profil', 'Tampilan', 'Keuangan', 'Data & Cadangan', 'Tentang']) {
      expect(screen.getByRole('heading', { name: heading })).toBeTruthy();
    }

    expect(screen.getByRole('button', { name: /Nama panggilan/ }).textContent).toContain('Farhan');
    expect(screen.getByRole('switch', { name: 'Tema Gelap' }).getAttribute('aria-checked')).toBe(
      'false',
    );
    expect(screen.queryByText('Mode Saldo Default')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Tersembunyi' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Terbuka' })).toBeNull();
    expect(screen.getByRole('button', { name: /Tanggal awal bulan/ }).textContent).toContain('1');
    expect(screen.getByRole('link', { name: /Kelola Kategori/ }).getAttribute('href')).toBe(
      '#kategori',
    );
    expect(screen.getByText('Pengingat: cadangkan data setiap 30 hari.')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Cadangkan Data \(JSON\)/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Pulihkan Cadangan \(JSON\)/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Ekspor ke CSV/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Hapus Semua Data' })).toBeTruthy();
    expect(screen.queryByText('Versi 1.0.0')).toBeNull();
    expect(
      screen.getByText('Semua data hanya tersimpan di HP ini. Tanpa akun, tanpa server.'),
    ).toBeTruthy();
  });

  it('mengganti tema lewat mock API', async () => {
    render(Atur);

    await fireEvent.click(screen.getByRole('switch', { name: 'Tema Gelap' }));
    await waitFor(() => expect(app.bootstrap?.settings.theme).toBe('Dark'));
    expect(screen.getByRole('switch', { name: 'Tema Gelap' }).getAttribute('aria-checked')).toBe(
      'true',
    );
  });

  it('mengubah nama panggilan lewat lembar profil', async () => {
    render(Atur);

    await fireEvent.click(screen.getByRole('button', { name: /Nama panggilan/ }));
    expect(await screen.findByRole('heading', { name: 'Ubah Nama Panggilan' })).toBeTruthy();

    await fireEvent.input(screen.getByLabelText('Nama panggilan'), { target: { value: 'Rani' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Simpan Nama' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(app.bootstrap?.settings.nickname).toBe('Rani');
    expect(screen.getByRole('button', { name: /Nama panggilan/ }).textContent).toContain('Rani');
    expect(app.toast?.message).toBe('Nama panggilan diperbarui.');
  });

  it('mengubah tanggal awal bulan lewat grid 1 sampai 28', async () => {
    render(Atur);

    await fireEvent.click(screen.getByRole('button', { name: /Tanggal awal bulan/ }));
    expect(await screen.findByRole('heading', { name: 'Tanggal Awal Bulan' })).toBeTruthy();

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getAllByRole('button', { name: /^Tanggal / })).toHaveLength(28);
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Tanggal 25' }));
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Simpan Tanggal' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(app.bootstrap?.settings.month_start_day).toBe(25);
    expect(screen.getByRole('button', { name: /Tanggal awal bulan/ }).textContent).toContain('25');
    expect(app.toast?.message).toBe('Tanggal awal bulan diperbarui.');
  });

  it('mengekspor cadangan JSON dan CSV lewat unduhan file', async () => {
    render(Atur);

    await fireEvent.click(screen.getByRole('button', { name: /Cadangkan Data \(JSON\)/ }));
    await waitFor(() => expect(downloadTextFile).toHaveBeenCalledTimes(1));

    const [backupName, backupContent, backupMime] = vi.mocked(downloadTextFile).mock.calls[0];
    expect(backupName).toMatch(/^sakku-cadangan-\d{4}-\d{2}-\d{2}\.json$/);
    expect(backupMime).toBe('application/json');
    expect(JSON.parse(backupContent).settings.nickname).toBe('Farhan');
    expect(app.toast?.message).toBe('Cadangan tersimpan.');
    expect(app.bootstrap?.settings.last_backup_at).toBeTruthy();
    expect(screen.getByText(/Terakhir dicadangkan:/)).toBeTruthy();

    await fireEvent.click(screen.getByRole('button', { name: /Ekspor ke CSV/ }));
    await waitFor(() => expect(downloadTextFile).toHaveBeenCalledTimes(2));

    const [csvName, csvContent, csvMime] = vi.mocked(downloadTextFile).mock.calls[1];
    expect(csvName).toMatch(/^sakku-transaksi-\d{4}-\d{2}-\d{2}\.csv$/);
    expect(csvMime).toContain('text/csv');
    expect(csvContent).toContain('Tanggal,Waktu,Jenis,Kategori,Dompet,Nominal,Catatan');
    expect(csvContent).toContain('Warteg siang');
    expect(app.toast?.message).toBe('CSV diekspor.');
  });

  it('menyimpan cadangan lewat jembatan SAF native lalu menandai waktu cadangan', async () => {
    const save = vi.fn((filename: string, _mime: string, _content: string, requestId: string) => {
      const win = window as BridgeWindow;
      queueMicrotask(() => {
        win.__sakkuNativeFileResult?.(
          JSON.stringify({ requestId, ok: true, fileName: filename }),
        );
      });
    });
    (window as BridgeWindow).SakkuAndroid = {
      saveTextFile: save,
      openTextFile: vi.fn(),
    };
    render(Atur);

    await fireEvent.click(screen.getByRole('button', { name: /Cadangkan Data \(JSON\)/ }));

    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0]).toMatch(/^sakku-cadangan-\d{4}-\d{2}-\d{2}\.json$/);
    expect(save.mock.calls[0][1]).toBe('application/json');
    expect(JSON.parse(save.mock.calls[0][2]).settings.nickname).toBe('Farhan');
    await waitFor(() => expect(app.toast?.message).toBe('Cadangan tersimpan.'));
    expect(app.bootstrap?.settings.last_backup_at).toBeTruthy();
    expect(screen.getByText(/Terakhir dicadangkan:/)).toBeTruthy();
  });

  it('memulihkan cadangan lewat pemilih file SAF native dengan konfirmasi', async () => {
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
    render(Atur);

    await fireEvent.click(screen.getByRole('button', { name: /Pulihkan Cadangan \(JSON\)/ }));
    expect(await screen.findByRole('heading', { name: 'Pulihkan Cadangan' })).toBeTruthy();
    expect(screen.getByText('sakku-cadangan-2026-12-24.json')).toBeTruthy();

    await fireEvent.click(screen.getByRole('button', { name: 'Timpa dengan Cadangan' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(app.toast?.message).toBe('Data dipulihkan.');
  });

  it('menghapus semua data hanya setelah konfirmasi ganda dan mereset widget', async () => {
    const resetWidgetState = vi.fn();
    (window as BridgeWindow).SakkuAndroid = {
      saveTextFile: vi.fn(),
      openTextFile: vi.fn(),
      resetWidgetState,
    };
    render(Atur);

    await fireEvent.click(screen.getByRole('button', { name: 'Hapus Semua Data' }));
    expect(await screen.findByRole('heading', { name: 'Hapus Semua Data' })).toBeTruthy();

    const dialog = screen.getByRole('dialog');
    const continueButton = within(dialog).getByRole('button', { name: 'Lanjutkan' });
    expect((continueButton as HTMLButtonElement).disabled).toBe(true);

    const input = within(dialog).getByLabelText('Ketik "HAPUS" untuk konfirmasi');
    await fireEvent.input(input, { target: { value: 'hapus' } });
    expect((continueButton as HTMLButtonElement).disabled).toBe(false);

    await fireEvent.click(continueButton);
    const confirmButton = within(dialog).getByRole('button', { name: 'Ya, Hapus Semua Data' });
    await fireEvent.click(confirmButton);

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(resetWidgetState).toHaveBeenCalledTimes(1);
    expect(app.bootstrap?.settings.onboarded).toBe(false);
    expect(app.bootstrap?.wallets).toEqual([]);
    expect(app.bootstrap?.categories).toHaveLength(12);
    expect(app.bootstrap?.settings.last_backup_at).toBeNull();
  });
});
