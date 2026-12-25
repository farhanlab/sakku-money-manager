import type { TransactionInputKind } from '../../core/data/api';

export type NavRoute = 'beranda' | 'dompet' | 'rekap' | 'lainnya';
export type AppRoute =
  | NavRoute
  | 'riwayat'
  | 'komponen'
  | 'kategori'
  | 'widget'
  | 'pengaturan';

export const NAV_ROUTES: readonly NavRoute[] = ['beranda', 'dompet', 'rekap', 'lainnya'];

export const APP_ROUTES: readonly AppRoute[] = [
  'komponen',
  'riwayat',
  'kategori',
  'widget',
  'pengaturan',
  ...NAV_ROUTES,
];

/** Hash kosong atau tidak dikenal diarahkan ke Beranda. */
export function parseRoute(hash: string): AppRoute {
  const clean = hash.replace(/^#\/?/, '').split('?')[0];
  // Kompatibilitas tautan lama: #atur sekarang membuka sub-halaman Pengaturan.
  if (clean === 'atur') return 'pengaturan';
  return (APP_ROUTES as readonly string[]).includes(clean) ? (clean as AppRoute) : 'beranda';
}

export function isNavRoute(route: AppRoute): route is NavRoute {
  return (NAV_ROUTES as readonly string[]).includes(route);
}

function parseQueryParams(hash: string): Array<[string, string]> {
  const queryIndex = hash.indexOf('?');
  if (queryIndex === -1) return [];
  const query = hash.slice(queryIndex + 1).split('#')[0];
  const params: Array<[string, string]> = [];
  for (const part of query.split('&')) {
    const separator = part.indexOf('=');
    const rawKey = separator === -1 ? part : part.slice(0, separator);
    const rawValue = separator === -1 ? '' : part.slice(separator + 1);
    try {
      params.push([decodeURIComponent(rawKey), decodeURIComponent(rawValue)]);
    } catch {
      // Lewati pasangan yang encoding-nya rusak.
    }
  }
  return params;
}

/**
 * Deep link catat cepat: "#beranda?catat=pengeluaran", "?catat=pemasukan",
 * atau "?catat=transfer". Dipetakan ke tab lembar Catat Transaksi.
 */
export function parseCatatDeepLink(hash: string): TransactionInputKind | null {
  for (const [key, rawValue] of parseQueryParams(hash)) {
    if (key !== 'catat') continue;
    const value = rawValue.toLowerCase();
    if (value === 'pemasukan' || value === 'income') return 'Income';
    if (value === 'transfer') return 'Transfer';
    if (value === 'pengeluaran' || value === 'expense' || value === '') return 'Expense';
    return null;
  }
  return null;
}

/** Nominal preset widget: "#beranda?catat=pengeluaran&nominal=10000". */
export function parseNominalDeepLink(hash: string): number | null {
  for (const [key, rawValue] of parseQueryParams(hash)) {
    if (key !== 'nominal') continue;
    if (!/^\d+$/.test(rawValue)) return null;
    const amount = Number(rawValue);
    return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
  }
  return null;
}

/** Dompet terpilih dari widget: "#beranda?catat=pengeluaran&wallet=<id>". */
export function parseWalletDeepLink(hash: string): string | null {
  for (const [key, rawValue] of parseQueryParams(hash)) {
    if (key !== 'wallet') continue;
    const trimmed = rawValue.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  return null;
}

/** Filter dompet awal untuk sub-halaman Riwayat Transaksi: "#riwayat?wallet=<id>". */
export function parseWalletFilter(hash: string): string | null {
  return parseWalletDeepLink(hash);
}
