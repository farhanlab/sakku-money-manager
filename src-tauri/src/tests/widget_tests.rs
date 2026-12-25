use super::*;
use std::fs;

#[test]
fn widget_snapshot_hidden_visible_and_day_change() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("widget_snapshot.json");
    let mut data = demo();
    let now = now_ref();

    let hidden = widget::get_widget_snapshot(&data, &path, now).unwrap();
    assert_eq!(hidden.nickname, "Farhan");
    assert_eq!(hidden.theme, data.settings.theme);
    assert_eq!(hidden.balance_text, "Rp ••••••••");
    assert_eq!(hidden.today_expense_text, "Rp ••••••");
    assert!(!hidden.contains_sensitive_amounts);
    // Saat Tersembunyi, nominal asli tidak boleh ditulis ke snapshot.
    assert_eq!(hidden.balance, None);
    assert_eq!(hidden.today_expense, None);
    assert_eq!(hidden.wallets.len(), 3);
    assert_eq!(hidden.wallets[0].id, "w-cash");
    assert_eq!(hidden.wallets[0].name, "Cash");
    assert_eq!(hidden.last_wallet_id.as_deref(), Some("w-cash"));
    let raw = fs::read_to_string(&path).unwrap();
    assert!(raw.contains("\"balance\": null"));
    assert!(raw.contains("\"today_expense\": null"));
    assert!(!raw.contains("1.485.000"));
    assert!(!raw.contains("1485000"));
    assert!(!raw.contains("75000"));

    data.settings.privacy_mode = PrivacyMode::Visible;
    data.settings.theme = ThemeMode::Dark;
    let visible = widget::get_widget_snapshot(&data, &path, now).unwrap();
    assert_eq!(visible.theme, ThemeMode::Dark);
    assert_eq!(visible.balance, Some(1_485_000));
    assert_eq!(visible.today_expense, Some(75_000));
    assert_eq!(visible.balance_text, "Rp 1.485.000");
    assert_eq!(visible.today_expense_text, "Rp 75.000");
    assert!(visible.contains_sensitive_amounts);

    let next_day = Local.with_ymd_and_hms(2026, 12, 25, 0, 5, 0).single().unwrap();
    let next = widget::get_widget_snapshot(&data, &path, next_day).unwrap();
    assert_eq!(next.date_key, "2026-12-25");
    assert_eq!(next.balance_text, "Rp 1.485.000");
    assert_eq!(next.today_expense, Some(0));
    assert_eq!(next.today_expense_text, "Rp 0");

    data.settings.privacy_mode = PrivacyMode::Hidden;
    let hidden_again = widget::get_widget_snapshot(&data, &path, next_day).unwrap();
    assert!(!hidden_again.contains_sensitive_amounts);
    assert_eq!(hidden_again.balance, None);
    assert_eq!(hidden_again.today_expense, None);
    assert_eq!(hidden_again.balance_text, "Rp ••••••••");
    let raw_again = fs::read_to_string(&path).unwrap();
    assert!(!raw_again.contains("1.485.000"));
    assert!(!raw_again.contains("1485000"));
}

#[test]
fn widget_display_uses_widget_privacy_independent_of_app_privacy() {
    let mut data = demo();
    // Mode saldo aplikasi Hidden tidak boleh mengunci widget yang minta tampil.
    assert_eq!(data.settings.privacy_mode, PrivacyMode::Hidden);

    let hidden_raw = widget::widget_display_json(&data, true).unwrap();
    let hidden: serde_json::Value = serde_json::from_str(&hidden_raw).unwrap();
    assert_eq!(hidden["theme"], "Light");
    assert_eq!(hidden["hidden"], true);
    assert_eq!(hidden["balance_text"], "Rp ••••••••");
    assert_eq!(hidden["negative"], false);
    assert!(!hidden_raw.contains("1.485.000"));
    assert!(!hidden_raw.contains("1485000"));

    let visible_raw = widget::widget_display_json(&data, false).unwrap();
    let visible: serde_json::Value = serde_json::from_str(&visible_raw).unwrap();
    assert_eq!(visible["hidden"], false);
    assert_eq!(visible["balance_text"], "Rp 1.485.000");
    assert_eq!(visible["negative"], false);

    data.settings.theme = ThemeMode::Dark;
    let dark: serde_json::Value =
        serde_json::from_str(&widget::widget_display_json(&data, true).unwrap()).unwrap();
    assert_eq!(dark["theme"], "Dark");
    assert_eq!(dark["hidden"], true);
}

#[test]
fn widget_dialog_saves_transaction_and_snapshot_follows_theme_privacy() {
    let dir = tempfile::tempdir().unwrap();
    let storage = Storage::new(dir.path());
    let mut data = demo();
    data.settings.privacy_mode = PrivacyMode::Visible;
    data.settings.theme = ThemeMode::Light;
    let now = now_ref();
    storage.save(&data, now).unwrap();
    let before = data.transactions.len();

    let options: serde_json::Value =
        serde_json::from_str(&widget::widget_options_json(&data).unwrap()).unwrap();
    assert_eq!(options["wallets"].as_array().unwrap().len(), 3);
    assert_eq!(options["theme"], "Light");
    assert_eq!(options["last_wallet_id"], "w-cash");
    assert!(options["categories"]
        .as_array()
        .unwrap()
        .iter()
        .any(|category| category["name"] == "Makan" && category["kind"] == "Expense"));

    // Dialog native: pengeluaran dengan kategori & catatan pilihan.
    let makan = data
        .categories
        .iter()
        .find(|category| category.name == "Makan" && category.kind == CategoryKind::Expense)
        .unwrap()
        .id
        .clone();
    let msg = widget::widget_save_transaction(
        &mut data,
        &storage,
        "Expense",
        25_000,
        "w-cash",
        &makan,
        "  Kopi  ",
        now,
    )
    .unwrap();
    assert_eq!(msg, "- Rp 25.000 · Cash");
    assert_eq!(data.transactions.len(), before + 1);
    let tx = data.transactions.last().unwrap();
    assert_eq!(tx.kind, TransactionKind::Expense);
    assert_eq!(tx.amount, 25_000);
    assert_eq!(tx.note.as_deref(), Some("Kopi"));
    assert!(storage.data_file.exists());
    assert!(storage.backup_file.exists());

    let gaji = data
        .categories
        .iter()
        .find(|category| category.name == "Gaji" && category.kind == CategoryKind::Income)
        .unwrap()
        .id
        .clone();
    let msg_income = widget::widget_save_transaction(
        &mut data,
        &storage,
        "Income",
        100_000,
        "w-cash",
        &gaji,
        "",
        now,
    )
    .unwrap();
    assert_eq!(msg_income, "+ Rp 100.000 · Cash");
    let income_tx = data.transactions.last().unwrap();
    assert_eq!(income_tx.kind, TransactionKind::Income);
    assert!(income_tx.amount > 0);

    // Kategori beda jenis ditolak.
    let err = widget::widget_save_transaction(
        &mut data,
        &storage,
        "Income",
        1_000,
        "w-bca",
        &makan,
        "",
        now,
    )
    .unwrap_err();
    assert_eq!(err.code(), "CATEGORY_REQUIRED");

    // Snapshot terbaru: saldo nyata, tema mengikuti settings.theme, privasi aman.
    let snapshot = widget::get_widget_snapshot(&data, &storage.widget_file, now).unwrap();
    assert_eq!(snapshot.theme, ThemeMode::Light);
    assert_eq!(snapshot.balance, Some(1_560_000));
    assert!(snapshot.today_expense.is_some());
    assert_eq!(widget::format_rupiah(-115_000), "- Rp 115.000");

    data.settings.theme = ThemeMode::Dark;
    storage.save(&data, now).unwrap();
    let dark_snapshot = widget::get_widget_snapshot(&data, &storage.widget_file, now).unwrap();
    assert_eq!(dark_snapshot.theme, ThemeMode::Dark);

    data.settings.privacy_mode = PrivacyMode::Hidden;
    widget::write_widget_snapshot(&data, &storage.widget_file, now).unwrap();
    let hidden = widget::get_widget_snapshot(&data, &storage.widget_file, now).unwrap();
    assert_eq!(hidden.balance, None);
    assert_eq!(hidden.today_expense, None);
    let raw = fs::read_to_string(&storage.widget_file).unwrap();
    assert!(raw.contains("\"balance\": null"));
    assert!(!raw.contains("\"balance\": 1"));
}
