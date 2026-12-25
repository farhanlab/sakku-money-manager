package com.sakku.app.widget.render

import android.content.Context
import com.sakku.app.R
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

data class WidgetGeometry(
  val widthPx: Int,
  val heightPx: Int,
  val contentWidthPx: Int,
  val heroHeightPx: Int,
  val buttonHeightPx: Int,
  val buttonWidthPx: Int,
)

/**
 * Proporsi internal mengikuti dimensi yang sama dengan layout XML
 * (`res/values/dimens.xml`), sehingga bitmap tidak terdistorsi di launcher.
 */
internal object WidgetLayout {
  fun geometry(context: Context, widthPx: Int, heightPx: Int): WidgetGeometry {
    val res = context.resources
    val contentWidthPx = max(
      1,
      widthPx - res.getDimensionPixelSize(R.dimen.widget_pad_start) -
        res.getDimensionPixelSize(R.dimen.widget_pad_end),
    )
    val innerHeightPx = max(
      1,
      heightPx - res.getDimensionPixelSize(R.dimen.widget_pad_top) -
        res.getDimensionPixelSize(R.dimen.widget_pad_bottom),
    )
    val gapPx = res.getDimensionPixelSize(R.dimen.widget_gap)
    val preferredButtonPx = res.getDimensionPixelSize(R.dimen.widget_button_height)
    val buttonHeightPx = max(1, min(preferredButtonPx, max(1, innerHeightPx - gapPx - 1)))
    val heroHeightPx = max(1, innerHeightPx - gapPx - buttonHeightPx)
    val buttonWidthPx = actionButtonWidthPx(context, contentWidthPx)
    return WidgetGeometry(
      widthPx = widthPx,
      heightPx = heightPx,
      contentWidthPx = contentWidthPx,
      heroHeightPx = heroHeightPx,
      buttonHeightPx = buttonHeightPx,
      buttonWidthPx = buttonWidthPx,
    )
  }

  fun actionButtonWidthPx(context: Context, contentWidthPx: Int): Int {
    val actionGapPx = context.resources.getDimensionPixelSize(R.dimen.widget_action_gap).toFloat()
    return ((contentWidthPx - actionGapPx) / 2f).roundToInt().coerceAtLeast(1)
  }
}
