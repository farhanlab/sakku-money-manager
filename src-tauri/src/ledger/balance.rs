use super::*;

pub fn compute_wallet_balance(wallet: &Wallet, transactions: &[Transaction]) -> SakkuResult<i64> {
    let mut balance = wallet.initial_balance;
    for t in transactions {
        match t.kind {
            TransactionKind::Income if t.wallet_id == wallet.id => {
                balance = checked_add(balance, t.amount)?;
            }
            TransactionKind::Expense if t.wallet_id == wallet.id => {
                balance = checked_add(balance, -t.amount)?;
            }
            TransactionKind::Adjustment if t.wallet_id == wallet.id => {
                balance = checked_add(balance, t.amount)?;
            }
            TransactionKind::Transfer => {
                if t.wallet_id == wallet.id {
                    balance = checked_add(balance, -t.amount)?;
                    balance = checked_add(balance, -t.fee)?;
                }
                if t.to_wallet_id.as_deref() == Some(wallet.id.as_str()) {
                    balance = checked_add(balance, t.amount)?;
                }
            }
            _ => {}
        }
    }
    Ok(balance)
}

pub fn active_wallets(data: &SakkuData) -> Vec<&Wallet> {
    let mut wallets: Vec<&Wallet> = data
        .wallets
        .iter()
        .filter(|w| w.archived_at.is_none())
        .collect();
    wallets.sort_by(|a, b| {
        a.sort_order
            .cmp(&b.sort_order)
            .then_with(|| a.created_at.cmp(&b.created_at))
    });
    wallets
}

pub fn active_categories(data: &SakkuData) -> Vec<Category> {
    data.categories
        .iter()
        .filter(|c| c.archived_at.is_none())
        .cloned()
        .collect()
}

pub fn wallets_with_balance(data: &SakkuData) -> SakkuResult<Vec<WalletWithBalance>> {
    active_wallets(data)
        .into_iter()
        .map(|wallet| {
            Ok(WalletWithBalance {
                wallet: wallet.clone(),
                balance: compute_wallet_balance(wallet, &data.transactions)?,
            })
        })
        .collect()
}

fn period_bounds(now: &DateTime<Local>, month_start_day: u8) -> (DateTime<Local>, DateTime<Local>) {
    let day = month_start_day.clamp(1, 28) as u32;
    let (year, month) = (now.year(), now.month());
    let start = if now.day() >= day {
        NaiveDate::from_ymd_opt(year, month, day)
    } else if month == 1 {
        NaiveDate::from_ymd_opt(year - 1, 12, day)
    } else {
        NaiveDate::from_ymd_opt(year, month - 1, day)
    }
    .expect("tanggal periode valid");
    let start_dt = Local
        .from_local_datetime(&start.and_hms_opt(0, 0, 0).unwrap())
        .earliest()
        .expect("tengah malam lokal valid");
    let (end_year, end_month) = if start_dt.month() == 12 {
        (start_dt.year() + 1, 1)
    } else {
        (start_dt.year(), start_dt.month() + 1)
    };
    let end = NaiveDate::from_ymd_opt(end_year, end_month, day).unwrap();
    let end_dt = Local
        .from_local_datetime(&end.and_hms_opt(0, 0, 0).unwrap())
        .earliest()
        .expect("tengah malam lokal valid");
    (start_dt, end_dt)
}

pub fn compute_summary(data: &SakkuData, now: DateTime<Local>) -> SakkuResult<Summary> {
    let wallets = active_wallets(data);
    let mut total = 0i64;
    for wallet in &wallets {
        total = checked_add(total, compute_wallet_balance(wallet, &data.transactions)?)?;
    }

    let (start, end) = period_bounds(&now, data.settings.month_start_day);
    let today = now.date_naive();
    let mut month_income = 0i64;
    let mut month_expense = 0i64;
    let mut today_expense = 0i64;

    for t in &data.transactions {
        if !matches!(t.kind, TransactionKind::Income | TransactionKind::Expense) {
            continue;
        }
        let Some(when) = parse_rfc3339(&t.occurred_at) else {
            continue;
        };
        if when >= start && when < end {
            if t.kind == TransactionKind::Income {
                month_income = checked_add(month_income, t.amount)?;
            } else {
                month_expense = checked_add(month_expense, t.amount)?;
            }
        }
        if t.kind == TransactionKind::Expense && when.date_naive() == today {
            today_expense = checked_add(today_expense, t.amount)?;
        }
    }

    Ok(Summary {
        total_balance: total,
        active_wallet_count: wallets.len(),
        wallet_names: wallets.iter().map(|w| w.name.clone()).collect(),
        month_income,
        month_expense,
        today_expense,
        period_start: to_utc_iso(start),
        period_end: to_utc_iso(end),
    })
}
