use crate::domain::{RecapGranularity, RecapPeriod, SakkuResult, WeekStart};
use chrono::{Datelike, Duration, NaiveDate};

use super::date::{
    date_key, local_hour, local_midnight, next_month, short_date, start_of_month, week_start_date,
    weekday_short, MONTH_SHORT_ID,
};

#[derive(Debug, Clone)]
pub(super) struct BucketDef {
    pub key: String,
    pub label: String,
    pub start_ms: i64,
    pub end_ms: i64,
}

fn day_bucket(date: NaiveDate, key: String, label: String) -> SakkuResult<BucketDef> {
    let start = local_midnight(date)?;
    let end = local_midnight(date + Duration::days(1))?;
    Ok(BucketDef {
        key,
        label,
        start_ms: start.timestamp_millis(),
        end_ms: end.timestamp_millis(),
    })
}

pub(super) fn build_buckets(
    period: RecapPeriod,
    start_date: NaiveDate,
    end_date: NaiveDate,
    week_start: WeekStart,
) -> SakkuResult<(RecapGranularity, Vec<BucketDef>)> {
    match period {
        RecapPeriod::Day => {
            let mut buckets = Vec::with_capacity(6);
            for i in 0..6u32 {
                let hour = i * 4;
                let start = local_hour(start_date, hour)?;
                let end = if hour + 4 >= 24 {
                    local_midnight(start_date + Duration::days(1))?
                } else {
                    local_hour(start_date, hour + 4)?
                };
                let label = format!("{hour:02}");
                buckets.push(BucketDef {
                    key: label.clone(),
                    label,
                    start_ms: start.timestamp_millis(),
                    end_ms: end.timestamp_millis(),
                });
            }
            Ok((RecapGranularity::FourHour, buckets))
        }
        RecapPeriod::Week => {
            let ws = week_start_date(start_date, week_start);
            let mut buckets = Vec::with_capacity(7);
            for i in 0..7i64 {
                let date = ws + Duration::days(i);
                buckets.push(day_bucket(date, date_key(date), weekday_short(date).to_string())?);
            }
            Ok((RecapGranularity::Day, buckets))
        }
        RecapPeriod::Month => {
            let first = start_of_month(start_date);
            let next = next_month(first);
            let mut buckets = Vec::new();
            let mut date = first;
            while date < next {
                buckets.push(day_bucket(
                    date,
                    date_key(date),
                    date.day().to_string(),
                )?);
                date += Duration::days(1);
            }
            Ok((RecapGranularity::Day, buckets))
        }
        RecapPeriod::Custom => {
            let diff_days = (end_date - start_date).num_days().max(0);
            if diff_days <= 62 {
                let mut buckets = Vec::new();
                let mut date = start_date;
                while date <= end_date {
                    buckets.push(day_bucket(date, date_key(date), short_date(date))?);
                    date += Duration::days(1);
                }
                return Ok((RecapGranularity::Day, buckets));
            }

            // 63-186 hari: per minggu selama <= 12 minggu, selain itu per bulan.
            let ws = week_start_date(start_date, week_start);
            let mut week_count = 0i64;
            let mut cursor = ws;
            while cursor <= end_date {
                week_count += 1;
                cursor += Duration::days(7);
            }
            if week_count <= 12 {
                let mut buckets = Vec::with_capacity(week_count as usize);
                let mut date = ws;
                while date <= end_date {
                    let start = local_midnight(date)?;
                    let end = local_midnight(date + Duration::days(7))?;
                    buckets.push(BucketDef {
                        key: date_key(date),
                        label: short_date(date),
                        start_ms: start.timestamp_millis(),
                        end_ms: end.timestamp_millis(),
                    });
                    date += Duration::days(7);
                }
                Ok((RecapGranularity::Week, buckets))
            } else {
                let mut buckets = Vec::new();
                let mut first = start_of_month(start_date);
                while first <= end_date {
                    let next = next_month(first);
                    let start = local_midnight(first)?;
                    let end = local_midnight(next)?;
                    buckets.push(BucketDef {
                        key: first.format("%Y-%m").to_string(),
                        label: format!(
                            "{} {}",
                            MONTH_SHORT_ID[first.month0() as usize],
                            first.year()
                        ),
                        start_ms: start.timestamp_millis(),
                        end_ms: end.timestamp_millis(),
                    });
                    first = next;
                }
                Ok((RecapGranularity::Month, buckets))
            }
        }
    }
}
