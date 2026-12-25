use super::*;
use std::fs;

#[test]
fn atomic_save_backup_recovery_and_migration() {
    let dir = tempfile::tempdir().unwrap();
    let storage = Storage::new(dir.path());
    let now = now_ref();

    let mut data = demo();
    storage.save(&data, now).unwrap();
    assert!(storage.data_file.exists());
    assert!(storage.widget_file.exists());
    assert!(!dir.path().join("sakku.json.tmp").exists());

    // Simpan kedua kali membuat .bak berisi versi sebelumnya.
    data.settings.nickname = "Rani".into();
    storage.save(&data, now).unwrap();
    assert!(storage.backup_file.exists());
    let backup_text = fs::read_to_string(&storage.backup_file).unwrap();
    assert!(backup_text.contains("Farhan"));

    // File utama rusak -> pulih dari .bak.
    fs::write(&storage.data_file, "{rusak").unwrap();
    let outcome = storage.load();
    assert!(outcome.recovered_from_backup);
    assert!(outcome.warning.unwrap().contains(".bak"));
    assert_eq!(outcome.data.settings.nickname, "Farhan");
    assert!(outcome.needs_save);

    // Keduanya rusak -> data baru dengan kategori bawaan.
    fs::write(&storage.backup_file, "bukan json").unwrap();
    let outcome = storage.load();
    assert!(outcome.data.wallets.is_empty());
    assert_eq!(outcome.data.categories.len(), 12);
    assert_eq!(outcome.data.settings.privacy_mode, PrivacyMode::Hidden);
    assert_eq!(outcome.data.schema_version, SCHEMA_VERSION);

    // Migrasi file lama tanpa schema_version dan settings rinci.
    let legacy = r#"{"wallets":[],"categories":[],"transactions":[],"settings":{}}"#;
    fs::write(&storage.data_file, legacy).unwrap();
    let outcome = storage.load();
    assert_eq!(outcome.data.schema_version, SCHEMA_VERSION);
    assert_eq!(outcome.data.settings.month_start_day, 1);
    assert_eq!(outcome.data.settings.week_start, WeekStart::Monday);
    assert_eq!(outcome.data.settings.theme, ThemeMode::Light);
    assert_eq!(outcome.data.settings.privacy_mode, PrivacyMode::Hidden);
    assert_eq!(outcome.data.settings.last_backup_at, None);
}

#[test]
fn settings_and_fresh_data() {
    let mut data = demo();
    let updated = ledger::update_settings(
        &mut data,
        &SettingsPatch {
            nickname: Some("  Rani  ".into()),
            theme: Some(ThemeMode::Dark),
            privacy_mode: Some(PrivacyMode::Visible),
            month_start_day: Some(25),
            week_start: Some(WeekStart::Sunday),
            last_wallet_id: None,
            onboarded: None,
        },
    )
    .unwrap();
    assert_eq!(updated.nickname, "Rani");
    assert_eq!(updated.theme, ThemeMode::Dark);
    assert_eq!(updated.month_start_day, 25);
    assert_eq!(updated.week_start, WeekStart::Sunday);

    let invalid_day = ledger::update_settings(&mut data, &SettingsPatch { month_start_day: Some(29), ..Default::default() });
    assert_eq!(invalid_day.unwrap_err().code(), "INVALID_MONTH_START");
    let empty_nickname = ledger::update_settings(&mut data, &SettingsPatch { nickname: Some("   ".into()), ..Default::default() });
    assert_eq!(empty_nickname.unwrap_err().code(), "NICKNAME_REQUIRED");

    let fresh = create_fresh_data();
    assert!(fresh.wallets.is_empty());
    assert!(fresh.transactions.is_empty());
    assert_eq!(fresh.categories.len(), 12);
    assert!(!fresh.settings.onboarded);
    assert_eq!(fresh.settings.privacy_mode, PrivacyMode::Hidden);
    assert_eq!(fresh.settings.last_backup_at, None);

    // Setelah hapus semua data, snapshot widget fresh tidak memuat nominal lama.
    let dir = tempfile::tempdir().unwrap();
    let storage = Storage::new(dir.path());
    let now = now_ref();
    storage.save(&fresh, now).unwrap();
    let snapshot = widget::get_widget_snapshot(&fresh, &storage.widget_file, now).unwrap();
    assert_eq!(snapshot.balance, None);
    assert_eq!(snapshot.balance_text, "Rp ••••••");
    assert!(!snapshot.contains_sensitive_amounts);
    let widget_raw = fs::read_to_string(&storage.widget_file).unwrap();
    assert!(!widget_raw.contains("1.485.000"));
    assert!(!widget_raw.contains("1485000"));
}
