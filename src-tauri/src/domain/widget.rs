use serde::{Deserialize, Serialize};

use super::settings::{PrivacyMode, ThemeMode};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct WidgetWallet {
    pub id: String,
    pub name: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct WidgetSnapshot {
    pub date_key: String,
    pub privacy_mode: PrivacyMode,
    pub theme: ThemeMode,
    pub nickname: String,
    /// Nominal mentah hanya ditulis saat mode aplikasi Terbuka; null saat Tersembunyi.
    pub balance: Option<i64>,
    pub balance_text: String,
    pub today_expense: Option<i64>,
    pub today_expense_text: String,
    pub wallets: Vec<WidgetWallet>,
    pub last_wallet_id: Option<String>,
    pub contains_sensitive_amounts: bool,
    pub updated_at: String,
}
