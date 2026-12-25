use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum PrivacyMode {
    Visible,
    Hidden,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum ThemeMode {
    Light,
    Dark,
    System,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "lowercase")]
pub enum WeekStart {
    #[default]
    Monday,
    Sunday,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct Settings {
    pub nickname: String,
    pub theme: ThemeMode,
    pub privacy_mode: PrivacyMode,
    pub month_start_day: u8,
    #[serde(default)]
    pub week_start: WeekStart,
    #[serde(default)]
    pub last_wallet_id: Option<String>,
    #[serde(default)]
    pub last_backup_at: Option<String>,
    pub onboarded: bool,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            nickname: String::new(),
            theme: ThemeMode::Light,
            privacy_mode: PrivacyMode::Hidden,
            month_start_day: 1,
            week_start: WeekStart::Monday,
            last_wallet_id: None,
            last_backup_at: None,
            onboarded: false,
        }
    }
}

#[derive(Debug, Clone, Default, Deserialize)]
pub struct SettingsPatch {
    #[serde(default)]
    pub nickname: Option<String>,
    #[serde(default)]
    pub theme: Option<ThemeMode>,
    #[serde(default)]
    pub privacy_mode: Option<PrivacyMode>,
    #[serde(default)]
    pub month_start_day: Option<u8>,
    #[serde(default)]
    pub week_start: Option<WeekStart>,
    #[serde(default)]
    pub last_wallet_id: Option<String>,
    #[serde(default)]
    pub onboarded: Option<bool>,
}
