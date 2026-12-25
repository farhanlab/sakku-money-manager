package com.sakku.app.widget.render

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import com.sakku.app.widget.widgetSp
import kotlin.math.max

private val ACCENT_INK = Color.parseColor("#111111")
private val LENS_BLUE = Color.parseColor("#6CB4FF")
private val GLINT = Color.parseColor("#FFFFFF")

internal fun newBitmap(context: Context, widthPx: Int, heightPx: Int): Bitmap {
  val metrics = context.resources.displayMetrics
  val bitmap = Bitmap.createBitmap(max(1, widthPx), max(1, heightPx), Bitmap.Config.ARGB_8888)
  bitmap.density = metrics.densityDpi
  return bitmap
}

internal fun fillPaint(color: Int): Paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
  style = Paint.Style.FILL
  this.color = color
}

internal fun strokePaint(color: Int, widthPx: Float): Paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
  style = Paint.Style.STROKE
  this.color = color
  strokeWidth = widthPx
  strokeJoin = Paint.Join.ROUND
  strokeCap = Paint.Cap.ROUND
}

internal fun textPaint(
  context: Context,
  color: Int,
  sizeSp: Float,
  typeface: Typeface,
): Paint =
  Paint(Paint.ANTI_ALIAS_FLAG).apply {
    this.color = color
    textSize = context.widgetSp(sizeSp)
    this.typeface = typeface
    textAlign = Paint.Align.LEFT
  }

internal fun drawTextCentered(
  canvas: Canvas,
  text: String,
  centerX: Float,
  centerY: Float,
  paint: Paint,
) {
  val fm = paint.fontMetrics
  val baseline = centerY - (fm.ascent + fm.descent) / 2f
  // Paint memakai Align.LEFT untuk teks rata kiri; kurangi setengah lebar agar benar-benar tengah.
  val startX = centerX - paint.measureText(text) / 2f
  canvas.drawText(text, startX, baseline, paint)
}

internal fun drawTextLeft(canvas: Canvas, text: String, x: Float, centerY: Float, paint: Paint) {
  val fm = paint.fontMetrics
  val baseline = centerY - (fm.ascent + fm.descent) / 2f
  canvas.drawText(text, x, baseline, paint)
}

internal fun drawNeoBox(
  canvas: Canvas,
  left: Float,
  top: Float,
  right: Float,
  bottom: Float,
  radius: Float,
  fill: Int,
  border: Int,
  borderWidth: Float,
  shadow: Int,
  shadowOffset: Float,
) {
  if (shadowOffset > 0f) {
    canvas.drawRoundRect(
      RectF(left + shadowOffset, top + shadowOffset, right + shadowOffset, bottom + shadowOffset),
      radius,
      radius,
      fillPaint(shadow),
    )
  }
  canvas.drawRoundRect(RectF(left, top, right, bottom), radius, radius, fillPaint(fill))
  if (borderWidth > 0f) {
    val inset = borderWidth / 2f
    canvas.drawRoundRect(
      RectF(left + inset, top + inset, right - inset, bottom - inset),
      max(0f, radius - inset),
      max(0f, radius - inset),
      strokePaint(border, borderWidth),
    )
  }
}

internal fun drawSunglasses(canvas: Canvas, centerX: Float, centerY: Float, widthPx: Float) {
  // Stiker kacamata hitam miring 5°, viewBox 56x44.
  val heightPx = widthPx * 44f / 56f
  canvas.save()
  canvas.rotate(5f, centerX, centerY)
  val left = centerX - widthPx / 2f
  val top = centerY - heightPx / 2f
  val sx = widthPx / 56f
  val sy = heightPx / 44f
  fun px(v: Float) = left + v * sx
  fun py(v: Float) = top + v * sy
  val strokeScale = (sx + sy) / 2f
  val ink = ACCENT_INK

  val backPaint = fillPaint(ink)
  canvas.drawRoundRect(RectF(px(7f), py(15f), px(26f), py(30f)), 4f * sx, 4f * sx, backPaint)
  canvas.drawRoundRect(RectF(px(32f), py(15f), px(51f), py(30f)), 4f * sx, 4f * sx, backPaint)
  canvas.drawLine(px(3f), py(14f), px(53f), py(14f), strokePaint(ink, 3.5f * strokeScale))

  val lensFill = fillPaint(LENS_BLUE)
  val lensStroke = strokePaint(ink, 2.5f * strokeScale)
  val leftLens = RectF(px(4f), py(12f), px(23f), py(27f))
  val rightLens = RectF(px(29f), py(12f), px(48f), py(27f))
  canvas.drawRoundRect(leftLens, 4f * sx, 4f * sx, lensFill)
  canvas.drawRoundRect(leftLens, 4f * sx, 4f * sx, lensStroke)
  canvas.drawRoundRect(rightLens, 4f * sx, 4f * sx, lensFill)
  canvas.drawRoundRect(rightLens, 4f * sx, 4f * sx, lensStroke)
  canvas.drawLine(px(8f), py(16f), px(12f), py(21f), strokePaint(GLINT, 2.5f * strokeScale))
  canvas.drawLine(px(33f), py(16f), px(37f), py(21f), strokePaint(GLINT, 2.5f * strokeScale))
  canvas.drawLine(px(23f), py(17f), px(29f), py(17f), strokePaint(ink, 3f * strokeScale))
  canvas.restore()
}
