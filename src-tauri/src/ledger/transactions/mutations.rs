use crate::domain::*;
use chrono::{DateTime, Local};

use super::super::{compute_wallet_balance, new_uuid, parse_timestamp, to_utc_iso};
use super::validation::{validate_create_input, validate_note};

pub fn create_transaction(
    data: &mut SakkuData,
    input: &TransactionInput,
    now: DateTime<Local>,
) -> SakkuResult<Transaction> {
    validate_create_input(data, input)?;
    let now_iso = to_utc_iso(now);
    let occurred = match &input.occurred_at {
        Some(value) => parse_timestamp(value)?,
        None => now,
    };
    let note = input
        .note
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_string);
    let is_transfer = input.kind == TransactionKind::Transfer;

    let transaction = Transaction {
        id: new_uuid(),
        kind: input.kind,
        amount: input.amount,
        wallet_id: input.wallet_id.clone(),
        to_wallet_id: if is_transfer {
            input.to_wallet_id.clone()
        } else {
            None
        },
        fee: if is_transfer { input.fee.unwrap_or(0) } else { 0 },
        category_id: if is_transfer {
            None
        } else {
            input.category_id.clone()
        },
        note,
        occurred_at: to_utc_iso(occurred),
        created_at: now_iso.clone(),
        updated_at: now_iso,
    };

    // Pastikan saldo tetap dalam batas integer aman sebelum disimpan.
    let mut next = data.transactions.clone();
    next.push(transaction.clone());
    let wallet = data.wallets.iter().find(|w| w.id == transaction.wallet_id).unwrap();
    compute_wallet_balance(wallet, &next)?;
    if let Some(to_id) = &transaction.to_wallet_id {
        let target = data.wallets.iter().find(|w| &w.id == to_id).unwrap();
        compute_wallet_balance(target, &next)?;
    }

    data.transactions.push(transaction.clone());
    data.settings.last_wallet_id = Some(transaction.wallet_id.clone());
    Ok(transaction)
}

pub fn update_transaction(
    data: &mut SakkuData,
    id: &str,
    input: &TransactionInput,
    now: DateTime<Local>,
) -> SakkuResult<Transaction> {
    let Some(existing) = data.transactions.iter().find(|t| t.id == id).cloned() else {
        return Err(SakkuError::api(
            "TRANSACTION_NOT_FOUND",
            "Transaksi tidak ditemukan.",
        ));
    };

    let now_iso = to_utc_iso(now);
    let occurred = match &input.occurred_at {
        Some(value) => parse_timestamp(value)?,
        None => {
            let parsed = parse_timestamp(&existing.occurred_at)?;
            parsed.with_timezone(&Local)
        }
    };
    validate_note(&input.note)?;
    let note = input
        .note
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_string);

    if input.kind == TransactionKind::Adjustment {
        if input.amount == 0 {
            return Err(SakkuError::api(
                "INVALID_AMOUNT",
                "Nominal koreksi tidak boleh 0.",
            ));
        }
        if input.amount.unsigned_abs() > MAX_TRANSACTION_AMOUNT as u64 {
            return Err(SakkuError::api(
                "AMOUNT_TOO_LARGE",
                "Nominal melebihi batas Rp 999.999.999.999.",
            ));
        }
        if input.fee.unwrap_or(0) != 0 {
            return Err(SakkuError::api(
                "INVALID_FEE",
                "Koreksi saldo tidak memakai biaya admin.",
            ));
        }
        if !data
            .wallets
            .iter()
            .any(|w| w.id == input.wallet_id && w.archived_at.is_none())
        {
            return Err(SakkuError::api("WALLET_NOT_FOUND", "Dompet tidak ditemukan."));
        }
    } else {
        let mut checked = input.clone();
        checked.occurred_at = Some(to_utc_iso(occurred));
        validate_create_input(data, &checked)?;
    }

    let is_transfer = input.kind == TransactionKind::Transfer;
    let candidate = Transaction {
        id: existing.id.clone(),
        kind: input.kind,
        amount: input.amount,
        wallet_id: input.wallet_id.clone(),
        to_wallet_id: if is_transfer {
            input.to_wallet_id.clone()
        } else {
            None
        },
        fee: if is_transfer { input.fee.unwrap_or(0) } else { 0 },
        category_id: if matches!(input.kind, TransactionKind::Income | TransactionKind::Expense) {
            input.category_id.clone()
        } else {
            None
        },
        note,
        occurred_at: to_utc_iso(occurred),
        created_at: existing.created_at.clone(),
        updated_at: now_iso,
    };

    let next: Vec<Transaction> = data
        .transactions
        .iter()
        .map(|t| if t.id == id { candidate.clone() } else { t.clone() })
        .collect();
    let wallet = data.wallets.iter().find(|w| w.id == candidate.wallet_id).unwrap();
    compute_wallet_balance(wallet, &next)?;
    if let Some(to_id) = &candidate.to_wallet_id {
        let target = data.wallets.iter().find(|w| &w.id == to_id).unwrap();
        compute_wallet_balance(target, &next)?;
    }
    if existing.wallet_id != candidate.wallet_id {
        if let Some(old_wallet) = data.wallets.iter().find(|w| w.id == existing.wallet_id) {
            compute_wallet_balance(old_wallet, &next)?;
        }
    }

    if let Some(slot) = data.transactions.iter_mut().find(|t| t.id == id) {
        *slot = candidate.clone();
    }
    Ok(candidate)
}

pub fn delete_transaction(data: &mut SakkuData, id: &str) -> SakkuResult<Transaction> {
    let Some(index) = data.transactions.iter().position(|t| t.id == id) else {
        return Err(SakkuError::api(
            "TRANSACTION_NOT_FOUND",
            "Transaksi tidak ditemukan.",
        ));
    };
    Ok(data.transactions.remove(index))
}

pub fn restore_transaction(data: &mut SakkuData, transaction: Transaction) {
    if data.transactions.iter().any(|t| t.id == transaction.id) {
        return;
    }
    data.transactions.push(transaction);
}
