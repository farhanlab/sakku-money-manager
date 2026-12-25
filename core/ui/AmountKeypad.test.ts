import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import AmountKeypad from './AmountKeypad.svelte';

describe('AmountKeypad', () => {
  it('menampilkan angka 0-9, tombol 000, dan hapus', () => {
    render(AmountKeypad, { onkey: vi.fn() });

    for (const label of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0']) {
      expect(screen.getByRole('button', { name: label })).toBeTruthy();
    }
    expect(screen.getByRole('button', { name: 'Hapus angka' })).toBeTruthy();
  });

  it('mengirim tombol yang ditekan ke pemanggil', async () => {
    const onkey = vi.fn();
    render(AmountKeypad, { onkey });

    await fireEvent.click(screen.getByRole('button', { name: '000' }));
    await fireEvent.click(screen.getByRole('button', { name: '7' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Hapus angka' }));

    expect(onkey.mock.calls.map((call) => call[0])).toEqual(['000', '7', 'backspace']);
  });

  it('menonaktifkan semua tombol saat disabled', () => {
    render(AmountKeypad, { onkey: vi.fn(), disabled: true });

    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(12);
    for (const button of buttons) {
      expect((button as HTMLButtonElement).disabled).toBe(true);
    }
  });
});
