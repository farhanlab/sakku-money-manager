use serde::{Deserialize, Serialize, Serializer};
use thiserror::Error;

pub const SCHEMA_VERSION: u32 = 1;
pub const MAX_TRANSACTION_AMOUNT: i64 = 999_999_999_999;
pub const MAX_NOTE_LENGTH: usize = 200;
pub const MAX_NAME_LENGTH: usize = 30;
pub const MAX_NICKNAME_LENGTH: usize = 40;
pub const VALID_COLORS: [&str; 5] = ["primary", "income", "expense", "transfer", "secondary"];

#[derive(Debug, Error)]
pub enum SakkuError {
    #[error("{message}")]
    Api { code: &'static str, message: String },
    #[error("Gagal mengakses penyimpanan: {0}")]
    Storage(String),
}

impl SakkuError {
    pub fn api(code: &'static str, message: impl Into<String>) -> Self {
        Self::Api {
            code,
            message: message.into(),
        }
    }

    pub fn code(&self) -> &'static str {
        match self {
            Self::Api { code, .. } => code,
            Self::Storage(_) => "STORAGE_ERROR",
        }
    }
}

impl Serialize for SakkuError {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        use serde::ser::SerializeStruct;
        let mut state = serializer.serialize_struct("SakkuError", 2)?;
        state.serialize_field("code", self.code())?;
        state.serialize_field("message", &self.to_string())?;
        state.end()
    }
}

pub type SakkuResult<T> = Result<T, SakkuError>;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum PrivacyMode {
    Visible,
    Hidden,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum ThemeMode {
    Light,
    Dark,
    System,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum CategoryKind {
    Income,
    Expense,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum TransactionKind {
    Income,
    Expense,
    Transfer,
    Adjustment,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Wallet {
    pub id: String,
    pub name: String,
    pub initial_balance: i64,
    pub icon: String,
    pub color: String,
    pub sort_order: u32,
    #[serde(default)]
    pub archived_at: Option<String>,
    pub created_at: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Category {
    pub id: String,
    pub name: String,
    pub kind: CategoryKind,
    pub icon: String,
    pub color: String,
    #[serde(default)]
    pub archived_at: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Transaction {
    pub id: String,
    pub kind: TransactionKind,
    pub amount: i64,
    pub wallet_id: String,
    #[serde(default)]
    pub to_wallet_id: Option<String>,
    #[serde(default)]
    pub fee: i64,
    #[serde(default)]
    pub category_id: Option<String>,
    #[serde(default)]
    pub note: Option<String>,
    pub occurred_at: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct Settings {
    pub nickname: String,
    pub theme: ThemeMode,
    pub privacy_mode: PrivacyMode,
    pub month_start_day: u8,
    #[serde(default)]
    pub last_wallet_id: Option<String>,
    #[serde(default)]
    pub last_backup_at: Option<String>,
    pub onboarded: bool,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            nickname: String::new(),
            theme: ThemeMode::Light,
            privacy_mode: PrivacyMode::Hidden,
            month_start_day: 1,
            last_wallet_id: None,
            last_backup_at: None,
            onboarded: false,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct SakkuData {
    pub schema_version: u32,
    #[serde(default)]
    pub wallets: Vec<Wallet>,
    #[serde(default)]
    pub categories: Vec<Category>,
    #[serde(default)]
    pub transactions: Vec<Transaction>,
    #[serde(default)]
    pub settings: Settings,
}

#[derive(Debug, Clone, Serialize)]
pub struct WalletWithBalance {
    #[serde(flatten)]
    pub wallet: Wallet,
    pub balance: i64,
}

#[derive(Debug, Clone, Serialize)]
pub struct TransactionView {
    #[serde(flatten)]
    pub transaction: Transaction,
    pub wallet_name: String,
    pub to_wallet_name: Option<String>,
    pub category_name: Option<String>,
    pub category_icon: Option<String>,
    pub category_color: Option<String>,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct Summary {
    pub total_balance: i64,
    pub active_wallet_count: usize,
    pub wallet_names: Vec<String>,
    pub month_income: i64,
    pub month_expense: i64,
    pub today_expense: i64,
    pub period_start: String,
    pub period_end: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct BootstrapData {
    pub settings: Settings,
    pub wallets: Vec<WalletWithBalance>,
    pub categories: Vec<Category>,
    pub summary: Summary,
    pub recent_transactions: Vec<TransactionView>,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct OverdraftCheck {
    pub will_go_negative: bool,
    pub wallet_name: Option<String>,
    pub projected_balance: Option<i64>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct TransactionInput {
    pub kind: TransactionKind,
    pub amount: i64,
    pub wallet_id: String,
    #[serde(default)]
    pub to_wallet_id: Option<String>,
    #[serde(default)]
    pub fee: Option<i64>,
    #[serde(default)]
    pub category_id: Option<String>,
    #[serde(default)]
    pub note: Option<String>,
    #[serde(default)]
    pub occurred_at: Option<String>,
}

pub type TransactionUpdateInput = TransactionInput;

#[derive(Debug, Clone, Deserialize)]
pub struct WalletInput {
    pub name: String,
    pub initial_balance: i64,
    #[serde(default)]
    pub icon: String,
    pub color: String,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct WalletDeletionInfo {
    pub wallet_id: String,
    pub wallet_name: String,
    pub balance: i64,
    pub has_transactions: bool,
    pub transaction_count: usize,
    pub has_balance: bool,
    pub will_archive: bool,
    pub other_wallets: Vec<WalletName>,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct WalletName {
    pub id: String,
    pub name: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct DeleteWalletInput {
    pub wallet_id: String,
    #[serde(default)]
    pub transfer_to_wallet_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct DeleteWalletResult {
    pub archived: bool,
    pub transferred_amount: i64,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct AdjustmentPreview {
    pub wallet_id: String,
    pub wallet_name: String,
    pub current_balance: i64,
    pub actual_balance: i64,
    pub difference: i64,
    pub will_change: bool,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
pub struct AdjustmentResult {
    pub transaction: Option<Transaction>,
    pub difference: i64,
}

#[derive(Debug, Clone, Default, Deserialize)]
pub struct HistoryFilter {
    #[serde(default)]
    pub kind: Option<TransactionKind>,
    #[serde(default)]
    pub wallet_id: Option<String>,
    #[serde(default)]
    pub category_id: Option<String>,
    #[serde(default)]
    pub date_from: Option<String>,
    #[serde(default)]
    pub date_to: Option<String>,
    #[serde(default)]
    pub search: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct HistoryDayGroup {
    pub date: String,
    pub total_income: i64,
    pub total_expense: i64,
    pub transactions: Vec<TransactionView>,
}

#[derive(Debug, Clone, Serialize)]
pub struct HistoryResult {
    pub groups: Vec<HistoryDayGroup>,
    pub total_count: usize,
}

#[derive(Debug, Clone, Deserialize)]
pub struct CategoryInput {
    pub name: String,
    pub kind: CategoryKind,
    #[serde(default)]
    pub icon: String,
    pub color: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct CategoryUpdateInput {
    pub name: String,
    #[serde(default)]
    pub icon: String,
    pub color: String,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct CategoryDeletionInfo {
    pub category_id: String,
    pub category_name: String,
    pub transaction_count: usize,
    pub will_archive: bool,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct DeleteCategoryResult {
    pub archived: bool,
}

#[derive(Debug, Clone, Default, Deserialize)]
pub struct SettingsPatch {
    #[serde(default)]
    pub nickname: Option<String>,
    #[serde(default)]
    pub theme: Option<ThemeMode>,
    #[serde(default)]
    pub privacy_mode: Option<PrivacyMode>,
    #[serde(default)]
    pub month_start_day: Option<u8>,
    #[serde(default)]
    pub last_wallet_id: Option<String>,
    #[serde(default)]
    pub onboarded: Option<bool>,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct BackupPreview {
    pub schema_version: u32,
    pub nickname: String,
    pub wallet_count: usize,
    pub active_wallet_count: usize,
    pub category_count: usize,
    pub transaction_count: usize,
}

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

pub fn checked_add(a: i64, b: i64) -> SakkuResult<i64> {
    a.checked_add(b)
        .ok_or_else(|| SakkuError::api("OVERFLOW", "Nominal di luar batas aman."))
}

