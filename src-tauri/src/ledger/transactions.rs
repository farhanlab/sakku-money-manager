use super::*;

/* -------------------------------------------------------------------------- */
/* Tampilan transaksi & riwayat                                                */
/* -------------------------------------------------------------------------- */

pub fn to_transaction_view(t: &Transaction, data: &SakkuData) -> TransactionView {
    let wallet = data.wallets.iter().find(|w| w.id == t.wallet_id);
    let to_wallet = t
        .to_wallet_id
        .as_ref()
        .and_then(|id| data.wallets.iter().find(|w| &w.id == id));
    let category = t
        .category_id
        .as_ref()
        .and_then(|id| data.categories.iter().find(|c| &c.id == id));
    TransactionView {
        transaction: t.clone(),
        wallet_name: wallet
            .map(|w| w.name.clone())
            .unwrap_or_else(|| "Dompet terhapus".to_string()),
        to_wallet_name: to_wallet.map(|w| w.name.clone()),
        category_name: category.map(|c| c.name.clone()),
        category_icon: category.map(|c| c.icon.clone()),
        category_color: category.map(|c| c.color.clone()),
    }
}

pub fn sorted_transaction_views(data: &SakkuData, ascending: bool) -> Vec<TransactionView> {
    let mut rows: Vec<TransactionView> = data
        .transactions
        .iter()
        .map(|t| to_transaction_view(t, data))
        .collect();
    rows.sort_by(|a, b| {
        let ta = parse_rfc3339(&a.transaction.occurred_at);
        let tb = parse_rfc3339(&b.transaction.occurred_at);
        let ca = parse_rfc3339(&a.transaction.created_at);
        let cb = parse_rfc3339(&b.transaction.created_at);
        let ord = ta.cmp(&tb).then_with(|| ca.cmp(&cb));
        if ascending {
            ord
        } else {
            ord.reverse()
        }
    });
    rows
}

pub fn bootstrap(data: &SakkuData, now: DateTime<Local>) -> SakkuResult<BootstrapData> {
    let recent = sorted_transaction_views(data, false).into_iter().take(5).collect();
    Ok(BootstrapData {
        settings: data.settings.clone(),
        wallets: wallets_with_balance(data)?,
        categories: active_categories(data),
        summary: compute_summary(data, now)?,
        recent_transactions: recent,
    })
}

fn require_date_key(value: &str) -> SakkuResult<String> {
    let clean = value.trim();
    let parsed = NaiveDate::parse_from_str(clean, "%Y-%m-%d").map_err(|_| {
        SakkuError::api("INVALID_DATE_FILTER", "Format tanggal tidak valid.")
    })?;
    Ok(parsed.format("%Y-%m-%d").to_string())
}

pub fn query_history(data: &SakkuData, filter: &HistoryFilter) -> SakkuResult<HistoryResult> {
    let from = match filter.date_from.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
        Some(v) => Some(require_date_key(v)?),
        None => None,
    };
    let to = match filter.date_to.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
        Some(v) => Some(require_date_key(v)?),
        None => None,
    };
    if let (Some(f), Some(t)) = (&from, &to) {
        if f > t {
            return Err(SakkuError::api(
                "INVALID_DATE_RANGE",
                "Tanggal mulai tidak boleh setelah tanggal akhir.",
            ));
        }
    }

    let wallet_id = filter.wallet_id.as_deref();
    let category_id = filter.category_id.as_deref();
    let needle = filter
        .search
        .as_deref()
        .unwrap_or("")
        .trim()
        .to_lowercase();

    let views: Vec<TransactionView> = sorted_transaction_views(data, false)
        .into_iter()
        .filter(|v| {
            let t = &v.transaction;
            if let Some(kind) = filter.kind {
                if t.kind != kind {
                    return false;
                }
            }
            if let Some(wid) = wallet_id {
                if t.wallet_id != wid && t.to_wallet_id.as_deref() != Some(wid) {
                    return false;
                }
            }
            if let Some(cid) = category_id {
                if t.category_id.as_deref() != Some(cid) {
                    return false;
                }
            }
            if !needle.is_empty() {
                let note = t.note.as_deref().unwrap_or("").to_lowercase();
                if !note.contains(&needle) {
                    return false;
                }
            }
            if from.is_some() || to.is_some() {
                let Some(when) = parse_rfc3339(&t.occurred_at) else {
                    return false;
                };
                let key = local_date_key(&when);
                if let Some(f) = &from {
                    if &key < f {
                        return false;
                    }
                }
                if let Some(t2) = &to {
                    if &key > t2 {
                        return false;
                    }
                }
            }
            true
        })
        .collect();

    let mut groups: Vec<HistoryDayGroup> = Vec::new();
    for view in &views {
        let Some(when) = parse_rfc3339(&view.transaction.occurred_at) else {
            continue;
        };
        let key = local_date_key(&when);
        if groups.last().map(|g| g.date.as_str()) != Some(key.as_str()) {
            groups.push(HistoryDayGroup {
                date: key,
                total_income: 0,
                total_expense: 0,
                transactions: Vec::new(),
            });
        }
        let group = groups.last_mut().unwrap();
        group.transactions.push(view.clone());
        match view.transaction.kind {
            TransactionKind::Income => {
                group.total_income = checked_add(group.total_income, view.transaction.amount)?;
            }
            TransactionKind::Expense => {
                group.total_expense = checked_add(group.total_expense, view.transaction.amount)?;
            }
            _ => {}
        }
    }

    Ok(HistoryResult {
        total_count: views.len(),
        groups,
    })
}

/* -------------------------------------------------------------------------- */
/* Validasi transaksi                                                          */
/* -------------------------------------------------------------------------- */

fn require_fee(fee: i64) -> SakkuResult<()> {
    if fee < 0 {
        return Err(SakkuError::api("INVALID_FEE", "Biaya admin tidak valid."));
    }
    if fee > MAX_TRANSACTION_AMOUNT {
        return Err(SakkuError::api("FEE_TOO_LARGE", "Biaya admin melebihi batas."));
    }
    Ok(())
}

fn validate_note(note: &Option<String>) -> SakkuResult<()> {
    if let Some(text) = note {
        if text.chars().count() > MAX_NOTE_LENGTH {
            return Err(SakkuError::api(
                "NOTE_TOO_LONG",
                "Catatan maksimal 200 karakter.",
            ));
        }
    }
    Ok(())
}

fn validate_create_input(data: &SakkuData, input: &TransactionInput) -> SakkuResult<()> {
    if input.kind == TransactionKind::Adjustment {
        return Err(SakkuError::api("INVALID_KIND", "Jenis transaksi tidak dikenal."));
    }
    if input.amount <= 0 {
        return Err(SakkuError::api("INVALID_AMOUNT", "Nominal wajib lebih dari 0."));
    }
    if input.amount > MAX_TRANSACTION_AMOUNT {
        return Err(SakkuError::api(
            "AMOUNT_TOO_LARGE",
            "Nominal melebihi batas Rp 999.999.999.999.",
        ));
    }
    require_fee(input.fee.unwrap_or(0))?;
    validate_note(&input.note)?;
    if let Some(value) = &input.occurred_at {
        parse_timestamp(value)?;
    }

    if !data
        .wallets
        .iter()
        .any(|w| w.id == input.wallet_id && w.archived_at.is_none())
    {
        return Err(SakkuError::api("WALLET_NOT_FOUND", "Dompet tidak ditemukan."));
    }

    if input.kind == TransactionKind::Transfer {
        let Some(to) = input.to_wallet_id.as_deref() else {
            return Err(SakkuError::api("TO_WALLET_REQUIRED", "Pilih dompet tujuan."));
        };
        if to == input.wallet_id {
            return Err(SakkuError::api(
                "SAME_WALLET",
                "Dompet asal dan tujuan harus berbeda.",
            ));
        }
        if !data
            .wallets
            .iter()
            .any(|w| w.id == to && w.archived_at.is_none())
        {
            return Err(SakkuError::api(
                "TO_WALLET_NOT_FOUND",
                "Dompet tujuan tidak ditemukan.",
            ));
        }
        return Ok(());
    }

    let Some(category_id) = input.category_id.as_deref() else {
        return Err(SakkuError::api("CATEGORY_REQUIRED", "Pilih kategori dulu."));
    };
    let Some(category) = data
        .categories
        .iter()
        .find(|c| c.id == category_id && c.archived_at.is_none())
    else {
        return Err(SakkuError::api("CATEGORY_NOT_FOUND", "Kategori tidak ditemukan."));
    };
    if category.kind != input.kind_to_category() {
        return Err(SakkuError::api(
            "CATEGORY_KIND_MISMATCH",
            "Kategori tidak sesuai dengan jenis transaksi.",
        ));
    }
    Ok(())
}

impl TransactionInput {
    fn kind_to_category(&self) -> CategoryKind {
        match self.kind {
            TransactionKind::Income => CategoryKind::Income,
            _ => CategoryKind::Expense,
        }
    }
}

pub fn check_overdraft(data: &SakkuData, input: &TransactionInput) -> SakkuResult<OverdraftCheck> {
    let empty = OverdraftCheck {
        will_go_negative: false,
        wallet_name: None,
        projected_balance: None,
    };
    if input.amount <= 0
        || !matches!(input.kind, TransactionKind::Expense | TransactionKind::Transfer)
    {
        return Ok(empty);
    }
    let Some(wallet) = data
        .wallets
        .iter()
        .find(|w| w.id == input.wallet_id && w.archived_at.is_none())
    else {
        return Ok(empty);
    };
    let balance = compute_wallet_balance(wallet, &data.transactions)?;
    let fee = if input.kind == TransactionKind::Transfer {
        input.fee.unwrap_or(0).max(0)
    } else {
        0
    };
    let projected = checked_add(balance, -(input.amount + fee))?;
    Ok(OverdraftCheck {
        will_go_negative: projected < 0,
        wallet_name: Some(wallet.name.clone()),
        projected_balance: Some(projected),
    })
}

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
