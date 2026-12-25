use super::*;

/* -------------------------------------------------------------------------- */
/* Dompet                                                                      */
/* -------------------------------------------------------------------------- */

fn normalize_wallet_input(
    data: &SakkuData,
    input: &WalletInput,
    exclude_id: Option<&str>,
) -> SakkuResult<WalletInput> {
    let name = input.name.trim().to_string();
    if name.is_empty() {
        return Err(SakkuError::api("WALLET_NAME_REQUIRED", "Nama dompet wajib diisi."));
    }
    if name.chars().count() > MAX_NAME_LENGTH {
        return Err(SakkuError::api(
            "WALLET_NAME_TOO_LONG",
            "Nama dompet maksimal 30 karakter.",
        ));
    }
    let duplicate = data.wallets.iter().any(|w| {
        w.archived_at.is_none()
            && exclude_id != Some(w.id.as_str())
            && w.name.trim().to_lowercase() == name.to_lowercase()
    });
    if duplicate {
        return Err(SakkuError::api("WALLET_NAME_TAKEN", "Nama dompet sudah dipakai."));
    }
    if input.initial_balance < 0 {
        return Err(SakkuError::api(
            "INVALID_INITIAL_BALANCE",
            "Saldo awal harus bilangan bulat 0 atau lebih.",
        ));
    }
    if input.initial_balance > MAX_TRANSACTION_AMOUNT {
        return Err(SakkuError::api(
            "INITIAL_BALANCE_TOO_LARGE",
            "Saldo awal melebihi batas Rp 999.999.999.999.",
        ));
    }
    let color = input.color.trim().to_string();
    if !is_valid_color(&color) {
        return Err(SakkuError::api("INVALID_COLOR", "Warna dompet tidak dikenal."));
    }
    let icon = if input.icon.trim().is_empty() {
        "wallet".to_string()
    } else {
        input.icon.trim().to_string()
    };
    Ok(WalletInput {
        name,
        initial_balance: input.initial_balance,
        icon,
        color,
    })
}

pub fn create_wallet(
    data: &mut SakkuData,
    input: &WalletInput,
    now: DateTime<Local>,
) -> SakkuResult<Wallet> {
    let clean = normalize_wallet_input(data, input, None)?;
    let next_sort = data
        .wallets
        .iter()
        .map(|w| w.sort_order)
        .max()
        .map(|v| v + 1)
        .unwrap_or(0);
    let wallet = Wallet {
        id: new_uuid(),
        name: clean.name,
        initial_balance: clean.initial_balance,
        icon: clean.icon,
        color: clean.color,
        sort_order: next_sort,
        archived_at: None,
        created_at: to_utc_iso(now),
    };
    data.wallets.push(wallet.clone());
    if data.settings.last_wallet_id.is_none() {
        data.settings.last_wallet_id = Some(wallet.id.clone());
    }
    Ok(wallet)
}

pub fn update_wallet(data: &mut SakkuData, id: &str, input: &WalletInput) -> SakkuResult<Wallet> {
    let Some(index) = data
        .wallets
        .iter()
        .position(|w| w.id == id && w.archived_at.is_none())
    else {
        return Err(SakkuError::api("WALLET_NOT_FOUND", "Dompet tidak ditemukan."));
    };
    let clean = normalize_wallet_input(data, input, Some(id))?;
    let mut updated = data.wallets[index].clone();
    updated.name = clean.name.clone();
    updated.initial_balance = clean.initial_balance;
    updated.icon = clean.icon.clone();
    updated.color = clean.color.clone();
    compute_wallet_balance(&updated, &data.transactions)?;
    data.wallets[index] = updated.clone();
    Ok(updated)
}

fn wallet_transaction_count(data: &SakkuData, wallet_id: &str) -> usize {
    data.transactions
        .iter()
        .filter(|t| t.wallet_id == wallet_id || t.to_wallet_id.as_deref() == Some(wallet_id))
        .count()
}

pub fn wallet_deletion_info(data: &SakkuData, wallet_id: &str) -> SakkuResult<WalletDeletionInfo> {
    let Some(wallet) = data
        .wallets
        .iter()
        .find(|w| w.id == wallet_id && w.archived_at.is_none())
    else {
        return Err(SakkuError::api("WALLET_NOT_FOUND", "Dompet tidak ditemukan."));
    };
    let count = wallet_transaction_count(data, wallet_id);
    let balance = compute_wallet_balance(wallet, &data.transactions)?;
    let other_wallets = active_wallets(data)
        .into_iter()
        .filter(|w| w.id != wallet_id)
        .map(|w| WalletName {
            id: w.id.clone(),
            name: w.name.clone(),
        })
        .collect();
    Ok(WalletDeletionInfo {
        wallet_id: wallet.id.clone(),
        wallet_name: wallet.name.clone(),
        balance,
        has_transactions: count > 0,
        transaction_count: count,
        has_balance: balance > 0,
        will_archive: count > 0,
        other_wallets,
    })
}

pub fn delete_wallet(
    data: &mut SakkuData,
    input: &DeleteWalletInput,
    now: DateTime<Local>,
) -> SakkuResult<DeleteWalletResult> {
    let Some(wallet) = data
        .wallets
        .iter()
        .find(|w| w.id == input.wallet_id && w.archived_at.is_none())
        .cloned()
    else {
        return Err(SakkuError::api("WALLET_NOT_FOUND", "Dompet tidak ditemukan."));
    };
    let balance = compute_wallet_balance(&wallet, &data.transactions)?;
    let mut transferred_amount = 0i64;

    if let Some(target_id) = &input.transfer_to_wallet_id {
        if target_id == &wallet.id {
            return Err(SakkuError::api(
                "SAME_WALLET",
                "Dompet asal dan tujuan harus berbeda.",
            ));
        }
        let Some(target) = data
            .wallets
            .iter()
            .find(|w| &w.id == target_id && w.archived_at.is_none())
            .cloned()
        else {
            return Err(SakkuError::api(
                "TO_WALLET_NOT_FOUND",
                "Dompet tujuan tidak ditemukan.",
            ));
        };
        if balance > 0 {
            let now_iso = to_utc_iso(now);
            let transfer = Transaction {
                id: new_uuid(),
                kind: TransactionKind::Transfer,
                amount: balance,
                wallet_id: wallet.id.clone(),
                to_wallet_id: Some(target.id.clone()),
                fee: 0,
                category_id: None,
                note: Some("Pindah saldo sebelum hapus".to_string()),
                occurred_at: now_iso.clone(),
                created_at: now_iso.clone(),
                updated_at: now_iso,
            };
            let mut next = data.transactions.clone();
            next.push(transfer.clone());
            compute_wallet_balance(&target, &next)?;
            data.transactions.push(transfer);
            transferred_amount = balance;
        }
    }

    let count = wallet_transaction_count(data, &wallet.id);
    let archived = count > 0;
    if archived {
        if let Some(slot) = data.wallets.iter_mut().find(|w| w.id == wallet.id) {
            slot.archived_at = Some(to_utc_iso(now));
        }
    } else {
        data.wallets.retain(|w| w.id != wallet.id);
    }
    if data.settings.last_wallet_id.as_deref() == Some(wallet.id.as_str()) {
        data.settings.last_wallet_id = active_wallets(data).first().map(|w| w.id.clone());
    }
    Ok(DeleteWalletResult {
        archived,
        transferred_amount,
    })
}

fn require_actual_balance(actual: i64) -> SakkuResult<()> {
    if actual < 0 {
        return Err(SakkuError::api(
            "INVALID_ACTUAL_BALANCE",
            "Saldo asli harus bilangan bulat 0 atau lebih.",
        ));
    }
    if actual > MAX_TRANSACTION_AMOUNT {
        return Err(SakkuError::api(
            "ACTUAL_BALANCE_TOO_LARGE",
            "Saldo asli melebihi batas Rp 999.999.999.999.",
        ));
    }
    Ok(())
}

pub fn preview_adjustment(
    data: &SakkuData,
    wallet_id: &str,
    actual_balance: i64,
) -> SakkuResult<AdjustmentPreview> {
    require_actual_balance(actual_balance)?;
    let Some(wallet) = data
        .wallets
        .iter()
        .find(|w| w.id == wallet_id && w.archived_at.is_none())
    else {
        return Err(SakkuError::api("WALLET_NOT_FOUND", "Dompet tidak ditemukan."));
    };
    let current = compute_wallet_balance(wallet, &data.transactions)?;
    let difference = actual_balance - current;
    Ok(AdjustmentPreview {
        wallet_id: wallet.id.clone(),
        wallet_name: wallet.name.clone(),
        current_balance: current,
        actual_balance,
        difference,
        will_change: difference != 0,
    })
}

pub fn adjust_wallet_balance(
    data: &mut SakkuData,
    wallet_id: &str,
    actual_balance: i64,
    now: DateTime<Local>,
) -> SakkuResult<AdjustmentResult> {
    let preview = preview_adjustment(data, wallet_id, actual_balance)?;
    if !preview.will_change {
        return Ok(AdjustmentResult {
            transaction: None,
            difference: 0,
        });
    }
    let wallet = data
        .wallets
        .iter()
        .find(|w| w.id == wallet_id && w.archived_at.is_none())
        .cloned()
        .unwrap();
    let now_iso = to_utc_iso(now);
    let adjustment = Transaction {
        id: new_uuid(),
        kind: TransactionKind::Adjustment,
        amount: preview.difference,
        wallet_id: wallet.id.clone(),
        to_wallet_id: None,
        fee: 0,
        category_id: None,
        note: None,
        occurred_at: now_iso.clone(),
        created_at: now_iso.clone(),
        updated_at: now_iso,
    };
    let mut next = data.transactions.clone();
    next.push(adjustment.clone());
    let result = compute_wallet_balance(&wallet, &next)?;
    if result != actual_balance {
        return Err(SakkuError::api(
            "ADJUSTMENT_FAILED",
            "Koreksi saldo gagal dihitung.",
        ));
    }
    data.transactions.push(adjustment.clone());
    Ok(AdjustmentResult {
        transaction: Some(adjustment),
        difference: preview.difference,
    })
}
