use crate::domain::*;
use chrono::{DateTime, Local, NaiveDate};

use super::super::{compute_wallet_balance, local_date_key, parse_rfc3339};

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
        wallets: super::super::wallets_with_balance(data)?,
        categories: super::super::active_categories(data),
        summary: super::super::compute_summary(data, now)?,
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
                let category = v.category_name.as_deref().unwrap_or("").to_lowercase();
                let wallet = v.wallet_name.to_lowercase();
                let to_wallet = v.to_wallet_name.as_deref().unwrap_or("").to_lowercase();
                let amount_digits = t.amount.unsigned_abs().to_string();
                let search_digits: String =
                    needle.chars().filter(|c| c.is_ascii_digit()).collect();
                let matches_text = note.contains(&needle)
                    || category.contains(&needle)
                    || wallet.contains(&needle)
                    || to_wallet.contains(&needle);
                let matches_amount =
                    !search_digits.is_empty() && amount_digits.contains(&search_digits);
                if !matches_text && !matches_amount {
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
