package com.sakku.app.widget.render

import android.content.Context
import android.content.res.Configuration
import android.graphics.Color

data class WidgetPalette(
  val dark: Boolean,
  val bg: Int,
  val ink: Int,
  val container: Int,
  val muted: Int,
) {
  companion object {
    fun of(context: Context, themeMode: String?): WidgetPalette {
      val systemNight =
        (context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) ==
          Configuration.UI_MODE_NIGHT_YES
      val dark = when (themeMode?.lowercase()) {
        "dark" -> true
        "light" -> false
        "system" -> systemNight
        else -> systemNight
      }
      return if (dark) {
        WidgetPalette(
          dark = true,
          bg = Color.parseColor("#141414"),
          ink = Color.parseColor("#F5F5F5"),
          container = Color.parseColor("#1F1F1F"),
          muted = Color.parseColor("#B8B8B8"),
        )
      } else {
        WidgetPalette(
          dark = false,
          bg = Color.parseColor("#FFF6E5"),
          ink = Color.parseColor("#111111"),
          container = Color.parseColor("#FFFFFF"),
          muted = Color.parseColor("#4A453C"),
        )
      }
    }
  }
}
