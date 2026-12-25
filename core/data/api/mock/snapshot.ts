/** Snapshot widget untuk mock API. */

import { HIDDEN_AMOUNT_COMPACT, WIDGET_HIDDEN_AMOUNT, formatMoney, toDateKey } from '../../../domain/format';
import type { SakkuData, WidgetSnapshot, WidgetWalletSnapshot } from '../../../domain/types';
import { activeWallets, computeSummary } from './ledger';
import { isPlainObject, storageAvailable } from './utils';

const WIDGET_STORAGE_KEY = 'sakku.widget.v1';
let widgetMemory: WidgetSnapshot | null = null;

function buildWidgetSnapshot(data: SakkuData, now: Date): WidgetSnapshot {
  const summary = computeSummary(data, now);
  const privacy = data.settings.privacy_mode;
  const active = activeWallets(data);
  const visible = privacy === 'Visible';
  const wallets = active.map((wallet) => ({ id: wallet.id, name: wallet.name }));
  const lastWalletId = data.settings.last_wallet_id;
  return {
    date_key: toDateKey(now),
    privacy_mode: privacy,
    theme: data.settings.theme,
    nickname: data.settings.nickname.trim(),
    balance: visible ? summary.total_balance : null,
    balance_text: visible
      ? formatMoney(summary.total_balance, 'Visible')
      : WIDGET_HIDDEN_AMOUNT,
    today_expense: visible ? summary.today_expense : null,
    today_expense_text: visible
      ? formatMoney(summary.today_expense, 'Visible', true)
      : HIDDEN_AMOUNT_COMPACT,
    wallets,
    last_wallet_id: active.some((w) => w.id === lastWalletId) ? lastWalletId : null,
    contains_sensitive_amounts: visible,
    updated_at: now.toISOString(),
  };
}

export function writeWidgetSnapshot(data: SakkuData, now: Date = new Date()): WidgetSnapshot {
  const snapshot = buildWidgetSnapshot(data, now);
  widgetMemory = snapshot;
  if (storageAvailable()) {
    try {
      localStorage.setItem(WIDGET_STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Abaikan: snapshot tetap hidup di memori untuk sesi ini.
    }
  }
  return snapshot;
}

export function readWidgetSnapshot(): WidgetSnapshot | null {
  if (widgetMemory) return widgetMemory;
  if (!storageAvailable()) return null;
  try {
    const raw = localStorage.getItem(WIDGET_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed)) return null;
    if (
      typeof parsed.date_key !== 'string' ||
      (parsed.privacy_mode !== 'Visible' && parsed.privacy_mode !== 'Hidden') ||
      (parsed.theme !== 'Light' && parsed.theme !== 'Dark' && parsed.theme !== 'System') ||
      typeof parsed.nickname !== 'string' ||
      (parsed.balance !== null && typeof parsed.balance !== 'number') ||
      typeof parsed.balance_text !== 'string' ||
      (parsed.today_expense !== null && typeof parsed.today_expense !== 'number') ||
      typeof parsed.today_expense_text !== 'string' ||
      !Array.isArray(parsed.wallets) ||
      !parsed.wallets.every(
        (wallet) =>
          isPlainObject(wallet) &&
          typeof wallet.id === 'string' &&
          typeof wallet.name === 'string',
      ) ||
      (parsed.last_wallet_id !== null && typeof parsed.last_wallet_id !== 'string') ||
      typeof parsed.contains_sensitive_amounts !== 'boolean' ||
      typeof parsed.updated_at !== 'string'
    ) {
      return null;
    }
    widgetMemory = {
      date_key: parsed.date_key,
      privacy_mode: parsed.privacy_mode,
      theme: parsed.theme,
      nickname: parsed.nickname,
      balance: parsed.balance,
      balance_text: parsed.balance_text,
      today_expense: parsed.today_expense,
      today_expense_text: parsed.today_expense_text,
      wallets: parsed.wallets as WidgetWalletSnapshot[],
      last_wallet_id: parsed.last_wallet_id,
      contains_sensitive_amounts: parsed.contains_sensitive_amounts,
      updated_at: parsed.updated_at,
    };
    return widgetMemory;
  } catch {
    return null;
  }
}
