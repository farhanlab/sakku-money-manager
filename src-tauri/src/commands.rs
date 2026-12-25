use crate::core_state::{self, CoreState};
use crate::domain::*;
use crate::backup;
use crate::ledger;
use crate::storage::{create_fresh_data, Storage};
use crate::widget;
use chrono::{DateTime, Local};
use std::ops::{Deref, DerefMut};
use std::path::PathBuf;
use std::sync::{Arc, Mutex, MutexGuard};
use tauri::State;

pub struct AppState {
    pub storage: Storage,
    pub core: Arc<Mutex<CoreState>>,
    pub recovery_warning: Option<String>,
}

pub struct DataGuard<'a> {
    inner: MutexGuard<'a, CoreState>,
}

impl Deref for DataGuard<'_> {
    type Target = SakkuData;

    fn deref(&self) -> &SakkuData {
        &self.inner.data
    }
}

impl DerefMut for DataGuard<'_> {
    fn deref_mut(&mut self) -> &mut SakkuData {
        &mut self.inner.data
    }
}

impl AppState {
    pub fn new(data_dir: PathBuf) -> SakkuResult<Self> {
        let core = core_state::shared(data_dir)?;
        let (storage, warning) = {
            let guard = core
                .lock()
                .map_err(|_| SakkuError::Storage("Kunci data tidak tersedia.".to_string()))?;
            (guard.storage.clone(), guard.recovery_warning.clone())
        };
        Ok(Self {
            storage,
            core,
            recovery_warning: warning,
        })
    }

    fn lock(&self) -> SakkuResult<DataGuard<'_>> {
        let inner = self
            .core
            .lock()
            .map_err(|_| SakkuError::Storage("Kunci data tidak tersedia.".to_string()))?;
        Ok(DataGuard { inner })
    }

    fn persist(&self, data: &SakkuData, now: DateTime<Local>) -> SakkuResult<()> {
        self.storage.save(data, now)
    }
}

#[tauri::command(rename_all = "snake_case")]
pub fn get_bootstrap(state: State<'_, AppState>) -> SakkuResult<BootstrapData> {
    let data = state.lock()?;
    ledger::bootstrap(&data, Local::now())
}

#[tauri::command(rename_all = "snake_case")]
pub fn get_summary(state: State<'_, AppState>) -> SakkuResult<Summary> {
    let data = state.lock()?;
    ledger::compute_summary(&data, Local::now())
}

#[tauri::command(rename_all = "snake_case")]
pub fn get_wallets(state: State<'_, AppState>) -> SakkuResult<Vec<WalletWithBalance>> {
    let data = state.lock()?;
    ledger::wallets_with_balance(&data)
}

#[tauri::command(rename_all = "snake_case")]
pub fn get_categories(state: State<'_, AppState>) -> SakkuResult<Vec<Category>> {
    let data = state.lock()?;
    Ok(ledger::active_categories(&data))
}

#[tauri::command(rename_all = "snake_case")]
pub fn get_transactions(state: State<'_, AppState>) -> SakkuResult<Vec<TransactionView>> {
    let data = state.lock()?;
    Ok(ledger::sorted_transaction_views(&data, false))
}

#[tauri::command(rename_all = "snake_case")]
pub fn check_overdraft(state: State<'_, AppState>, input: TransactionInput) -> SakkuResult<OverdraftCheck> {
    let data = state.lock()?;
    ledger::check_overdraft(&data, &input)
}

#[tauri::command(rename_all = "snake_case")]
pub fn create_transaction(state: State<'_, AppState>, input: TransactionInput) -> SakkuResult<Transaction> {
    let mut data = state.lock()?;
    let now = Local::now();
    let created = ledger::create_transaction(&mut data, &input, now)?;
    state.persist(&data, now)?;
    Ok(created)
}

#[tauri::command(rename_all = "snake_case")]
pub fn update_transaction(
    state: State<'_, AppState>,
    id: String,
    input: TransactionInput,
) -> SakkuResult<Transaction> {
    let mut data = state.lock()?;
    let now = Local::now();
    let updated = ledger::update_transaction(&mut data, &id, &input, now)?;
    state.persist(&data, now)?;
    Ok(updated)
}

#[tauri::command(rename_all = "snake_case")]
pub fn delete_transaction(state: State<'_, AppState>, id: String) -> SakkuResult<Transaction> {
    let mut data = state.lock()?;
    let now = Local::now();
    let removed = ledger::delete_transaction(&mut data, &id)?;
    state.persist(&data, now)?;
    Ok(removed)
}

#[tauri::command(rename_all = "snake_case")]
pub fn restore_transaction(state: State<'_, AppState>, transaction: Transaction) -> SakkuResult<()> {
    let mut data = state.lock()?;
    let now = Local::now();
    ledger::restore_transaction(&mut data, transaction);
    state.persist(&data, now)
}

#[tauri::command(rename_all = "snake_case")]
pub fn query_history(state: State<'_, AppState>, filter: HistoryFilter) -> SakkuResult<HistoryResult> {
    let data = state.lock()?;
    ledger::query_history(&data, &filter)
}

#[tauri::command(rename_all = "snake_case")]
pub fn get_recap(
    state: State<'_, AppState>,
    mode: String,
    period: String,
    start_ts: i64,
    end_ts: i64,
) -> SakkuResult<RecapResult> {
    let mode = RecapMode::parse(&mode)
        .ok_or_else(|| SakkuError::api("INVALID_MODE", "Mode rekap tidak dikenal."))?;
    let period = RecapPeriod::parse(&period)
        .ok_or_else(|| SakkuError::api("INVALID_PERIOD", "Periode rekap tidak dikenal."))?;
    let data = state.lock()?;
    ledger::build_recap(&data, mode, period, start_ts, end_ts)
}

#[tauri::command(rename_all = "snake_case")]
pub fn create_category(state: State<'_, AppState>, input: CategoryInput) -> SakkuResult<Category> {
    let mut data = state.lock()?;
    let now = Local::now();
    let created = ledger::create_category(&mut data, &input)?;
    state.persist(&data, now)?;
    Ok(created)
}

#[tauri::command(rename_all = "snake_case")]
pub fn update_category(
    state: State<'_, AppState>,
    id: String,
    input: CategoryUpdateInput,
) -> SakkuResult<Category> {
    let mut data = state.lock()?;
    let now = Local::now();
    let updated = ledger::update_category(&mut data, &id, &input)?;
    state.persist(&data, now)?;
    Ok(updated)
}

#[tauri::command(rename_all = "snake_case")]
pub fn get_category_deletion_info(state: State<'_, AppState>, id: String) -> SakkuResult<CategoryDeletionInfo> {
    let data = state.lock()?;
    ledger::category_deletion_info(&data, &id)
}

#[tauri::command(rename_all = "snake_case")]
pub fn delete_category(state: State<'_, AppState>, id: String) -> SakkuResult<DeleteCategoryResult> {
    let mut data = state.lock()?;
    let now = Local::now();
    let result = ledger::delete_category(&mut data, &id, now)?;
    state.persist(&data, now)?;
    Ok(result)
}

#[tauri::command(rename_all = "snake_case")]
pub fn update_settings(state: State<'_, AppState>, patch: SettingsPatch) -> SakkuResult<Settings> {
    let mut data = state.lock()?;
    let now = Local::now();
    let settings = ledger::update_settings(&mut data, &patch)?;
    state.persist(&data, now)?;
    Ok(settings)
}

#[tauri::command(rename_all = "snake_case")]
pub fn create_wallet(state: State<'_, AppState>, input: WalletInput) -> SakkuResult<Wallet> {
    let mut data = state.lock()?;
    let now = Local::now();
    let created = ledger::create_wallet(&mut data, &input, now)?;
    state.persist(&data, now)?;
    Ok(created)
}

#[tauri::command(rename_all = "snake_case")]
pub fn update_wallet(state: State<'_, AppState>, id: String, input: WalletInput) -> SakkuResult<Wallet> {
    let mut data = state.lock()?;
    let now = Local::now();
    let updated = ledger::update_wallet(&mut data, &id, &input)?;
    state.persist(&data, now)?;
    Ok(updated)
}

#[tauri::command(rename_all = "snake_case")]
pub fn get_wallet_deletion_info(state: State<'_, AppState>, id: String) -> SakkuResult<WalletDeletionInfo> {
    let data = state.lock()?;
    ledger::wallet_deletion_info(&data, &id)
}

#[tauri::command(rename_all = "snake_case")]
pub fn delete_wallet(state: State<'_, AppState>, input: DeleteWalletInput) -> SakkuResult<DeleteWalletResult> {
    let mut data = state.lock()?;
    let now = Local::now();
    let result = ledger::delete_wallet(&mut data, &input, now)?;
    state.persist(&data, now)?;
    Ok(result)
}

#[tauri::command(rename_all = "snake_case")]
pub fn preview_adjustment(
    state: State<'_, AppState>,
    wallet_id: String,
    actual_balance: i64,
) -> SakkuResult<AdjustmentPreview> {
    let data = state.lock()?;
    ledger::preview_adjustment(&data, &wallet_id, actual_balance)
}

#[tauri::command(rename_all = "snake_case")]
pub fn adjust_wallet_balance(
    state: State<'_, AppState>,
    wallet_id: String,
    actual_balance: i64,
) -> SakkuResult<AdjustmentResult> {
    let mut data = state.lock()?;
    let now = Local::now();
    let result = ledger::adjust_wallet_balance(&mut data, &wallet_id, actual_balance, now)?;
    state.persist(&data, now)?;
    Ok(result)
}

#[tauri::command(rename_all = "snake_case")]
pub fn get_widget_snapshot(state: State<'_, AppState>) -> SakkuResult<WidgetSnapshot> {
    let data = state.lock()?;
    widget::get_widget_snapshot(&data, &state.storage.widget_file, Local::now())
}

#[tauri::command(rename_all = "snake_case")]
pub fn export_backup(state: State<'_, AppState>) -> SakkuResult<String> {
    let data = state.lock()?;
    backup::export_backup(&data)
}

#[tauri::command(rename_all = "snake_case")]
pub fn mark_backup_saved(state: State<'_, AppState>) -> SakkuResult<Settings> {
    let mut data = state.lock()?;
    let now = Local::now();
    data.settings.last_backup_at = Some(ledger::to_utc_iso(now));
    let settings = data.settings.clone();
    state.persist(&data, now)?;
    Ok(settings)
}

#[tauri::command(rename_all = "snake_case")]
pub fn preview_backup(json_text: String) -> SakkuResult<BackupPreview> {
    let parsed = backup::parse_backup_state(&json_text)?;
    Ok(backup::backup_preview(&parsed))
}

#[tauri::command(rename_all = "snake_case")]
pub fn restore_backup(state: State<'_, AppState>, json_text: String) -> SakkuResult<()> {
    let parsed = backup::parse_backup_state(&json_text)?;
    let now = Local::now();
    let mut data = state.lock()?;
    state.persist(&parsed, now)?;
    *data = parsed;
    Ok(())
}

#[tauri::command(rename_all = "snake_case")]
pub fn export_transactions_csv(state: State<'_, AppState>) -> SakkuResult<String> {
    let data = state.lock()?;
    Ok(backup::export_transactions_csv(&data))
}

#[tauri::command(rename_all = "snake_case")]
pub fn delete_all_data(state: State<'_, AppState>) -> SakkuResult<()> {
    let fresh = create_fresh_data();
    let now = Local::now();
    let mut data = state.lock()?;
    state.persist(&fresh, now)?;
    *data = fresh;
    Ok(())
}

#[tauri::command(rename_all = "snake_case")]
pub fn get_recovery_warning(state: State<'_, AppState>) -> Option<String> {
    state.recovery_warning.clone()
}

#[tauri::command(rename_all = "snake_case")]
pub fn get_storage_info(state: State<'_, AppState>) -> SakkuResult<StorageInfo> {
    let size_of = |path: &std::path::Path| -> u64 {
        std::fs::metadata(path).map(|meta| meta.len()).unwrap_or(0)
    };
    Ok(StorageInfo {
        data_bytes: size_of(&state.storage.data_file),
        backup_bytes: size_of(&state.storage.backup_file),
    })
}

