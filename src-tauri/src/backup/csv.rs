use crate::domain::*;
use crate::ledger::{local_date_key, parse_timestamp};
use chrono::Timelike;

fn local_date_time_parts(iso: &str) -> (String, String) {
    match parse_timestamp(iso) {
        Ok(dt) => (
            local_date_key(&dt),
            format!("{:02}:{:02}", dt.hour(), dt.minute()),
        ),
        Err(_) => (iso.to_string(), String::new()),
    }
}

fn kind_label(kind: TransactionKind) -> &'static str {
    match kind {
        TransactionKind::Income => "Pemasukan",
        TransactionKind::Expense => "Pengeluaran",
        TransactionKind::Transfer => "Transfer",
        TransactionKind::Adjustment => "Koreksi Saldo",
    }
}

/// Ekspor CSV kronologis dengan header Bahasa Indonesia dan escaping RFC 4180.
pub fn export_transactions_csv(data: &SakkuData) -> String {
    let wallet_name = |id: Option<&str>| -> String {
        id.and_then(|id| data.wallets.iter().find(|w| w.id == id))
            .map(|w| w.name.clone())
            .unwrap_or_default()
    };
    let category_name = |id: Option<&str>| -> String {
        id.and_then(|id| data.categories.iter().find(|c| c.id == id))
            .map(|c| c.name.clone())
            .unwrap_or_default()
    };

    let mut rows: Vec<&Transaction> = data.transactions.iter().collect();
    rows.sort_by(|a, b| {
        let ta = parse_timestamp(&a.occurred_at).ok();
        let tb = parse_timestamp(&b.occurred_at).ok();
        let ca = parse_timestamp(&a.created_at).ok();
        let cb = parse_timestamp(&b.created_at).ok();
        ta.cmp(&tb).then_with(|| ca.cmp(&cb))
    });

    let mut writer = csv::WriterBuilder::new()
        .terminator(csv::Terminator::CRLF)
        .quote_style(csv::QuoteStyle::Necessary)
        .from_writer(Vec::new());
    let _ = writer.write_record([
        "Tanggal", "Waktu", "Jenis", "Kategori", "Dompet", "Nominal", "Catatan",
    ]);
    for t in rows {
        let (tanggal, waktu) = local_date_time_parts(&t.occurred_at);
        let kategori = category_name(t.category_id.as_deref());
        let dompet = if t.kind == TransactionKind::Transfer {
            let asal = wallet_name(Some(&t.wallet_id));
            let tujuan = wallet_name(t.to_wallet_id.as_deref());
            if tujuan.is_empty() {
                asal
            } else {
                format!("{asal} ke {tujuan}")
            }
        } else {
            wallet_name(Some(&t.wallet_id))
        };
        let _ = writer.write_record([
            tanggal,
            waktu,
            kind_label(t.kind).to_string(),
            kategori,
            dompet,
            t.amount.to_string(),
            t.note.clone().unwrap_or_default(),
        ]);
    }
    let bytes = writer.into_inner().unwrap_or_default();
    let text = String::from_utf8(bytes).unwrap_or_default();
    text.trim_end_matches("\r\n").to_string()
}
