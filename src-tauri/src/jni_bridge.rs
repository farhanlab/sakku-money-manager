#![cfg(target_os = "android")]
//! Jembatan JNI untuk data tampilan dan aksi tulis widget Android.
//! Semua penulisan data tetap melewati Rust core dan Storage::save atomik.

use crate::core_state::shared;
use crate::widget;
use jni::objects::{JClass, JString};
use jni::sys::{jboolean, jlong, jstring};
use jni::JNIEnv;
use serde_json::json;
use std::path::PathBuf;

fn json_error(message: impl ToString) -> String {
    json!({ "ok": false, "error": message.to_string() }).to_string()
}

fn read_jstring(env: &mut JNIEnv, value: &JString) -> Result<String, String> {
    let java_str = env.get_string(value).map_err(|e| e.to_string())?;
    Ok(java_str.into())
}

fn return_json(env: &JNIEnv, payload: String) -> jstring {
    match env.new_string(payload) {
        Ok(value) => value.into_raw(),
        Err(_) => std::ptr::null_mut(),
    }
}

#[no_mangle]
pub extern "system" fn Java_com_sakku_app_widget_WidgetNative_widgetOptions<'local>(
    mut env: JNIEnv<'local>,
    _class: JClass<'local>,
    data_dir: JString<'local>,
) -> jstring {
    let result = (|| -> Result<String, String> {
        let dir = read_jstring(&mut env, &data_dir)?;
        let core = shared(PathBuf::from(dir)).map_err(|e| e.to_string())?;
        let guard = core
            .lock()
            .map_err(|_| "Kunci data tidak tersedia.".to_string())?;
        let raw = widget::widget_options_json(&guard.data).map_err(|e| e.to_string())?;
        let mut value: serde_json::Value =
            serde_json::from_str(&raw).map_err(|e| e.to_string())?;
        value["ok"] = json!(true);
        Ok(value.to_string())
    })();
    return_json(&env, result.unwrap_or_else(json_error))
}

#[no_mangle]
pub extern "system" fn Java_com_sakku_app_widget_WidgetNative_widgetDisplay<'local>(
    mut env: JNIEnv<'local>,
    _class: JClass<'local>,
    data_dir: JString<'local>,
    hidden: jboolean,
) -> jstring {
    let result = (|| -> Result<String, String> {
        let dir = read_jstring(&mut env, &data_dir)?;
        let core = shared(PathBuf::from(dir)).map_err(|e| e.to_string())?;
        let guard = core
            .lock()
            .map_err(|_| "Kunci data tidak tersedia.".to_string())?;
        let raw = widget::widget_display_json(&guard.data, hidden != 0)
            .map_err(|e| e.to_string())?;
        let mut value: serde_json::Value =
            serde_json::from_str(&raw).map_err(|e| e.to_string())?;
        value["ok"] = json!(true);
        Ok(value.to_string())
    })();
    return_json(&env, result.unwrap_or_else(json_error))
}

#[allow(clippy::too_many_arguments)]
#[no_mangle]
pub extern "system" fn Java_com_sakku_app_widget_WidgetNative_widgetSaveTransaction<'local>(
    mut env: JNIEnv<'local>,
    _class: JClass<'local>,
    data_dir: JString<'local>,
    kind: JString<'local>,
    amount: jlong,
    wallet_id: JString<'local>,
    category_id: JString<'local>,
    note: JString<'local>,
) -> jstring {
    let result = (|| -> Result<String, String> {
        let dir = read_jstring(&mut env, &data_dir)?;
        let kind = read_jstring(&mut env, &kind)?;
        let wallet = read_jstring(&mut env, &wallet_id)?;
        let category = read_jstring(&mut env, &category_id)?;
        let note = read_jstring(&mut env, &note)?;
        let core = shared(PathBuf::from(dir)).map_err(|e| e.to_string())?;
        let mut guard = core
            .lock()
            .map_err(|_| "Kunci data tidak tersedia.".to_string())?;
        let state = &mut *guard;
        let now = chrono::Local::now();
        let message = widget::widget_save_transaction(
            &mut state.data,
            &state.storage,
            &kind,
            amount,
            &wallet,
            &category,
            &note,
            now,
        )
        .map_err(|e| e.to_string())?;
        Ok(json!({ "ok": true, "message": message }).to_string())
    })();
    return_json(&env, result.unwrap_or_else(json_error))
}
