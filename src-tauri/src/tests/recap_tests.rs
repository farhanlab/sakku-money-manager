use super::*;

fn ts_ms(year: i32, month: u32, day: u32, hour: u32, minute: u32) -> i64 {
    Local
        .with_ymd_and_hms(year, month, day, hour, minute, 0)
        .single()
        .unwrap()
        .timestamp_millis()
}

fn cat_id(data: &SakkuData, name: &str, kind: CategoryKind) -> String {
    data.categories
        .iter()
        .find(|c| c.name == name && c.kind == kind)
        .unwrap()
        .id
        .clone()
}

fn make_tx(
    id: &str,
    kind: TransactionKind,
    amount: i64,
    category: Option<String>,
    when: String,
) -> Transaction {
    Transaction {
        id: id.into(),
        kind,
        amount,
        wallet_id: "w-cash".into(),
        to_wallet_id: if kind == TransactionKind::Transfer {
            Some("w-bca".into())
        } else {
            None
        },
        fee: 0,
        category_id: category,
        note: None,
        occurred_at: when.clone(),
        created_at: when.clone(),
        updated_at: when,
    }
}

fn empty_demo() -> SakkuData {
    let mut data = demo();
    data.transactions.clear();
    data.settings.week_start = WeekStart::Monday;
    data
}

#[test]
fn recap_excludes_transfer_and_adjustment_everywhere() {
    let mut data = empty_demo();
    let makan = cat_id(&data, "Makan", CategoryKind::Expense);
    let gaji = cat_id(&data, "Gaji", CategoryKind::Income);
    data.transactions = vec![
        make_tx(
            "e1",
            TransactionKind::Expense,
            100_000,
            Some(makan.clone()),
            at(2026, 12, 24, 10, 0),
        ),
        make_tx(
            "i1",
            TransactionKind::Income,
            500_000,
            Some(gaji.clone()),
            at(2026, 12, 24, 11, 0),
        ),
        make_tx(
            "t1",
            TransactionKind::Transfer,
            200_000,
            None,
            at(2026, 12, 24, 12, 0),
        ),
        make_tx(
            "a1",
            TransactionKind::Adjustment,
            50_000,
            None,
            at(2026, 12, 24, 13, 0),
        ),
    ];

    let recap = ledger::build_recap(
        &data,
        RecapMode::Both,
        RecapPeriod::Day,
        ts_ms(2026, 12, 24, 0, 0),
        ts_ms(2026, 12, 24, 23, 59),
    )
    .unwrap();

    assert_eq!(recap.summary.total_expense, 100_000);
    assert_eq!(recap.summary.total_income, 500_000);
    assert_eq!(recap.summary.net, 400_000);
    assert_eq!(recap.summary.tx_count, 2);
    assert_eq!(recap.line_series.len(), 6);
    let sum_expense: i64 = recap.line_series.iter().map(|p| p.expense).sum();
    let sum_income: i64 = recap.line_series.iter().map(|p| p.income).sum();
    assert_eq!(sum_expense, 100_000);
    assert_eq!(sum_income, 500_000);
    assert_eq!(recap.line_series[2].expense, 100_000);
    assert_eq!(recap.line_series[2].income, 500_000);
    assert_eq!(recap.pie_expense.len(), 1);
    assert_eq!(recap.pie_expense[0].amount, 100_000);
    assert_eq!(recap.pie_expense[0].category_id, makan);
    assert_eq!(recap.pie_income.len(), 1);
    assert_eq!(recap.pie_income[0].amount, 500_000);
    assert_eq!(recap.pie_income[0].category_id, gaji);
    assert!(!recap
        .pie_expense
        .iter()
        .any(|slice| slice.amount == 200_000));
}

#[test]
fn recap_custom_range_186_days_passes_and_187_days_is_rejected() {
    let data = empty_demo();
    let start = ts_ms(2026, 1, 1, 0, 0);
    let end_186 = ts_ms(2026, 7, 6, 23, 59); // selisih tanggal 186 hari
    let end_187 = ts_ms(2026, 7, 7, 23, 59); // selisih tanggal 187 hari

    let ok = ledger::build_recap(&data, RecapMode::Expense, RecapPeriod::Custom, start, end_186);
    assert!(ok.is_ok());

    let too_long =
        ledger::build_recap(&data, RecapMode::Expense, RecapPeriod::Custom, start, end_187);
    assert_eq!(too_long.unwrap_err().code(), "RANGE_TOO_LONG");

    let reversed = ledger::build_recap(&data, RecapMode::Both, RecapPeriod::Day, end_187, start);
    assert_eq!(reversed.unwrap_err().code(), "INVALID_RANGE");
}

#[test]
fn recap_empty_period_returns_zeros_zero_buckets_and_no_nan() {
    let data = empty_demo();

    let month = ledger::build_recap(
        &data,
        RecapMode::Both,
        RecapPeriod::Month,
        ts_ms(2026, 12, 1, 0, 0),
        ts_ms(2026, 12, 31, 23, 59),
    )
    .unwrap();
    assert_eq!(month.summary.total_expense, 0);
    assert_eq!(month.summary.total_income, 0);
    assert_eq!(month.summary.net, 0);
    assert_eq!(month.summary.tx_count, 0);
    assert_eq!(month.summary.avg_per_day, 0);
    assert_eq!(month.line_series.len(), 31);
    assert!(month.line_series.iter().all(|p| p.expense == 0 && p.income == 0));
    assert!(month.pie_expense.is_empty());
    assert!(month.pie_income.is_empty());

    let day = ledger::build_recap(
        &data,
        RecapMode::Expense,
        RecapPeriod::Day,
        ts_ms(2026, 12, 24, 0, 0),
        ts_ms(2026, 12, 24, 23, 59),
    )
    .unwrap();
    assert_eq!(day.granularity, RecapGranularity::FourHour);
    assert_eq!(day.line_series.len(), 6);
    assert!(day.line_series.iter().all(|p| p.expense == 0 && p.income == 0));
    assert!(day.pie_expense.is_empty());
    assert!(day.pie_income.is_empty());
}

#[test]
fn recap_both_mode_computes_net_income_minus_expense() {
    let mut data = empty_demo();
    let makan = cat_id(&data, "Makan", CategoryKind::Expense);
    let gaji = cat_id(&data, "Gaji", CategoryKind::Income);
    data.transactions = vec![
        make_tx(
            "i1",
            TransactionKind::Income,
            900_000,
            Some(gaji),
            at(2026, 12, 10, 9, 0),
        ),
        make_tx(
            "e1",
            TransactionKind::Expense,
            250_000,
            Some(makan),
            at(2026, 12, 11, 9, 0),
        ),
    ];

    let recap = ledger::build_recap(
        &data,
        RecapMode::Both,
        RecapPeriod::Month,
        ts_ms(2026, 12, 1, 0, 0),
        ts_ms(2026, 12, 31, 23, 59),
    )
    .unwrap();
    assert_eq!(recap.summary.total_income, 900_000);
    assert_eq!(recap.summary.total_expense, 250_000);
    assert_eq!(recap.summary.net, 650_000);
    assert_eq!(recap.summary.tx_count, 2);
}

#[test]
fn recap_week_boundaries_follow_week_start_setting() {
    let mut data = empty_demo();
    let makan = cat_id(&data, "Makan", CategoryKind::Expense);
    data.transactions = vec![
        make_tx(
            "sun-20",
            TransactionKind::Expense,
            10_000,
            Some(makan.clone()),
            at(2026, 12, 20, 10, 0),
        ),
        make_tx(
            "mon-21",
            TransactionKind::Expense,
            20_000,
            Some(makan.clone()),
            at(2026, 12, 21, 10, 0),
        ),
        make_tx(
            "sun-27",
            TransactionKind::Expense,
            40_000,
            Some(makan),
            at(2026, 12, 27, 10, 0),
        ),
    ];
    let start = ts_ms(2026, 12, 21, 0, 0);
    let end = ts_ms(2026, 12, 27, 23, 59);

    data.settings.week_start = WeekStart::Monday;
    let monday = ledger::build_recap(&data, RecapMode::Expense, RecapPeriod::Week, start, end).unwrap();
    assert_eq!(monday.granularity, RecapGranularity::Day);
    assert_eq!(monday.line_series.len(), 7);
    assert_eq!(monday.line_series[0].key, "2026-12-21");
    assert_eq!(monday.line_series[6].key, "2026-12-27");
    assert_eq!(monday.summary.total_expense, 60_000);

    data.settings.week_start = WeekStart::Sunday;
    let sunday = ledger::build_recap(&data, RecapMode::Expense, RecapPeriod::Week, start, end).unwrap();
    assert_eq!(sunday.line_series.len(), 7);
    assert_eq!(sunday.line_series[0].key, "2026-12-20");
    assert_eq!(sunday.line_series[6].key, "2026-12-26");
    assert_eq!(sunday.summary.total_expense, 30_000);
}

#[test]
fn recap_keeps_i64_accuracy_for_large_amounts() {
    let mut data = empty_demo();
    let makan = cat_id(&data, "Makan", CategoryKind::Expense);
    let gaji = cat_id(&data, "Gaji", CategoryKind::Income);
    data.transactions = vec![
        make_tx(
            "e1",
            TransactionKind::Expense,
            750_000_000_000,
            Some(makan.clone()),
            at(2026, 12, 5, 9, 0),
        ),
        make_tx(
            "e2",
            TransactionKind::Expense,
            750_000_000_000,
            Some(makan),
            at(2026, 12, 6, 9, 0),
        ),
        make_tx(
            "i1",
            TransactionKind::Income,
            999_999_999_999,
            Some(gaji),
            at(2026, 12, 7, 9, 0),
        ),
    ];

    let recap = ledger::build_recap(
        &data,
        RecapMode::Both,
        RecapPeriod::Month,
        ts_ms(2026, 12, 1, 0, 0),
        ts_ms(2026, 12, 31, 23, 59),
    )
    .unwrap();
    assert_eq!(recap.summary.total_expense, 1_500_000_000_000);
    assert_eq!(recap.summary.total_income, 999_999_999_999);
    assert_eq!(recap.summary.net, -500_000_000_001);
    assert_eq!(recap.pie_expense.len(), 1);
    assert_eq!(recap.pie_expense[0].amount, 1_500_000_000_000);
    assert!((recap.pie_expense[0].percent - 100.0).abs() < f64::EPSILON);
}

#[test]
fn recap_custom_long_range_uses_week_or_month_granularity() {
    let data = empty_demo();
    // 70 hari -> 10 minggu -> per minggu.
    let weeks = ledger::build_recap(
        &data,
        RecapMode::Expense,
        RecapPeriod::Custom,
        ts_ms(2026, 1, 1, 0, 0),
        ts_ms(2026, 3, 11, 23, 59),
    )
    .unwrap();
    assert_eq!(weeks.granularity, RecapGranularity::Week);
    assert!(weeks.line_series.len() <= 12);

    // 150 hari -> >12 minggu -> per bulan.
    let months = ledger::build_recap(
        &data,
        RecapMode::Expense,
        RecapPeriod::Custom,
        ts_ms(2026, 1, 1, 0, 0),
        ts_ms(2026, 5, 30, 23, 59),
    )
    .unwrap();
    assert_eq!(months.granularity, RecapGranularity::Month);
    assert!(months.line_series.len() >= 3 && months.line_series.len() <= 6);
}
