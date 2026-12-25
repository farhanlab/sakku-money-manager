export type IconName =
  | 'home'
  | 'plus'
  | 'wallet'
  | 'settings'
  | 'close'
  | 'search'
  | 'filter'
  | 'backspace'
  | 'warning'
  | 'info'
  | 'chevron-right'
  | 'trash'
  | 'check'
  | 'arrow-left'
  | 'chevron-left'
  | 'pie'
  | 'more'
  | 'history'
  | 'grid'
  | 'target'
  | 'file-down'
  | 'file-up'
  | 'table'
  | 'budget'
  | 'repeat'
  | 'sun'
  | 'moon'
  | 'bell'
  | 'widget';

export interface StickerOption {
  icon: string;
  label: string;
}

/** Task-23: set ikon stiker dompet (kode disimpan di field `icon` dompet). */
export const WALLET_ICON_OPTIONS: StickerOption[] = [
  { icon: 'cash', label: 'Cash' },
  { icon: 'bank', label: 'Bank' },
  { icon: 'ewallet', label: 'E-Wallet' },
  { icon: 'wallet', label: 'Dompet' },
];

/** Task-24: set ikon stiker kategori (kode disimpan di field `icon` kategori). */
export const CATEGORY_ICON_OPTIONS: StickerOption[] = [
  { icon: 'food', label: 'Makan' },
  { icon: 'transport', label: 'Transport' },
  { icon: 'drink', label: 'Jajan' },
  { icon: 'bill', label: 'Tagihan' },
  { icon: 'shopping', label: 'Belanja' },
  { icon: 'fun', label: 'Hiburan' },
  { icon: 'more', label: 'Lainnya' },
  { icon: 'salary', label: 'Gaji' },
  { icon: 'allowance', label: 'Uang saku' },
  { icon: 'freelance', label: 'Freelance' },
  { icon: 'gift', label: 'Hadiah' },
];
