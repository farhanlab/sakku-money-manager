use serde::{Serialize, Serializer};
use thiserror::Error;

#[derive(Debug, Error)]
pub enum SakkuError {
    #[error("{message}")]
    Api { code: &'static str, message: String },
    #[error("Gagal mengakses penyimpanan: {0}")]
    Storage(String),
}

impl SakkuError {
    pub fn api(code: &'static str, message: impl Into<String>) -> Self {
        Self::Api {
            code,
            message: message.into(),
        }
    }

    pub fn code(&self) -> &'static str {
        match self {
            Self::Api { code, .. } => code,
            Self::Storage(_) => "STORAGE_ERROR",
        }
    }
}

impl Serialize for SakkuError {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        use serde::ser::SerializeStruct;
        let mut state = serializer.serialize_struct("SakkuError", 2)?;
        state.serialize_field("code", self.code())?;
        state.serialize_field("message", &self.to_string())?;
        state.end()
    }
}

pub type SakkuResult<T> = Result<T, SakkuError>;

pub fn checked_add(a: i64, b: i64) -> SakkuResult<i64> {
    a.checked_add(b)
        .ok_or_else(|| SakkuError::api("OVERFLOW", "Nominal di luar batas aman."))
}
