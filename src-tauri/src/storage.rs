use crate::domain::*;
use crate::widget;
use chrono::{DateTime, Local};
use std::fs::{self, File};
use std::io::Write;
use std::path::{Path, PathBuf};
use uuid::Uuid;

#[derive(Clone)]
pub struct Storage {
    pub data_file: PathBuf,
    pub backup_file: PathBuf,
    pub widget_file: PathBuf,
}

pub struct LoadOutcome {
    pub data: SakkuData,
    pub recovered_from_backup: bool,
    pub warning: Option<String>,
    pub needs_save: bool,
}

pub(crate) fn atomic_write(path: &Path, bytes: &[u8]) -> SakkuResult<()> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| SakkuError::Storage(e.to_string()))?;
    }
    let ext = path
        .extension()
        .and_then(|e| e.to_str())
        .map(|e| format!("{e}.tmp"))
        .unwrap_or_else(|| "tmp".to_string());
    let tmp = path.with_extension(ext);
    {
        let mut file = File::create(&tmp).map_err(|e| SakkuError::Storage(e.to_string()))?;
        file.write_all(bytes)
            .map_err(|e| SakkuError::Storage(e.to_string()))?;
        file.sync_all().map_err(|e| SakkuError::Storage(e.to_string()))?;
    }
    fs::rename(&tmp, path).map_err(|e| SakkuError::Storage(e.to_string()))?;
    Ok(())
}

pub fn default_categories() -> Vec<Category> {
    let specs: [(&str, CategoryKind, &str, &str); 12] = [
        ("Makan", CategoryKind::Expense, "food", "primary"),
        ("Transport", CategoryKind::Expense, "transport", "income"),
        ("Jajan", CategoryKind::Expense, "drink", "secondary"),
        ("Tagihan", CategoryKind::Expense, "bill", "transfer"),
        ("Belanja", CategoryKind::Expense, "shopping", "expense"),
        ("Hiburan", CategoryKind::Expense, "fun", "primary"),
        ("Lainnya", CategoryKind::Expense, "more", "transfer"),
        ("Gaji", CategoryKind::Income, "salary", "income"),
        ("Uang saku", CategoryKind::Income, "allowance", "primary"),
        ("Freelance", CategoryKind::Income, "freelance", "transfer"),
        ("Hadiah", CategoryKind::Income, "gift", "secondary"),
        ("Lainnya", CategoryKind::Income, "more", "income"),
    ];
    specs
        .iter()
        .map(|(name, kind, icon, color)| Category {
            id: Uuid::new_v4().to_string(),
            name: (*name).to_string(),
            kind: *kind,
            icon: (*icon).to_string(),
            color: (*color).to_string(),
            archived_at: None,
        })
        .collect()
}

pub fn create_fresh_data() -> SakkuData {
    SakkuData {
        schema_version: SCHEMA_VERSION,
        wallets: Vec::new(),
        categories: default_categories(),
        transactions: Vec::new(),
        settings: Settings::default(),
    }
}

fn parse_data(text: &str) -> SakkuResult<SakkuData> {
    let mut value: serde_json::Value = serde_json::from_str(text)
        .map_err(|e| SakkuError::api("CORRUPT_DATA", format!("Data tidak bisa dibaca: {e}")))?;
    let obj = value
        .as_object_mut()
        .ok_or_else(|| SakkuError::api("CORRUPT_DATA", "Isi file data tidak valid."))?;

    let version = obj.get("schema_version").and_then(|v| v.as_u64()).unwrap_or(0) as u32;
    if version > SCHEMA_VERSION {
        return Err(SakkuError::api(
            "UNSUPPORTED_SCHEMA",
            "Versi data lebih baru dari aplikasi ini.",
        ));
    }
    if version < SCHEMA_VERSION {
        // Migrasi 0 -> 1: file lama belum punya schema_version.
        obj.insert(
            "schema_version".to_string(),
            serde_json::json!(SCHEMA_VERSION),
        );
    }

    let mut data: SakkuData = serde_json::from_value(value)
        .map_err(|e| SakkuError::api("CORRUPT_DATA", format!("Isi data tidak valid: {e}")))?;
    data.schema_version = SCHEMA_VERSION;
    if !(1..=28).contains(&data.settings.month_start_day) {
        data.settings.month_start_day = 1;
    }
    Ok(data)
}

impl Storage {
    pub fn new(data_dir: impl Into<PathBuf>) -> Self {
        let dir = data_dir.into();
        Self {
            data_file: dir.join("sakku.json"),
            backup_file: dir.join("sakku.json.bak"),
            widget_file: dir.join("widget_snapshot.json"),
        }
    }

    /// Muat data utama; kalau gagal, coba `.bak`, lalu mulai dari data baru.
    pub fn load(&self) -> LoadOutcome {
        if self.data_file.exists() {
            match fs::read_to_string(&self.data_file)
                .map_err(|e| e.to_string())
                .and_then(|text| parse_data(&text).map_err(|e| e.to_string()))
            {
                Ok(data) => {
                    return LoadOutcome {
                        data,
                        recovered_from_backup: false,
                        warning: None,
                        needs_save: false,
                    };
                }
                Err(_) => {
                    if let Ok(text) = fs::read_to_string(&self.backup_file) {
                        if let Ok(data) = parse_data(&text) {
                            return LoadOutcome {
                                data,
                                recovered_from_backup: true,
                                warning: Some(
                                    "File data utama rusak. Data dipulihkan dari cadangan .bak."
                                        .to_string(),
                                ),
                                needs_save: true,
                            };
                        }
                    }
                    return LoadOutcome {
                        data: create_fresh_data(),
                        recovered_from_backup: false,
                        warning: Some(
                            "File data utama rusak dan cadangan tidak tersedia. Data dimulai dari awal."
                                .to_string(),
                        ),
                        needs_save: true,
                    };
                }
            }
        }

        if let Ok(text) = fs::read_to_string(&self.backup_file) {
            if let Ok(data) = parse_data(&text) {
                return LoadOutcome {
                    data,
                    recovered_from_backup: true,
                    warning: Some(
                        "File data utama tidak ditemukan. Data dipulihkan dari cadangan .bak."
                            .to_string(),
                    ),
                    needs_save: true,
                };
            }
        }

        LoadOutcome {
            data: create_fresh_data(),
            recovered_from_backup: false,
            warning: None,
            needs_save: true,
        }
    }

    /// Simpan atomik: file sementara -> flush -> rename, sambil menjaga `.bak`.
    pub fn save(&self, data: &SakkuData, now: DateTime<Local>) -> SakkuResult<()> {
        let json = serde_json::to_string_pretty(data)
            .map_err(|e| SakkuError::Storage(e.to_string()))?;

        if self.data_file.exists() {
            if let Ok(old) = fs::read(&self.data_file) {
                atomic_write(&self.backup_file, &old)?;
            }
        }
        atomic_write(&self.data_file, json.as_bytes())?;
        widget::write_widget_snapshot(data, &self.widget_file, now)?;
        Ok(())
    }
}
