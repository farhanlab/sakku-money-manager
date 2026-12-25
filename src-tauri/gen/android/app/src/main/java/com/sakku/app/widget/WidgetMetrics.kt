package com.sakku.app.widget

import android.content.Context
import android.util.TypedValue
import kotlin.math.roundToInt

internal fun Context.widgetDp(value: Float): Float = value * resources.displayMetrics.density

internal fun Context.widgetDpInt(value: Number): Int = widgetDp(value.toFloat()).roundToInt()

internal fun Context.widgetSp(value: Float): Float =
  TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, value, resources.displayMetrics)
