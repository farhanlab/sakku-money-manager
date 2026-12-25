package com.sakku.app.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.os.Build
import android.util.SizeF
import android.widget.RemoteViews
import com.sakku.app.R
import com.sakku.app.widget.render.WidgetCanvasRenderer
import com.sakku.app.widget.render.WidgetPalette
import org.json.JSONObject
import java.io.File
import kotlin.math.abs
import kotlin.math.roundToInt

data class WidgetDisplayData(
  val theme: String,
  val balanceText: String,
  val hidden: Boolean,
  val negative: Boolean,
)

/**
 * Widget 4x2 wide ultra-minimal: hero kuning Total Saldo + tombol - Pengeluaran / + Pemasukan.
 * Tema mengikuti settings.theme aplikasi; privasi widget tersimpan terpisah di
 * SharedPreferences widget (tap kartu kuning untuk toggle).
 */
object SakkuWidgetRenderer {
  const val EXTRA_KIND = "sakku_kind"

  private const val SNAPSHOT_FILE = "widget_snapshot.json"
  private const val HIDDEN_BALANCE = "Rp ••••••"

  private fun readSnapshotTheme(context: Context): String {
    return try {
      val file = File(context.dataDir, SNAPSHOT_FILE)
      if (!file.exists()) return "Light"
      JSONObject(file.readText()).optString("theme", "Light")
    } catch (_: Exception) {
      "Light"
    }
  }

  private fun loadDisplay(context: Context): WidgetDisplayData {
    val hidden = WidgetPrivacy.isHidden(context)
    return try {
      val raw = WidgetNative.widgetDisplay(context.dataDir.absolutePath, hidden)
      val json = JSONObject(raw)
      if (json.optBoolean("ok", false)) {
        val theme = json.optString("theme", "Light")
        if (hidden) {
          // Saat widget tersembunyi, jangan pernah pakai nominal dari payload mana pun.
          WidgetDisplayData(theme, HIDDEN_BALANCE, true, false)
        } else {
          WidgetDisplayData(
            theme = theme,
            balanceText = json.optString("balance_text", HIDDEN_BALANCE),
            hidden = false,
            negative = json.optBoolean("negative", false),
          )
        }
      } else {
        WidgetDisplayData(readSnapshotTheme(context), HIDDEN_BALANCE, true, false)
      }
    } catch (_: Throwable) {
      // JNI gagal: fallback aman tanpa membocorkan nominal.
      WidgetDisplayData(readSnapshotTheme(context), HIDDEN_BALANCE, true, false)
    }
  }

  fun formatRupiah(amount: Long): String {
    val digits = abs(amount).toString()
    val grouped = StringBuilder()
    for (index in digits.indices) {
      if (index > 0 && (digits.length - index) % 3 == 0) grouped.append('.')
      grouped.append(digits[index])
    }
    return if (amount < 0) "- Rp $grouped" else "Rp $grouped"
  }

  private fun resolveWidgetSizeDp(
    context: Context,
    manager: AppWidgetManager,
    widgetId: Int,
    overrideOptions: android.os.Bundle? = null,
  ): Pair<Float, Float> {
    val options = overrideOptions ?: manager.getAppWidgetOptions(widgetId)
    val landscape =
      context.resources.configuration.orientation == Configuration.ORIENTATION_LANDSCAPE
    val minW = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0).toFloat()
    val minH = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 0).toFloat()
    val maxW = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, 0).toFloat()
    val maxH = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0).toFloat()
    // Pemetaan launcher standar:
    // portrait  = MIN_WIDTH x MAX_HEIGHT
    // landscape = MAX_WIDTH x MIN_HEIGHT
    val portraitW = minW
    val portraitH = maxH
    val landscapeW = maxW
    val landscapeH = minH
    val anchorW = if (landscape) landscapeW else portraitW
    val anchorH = if (landscape) landscapeH else portraitH
    val hasAnchor = anchorW >= 160f && anchorH >= 80f
    var widthDp = 0f
    var heightDp = 0f

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      @Suppress("DEPRECATION", "UNCHECKED_CAST")
      val sizes = options.getParcelableArrayList<SizeF>(AppWidgetManager.OPTION_APPWIDGET_SIZES)
      val candidates = sizes
        ?.filter { it.width >= 160f && it.height >= 80f }
        .orEmpty()
      val chosen = when {
        candidates.isEmpty() -> null
        hasAnchor -> candidates.minByOrNull {
          kotlin.math.abs(it.width - anchorW) + kotlin.math.abs(it.height - anchorH)
        }
        // Tanpa anchor: portrait biasanya lebih tinggi, landscape lebih lebar.
        landscape -> candidates.maxByOrNull { it.width }
        else -> candidates.maxByOrNull { it.height }
      }
      if (chosen != null) {
        widthDp = chosen.width
        heightDp = chosen.height
      }
    }

    if (widthDp <= 0f || heightDp <= 0f) {
      val preferredW = if (landscape) landscapeW else portraitW
      val preferredH = if (landscape) landscapeH else portraitH
      val fallbackW = if (landscape) portraitW else landscapeW
      val fallbackH = if (landscape) portraitH else landscapeH
      when {
        preferredW >= 160f && preferredH >= 80f -> {
          widthDp = preferredW
          heightDp = preferredH
        }
        fallbackW >= 160f && fallbackH >= 80f -> {
          widthDp = fallbackW
          heightDp = fallbackH
        }
      }
    }

    if (widthDp <= 0f) widthDp = 320f
    if (heightDp <= 0f) heightDp = 140f
    return widthDp.coerceIn(180f, 720f) to heightDp.coerceIn(90f, 420f)
  }

  private fun privacyToggleIntent(context: Context): PendingIntent {
    val intent = Intent(context, WidgetPrivacyReceiver::class.java).apply {
      action = WidgetPrivacyReceiver.ACTION_TOGGLE_WIDGET_PRIVACY
    }
    return PendingIntent.getBroadcast(
      context,
      5000,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }

  private fun entryIntent(context: Context, kind: String, requestCode: Int): PendingIntent {
    val intent = Intent(context, WidgetEntryActivity::class.java).apply {
      flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_EXCLUDE_FROM_RECENTS
      putExtra(EXTRA_KIND, kind)
    }
    return PendingIntent.getActivity(
      context,
      requestCode,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }

  fun updateMedium(
    context: Context,
    manager: AppWidgetManager,
    widgetId: Int,
    overrideOptions: android.os.Bundle? = null,
  ) {
    val display = loadDisplay(context)
    val renderer = WidgetCanvasRenderer(context, display.theme)

    val (widthDp, heightDp) = resolveWidgetSizeDp(context, manager, widgetId, overrideOptions)
    val widthPx = (widthDp * renderer.density).roundToInt().coerceAtLeast(1)
    val heightPx = (heightDp * renderer.density).roundToInt().coerceAtLeast(1)
    val geometry = renderer.geometry(widthPx, heightPx)

    val views = RemoteViews(context.packageName, R.layout.widget_sakku_medium)
    views.setImageViewBitmap(
      R.id.widget_medium_background,
      renderer.renderBackground(geometry.widthPx, geometry.heightPx),
    )

    // Hero Total Saldo: proporsi mengikuti tinggi slot, klik = toggle privasi widget.
    views.setImageViewBitmap(
      R.id.widget_medium_total,
      renderer.renderHero(
        geometry.contentWidthPx,
        geometry.heroHeightPx,
        display.negative,
        display.balanceText,
        display.hidden,
      ),
    )
    views.setContentDescription(
      R.id.widget_medium_total,
      if (display.hidden) "Total Saldo, saldo tersembunyi" else "Total Saldo",
    )
    views.setOnClickPendingIntent(R.id.widget_medium_total, privacyToggleIntent(context))

    // Tombol - Pengeluaran / + Pemasukan.
    views.setImageViewBitmap(
      R.id.widget_medium_expense,
      renderer.renderActionButton(
        geometry.buttonWidthPx,
        geometry.buttonHeightPx,
        "- Pengeluaran",
        WidgetPalette.accentCoral,
      ),
    )
    views.setImageViewBitmap(
      R.id.widget_medium_income,
      renderer.renderActionButton(
        geometry.buttonWidthPx,
        geometry.buttonHeightPx,
        "+ Pemasukan",
        WidgetPalette.accentMint,
      ),
    )
    views.setOnClickPendingIntent(
      R.id.widget_medium_expense,
      entryIntent(context, "Expense", 1002),
    )
    views.setOnClickPendingIntent(
      R.id.widget_medium_income,
      entryIntent(context, "Income", 1003),
    )

    manager.updateAppWidget(widgetId, views)
  }

  fun updateAll(context: Context) {
    val manager = AppWidgetManager.getInstance(context) ?: return
    val mediumIds = manager.getAppWidgetIds(
      ComponentName(context, SakkuMediumWidgetProvider::class.java),
    )
    mediumIds.forEach { updateMedium(context, manager, it) }
  }
}

/** Satu-satunya provider widget Sakku (4x2 wide). */
class SakkuMediumWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetIds: IntArray,
  ) {
    appWidgetIds.forEach { id -> SakkuWidgetRenderer.updateMedium(context, appWidgetManager, id) }
  }

  override fun onAppWidgetOptionsChanged(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetId: Int,
    newOptions: android.os.Bundle,
  ) {
    SakkuWidgetRenderer.updateMedium(context, appWidgetManager, appWidgetId, newOptions)
  }
}
