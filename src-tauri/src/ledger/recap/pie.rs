use std::collections::HashMap;

use crate::domain::{checked_add, RecapPieSlice, SakkuData, SakkuResult, Transaction};

#[derive(Debug, Clone)]
pub(super) struct PieAgg {
    name: String,
    color_hex: String,
    amount: i64,
}

fn color_hex(token: &str) -> String {
    let clean = token.trim();
    if clean.starts_with('#') {
        return clean.to_string();
    }
    match clean.to_lowercase().as_str() {
        "primary" => "#FFD93D",
        "income" => "#6BE585",
        "expense" => "#FF6B6B",
        "transfer" => "#6CB4FF",
        "secondary" => "#B892FF",
        _ => "#B892FF",
    }
    .to_string()
}

pub(super) fn add_pie(
    map: &mut HashMap<String, PieAgg>,
    t: &Transaction,
    data: &SakkuData,
) -> SakkuResult<()> {
    let category_id = t
        .category_id
        .clone()
        .unwrap_or_else(|| "__uncategorized__".to_string());
    let category = t
        .category_id
        .as_ref()
        .and_then(|id| data.categories.iter().find(|c| &c.id == id));
    let entry = map.entry(category_id).or_insert_with(|| PieAgg {
        name: category
            .map(|c| c.name.clone())
            .unwrap_or_else(|| "Lainnya".to_string()),
        color_hex: category
            .map(|c| color_hex(&c.color))
            .unwrap_or_else(|| "#B892FF".to_string()),
        amount: 0,
    });
    entry.amount = checked_add(entry.amount, t.amount)?;
    Ok(())
}

pub(super) fn build_pie(map: HashMap<String, PieAgg>, total: i64) -> Vec<RecapPieSlice> {
    if total <= 0 || map.is_empty() {
        return Vec::new();
    }
    let mut slices: Vec<RecapPieSlice> = map
        .into_iter()
        .map(|(category_id, agg)| {
            let percent = (agg.amount as f64 / total as f64) * 100.0;
            let percent = if percent.is_finite() { percent } else { 0.0 };
            RecapPieSlice {
                category_id,
                name: agg.name,
                color_hex: agg.color_hex,
                amount: agg.amount,
                percent,
            }
        })
        .collect();
    slices.sort_by(|a, b| {
        b.amount
            .cmp(&a.amount)
            .then_with(|| a.name.cmp(&b.name))
    });
    slices
}
