use crate::domain::*;
use crate::ledger::parse_timestamp;
use std::collections::{HashMap, HashSet};

fn invalid_content() -> SakkuError {
    SakkuError::api("BACKUP_CONTENT_INVALID", "Isi cadangan tidak valid.")
}

fn read_str(value: &serde_json::Value, key: &str, allow_empty: bool) -> SakkuResult<String> {
    let text = value
        .get(key)
        .and_then(|v| v.as_str())
        .ok_or_else(invalid_content)?;
    if !allow_empty && text.trim().is_empty() {
        return Err(invalid_content());
    }
    Ok(text.to_string())
}

fn read_optional_str(value: &serde_json::Value, key: &str) -> SakkuResult<Option<String>> {
    match value.get(key) {
        None | Some(serde_json::Value::Null) => Ok(None),
        Some(serde_json::Value::String(text)) => Ok(Some(text.clone())),
        _ => Err(invalid_content()),
    }
}

fn read_i64(value: &serde_json::Value, key: &str) -> SakkuResult<i64> {
    value.get(key).and_then(|v| v.as_i64()).ok_or_else(invalid_content)
}

fn read_date(value: &serde_json::Value, key: &str) -> SakkuResult<String> {
    let text = read_str(value, key, false)?;
    parse_timestamp(&text).map_err(|_| invalid_content())?;
    Ok(text)
}

fn read_optional_date(value: &serde_json::Value, key: &str) -> SakkuResult<Option<String>> {
    let Some(text) = read_optional_str(value, key)? else {
        return Ok(None);
    };
    parse_timestamp(&text).map_err(|_| invalid_content())?;
    Ok(Some(text))
}

/// Validasi ketat file cadangan JSON sebelum dipulihkan atau ditampilkan.
pub fn parse_backup_state(json_text: &str) -> SakkuResult<SakkuData> {
    let raw: serde_json::Value = serde_json::from_str(json_text)
        .map_err(|_| SakkuError::api("BACKUP_INVALID_JSON", "File bukan JSON yang valid."))?;
    let Some(obj) = raw.as_object() else {
        return Err(SakkuError::api("BACKUP_NOT_SAKKU", "File cadangan bukan dari Sakku."));
    };
    let Some(version) = obj.get("schema_version").and_then(|v| v.as_u64()) else {
        return Err(SakkuError::api("BACKUP_NOT_SAKKU", "File cadangan bukan dari Sakku."));
    };
    if !(obj.get("wallets").map(|v| v.is_array()).unwrap_or(false)
        && obj.get("categories").map(|v| v.is_array()).unwrap_or(false)
        && obj.get("transactions").map(|v| v.is_array()).unwrap_or(false)
        && obj.get("settings").map(|v| v.is_object()).unwrap_or(false))
    {
        return Err(SakkuError::api("BACKUP_NOT_SAKKU", "File cadangan bukan dari Sakku."));
    }
    if version != SCHEMA_VERSION as u64 {
        return Err(SakkuError::api(
            "BACKUP_VERSION_UNSUPPORTED",
            "Versi cadangan tidak didukung.",
        ));
    }

    let mut wallet_ids: HashSet<String> = HashSet::new();
    let mut wallets: Vec<Wallet> = Vec::new();
    for item in obj["wallets"].as_array().unwrap() {
        if !item.is_object() {
            return Err(invalid_content());
        }
        let id = read_str(item, "id", false)?;
        if !wallet_ids.insert(id.clone()) {
            return Err(invalid_content());
        }
        let name = read_str(item, "name", false)?.trim().to_string();
        if name.is_empty() || name.chars().count() > MAX_NAME_LENGTH {
            return Err(invalid_content());
        }
        let initial_balance = read_i64(item, "initial_balance")?;
        if !(0..=MAX_TRANSACTION_AMOUNT).contains(&initial_balance) {
            return Err(invalid_content());
        }
        let icon = read_str(item, "icon", false)?;
        let color = read_str(item, "color", false)?;
        let sort_order = read_i64(item, "sort_order")?;
        if sort_order < 0 || sort_order > u32::MAX as i64 {
            return Err(invalid_content());
        }
        let archived_at = read_optional_date(item, "archived_at")?;
        let created_at = read_date(item, "created_at")?;
        wallets.push(Wallet {
            id,
            name,
            initial_balance,
            icon,
            color,
            sort_order: sort_order as u32,
            archived_at,
            created_at,
        });
    }

    let mut category_ids: HashMap<String, CategoryKind> = HashMap::new();
    let mut categories: Vec<Category> = Vec::new();
    for item in obj["categories"].as_array().unwrap() {
        if !item.is_object() {
            return Err(invalid_content());
        }
        let id = read_str(item, "id", false)?;
        if category_ids.contains_key(&id) {
            return Err(invalid_content());
        }
        let name = read_str(item, "name", false)?.trim().to_string();
        if name.is_empty() || name.chars().count() > MAX_NAME_LENGTH {
            return Err(invalid_content());
        }
        let kind: CategoryKind = match item.get("kind").and_then(|v| v.as_str()) {
            Some("Income") => CategoryKind::Income,
            Some("Expense") => CategoryKind::Expense,
            _ => return Err(invalid_content()),
        };
        let icon = read_str(item, "icon", false)?;
        let color = read_str(item, "color", false)?;
        let archived_at = read_optional_date(item, "archived_at")?;
        category_ids.insert(id.clone(), kind);
        categories.push(Category {
            id,
            name,
            kind,
            icon,
            color,
            archived_at,
        });
    }

    let mut tx_ids: HashSet<String> = HashSet::new();
    let mut transactions: Vec<Transaction> = Vec::new();
    for item in obj["transactions"].as_array().unwrap() {
        if !item.is_object() {
            return Err(invalid_content());
        }
        let id = read_str(item, "id", false)?;
        if !tx_ids.insert(id.clone()) {
            return Err(invalid_content());
        }
        let kind: TransactionKind = match item.get("kind").and_then(|v| v.as_str()) {
            Some("Income") => TransactionKind::Income,
            Some("Expense") => TransactionKind::Expense,
            Some("Transfer") => TransactionKind::Transfer,
            Some("Adjustment") => TransactionKind::Adjustment,
            _ => return Err(invalid_content()),
        };
        let amount = read_i64(item, "amount")?;
        if amount.unsigned_abs() > MAX_TRANSACTION_AMOUNT as u64 {
            return Err(invalid_content());
        }
        if kind == TransactionKind::Adjustment {
            if amount == 0 {
                return Err(invalid_content());
            }
        } else if amount <= 0 {
            return Err(invalid_content());
        }
        let wallet_id = read_str(item, "wallet_id", false)?;
        if !wallet_ids.contains(&wallet_id) {
            return Err(invalid_content());
        }
        let to_wallet_raw = read_optional_str(item, "to_wallet_id")?;
        let mut to_wallet_id = None;
        if kind == TransactionKind::Transfer {
            let Some(target) = to_wallet_raw else {
                return Err(invalid_content());
            };
            if target == wallet_id || !wallet_ids.contains(&target) {
                return Err(invalid_content());
            }
            to_wallet_id = Some(target);
        }
        let fee = match item.get("fee") {
            None | Some(serde_json::Value::Null) => 0,
            Some(_) => read_i64(item, "fee")?,
        };
        if fee < 0 || fee > MAX_TRANSACTION_AMOUNT {
            return Err(invalid_content());
        }
        if kind != TransactionKind::Transfer && fee != 0 {
            return Err(invalid_content());
        }
        let category_raw = read_optional_str(item, "category_id")?;
        let mut category_id = None;
        if matches!(kind, TransactionKind::Income | TransactionKind::Expense) {
            let Some(cat) = category_raw else {
                return Err(invalid_content());
            };
            let Some(cat_kind) = category_ids.get(&cat) else {
                return Err(invalid_content());
            };
            let expected = if kind == TransactionKind::Income {
                CategoryKind::Income
            } else {
                CategoryKind::Expense
            };
            if *cat_kind != expected {
                return Err(invalid_content());
            }
            category_id = Some(cat);
        }
        let note = match item.get("note") {
            None | Some(serde_json::Value::Null) => None,
            Some(serde_json::Value::String(text)) => {
                if text.chars().count() > MAX_NOTE_LENGTH {
                    return Err(invalid_content());
                }
                Some(text.clone())
            }
            _ => return Err(invalid_content()),
        };
        let occurred_at = read_date(item, "occurred_at")?;
        let created_at = read_date(item, "created_at")?;
        let updated_at = match item.get("updated_at") {
            None | Some(serde_json::Value::Null) => created_at.clone(),
            Some(_) => read_date(item, "updated_at")?,
        };
        transactions.push(Transaction {
            id,
            kind,
            amount,
            wallet_id,
            to_wallet_id,
            fee,
            category_id,
            note,
            occurred_at,
            created_at,
            updated_at,
        });
    }

    let s = &obj["settings"];
    let nickname = read_str(s, "nickname", true)?.trim().to_string();
    if nickname.chars().count() > MAX_NICKNAME_LENGTH {
        return Err(invalid_content());
    }
    let theme = match s.get("theme").and_then(|v| v.as_str()) {
        Some("Light") => ThemeMode::Light,
        Some("Dark") => ThemeMode::Dark,
        Some("System") => ThemeMode::System,
        _ => return Err(invalid_content()),
    };
    let privacy_mode = match s.get("privacy_mode").and_then(|v| v.as_str()) {
        Some("Visible") => PrivacyMode::Visible,
        Some("Hidden") => PrivacyMode::Hidden,
        _ => return Err(invalid_content()),
    };
    let month_start = read_i64(s, "month_start_day")?;
    if !(1..=28).contains(&month_start) {
        return Err(invalid_content());
    }
    let week_start = match s.get("week_start") {
        None | Some(serde_json::Value::Null) => WeekStart::Monday,
        Some(serde_json::Value::String(value)) if value == "monday" => WeekStart::Monday,
        Some(serde_json::Value::String(value)) if value == "sunday" => WeekStart::Sunday,
        _ => return Err(invalid_content()),
    };
    let last_raw = read_optional_str(s, "last_wallet_id")?;
    let last_wallet_id = last_raw.and_then(|id| {
        wallets
            .iter()
            .find(|w| w.id == id && w.archived_at.is_none())
            .map(|w| w.id.clone())
    });
    let last_backup_at = read_optional_date(s, "last_backup_at")?;
    let onboarded = s
        .get("onboarded")
        .and_then(|v| v.as_bool())
        .ok_or_else(invalid_content)?;

    Ok(SakkuData {
        schema_version: SCHEMA_VERSION,
        wallets,
        categories,
        transactions,
        settings: Settings {
            nickname,
            theme,
            privacy_mode,
            month_start_day: month_start as u8,
            week_start,
            last_wallet_id,
            last_backup_at,
            onboarded,
        },
    })
}
