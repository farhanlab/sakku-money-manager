package com.sakku.app.widget

/**
 * Jembatan JNI ke Rust core. Semua penulisan data (validasi, ledger, simpan
 * atomik + .bak, snapshot widget) tetap dilakukan oleh Rust core.
 */
object WidgetNative {
  init {
    System.loadLibrary("sakku_lib")
  }

  @JvmStatic
  external fun widgetDisplay(dataDir: String, hidden: Boolean): String

  @JvmStatic
  external fun widgetOptions(dataDir: String): String

  @JvmStatic
  external fun widgetSaveTransaction(
    dataDir: String,
    kind: String,
    amount: Long,
    walletId: String,
    categoryId: String,
    note: String,
  ): String
}
