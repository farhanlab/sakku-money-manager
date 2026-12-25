use serde::{Deserialize, Serialize};

use super::models::{TransactionKind, TransactionView};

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
