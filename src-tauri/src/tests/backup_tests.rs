use super::*;

#[test]
fn backup_roundtrip_validation_and_csv() {
    let mut data = demo();
    let json = backup::export_backup(&data).unwrap();
    let preview = backup::backup_preview(&backup::parse_backup_state(&json).unwrap());
    assert_eq!(preview.nickname, "Farhan");
    assert_eq!(preview.active_wallet_count, 3);
    assert_eq!(preview.transaction_count, 7);
    assert_eq!(preview.category_count, 12);

    let mut modified: serde_json::Value = serde_json::from_str(&json).unwrap();
    modified["settings"]["nickname"] = serde_json::json!("Rani");
    modified["settings"]["privacy_mode"] = serde_json::json!("Visible");
    modified["settings"]["week_start"] = serde_json::json!("sunday");
    modified["settings"]["last_backup_at"] = serde_json::json!("2026-12-24T10:00:00.000Z");
    let restored = backup::parse_backup_state(&modified.to_string()).unwrap();
    assert_eq!(restored.settings.nickname, "Rani");
    assert_eq!(restored.settings.privacy_mode, PrivacyMode::Visible);
    assert_eq!(restored.settings.week_start, WeekStart::Sunday);
    assert_eq!(
        restored.settings.last_backup_at.as_deref(),
        Some("2026-12-24T10:00:00.000Z")
    );

    // Cadangan lama tanpa last_backup_at / week_start tetap diterima.
    let mut without_backup_time = modified.clone();
    without_backup_time["settings"]
        .as_object_mut()
        .unwrap()
        .remove("last_backup_at");
    without_backup_time["settings"]
        .as_object_mut()
        .unwrap()
        .remove("week_start");
    let legacy_restored = backup::parse_backup_state(&without_backup_time.to_string()).unwrap();
    assert_eq!(legacy_restored.settings.last_backup_at, None);
    assert_eq!(legacy_restored.settings.week_start, WeekStart::Monday);

    assert_eq!(backup::parse_backup_state("bukan json").unwrap_err().code(), "BACKUP_INVALID_JSON");
    assert_eq!(backup::parse_backup_state("{}").unwrap_err().code(), "BACKUP_NOT_SAKKU");
    let mut wrong_version = modified.clone();
    wrong_version["schema_version"] = serde_json::json!(99);
    assert_eq!(backup::parse_backup_state(&wrong_version.to_string()).unwrap_err().code(), "BACKUP_VERSION_UNSUPPORTED");
    let mut missing_wallet = modified.clone();
    missing_wallet["transactions"][0]["wallet_id"] = serde_json::json!("tidak-ada");
    assert_eq!(backup::parse_backup_state(&missing_wallet.to_string()).unwrap_err().code(), "BACKUP_CONTENT_INVALID");
    let mut negative_expense = modified.clone();
    negative_expense["transactions"][0]["amount"] = serde_json::json!(-25_000);
    assert_eq!(backup::parse_backup_state(&negative_expense.to_string()).unwrap_err().code(), "BACKUP_CONTENT_INVALID");

    let csv = backup::export_transactions_csv(&data);
    assert!(csv.starts_with("Tanggal,Waktu,Jenis,Kategori,Dompet,Nominal,Catatan\r\n"));
    assert!(csv.contains("2026-12-24,12:15,Pengeluaran,Makan,Cash,25000,Warteg siang"));
    assert!(csv.contains("2026-12-23,16:40,Pemasukan,Gaji,BCA,1500000,Freelance desain"));
    assert!(csv.contains("2026-12-23,14:10,Transfer,,BCA ke GoPay,200000,"));
    assert!(csv.contains("2026-12-24,13:00,Koreksi Saldo,,Cash,15000,"));
    assert!(csv.contains("2026-11-20,15:00,Pengeluaran,Belanja,BCA,1500000,Beli HP baru"));

    let makan = data.categories.iter().find(|c| c.name == "Makan").unwrap().id.clone();
    data.transactions.push(Transaction {
        id: "t-special".into(),
        kind: TransactionKind::Expense,
        amount: 12_000,
        wallet_id: "w-cash".into(),
        to_wallet_id: None,
        fee: 0,
        category_id: Some(makan),
        note: Some("Kopi, \"enak\"\nsekali".into()),
        occurred_at: at(2026, 12, 24, 14, 0),
        created_at: at(2026, 12, 24, 14, 0),
        updated_at: at(2026, 12, 24, 14, 0),
    });
    let csv2 = backup::export_transactions_csv(&data);
    assert!(csv2.contains("2026-12-24,14:00,Pengeluaran,Makan,Cash,12000,\"Kopi, \"\"enak\"\"\nsekali\""));
}
