package com.sakku.app.widget

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.SystemClock

/**
 * Privasi widget 100% terpisah dari privasi aplikasi. Disimpan di
 * SharedPreferences khusus widget, default tersembunyi.
 */
object WidgetPrivacy {
  private const val PREFS_NAME = "sakku_widget_prefs"
  private const val KEY_HIDDEN = "widget_privacy_hidden"
  private const val TOGGLE_DEBOUNCE_MS = 350L

  private var lastToggleAt = 0L

  fun isHidden(context: Context): Boolean =
    context
      .applicationContext
      .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      .getBoolean(KEY_HIDDEN, true)

  fun setHidden(context: Context, hidden: Boolean) {
    context
      .applicationContext
      .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      .edit()
      .putBoolean(KEY_HIDDEN, hidden)
      .apply()
  }

  fun reset(context: Context) {
    setHidden(context, true)
    lastToggleAt = 0L
  }

  /** Balik status privasi widget dengan debounce 350ms; true jika berubah. */
  fun toggleWithDebounce(context: Context): Boolean {
    val now = SystemClock.elapsedRealtime()
    if (now - lastToggleAt < TOGGLE_DEBOUNCE_MS) return false
    lastToggleAt = now
    val next = !isHidden(context)
    setHidden(context, next)
    return true
  }
}

/** Aksi tap kartu kuning Total Saldo: toggle privasi widget, bukan buka aplikasi. */
class WidgetPrivacyReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    if (intent?.action != ACTION_TOGGLE_WIDGET_PRIVACY) return
    if (WidgetPrivacy.toggleWithDebounce(context)) {
      SakkuWidgetRenderer.updateAll(context)
    }
  }

  companion object {
    const val ACTION_TOGGLE_WIDGET_PRIVACY = "com.sakku.app.widget.ACTION_TOGGLE_PRIVACY"
  }
}
