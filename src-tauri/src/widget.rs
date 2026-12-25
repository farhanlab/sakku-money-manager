use crate::domain::*;
use crate::ledger::{compute_summary, local_date_key, to_utc_iso, wallets_with_balance};
use crate::storage::{atomic_write, Storage};
use chrono::{DateTime, Local};
use std::path::Path;

pub fn group_digits(amount: i64) -> String {
    let digits = amount.unsigned_abs().to_string();
    let mut out = String::new();
    for (index, ch) in digits.chars().enumerate() {
        if index > 0 && (digits.len() - index) % 3 == 0 {
            out.push('.');
        }
        out.push(ch);
    }
    out
}

pub fn format_rupiah(amount: i64) -> String {
    let body = format!("Rp {}", group_digits(amount));
    if amount < 0 {
        format!("- {body}")
    } else {
        body
    }
}

pub fn format_money(amount: i64, privacy: PrivacyMode, compact: bool) -> String {
    if privacy == PrivacyMode::Hidden {
        if compact {
            "Rp ••••••".to_string()
        } else {
            "Rp ••••••••".to_string()
        }
    } else {
        format_rupiah(amount)
    }
}

pub fn build_widget_snapshot(data: &SakkuData, now: DateTime<Local>) -> SakkuResult<WidgetSnapshot> {
    let summary = compute_summary(data, now)?;
    let privacy = data.settings.privacy_mode;
    let visible = privacy == PrivacyMode::Visible;
    let balances = wallets_with_balance(data)?;
    let last_wallet_id = data
        .settings
        .last_wallet_id
        .clone()
        .filter(|id| balances.iter().any(|item| &item.wallet.id == id));
    let wallets = balances
        .into_iter()
        .map(|item| WidgetWallet {
            id: item.wallet.id,
            name: item.wallet.name,
        })
        .collect();
    Ok(WidgetSnapshot {
        date_key: local_date_key(&now),
        privacy_mode: privacy,
        theme: data.settings.theme,
        nickname: data.settings.nickname.trim().to_string(),
        // Saat Tersembunyi, nominal asli tidak boleh ada sama sekali di snapshot.
        balance: visible.then_some(summary.total_balance),
        balance_text: format_money(summary.total_balance, privacy, false),
        today_expense: visible.then_some(summary.today_expense),
        today_expense_text: format_money(summary.today_expense, privacy, true),
        wallets,
        last_wallet_id,
        contains_sensitive_amounts: visible,
        updated_at: to_utc_iso(now),
    })
}

/// Data tampilan widget sesuai status privasi widget sendiri (SharedPreferences
/// di Android). Saat `hidden` benar, nominal asli tidak pernah diserialisasi ke
/// payload JNI, contentDescription, snapshot, maupun log.
/// Label tema untuk payload JSON widget (Light/Dark/System).
fn theme_label(theme: ThemeMode) -> &'static str {
    match theme {
        ThemeMode::Light => "Light",
        ThemeMode::Dark => "Dark",
        ThemeMode::System => "System",
    }
}

pub fn widget_display_json(data: &SakkuData, hidden: bool) -> SakkuResult<String> {
    let summary = compute_summary(data, Local::now())?;
    let balance = summary.total_balance;
    let value = serde_json::json!({
        "theme": theme_label(data.settings.theme),
        "hidden": hidden,
        "balance_text": if hidden { "Rp ••••••••".to_string() } else { format_rupiah(balance) },
        "negative": !hidden && balance < 0,
    });
    serde_json::to_string(&value).map_err(|e| SakkuError::Storage(e.to_string()))
}

/// Data untuk dialog/popup native widget: dompet aktif + kategori aktif.
pub fn widget_options_json(data: &SakkuData) -> SakkuResult<String> {
    let wallets = wallets_with_balance(data)?;
    let last_wallet_id = data
        .settings
        .last_wallet_id
        .clone()
        .filter(|id| wallets.iter().any(|item| &item.wallet.id == id));
    let categories = crate::ledger::active_categories(data);
    let value = serde_json::json!({
        "wallets": wallets
            .iter()
            .map(|item| serde_json::json!({
                "id": item.wallet.id,
                "name": item.wallet.name,
                "balance": item.balance,
            }))
            .collect::<Vec<_>>(),
        "categories": categories
            .iter()
            .map(|category| serde_json::json!({
                "id": category.id,
                "name": category.name,
                "kind": match category.kind {
                    CategoryKind::Expense => "Expense",
                    CategoryKind::Income => "Income",
                },
            }))
            .collect::<Vec<_>>(),
        "last_wallet_id": last_wallet_id,
        "theme": theme_label(data.settings.theme),
    });
    serde_json::to_string(&value).map_err(|e| SakkuError::Storage(e.to_string()))
}

fn resolve_active_wallet<'a>(data: &'a SakkuData, preferred: &str) -> SakkuResult<&'a Wallet> {
    let wallets = crate::ledger::active_wallets(data);
    if wallets.is_empty() {
        return Err(SakkuError::api("WALLET_REQUIRED", "Belum ada dompet aktif."));
    }
    let preferred = preferred.trim();
    if !preferred.is_empty() {
        if let Some(wallet) = wallets.iter().copied().find(|w| w.id == preferred) {
            return Ok(wallet);
        }
    }
    if let Some(last) = data.settings.last_wallet_id.as_deref() {
        if let Some(wallet) = wallets.iter().copied().find(|w| w.id == last) {
            return Ok(wallet);
        }
    }
    Ok(wallets[0])
}

fn parse_widget_kind(kind: &str) -> SakkuResult<TransactionKind> {
    match kind {
        "Expense" | "expense" | "pengeluaran" => Ok(TransactionKind::Expense),
        "Income" | "income" | "pemasukan" => Ok(TransactionKind::Income),
        _ => Err(SakkuError::api("INVALID_KIND", "Jenis transaksi tidak dikenal.")),
    }
}

/// Simpan transaksi dari dialog native widget (Expense/Income).
#[allow(clippy::too_many_arguments)]
pub fn widget_save_transaction(
    data: &mut SakkuData,
    storage: &Storage,
    kind: &str,
    amount: i64,
    wallet_id: &str,
    category_id: &str,
    note: &str,
    now: DateTime<Local>,
) -> SakkuResult<String> {
    let kind = parse_widget_kind(kind)?;
    if amount <= 0 {
        return Err(SakkuError::api("INVALID_AMOUNT", "Nominal wajib lebih dari 0."));
    }
    let wallet = resolve_active_wallet(data, wallet_id)?.clone();
    let expected_category_kind = match kind {
        TransactionKind::Expense => CategoryKind::Expense,
        TransactionKind::Income => CategoryKind::Income,
        _ => return Err(SakkuError::api("INVALID_KIND", "Jenis transaksi tidak dikenal.")),
    };
    let category = crate::ledger::active_categories(data)
        .into_iter()
        .find(|category| category.id == category_id && category.kind == expected_category_kind)
        .ok_or_else(|| SakkuError::api("CATEGORY_REQUIRED", "Pilih kategori yang sesuai."))?;
    let note = note.trim();
    let input = TransactionInput {
        kind,
        amount,
        wallet_id: wallet.id.clone(),
        to_wallet_id: None,
        fee: None,
        category_id: Some(category.id),
        note: if note.is_empty() { None } else { Some(note.to_string()) },
        occurred_at: None,
    };
    crate::ledger::create_transaction(data, &input, now)?;
    storage.save(data, now)?;
    let sign = if kind == TransactionKind::Expense { "-" } else { "+" };
    Ok(format!("{sign} {} · {}", format_rupiah(amount), wallet.name))
}

pub fn write_widget_snapshot(
    data: &SakkuData,
    path: &Path,
    now: DateTime<Local>,
) -> SakkuResult<WidgetSnapshot> {
    let snapshot = build_widget_snapshot(data, now)?;
    let content = serde_json::to_string_pretty(&snapshot)
        .map_err(|e| SakkuError::Storage(e.to_string()))?;
    atomic_write(path, content.as_bytes())?;
    Ok(snapshot)
}

fn read_snapshot(path: &Path) -> Option<WidgetSnapshot> {
    let text = std::fs::read_to_string(path).ok()?;
    serde_json::from_str::<WidgetSnapshot>(&text).ok()
}

/// Snapshot widget selalu sesuai data, mode privasi, dan tanggal hari ini.
pub fn get_widget_snapshot(
    data: &SakkuData,
    path: &Path,
    now: DateTime<Local>,
) -> SakkuResult<WidgetSnapshot> {
    let today = local_date_key(&now);
    if let Some(stored) = read_snapshot(path) {
        let privacy_safe = stored.privacy_mode == PrivacyMode::Visible
            || (stored.balance.is_none() && stored.today_expense.is_none());
        if stored.date_key == today
            && stored.privacy_mode == data.settings.privacy_mode
            && privacy_safe
        {
            return Ok(stored);
        }
    }
    write_widget_snapshot(data, path, now)
}
