import type { Tone } from './tone';

export interface WalletPreset {
  name: string;
  icon: 'cash' | 'bank' | 'ewallet' | 'wallet';
  color: Tone;
}

/** Pilihan cepat dompet sesuai PRD 3.2. */
export const WALLET_PRESETS: WalletPreset[] = [
  { name: 'Cash', icon: 'cash', color: 'income' },
  { name: 'BCA', icon: 'bank', color: 'transfer' },
  { name: 'GoPay', icon: 'ewallet', color: 'secondary' },
  { name: 'DANA', icon: 'ewallet', color: 'transfer' },
  { name: 'OVO', icon: 'ewallet', color: 'secondary' },
  { name: 'ShopeePay', icon: 'ewallet', color: 'expense' },
];

export function presetByName(name: string): WalletPreset | undefined {
  const key = name.trim().toLowerCase();
  return WALLET_PRESETS.find((preset) => preset.name.toLowerCase() === key);
}
