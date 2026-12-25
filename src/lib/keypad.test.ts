import { describe, expect, it } from 'vitest';
import { KEYPAD_MAX_DIGITS, keypadToAmount, pressKeypadKey, sanitizeDigits } from './keypad';

describe('keypad nominal', () => {
  it('menyusun angka menjadi nominal Rupiah bulat', () => {
    let digits = '';
    for (const key of ['2', '5', '000'] as const) digits = pressKeypadKey(digits, key);
    expect(digits).toBe('25000');
    expect(keypadToAmount(digits)).toBe(25_000);
  });

  it('nol di depan tidak menumpuk', () => {
    expect(pressKeypadKey('', '0')).toBe('');
    expect(pressKeypadKey('0', '5')).toBe('5');
    expect(pressKeypadKey('', '000')).toBe('');
  });

  it('tombol 000 menambah tiga nol', () => {
    expect(pressKeypadKey('12', '000')).toBe('12000');
    expect(pressKeypadKey('12000', '000')).toBe('12000000');
  });

  it('backspace menghapus satu digit', () => {
    expect(pressKeypadKey('25000', 'backspace')).toBe('2500');
    expect(pressKeypadKey('5', 'backspace')).toBe('');
    expect(pressKeypadKey('', 'backspace')).toBe('');
  });

  it('tidak melewati batas 12 digit (Rp 999.999.999.999)', () => {
    const maxed = '9'.repeat(KEYPAD_MAX_DIGITS);
    expect(pressKeypadKey(maxed, '9')).toBe(maxed);
    expect(pressKeypadKey('9'.repeat(10), '000')).toBe('9'.repeat(10));
    expect(pressKeypadKey('9'.repeat(9), '000')).toBe(`${'9'.repeat(9)}000`);
    expect(keypadToAmount('9'.repeat(12))).toBe(999_999_999_999);
  });

  it('string kosong berarti Rp 0', () => {
    expect(keypadToAmount('')).toBe(0);
  });

  it('sanitizeDigits membersihkan input bebas', () => {
    expect(sanitizeDigits('00a12b3')).toBe('123');
    expect(sanitizeDigits('0')).toBe('0');
    expect(sanitizeDigits('12.500', 3)).toBe('125');
  });
});
