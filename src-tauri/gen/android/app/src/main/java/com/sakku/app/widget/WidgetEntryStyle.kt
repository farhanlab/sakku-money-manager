package com.sakku.app.widget

import android.app.Activity
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.Drawable
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.LayerDrawable
import android.widget.TextView
import com.sakku.app.R
import com.sakku.app.widget.render.WidgetPalette

/** Tema, warna, drawable neo-brutalism, dan tipografi dialog popup widget. */
internal class WidgetEntryStyle(private val activity: Activity) {
  // Teks di atas warna aksen selalu #111111 di kedua tema.
  val accentInk = Color.parseColor("#111111")
  val coral = Color.parseColor("#FF6B6B")
  val mint = Color.parseColor("#6BE585")
  val yellow = Color.parseColor("#FFD93D")
  val blush = Color.parseColor("#FFD6D2")

  var surface = Color.parseColor("#FFF6E5")
    private set
  var ink = Color.parseColor("#111111")
    private set
  var container = Color.parseColor("#FFFFFF")
    private set
  var muted = Color.parseColor("#4A453C")
    private set
  var errorColor = Color.parseColor("#B00020")
    private set

  val spaceBold: Typeface by lazy { activity.resources.getFont(R.font.space_grotesk_bold) }
  val jakartaSemi: Typeface by lazy { activity.resources.getFont(R.font.plus_jakarta_sans_semibold) }

  fun dp(value: Float): Float = activity.widgetDp(value)

  fun dpInt(value: Number): Int = dp(value.toFloat()).toInt()

  fun applyTheme(themeMode: String) {
    val palette = WidgetPalette.of(activity, themeMode)
    surface = palette.bg
    ink = palette.ink
    container = palette.container
    muted = palette.muted
    errorColor = if (palette.dark) Color.parseColor("#FFB4AB") else Color.parseColor("#B00020")
  }

  fun neoBackground(
    fill: Int,
    radiusDp: Float,
    strokeDp: Float = 2.5f,
    shadowDp: Float = 3f,
  ): Drawable {
    val radius = dp(radiusDp)
    val stroke = dpInt(strokeDp).coerceAtLeast(1)
    val shadow = dpInt(shadowDp)
    val shadowShape = GradientDrawable().apply {
      shape = GradientDrawable.RECTANGLE
      setColor(ink)
      cornerRadius = radius
    }
    val mainShape = GradientDrawable().apply {
      shape = GradientDrawable.RECTANGLE
      setColor(fill)
      cornerRadius = radius
      setStroke(stroke, ink)
    }
    val layer = LayerDrawable(arrayOf<Drawable>(shadowShape, mainShape))
    if (shadow > 0) {
      layer.setLayerInset(0, shadow, shadow, 0, 0)
      layer.setLayerInset(1, 0, 0, shadow, shadow)
    }
    return layer
  }

  fun textView(
    text: String,
    sizeSp: Float,
    bold: Boolean = true,
    color: Int = ink,
  ): TextView = TextView(activity).apply {
    this.text = text
    textSize = sizeSp
    setTextColor(color)
    includeFontPadding = false
    maxLines = 1
    setTypeface(if (bold) spaceBold else jakartaSemi)
  }
}
