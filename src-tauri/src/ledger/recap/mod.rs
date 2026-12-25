use crate::domain::*;
use chrono::Duration;
use std::collections::HashMap;

use super::parse_timestamp;
use buckets::build_buckets;
use date::{
    invalid_range, local_from_ms, local_midnight, next_month, start_of_month, week_start_date,
    MAX_CUSTOM_DAYS,
};
use pie::{add_pie, build_pie, PieAgg};

mod buckets;
mod date;
mod pie;

pub fn build_recap(
    data: &SakkuData,
    mode: RecapMode,
    period: RecapPeriod,
    start_ts: i64,
    end_ts: i64,
) -> SakkuResult<RecapResult> {
    if start_ts > end_ts {
        return Err(invalid_range(
            "Tanggal mulai tidak boleh setelah tanggal selesai.",
        ));
    }
    let start_local = local_from_ms(start_ts)?;
    let end_local = local_from_ms(end_ts)?;
    let start_date = start_local.date_naive();
    let end_date = end_local.date_naive();

    if period == RecapPeriod::Custom
        && (end_date - start_date).num_days() > MAX_CUSTOM_DAYS
    {
        return Err(SakkuError::api(
            "RANGE_TOO_LONG",
            "Rentang maksimal 6 bulan (186 hari).",
        ));
    }

    // Tentukan batas efektif; periode week/month mengikuti kalender + week_start.
    let (bucket_start_date, bucket_end_date, filter_inclusive_end) = match period {
        RecapPeriod::Day => (start_date, start_date, false),
        RecapPeriod::Week => {
            let ws = week_start_date(start_date, data.settings.week_start);
            (ws, ws + Duration::days(6), false)
        }
        RecapPeriod::Month => {
            let first = start_of_month(start_date);
            let last = next_month(first) - Duration::days(1);
            (first, last, false)
        }
        RecapPeriod::Custom => (start_date, end_date, true),
    };

    let (granularity, buckets) =
        build_buckets(period, bucket_start_date, bucket_end_date, data.settings.week_start)?;

    let (filter_start_ms, filter_end_ms) = if filter_inclusive_end {
        (start_ts, end_ts)
    } else {
        let start = local_midnight(bucket_start_date)?;
        let end = local_midnight(bucket_end_date + Duration::days(1))?;
        (start.timestamp_millis(), end.timestamp_millis() - 1)
    };

    let days_count = match period {
        RecapPeriod::Day => 1i64,
        RecapPeriod::Week => 7i64,
        RecapPeriod::Month => (bucket_end_date - bucket_start_date).num_days() + 1,
        RecapPeriod::Custom => (end_date - start_date).num_days() + 1,
    }
    .max(1);

    let mut series: Vec<RecapLinePoint> = buckets
        .iter()
        .map(|b| RecapLinePoint {
            key: b.key.clone(),
            label: b.label.clone(),
            expense: 0,
            income: 0,
        })
        .collect();

    let mut total_expense = 0i64;
    let mut total_income = 0i64;
    let mut count_expense = 0u64;
    let mut count_income = 0u64;
    let mut pie_expense_map: HashMap<String, PieAgg> = HashMap::new();
    let mut pie_income_map: HashMap<String, PieAgg> = HashMap::new();

    for t in &data.transactions {
        // Transfer selalu dikecualikan; koreksi saldo internal juga bukan arus kas.
        if !matches!(t.kind, TransactionKind::Income | TransactionKind::Expense) {
            continue;
        }
        let Ok(when) = parse_timestamp(&t.occurred_at) else {
            continue;
        };
        let ts = when.timestamp_millis();
        if ts < filter_start_ms || ts > filter_end_ms {
            continue;
        }
        let Some(index) = buckets
            .iter()
            .position(|b| ts >= b.start_ms && ts < b.end_ms)
        else {
            continue;
        };
        match t.kind {
            TransactionKind::Expense => {
                total_expense = checked_add(total_expense, t.amount)?;
                count_expense += 1;
                series[index].expense = checked_add(series[index].expense, t.amount)?;
                add_pie(&mut pie_expense_map, t, data)?;
            }
            TransactionKind::Income => {
                total_income = checked_add(total_income, t.amount)?;
                count_income += 1;
                series[index].income = checked_add(series[index].income, t.amount)?;
                add_pie(&mut pie_income_map, t, data)?;
            }
            _ => {}
        }
    }

    let net = checked_add(total_income, -total_expense)?;
    let tx_count = match mode {
        RecapMode::Expense => count_expense,
        RecapMode::Income => count_income,
        RecapMode::Both => count_expense + count_income,
    };
    let avg_per_day = match mode {
        RecapMode::Expense => total_expense / days_count,
        RecapMode::Income => total_income / days_count,
        RecapMode::Both => net / days_count,
    };

    Ok(RecapResult {
        granularity,
        summary: RecapSummary {
            total_expense,
            total_income,
            net,
            tx_count,
            avg_per_day,
        },
        line_series: series,
        pie_expense: build_pie(pie_expense_map, total_expense),
        pie_income: build_pie(pie_income_map, total_income),
    })
}
