//! Logika domain Sakku: saldo, riwayat, transaksi, dompet, kategori, pengaturan.

use crate::domain::*;
use chrono::{DateTime, Datelike, Local, NaiveDate, TimeZone, Utc};
use uuid::Uuid;

fn invalid_date() -> SakkuError {
    SakkuError::api("INVALID_DATE", "Tanggal transaksi tidak valid.")
}

fn parse_rfc3339(value: &str) -> Option<DateTime<Local>> {
    DateTime::parse_from_rfc3339(value)
        .ok()
        .map(|d| d.with_timezone(&Local))
}

pub fn parse_timestamp(value: &str) -> SakkuResult<DateTime<Local>> {
    parse_rfc3339(value).ok_or_else(invalid_date)
}

pub fn to_utc_iso(value: DateTime<Local>) -> String {
    value
        .with_timezone(&Utc)
        .to_rfc3339_opts(chrono::SecondsFormat::Millis, true)
}

pub fn local_date_key(value: &DateTime<Local>) -> String {
    value.format("%Y-%m-%d").to_string()
}

pub fn new_uuid() -> String {
    Uuid::new_v4().to_string()
}

pub fn is_valid_color(color: &str) -> bool {
    VALID_COLORS.contains(&color)
}

mod balance;
mod categories;
mod recap;
mod settings;
mod transactions;
mod wallets;

pub use balance::*;
pub use categories::*;
pub use recap::*;
pub use settings::*;
pub use transactions::*;
pub use wallets::*;
