use super::*;

/* -------------------------------------------------------------------------- */
/* Pengaturan                                                                  */
/* -------------------------------------------------------------------------- */

pub fn update_settings(data: &mut SakkuData, patch: &SettingsPatch) -> SakkuResult<Settings> {
    let mut next = data.settings.clone();
    if let Some(raw) = &patch.nickname {
        let nickname = raw.trim().to_string();
        if nickname.is_empty() {
            return Err(SakkuError::api(
                "NICKNAME_REQUIRED",
                "Nama panggilan tidak boleh kosong.",
            ));
        }
        if nickname.chars().count() > MAX_NICKNAME_LENGTH {
            return Err(SakkuError::api(
                "NICKNAME_TOO_LONG",
                "Nama panggilan maksimal 40 karakter.",
            ));
        }
        next.nickname = nickname;
    }
    if let Some(theme) = patch.theme {
        next.theme = theme;
    }
    if let Some(privacy) = patch.privacy_mode {
        next.privacy_mode = privacy;
    }
    if let Some(day) = patch.month_start_day {
        if !(1..=28).contains(&day) {
            return Err(SakkuError::api(
                "INVALID_MONTH_START",
                "Tanggal awal bulan harus 1 sampai 28.",
            ));
        }
        next.month_start_day = day;
    }
    if let Some(week_start) = patch.week_start {
        next.week_start = week_start;
    }
    if let Some(last) = &patch.last_wallet_id {
        let exists = data
            .wallets
            .iter()
            .any(|w| &w.id == last && w.archived_at.is_none());
        if !exists {
            return Err(SakkuError::api("WALLET_NOT_FOUND", "Dompet tidak ditemukan."));
        }
        next.last_wallet_id = Some(last.clone());
    }
    if let Some(onboarded) = patch.onboarded {
        next.onboarded = onboarded;
    }
    data.settings = next.clone();
    Ok(next)
}
