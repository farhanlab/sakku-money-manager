pub mod commands;
pub mod core_state;
pub mod domain;
pub mod backup;
#[cfg(target_os = "android")]
pub mod jni_bridge;
pub mod ledger;
pub mod storage;
pub mod widget;

use commands::AppState;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            let state = AppState::new(dir)?;
            app.manage(state);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_bootstrap,
            commands::get_summary,
            commands::get_wallets,
            commands::get_categories,
            commands::get_transactions,
            commands::check_overdraft,
            commands::create_transaction,
            commands::update_transaction,
            commands::delete_transaction,
            commands::restore_transaction,
            commands::query_history,
            commands::get_recap,
            commands::create_category,
            commands::update_category,
            commands::get_category_deletion_info,
            commands::delete_category,
            commands::update_settings,
            commands::create_wallet,
            commands::update_wallet,
            commands::get_wallet_deletion_info,
            commands::delete_wallet,
            commands::preview_adjustment,
            commands::adjust_wallet_balance,
            commands::get_widget_snapshot,
            commands::export_backup,
            commands::mark_backup_saved,
            commands::preview_backup,
            commands::restore_backup,
            commands::export_transactions_csv,
            commands::delete_all_data,
            commands::get_recovery_warning,
            commands::get_storage_info,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Sakku");
}

#[cfg(test)]
mod tests;
