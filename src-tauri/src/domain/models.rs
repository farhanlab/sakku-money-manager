use serde::{Deserialize, Serialize};

use super::settings::Settings;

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

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct StorageInfo {
    pub data_bytes: u64,
    pub backup_bytes: u64,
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
