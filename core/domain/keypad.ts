export type KeypadKey =
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '000'
  | 'backspace';

/** 12 digit = Rp 999.999.999.999, batas nominal per transaksi di PRD. */
export const KEYPAD_MAX_DIGITS = 12;

/**
 * State keypad berupa string digit integer Rupiah.
 * String kosong berarti Rp 0.
 */
export function pressKeypadKey(current: string, key: KeypadKey): string {
  const digits = current.replace(/\D/g, '');

  if (key === 'backspace') return digits.slice(0, -1);

  if (key === '000') {
    if (digits === '' || digits === '0') return '';
    if (digits.length + 3 > KEYPAD_MAX_DIGITS) return digits;
    return `${digits}000`;
  }

  if (!/^\d$/.test(key)) return digits;

  if (digits === '' || digits === '0') {
    return key === '0' ? '' : key;
  }

  if (digits.length >= KEYPAD_MAX_DIGITS) return digits;
  return `${digits}${key}`;
}

export function keypadToAmount(digits: string): number {
  const clean = digits.replace(/\D/g, '');
  if (clean === '') return 0;
  const value = Number(clean);
  return Number.isSafeInteger(value) ? value : 0;
}

/** Membersihkan input angka bebas (mis. biaya admin) menjadi digit polos. */
export function sanitizeDigits(input: string, maxDigits: number = KEYPAD_MAX_DIGITS): string {
  const clean = input.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  return clean.slice(0, maxDigits);
}
