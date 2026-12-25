mod error;
mod history;
mod models;
mod recap;
mod settings;
mod widget;

pub use error::*;
pub use history::*;
pub use models::*;
pub use recap::*;
pub use settings::*;
pub use widget::*;

pub const SCHEMA_VERSION: u32 = 1;
pub const MAX_TRANSACTION_AMOUNT: i64 = 999_999_999_999;
pub const MAX_NOTE_LENGTH: usize = 200;
pub const MAX_NAME_LENGTH: usize = 30;
pub const MAX_NICKNAME_LENGTH: usize = 40;
pub const VALID_COLORS: [&str; 5] = ["primary", "income", "expense", "transfer", "secondary"];
