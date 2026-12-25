use crate::domain::{SakkuError, SakkuResult, WeekStart};
use chrono::{DateTime, Datelike, Duration, Local, NaiveDate, TimeZone};

pub(super) const MAX_CUSTOM_DAYS: i64 = 186;
pub(super) const MONTH_SHORT_ID: [&str; 12] = [
    "Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];
const WEEKDAY_SHORT_ID: [&str; 7] = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

pub(super) fn invalid_range(message: &str) -> SakkuError {
    SakkuError::api("INVALID_RANGE", message)
}

pub(super) fn local_from_ms(ts: i64) -> SakkuResult<DateTime<Local>> {
    match Local.timestamp_millis_opt(ts) {
        chrono::LocalResult::Single(dt) => Ok(dt),
        chrono::LocalResult::Ambiguous(dt, _) => Ok(dt),
        chrono::LocalResult::None => Err(invalid_range("Rentang waktu tidak valid.")),
    }
}

pub(super) fn local_midnight(date: NaiveDate) -> SakkuResult<DateTime<Local>> {
    let naive = date
        .and_hms_opt(0, 0, 0)
        .ok_or_else(|| invalid_range("Tanggal tidak valid."))?;
    match Local.from_local_datetime(&naive) {
        chrono::LocalResult::Single(dt) => Ok(dt),
        chrono::LocalResult::Ambiguous(dt, _) => Ok(dt),
        chrono::LocalResult::None => Err(invalid_range("Tanggal tidak valid.")),
    }
}

pub(super) fn local_hour(date: NaiveDate, hour: u32) -> SakkuResult<DateTime<Local>> {
    let naive = date
        .and_hms_opt(hour, 0, 0)
        .ok_or_else(|| invalid_range("Tanggal tidak valid."))?;
    match Local.from_local_datetime(&naive) {
        chrono::LocalResult::Single(dt) => Ok(dt),
        chrono::LocalResult::Ambiguous(dt, _) => Ok(dt),
        chrono::LocalResult::None => Err(invalid_range("Tanggal tidak valid.")),
    }
}

pub(super) fn date_key(date: NaiveDate) -> String {
    date.format("%Y-%m-%d").to_string()
}

pub(super) fn short_date(date: NaiveDate) -> String {
    format!("{} {}", date.day(), MONTH_SHORT_ID[date.month0() as usize])
}

pub(super) fn weekday_short(date: NaiveDate) -> &'static str {
    WEEKDAY_SHORT_ID[date.weekday().num_days_from_monday() as usize]
}

pub(super) fn week_start_date(date: NaiveDate, week_start: WeekStart) -> NaiveDate {
    let offset = match week_start {
        WeekStart::Monday => date.weekday().num_days_from_monday() as i64,
        WeekStart::Sunday => date.weekday().num_days_from_sunday() as i64,
    };
    date - Duration::days(offset)
}

pub(super) fn start_of_month(date: NaiveDate) -> NaiveDate {
    NaiveDate::from_ymd_opt(date.year(), date.month(), 1).unwrap_or(date)
}

pub(super) fn next_month(date: NaiveDate) -> NaiveDate {
    if date.month() == 12 {
        NaiveDate::from_ymd_opt(date.year() + 1, 1, 1).unwrap_or(date)
    } else {
        NaiveDate::from_ymd_opt(date.year(), date.month() + 1, 1).unwrap_or(date)
    }
}
