use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum RecapMode {
    Expense,
    Income,
    Both,
}

impl RecapMode {
    pub fn parse(value: &str) -> Option<Self> {
        match value.trim().to_lowercase().as_str() {
            "expense" => Some(Self::Expense),
            "income" => Some(Self::Income),
            "both" => Some(Self::Both),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum RecapPeriod {
    Day,
    Week,
    Month,
    Custom,
}

impl RecapPeriod {
    pub fn parse(value: &str) -> Option<Self> {
        match value.trim().to_lowercase().as_str() {
            "day" => Some(Self::Day),
            "week" => Some(Self::Week),
            "month" => Some(Self::Month),
            "custom" => Some(Self::Custom),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum RecapGranularity {
    FourHour,
    Day,
    Week,
    Month,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct RecapSummary {
    pub total_expense: i64,
    pub total_income: i64,
    pub net: i64,
    pub tx_count: u64,
    pub avg_per_day: i64,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct RecapLinePoint {
    pub key: String,
    pub label: String,
    pub expense: i64,
    pub income: i64,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
pub struct RecapPieSlice {
    pub category_id: String,
    pub name: String,
    pub color_hex: String,
    pub amount: i64,
    pub percent: f64,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
pub struct RecapResult {
    pub granularity: RecapGranularity,
    pub summary: RecapSummary,
    pub line_series: Vec<RecapLinePoint>,
    pub pie_expense: Vec<RecapPieSlice>,
    pub pie_income: Vec<RecapPieSlice>,
}
