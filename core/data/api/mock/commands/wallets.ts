import {
  SakkuApiError,
  type AdjustmentPreview,
  type AdjustmentResult,
  type DeleteWalletInput,
  type DeleteWalletResult,
  type Transaction,
  type Wallet,
  type WalletDeletionInfo,
  type WalletInput,
  type WalletWithBalance,
} from '../../../../domain/types';
import { newUuid } from '../ids';
import {
  activeWallets,
  computeWalletBalance,
  normalizeWalletInput,
  requireActualBalance,
  walletTransactionCount,
  walletsWithBalance,
} from '../ledger';
import { getState, persist } from '../storage';
import { deepClone } from '../utils';

export async function getWallets(): Promise<WalletWithBalance[]> {
  return deepClone(walletsWithBalance(getState()));
}

export async function createWallet(input: WalletInput): Promise<Wallet> {
  const data = getState();
  const clean = normalizeWalletInput(data, input);
  const nowIso = new Date().toISOString();
  const nextSort =
    data.wallets.reduce((highest, w) => Math.max(highest, w.sort_order), -1) + 1;

  const wallet: Wallet = {
    id: newUuid(),
    ...clean,
    sort_order: nextSort,
    archived_at: null,
    created_at: nowIso,
  };

  data.wallets.push(wallet);
  if (!data.settings.last_wallet_id) {
    data.settings.last_wallet_id = wallet.id;
  }
  persist();
  return deepClone(wallet);
}

export async function updateWallet(id: string, input: WalletInput): Promise<Wallet> {
  const data = getState();
  const wallet = data.wallets.find((w) => w.id === id && w.archived_at === null);
  if (!wallet) {
    throw new SakkuApiError('WALLET_NOT_FOUND', 'Dompet tidak ditemukan.');
  }
  const clean = normalizeWalletInput(data, input, id);

  // Pastikan saldo baru tetap dalam batas integer aman sebelum menyimpan.
  computeWalletBalance({ ...wallet, ...clean }, data.transactions);
  Object.assign(wallet, clean);
  persist();
  return deepClone(wallet);
}

export async function getWalletDeletionInfo(walletId: string): Promise<WalletDeletionInfo> {
  const data = getState();
  const wallet = data.wallets.find((w) => w.id === walletId && w.archived_at === null);
  if (!wallet) {
    throw new SakkuApiError('WALLET_NOT_FOUND', 'Dompet tidak ditemukan.');
  }

  const count = walletTransactionCount(data, walletId);
  const balance = computeWalletBalance(wallet, data.transactions);
  const otherWallets = activeWallets(data)
    .filter((w) => w.id !== walletId)
    .map((w) => ({ id: w.id, name: w.name }));

  return {
    wallet_id: wallet.id,
    wallet_name: wallet.name,
    balance,
    has_transactions: count > 0,
    transaction_count: count,
    has_balance: balance > 0,
    will_archive: count > 0,
    other_wallets: otherWallets,
  };
}

/**
 * Hapus dompet:
 * - tanpa transaksi: hilang permanen
 * - punya transaksi: diarsipkan, riwayat tetap tersimpan
 * - saldo > 0 dan transfer_to_wallet_id diisi: saldo dipindah dulu ke dompet tujuan
 */
export async function deleteWallet(input: DeleteWalletInput): Promise<DeleteWalletResult> {
  const data = getState();
  const wallet = data.wallets.find((w) => w.id === input.wallet_id && w.archived_at === null);
  if (!wallet) {
    throw new SakkuApiError('WALLET_NOT_FOUND', 'Dompet tidak ditemukan.');
  }

  const balance = computeWalletBalance(wallet, data.transactions);
  const transferToId = input.transfer_to_wallet_id ?? null;
  let transferredAmount = 0;

  if (transferToId) {
    if (transferToId === wallet.id) {
      throw new SakkuApiError('SAME_WALLET', 'Dompet asal dan tujuan harus berbeda.');
    }
    const target = data.wallets.find((w) => w.id === transferToId && w.archived_at === null);
    if (!target) {
      throw new SakkuApiError('TO_WALLET_NOT_FOUND', 'Dompet tujuan tidak ditemukan.');
    }

    if (balance > 0) {
      const nowIso = new Date().toISOString();
      const transfer: Transaction = {
        id: newUuid(),
        kind: 'Transfer',
        amount: balance,
        wallet_id: wallet.id,
        to_wallet_id: target.id,
        fee: 0,
        category_id: null,
        note: 'Pindah saldo sebelum hapus',
        occurred_at: nowIso,
        created_at: nowIso,
        updated_at: nowIso,
      };
      computeWalletBalance(target, [...data.transactions, transfer]);
      data.transactions.push(transfer);
      transferredAmount = balance;
    }
  }

  const count = walletTransactionCount(data, wallet.id);
  let archived = false;
  if (count > 0) {
    wallet.archived_at = new Date().toISOString();
    archived = true;
  } else {
    data.wallets = data.wallets.filter((w) => w.id !== wallet.id);
  }

  if (data.settings.last_wallet_id === wallet.id) {
    data.settings.last_wallet_id = activeWallets(data)[0]?.id ?? null;
  }

  persist();
  return { archived, transferred_amount: transferredAmount };
}

export async function previewAdjustment(
  walletId: string,
  actualBalance: number,
): Promise<AdjustmentPreview> {
  const data = getState();
  requireActualBalance(actualBalance);
  const wallet = data.wallets.find((w) => w.id === walletId && w.archived_at === null);
  if (!wallet) {
    throw new SakkuApiError('WALLET_NOT_FOUND', 'Dompet tidak ditemukan.');
  }

  const current = computeWalletBalance(wallet, data.transactions);
  const difference = actualBalance - current;
  return {
    wallet_id: wallet.id,
    wallet_name: wallet.name,
    current_balance: current,
    actual_balance: actualBalance,
    difference,
    will_change: difference !== 0,
  };
}

/** Koreksi saldo: catat selisih antara saldo asli dan saldo tercatat. */
export async function adjustWalletBalance(
  walletId: string,
  actualBalance: number,
): Promise<AdjustmentResult> {
  const data = getState();
  const preview = await previewAdjustment(walletId, actualBalance);
  if (!preview.will_change) {
    return { transaction: null, difference: 0 };
  }

  const wallet = data.wallets.find((w) => w.id === walletId && w.archived_at === null)!;
  const nowIso = new Date().toISOString();
  const adjustment: Transaction = {
    id: newUuid(),
    kind: 'Adjustment',
    amount: preview.difference,
    wallet_id: wallet.id,
    to_wallet_id: null,
    fee: 0,
    category_id: null,
    note: null,
    occurred_at: nowIso,
    created_at: nowIso,
    updated_at: nowIso,
  };

  const resultBalance = computeWalletBalance(wallet, [...data.transactions, adjustment]);
  if (resultBalance !== actualBalance) {
    throw new SakkuApiError('ADJUSTMENT_FAILED', 'Koreksi saldo gagal dihitung.');
  }

  data.transactions.push(adjustment);
  persist();
  return { transaction: deepClone(adjustment), difference: preview.difference };
}
