use crate::domain::*;
use crate::storage::{LoadOutcome, Storage};
use crate::widget;
use chrono::Local;
use std::path::PathBuf;
use std::sync::{Arc, Mutex, OnceLock};

/// State inti proses tunggal yang dipakai bersama oleh command Tauri dan
/// jembatan JNI widget Android. Mutex ini mencegah race dan data stale.
pub struct CoreState {
    pub storage: Storage,
    pub data: SakkuData,
    pub recovery_warning: Option<String>,
}

pub type SharedCore = Arc<Mutex<CoreState>>;

static CORE: OnceLock<Mutex<Option<(PathBuf, SharedCore)>>> = OnceLock::new();

pub fn shared(data_dir: PathBuf) -> SakkuResult<SharedCore> {
    let lock = CORE.get_or_init(|| Mutex::new(None));
    let mut slot = lock
        .lock()
        .map_err(|_| SakkuError::Storage("Kunci data tidak tersedia.".to_string()))?;
    if let Some((_existing_dir, core)) = slot.as_ref() {
        // Satu proses = satu state inti. Path dari Kotlin (context.dataDir) dan
        // Tauri (app_data_dir) bisa beda representasi tetapi menunjuk folder sama.
        return Ok(core.clone());
    }

    let storage = Storage::new(&data_dir);
    let LoadOutcome {
        data,
        warning,
        needs_save,
        ..
    } = storage.load();
    let now = Local::now();
    if needs_save {
        storage.save(&data, now)?;
    } else {
        // Segarkan snapshot widget saat aplikasi dibuka (termasuk setelah update
        // aplikasi atau pergantian hari) tanpa menunggu perubahan data.
        widget::write_widget_snapshot(&data, &storage.widget_file, now)?;
    }
    let core = Arc::new(Mutex::new(CoreState {
        storage,
        data,
        recovery_warning: warning,
    }));
    *slot = Some((data_dir, core.clone()));
    Ok(core)
}
