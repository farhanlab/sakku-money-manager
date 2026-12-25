//! Cadangan JSON, validasi backup, dan ekspor CSV.

mod csv;
mod parse;

pub use csv::export_transactions_csv;
pub use parse::parse_backup_state;

use crate::domain::*;

pub fn backup_preview(state: &SakkuData) -> BackupPreview {
    BackupPreview {
        schema_version: state.schema_version,
        nickname: state.settings.nickname.clone(),
        wallet_count: state.wallets.len(),
        active_wallet_count: state
            .wallets
            .iter()
            .filter(|w| w.archived_at.is_none())
            .count(),
        category_count: state.categories.len(),
        transaction_count: state.transactions.len(),
    }
}

pub fn export_backup(data: &SakkuData) -> SakkuResult<String> {
    serde_json::to_string_pretty(data).map_err(|e| SakkuError::Storage(e.to_string()))
}
