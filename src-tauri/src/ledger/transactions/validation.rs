use crate::domain::*;

use super::super::parse_timestamp;

fn require_fee(fee: i64) -> SakkuResult<()> {
    if fee < 0 {
        return Err(SakkuError::api("INVALID_FEE", "Biaya admin tidak valid."));
    }
    if fee > MAX_TRANSACTION_AMOUNT {
        return Err(SakkuError::api("FEE_TOO_LARGE", "Biaya admin melebihi batas."));
    }
    Ok(())
}

pub(super) fn validate_note(note: &Option<String>) -> SakkuResult<()> {
    if let Some(text) = note {
        if text.chars().count() > MAX_NOTE_LENGTH {
            return Err(SakkuError::api(
                "NOTE_TOO_LONG",
                "Catatan maksimal 200 karakter.",
            ));
        }
    }
    Ok(())
}

pub(super) fn validate_create_input(data: &SakkuData, input: &TransactionInput) -> SakkuResult<()> {
    if input.kind == TransactionKind::Adjustment {
        return Err(SakkuError::api("INVALID_KIND", "Jenis transaksi tidak dikenal."));
    }
    if input.amount <= 0 {
        return Err(SakkuError::api("INVALID_AMOUNT", "Nominal wajib lebih dari 0."));
    }
    if input.amount > MAX_TRANSACTION_AMOUNT {
        return Err(SakkuError::api(
            "AMOUNT_TOO_LARGE",
            "Nominal melebihi batas Rp 999.999.999.999.",
        ));
    }
    require_fee(input.fee.unwrap_or(0))?;
    validate_note(&input.note)?;
    if let Some(value) = &input.occurred_at {
        parse_timestamp(value)?;
    }

    if !data
        .wallets
        .iter()
        .any(|w| w.id == input.wallet_id && w.archived_at.is_none())
    {
        return Err(SakkuError::api("WALLET_NOT_FOUND", "Dompet tidak ditemukan."));
    }

    if input.kind == TransactionKind::Transfer {
        let Some(to) = input.to_wallet_id.as_deref() else {
            return Err(SakkuError::api("TO_WALLET_REQUIRED", "Pilih dompet tujuan."));
        };
        if to == input.wallet_id {
            return Err(SakkuError::api(
                "SAME_WALLET",
                "Dompet asal dan tujuan harus berbeda.",
            ));
        }
        if !data
            .wallets
            .iter()
            .any(|w| w.id == to && w.archived_at.is_none())
        {
            return Err(SakkuError::api(
                "TO_WALLET_NOT_FOUND",
                "Dompet tujuan tidak ditemukan.",
            ));
        }
        return Ok(());
    }

    let Some(category_id) = input.category_id.as_deref() else {
        return Err(SakkuError::api("CATEGORY_REQUIRED", "Pilih kategori dulu."));
    };
    let Some(category) = data
        .categories
        .iter()
        .find(|c| c.id == category_id && c.archived_at.is_none())
    else {
        return Err(SakkuError::api("CATEGORY_NOT_FOUND", "Kategori tidak ditemukan."));
    };
    if category.kind != input.kind_to_category() {
        return Err(SakkuError::api(
            "CATEGORY_KIND_MISMATCH",
            "Kategori tidak sesuai dengan jenis transaksi.",
        ));
    }
    Ok(())
}

impl TransactionInput {
    fn kind_to_category(&self) -> CategoryKind {
        match self.kind {
            TransactionKind::Income => CategoryKind::Income,
            _ => CategoryKind::Expense,
        }
    }
}
