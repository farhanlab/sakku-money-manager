use super::*;

#[test]
fn balance_total_summary_and_four_transaction_kinds() {
    let data = demo();
    let summary = ledger::compute_summary(&data, now_ref()).unwrap();

    assert_eq!(wallet_balance(&data, "w-cash"), 270_000);
    assert_eq!(wallet_balance(&data, "w-bca"), 795_000);
    assert_eq!(wallet_balance(&data, "w-gopay"), 420_000);
    assert_eq!(summary.total_balance, 1_485_000);
    assert_eq!(summary.active_wallet_count, 3);
    assert_eq!(summary.month_income, 1_500_000);
    assert_eq!(summary.month_expense, 75_000);
    assert_eq!(summary.today_expense, 75_000);
    assert_eq!(summary.wallet_names, vec!["Cash", "BCA", "GoPay"]);
}

#[test]
fn transaction_validation_is_explicit() {
    let mut data = demo();
    let now = now_ref();
    let base = TransactionInput {
        kind: TransactionKind::Expense,
        amount: 10_000,
        wallet_id: "w-cash".into(),
        to_wallet_id: None,
        fee: None,
        category_id: Some(data.categories.iter().find(|c| c.name == "Makan").unwrap().id.clone()),
        note: None,
        occurred_at: None,
    };

    let mut zero = base.clone();
    zero.amount = 0;
    assert_eq!(ledger::create_transaction(&mut data, &zero, now).unwrap_err().code(), "INVALID_AMOUNT");

    let mut mismatch = base.clone();
    mismatch.category_id = Some(data.categories.iter().find(|c| c.name == "Gaji").unwrap().id.clone());
    assert_eq!(ledger::create_transaction(&mut data, &mismatch, now).unwrap_err().code(), "CATEGORY_KIND_MISMATCH");

    let same_wallet = TransactionInput {
        kind: TransactionKind::Transfer,
        amount: 50_000,
        wallet_id: "w-cash".into(),
        to_wallet_id: Some("w-cash".into()),
        fee: Some(0),
        category_id: None,
        note: None,
        occurred_at: None,
    };
    assert_eq!(ledger::create_transaction(&mut data, &same_wallet, now).unwrap_err().code(), "SAME_WALLET");

    let mut long_note = base.clone();
    long_note.note = Some("x".repeat(201));
    assert_eq!(ledger::create_transaction(&mut data, &long_note, now).unwrap_err().code(), "NOTE_TOO_LONG");

    let adjustment = TransactionInput {
        kind: TransactionKind::Adjustment,
        amount: 1_000,
        wallet_id: "w-cash".into(),
        to_wallet_id: None,
        fee: None,
        category_id: None,
        note: None,
        occurred_at: None,
    };
    assert_eq!(ledger::create_transaction(&mut data, &adjustment, now).unwrap_err().code(), "INVALID_KIND");
}

#[test]
fn create_edit_delete_and_restore_transaction() {
    let mut data = demo();
    let now = now_ref();
    let makan = data.categories.iter().find(|c| c.name == "Makan").unwrap().id.clone();
    let gaji = data.categories.iter().find(|c| c.name == "Gaji").unwrap().id.clone();

    let created = ledger::create_transaction(
        &mut data,
        &TransactionInput {
            kind: TransactionKind::Expense,
            amount: 50_000,
            wallet_id: "w-cash".into(),
            to_wallet_id: None,
            fee: None,
            category_id: Some(makan.clone()),
            note: Some("  Makan malam  ".into()),
            occurred_at: None,
        },
        now,
    )
    .unwrap();
    assert_eq!(created.note.as_deref(), Some("Makan malam"));
    assert_eq!(wallet_balance(&data, "w-cash"), 220_000);
    assert_eq!(data.settings.last_wallet_id.as_deref(), Some("w-cash"));

    let updated = ledger::update_transaction(
        &mut data,
        &created.id,
        &TransactionInput {
            kind: TransactionKind::Income,
            amount: 100_000,
            wallet_id: "w-cash".into(),
            to_wallet_id: None,
            fee: None,
            category_id: Some(gaji.clone()),
            note: Some("Bonus".into()),
            occurred_at: None,
        },
        now,
    )
    .unwrap();
    assert_eq!(updated.kind, TransactionKind::Income);
    assert_eq!(wallet_balance(&data, "w-cash"), 370_000);

    let summary = ledger::compute_summary(&data, now).unwrap();
    assert_eq!(summary.month_income, 1_600_000);
    assert_eq!(summary.month_expense, 75_000);

    let removed = ledger::delete_transaction(&mut data, &created.id).unwrap();
    assert_eq!(wallet_balance(&data, "w-cash"), 270_000);
    ledger::restore_transaction(&mut data, removed);
    assert_eq!(wallet_balance(&data, "w-cash"), 370_000);

    // Edit koreksi saldo bertanda.
    let adjustment = ledger::update_transaction(
        &mut data,
        "t7",
        &TransactionInput {
            kind: TransactionKind::Adjustment,
            amount: -25_000,
            wallet_id: "w-cash".into(),
            to_wallet_id: None,
            fee: None,
            category_id: None,
            note: Some("Koreksi kas".into()),
            occurred_at: None,
        },
        now,
    )
    .unwrap();
    assert_eq!(adjustment.amount, -25_000);
    assert_eq!(wallet_balance(&data, "w-cash"), 330_000);
}

#[test]
fn wallet_adjustment_and_archive_rules() {
    let mut data = demo();
    let now = now_ref();

    let preview = ledger::preview_adjustment(&data, "w-cash", 300_000).unwrap();
    assert_eq!(preview.current_balance, 270_000);
    assert_eq!(preview.difference, 30_000);
    assert!(preview.will_change);
    let result = ledger::adjust_wallet_balance(&mut data, "w-cash", 300_000, now).unwrap();
    assert_eq!(result.difference, 30_000);
    assert_eq!(result.transaction.unwrap().kind, TransactionKind::Adjustment);
    assert_eq!(wallet_balance(&data, "w-cash"), 300_000);
    let unchanged = ledger::adjust_wallet_balance(&mut data, "w-cash", 300_000, now).unwrap();
    assert!(unchanged.transaction.is_none());

    // Dompet tanpa transaksi hilang permanen.
    let dana = ledger::create_wallet(
        &mut data,
        &WalletInput {
            name: "DANA".into(),
            initial_balance: 0,
            icon: "ewallet".into(),
            color: "transfer".into(),
        },
        now,
    )
    .unwrap();
    let res = ledger::delete_wallet(
        &mut data,
        &DeleteWalletInput {
            wallet_id: dana.id.clone(),
            transfer_to_wallet_id: None,
        },
        now,
    )
    .unwrap();
    assert!(!res.archived);
    assert!(!data.wallets.iter().any(|w| w.id == dana.id));

    // Dompet bersaldo tanpa transaksi: pindah saldo dulu lalu diarsipkan.
    let shopee = ledger::create_wallet(
        &mut data,
        &WalletInput {
            name: "ShopeePay".into(),
            initial_balance: 75_000,
            icon: "ewallet".into(),
            color: "expense".into(),
        },
        now,
    )
    .unwrap();
    let info = ledger::wallet_deletion_info(&data, &shopee.id).unwrap();
    assert!(info.has_balance && !info.has_transactions);
    let res = ledger::delete_wallet(
        &mut data,
        &DeleteWalletInput {
            wallet_id: shopee.id.clone(),
            transfer_to_wallet_id: Some("w-cash".into()),
        },
        now,
    )
    .unwrap();
    assert!(res.archived);
    assert_eq!(res.transferred_amount, 75_000);
    assert_eq!(wallet_balance(&data, "w-cash"), 375_000);
    let retained_tx = data
        .transactions
        .iter()
        .filter(|t| t.wallet_id == shopee.id)
        .count();
    assert_eq!(retained_tx, 1);
    let archived = data.wallets.iter().find(|w| w.id == shopee.id).unwrap();
    assert!(archived.archived_at.is_some());

    // Dompet GoPay punya transaksi; diarsipkan dan saldonya dikeluarkan dari total.
    let before_total = ledger::compute_summary(&data, now).unwrap().total_balance;
    let gopay_balance = wallet_balance(&data, "w-gopay");
    let info = ledger::wallet_deletion_info(&data, "w-gopay").unwrap();
    assert!(info.has_transactions && info.will_archive);
    let res = ledger::delete_wallet(
        &mut data,
        &DeleteWalletInput {
            wallet_id: "w-gopay".into(),
            transfer_to_wallet_id: None,
        },
        now,
    )
    .unwrap();
    assert!(res.archived);
    assert_eq!(
        ledger::compute_summary(&data, now).unwrap().total_balance,
        before_total - gopay_balance
    );
    assert!(data.transactions.iter().any(|t| t.wallet_id == "w-gopay"));
}

#[test]
fn category_crud_and_archive_when_used() {
    let mut data = demo();
    let now = now_ref();

    let created = ledger::create_category(
        &mut data,
        &CategoryInput {
            name: "  Kopi  ".into(),
            kind: CategoryKind::Expense,
            icon: "drink".into(),
            color: "secondary".into(),
        },
    )
    .unwrap();
    assert_eq!(created.name, "Kopi");
    let duplicate = ledger::create_category(
        &mut data,
        &CategoryInput {
            name: "kopi".into(),
            kind: CategoryKind::Expense,
            icon: String::new(),
            color: "primary".into(),
        },
    );
    assert_eq!(duplicate.unwrap_err().code(), "CATEGORY_NAME_TAKEN");

    let renamed = ledger::update_category(
        &mut data,
        &created.id,
        &CategoryUpdateInput {
            name: "Kopi Susu".into(),
            icon: "drink".into(),
            color: "primary".into(),
        },
    )
    .unwrap();
    assert_eq!(renamed.name, "Kopi Susu");
    let unused = ledger::delete_category(&mut data, &created.id, now).unwrap();
    assert!(!unused.archived);
    assert!(!data.categories.iter().any(|c| c.id == created.id));

    let makan = data.categories.iter().find(|c| c.name == "Makan" && c.kind == CategoryKind::Expense).unwrap().id.clone();
    let info = ledger::category_deletion_info(&data, &makan).unwrap();
    assert_eq!(info.transaction_count, 1);
    assert!(info.will_archive);
    let used = ledger::delete_category(&mut data, &makan, now).unwrap();
    assert!(used.archived);
    assert!(!ledger::active_categories(&data).iter().any(|c| c.id == makan));
    assert_eq!(ledger::to_transaction_view(&data.transactions[0], &data).category_name.as_deref(), Some("Makan"));
}

#[test]
fn history_grouping_and_filters() {
    let data = demo();

    let all = ledger::query_history(&data, &HistoryFilter::default()).unwrap();
    assert_eq!(all.total_count, 7);
    assert_eq!(all.groups[0].date, "2026-12-24");
    assert_eq!(all.groups[0].transactions.len(), 4);
    assert_eq!(all.groups[0].total_income, 0);
    assert_eq!(all.groups[0].total_expense, 75_000);
    assert_eq!(all.groups[1].date, "2026-12-23");
    assert_eq!(all.groups[1].total_income, 1_500_000);
    assert_eq!(all.groups[1].total_expense, 0);

    let expense = ledger::query_history(&data, &HistoryFilter { kind: Some(TransactionKind::Expense), ..Default::default() }).unwrap();
    assert_eq!(expense.total_count, 4);
    let gopay = ledger::query_history(&data, &HistoryFilter { wallet_id: Some("w-gopay".into()), ..Default::default() }).unwrap();
    assert_eq!(gopay.total_count, 2);
    let transfer = ledger::query_history(&data, &HistoryFilter { kind: Some(TransactionKind::Transfer), ..Default::default() }).unwrap();
    assert_eq!(transfer.total_count, 1);
    let search = ledger::query_history(&data, &HistoryFilter { search: Some("  KOPI ".into()), ..Default::default() }).unwrap();
    assert_eq!(search.total_count, 1);
    assert_eq!(search.groups[0].transactions[0].transaction.note.as_deref(), Some("Es kopi susu"));
    let by_category = ledger::query_history(&data, &HistoryFilter { search: Some("makan".into()), ..Default::default() }).unwrap();
    assert_eq!(by_category.total_count, 1);
    let by_wallet = ledger::query_history(&data, &HistoryFilter { search: Some("gopay".into()), ..Default::default() }).unwrap();
    assert_eq!(by_wallet.total_count, 2);
    let by_amount = ledger::query_history(&data, &HistoryFilter { search: Some("25.000".into()), ..Default::default() }).unwrap();
    assert_eq!(by_amount.total_count, 1);
    assert_eq!(by_amount.groups[0].transactions[0].transaction.amount, 25_000);
    let range = ledger::query_history(&data, &HistoryFilter { date_from: Some("2026-12-24".into()), date_to: Some("2026-12-24".into()), ..Default::default() }).unwrap();
    assert_eq!(range.total_count, 4);
    let invalid = ledger::query_history(&data, &HistoryFilter { date_from: Some("2026-12-25".into()), date_to: Some("2026-12-01".into()), ..Default::default() });
    assert_eq!(invalid.unwrap_err().code(), "INVALID_DATE_RANGE");
}
