/** Warna aksen yang diizinkan PRD. Teks di atasnya selalu #111111. */
export type Tone = 'primary' | 'income' | 'expense' | 'transfer' | 'secondary';

export const TONES: readonly Tone[] = ['primary', 'income', 'expense', 'transfer', 'secondary'];

/** Nama warna untuk aria-label pemilih warna kartu dompet. */
export const TONE_LABELS: Record<Tone, string> = {
  primary: 'Kuning',
  income: 'Hijau',
  expense: 'Merah',
  transfer: 'Biru',
  secondary: 'Ungu',
};

export function normalizeTone(value: string | null | undefined): Tone {
  return value && (TONES as readonly string[]).includes(value) ? (value as Tone) : 'primary';
}

/** Kelas latar + teks untuk permukaan berwarna aksen. */
export const toneSurface: Record<Tone, string> = {
  primary: 'bg-primary text-on-primary',
  income: 'bg-income text-on-income',
  expense: 'bg-expense text-on-expense',
  transfer: 'bg-transfer text-on-transfer',
  secondary: 'bg-secondary text-on-secondary',
};

/** Hanya latar, untuk tile ikon stiker yang isinya SVG bertinta tetap. */
export const toneBackground: Record<Tone, string> = {
  primary: 'bg-primary',
  income: 'bg-income',
  expense: 'bg-expense',
  transfer: 'bg-transfer',
  secondary: 'bg-secondary',
};

/** Warna pil nominal berdasarkan jenis transaksi. */
export const kindPillSurface: Record<'Income' | 'Expense' | 'Transfer' | 'Adjustment', string> = {
  Income: 'bg-income text-on-income',
  Expense: 'bg-expense text-on-expense',
  Transfer: 'bg-transfer text-on-transfer',
  Adjustment: 'bg-secondary text-on-secondary',
};
