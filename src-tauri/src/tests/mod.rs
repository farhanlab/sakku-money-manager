use crate::domain::*;
use crate::backup;
use crate::ledger;
use crate::storage::{create_fresh_data, default_categories, Storage};
use crate::widget;
use chrono::{DateTime, Local, TimeZone};

fn at(year: i32, month: u32, day: u32, hour: u32, minute: u32) -> String {
    let dt = Local
        .with_ymd_and_hms(year, month, day, hour, minute, 0)
        .single()
        .unwrap();
    ledger::to_utc_iso(dt)
}

fn now_ref() -> DateTime<Local> {
    Local.with_ymd_and_hms(2026, 12, 24, 15, 0, 0).single().unwrap()
}

fn demo() -> SakkuData {
    let categories = default_categories();
    let cat = |name: &str, kind: CategoryKind| -> String {
        categories
            .iter()
            .find(|c| c.name == name && c.kind == kind)
            .unwrap()
            .id
            .clone()
    };
    let wallets = vec![
        Wallet {
            id: "w-cash".into(),
            name: "Cash".into(),
            initial_balance: 300_000,
            icon: "cash".into(),
            color: "income".into(),
            sort_order: 0,
            archived_at: None,
            created_at: at(2026, 10, 1, 9, 0),
        },
        Wallet {
            id: "w-bca".into(),
            name: "BCA".into(),
            initial_balance: 1_000_000,
            icon: "bank".into(),
            color: "transfer".into(),
            sort_order: 1,
            archived_at: None,
            created_at: at(2026, 10, 1, 9, 0),
        },
        Wallet {
            id: "w-gopay".into(),
            name: "GoPay".into(),
            initial_balance: 250_000,
            icon: "ewallet".into(),
            color: "secondary".into(),
            sort_order: 2,
            archived_at: None,
            created_at: at(2026, 10, 1, 9, 0),
        },
    ];
    let tx = |id: &str,
              kind: TransactionKind,
              amount: i64,
              wallet: &str,
              to: Option<&str>,
              fee: i64,
              category: Option<String>,
              note: Option<&str>,
              when: String|
     -> Transaction {
        Transaction {
            id: id.into(),
            kind,
            amount,
            wallet_id: wallet.into(),
            to_wallet_id: to.map(str::to_string),
            fee,
            category_id: category,
            note: note.map(str::to_string),
            occurred_at: when.clone(),
            created_at: when.clone(),
            updated_at: when,
        }
    };
    let transactions = vec![
        tx("t1", TransactionKind::Expense, 25_000, "w-cash", None, 0, Some(cat("Makan", CategoryKind::Expense)), Some("Warteg siang"), at(2026, 12, 24, 12, 15)),
        tx("t2", TransactionKind::Expense, 30_000, "w-gopay", None, 0, Some(cat("Jajan", CategoryKind::Expense)), Some("Es kopi susu"), at(2026, 12, 24, 10, 5)),
        tx("t3", TransactionKind::Expense, 20_000, "w-cash", None, 0, Some(cat("Transport", CategoryKind::Expense)), Some("Bensin"), at(2026, 12, 24, 8, 20)),
        tx("t4", TransactionKind::Income, 1_500_000, "w-bca", None, 0, Some(cat("Gaji", CategoryKind::Income)), Some("Freelance desain"), at(2026, 12, 23, 16, 40)),
        tx("t5", TransactionKind::Transfer, 200_000, "w-bca", Some("w-gopay"), 5_000, None, None, at(2026, 12, 23, 14, 10)),
        tx("t6", TransactionKind::Expense, 1_500_000, "w-bca", None, 0, Some(cat("Belanja", CategoryKind::Expense)), Some("Beli HP baru"), at(2026, 11, 20, 15, 0)),
        tx("t7", TransactionKind::Adjustment, 15_000, "w-cash", None, 0, None, None, at(2026, 12, 24, 13, 0)),
    ];
    SakkuData {
        schema_version: SCHEMA_VERSION,
        wallets,
        categories,
        transactions,
        settings: Settings {
            nickname: "Farhan".into(),
            theme: ThemeMode::Light,
            privacy_mode: PrivacyMode::Hidden,
            month_start_day: 1,
            last_wallet_id: Some("w-cash".into()),
            last_backup_at: None,
            onboarded: true,
        },
    }
}

fn wallet_balance(data: &SakkuData, id: &str) -> i64 {
    let w = data.wallets.iter().find(|w| w.id == id).unwrap();
    ledger::compute_wallet_balance(w, &data.transactions).unwrap()
}

mod backup_tests;
mod ledger_tests;
mod storage_tests;
mod widget_tests;
