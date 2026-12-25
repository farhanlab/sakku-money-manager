import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../../core/data/api';
import { app } from '../../core/state/app-state.svelte';
import Onboarding from './Onboarding.svelte';

describe('Onboarding', () => {
  beforeEach(async () => {
    await api.startFreshInstall();
    app.closeSheet();
    app.dismissToast();
    await app.load();
  });

  it('membuat dompet pertama lalu menandai onboarding selesai', async () => {
    const oncomplete = vi.fn();
    render(Onboarding, { oncomplete });

    await fireEvent.input(screen.getByLabelText('Nama panggilan'), {
      target: { value: 'Rani' },
    });
    await fireEvent.click(screen.getByRole('button', { name: 'DANA' }));
    await fireEvent.input(screen.getByLabelText('Saldo awal (boleh 0)'), {
      target: { value: '50000' },
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Mulai Catat' }));

    await waitFor(() => expect(oncomplete).toHaveBeenCalledTimes(1));
    expect(app.bootstrap?.settings).toMatchObject({ nickname: 'Rani', onboarded: true });
    expect(app.bootstrap?.wallets).toHaveLength(1);
    expect(app.bootstrap?.wallets[0]).toMatchObject({
      name: 'DANA',
      balance: 50_000,
      icon: 'ewallet',
      color: 'transfer',
    });
  });

  it('menolak nama panggilan kosong tanpa membuat dompet', async () => {
    const oncomplete = vi.fn();
    render(Onboarding, { oncomplete });

    await fireEvent.click(screen.getByRole('button', { name: 'Mulai Catat' }));

    expect(await screen.findByText('Nama panggilan wajib diisi.')).toBeTruthy();
    expect(oncomplete).not.toHaveBeenCalled();
    expect(app.bootstrap?.wallets).toHaveLength(0);
  });
});
