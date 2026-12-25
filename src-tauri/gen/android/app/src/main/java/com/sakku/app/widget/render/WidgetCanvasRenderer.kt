package com.sakku.app.widget.render

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import com.sakku.app.R
import com.sakku.app.widget.widgetDp
import com.sakku.app.widget.widgetSp
import kotlin.math.max
import kotlin.math.min

/**
 * Renderer widget 4x2 wide ultra-minimal: tiap komponen adalah Bitmap Canvas
 * sendiri (font asli res/font, border, hard shadow) dengan ukuran mengikuti
 * slot widget sebenarnya agar tidak gepeng/terpotong di launcher mana pun.
 */
class WidgetCanvasRenderer(private val context: Context, themeMode: String?) {
  val density: Float = context.resources.displayMetrics.density
  private val palette: WidgetPalette = WidgetPalette.of(context, themeMode)

  // Teks di atas warna aksen selalu #111111 di kedua mode.
  private val accentInk = Color.parseColor("#111111")
  private val coral = Color.parseColor("#FF6B6B")
  private val yellow = Color.parseColor("#FFD93D")

  private val spaceBold: Typeface = runCatching {
    context.resources.getFont(R.font.space_grotesk_bold)
  }.getOrElse { Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD) }

  private val jakartaSemi: Typeface = runCatching {
    context.resources.getFont(R.font.plus_jakarta_sans_semibold)
  }.getOrElse { Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD) }

  private fun dp(value: Float): Float = context.widgetDp(value)
  private fun sp(value: Float): Float = context.widgetSp(value)

  fun geometry(widthPx: Int, heightPx: Int): WidgetGeometry =
    WidgetLayout.geometry(context, widthPx, heightPx)

  /**
   * Latar bingkai luar: fill tema solid tanpa grid, radius 16dp,
   * border 3dp tinta, hard shadow 4dp di dalam bitmap (clearance 4dp kanan/bawah).
   */
  fun renderBackground(widthPx: Int, heightPx: Int): Bitmap {
    val bitmap = newBitmap(context, widthPx, heightPx)
    val canvas = Canvas(bitmap)
    val clearance = dp(4f)
    val cardRight = max(1f, widthPx - clearance)
    val cardBottom = max(1f, heightPx - clearance)
    val corner = dp(16f)
    val ink = palette.ink

    canvas.drawRoundRect(
      RectF(clearance, clearance, widthPx.toFloat(), heightPx.toFloat()),
      corner,
      corner,
      fillPaint(ink),
    )
    canvas.drawRoundRect(
      RectF(0f, 0f, cardRight, cardBottom),
      corner,
      corner,
      fillPaint(palette.bg),
    )

    val borderWidth = dp(3f)
    val inset = borderWidth / 2f
    canvas.drawRoundRect(
      RectF(inset, inset, cardRight - inset, cardBottom - inset),
      corner - inset,
      corner - inset,
      strokePaint(ink, borderWidth),
    )
    return bitmap
  }

  /**
   * Kartu hero kuning Total Saldo: solid, radius 12dp, border 3dp tinta,
   * hard shadow 3dp tinta dengan clearance 3dp kanan/bawah di dalam bitmap.
   * Ukuran font hanya ditentukan geometri agar konsisten saat toggle privasi.
   */
  fun renderHero(
    widthPx: Int,
    heightPx: Int,
    negative: Boolean,
    balanceText: String,
    hidden: Boolean,
  ): Bitmap {
    val bitmap = newBitmap(context, widthPx, heightPx)
    val canvas = Canvas(bitmap)
    val clearance = dp(3f)
    val shapeRight = max(1f, widthPx - clearance)
    val shapeBottom = max(1f, heightPx - clearance)
    val ink = palette.ink
    drawNeoBox(
      canvas,
      0f,
      0f,
      shapeRight,
      shapeBottom,
      dp(12f),
      yellow,
      ink,
      dp(3f),
      ink,
      clearance,
    )

    val border = dp(3f)
    val innerWidth = max(1f, shapeRight - border * 2f)
    val innerHeight = max(1f, shapeBottom - border * 2f)
    val centerX = shapeRight / 2f

    val labelText = "Total Saldo"
    val pillText = "Minus"
    val hPad = dp(4f)

    var labelSp = 11f
    // Ukuran font dasar SAMA untuk mode tersembunyi & terbuka; hanya geometri hero yang menentukan.
    var balanceSp = 30f
    val minLabelSp = 8f
    val minBalanceSp = 12f

    val labelPaint = textPaint(context, accentInk, labelSp, jakartaSemi)
    val balancePaint = textPaint(context, accentInk, balanceSp, spaceBold)
    val pillPaint = textPaint(context, accentInk, max(7f, labelSp - 2f), jakartaSemi)

    fun updatePaints() {
      labelPaint.textSize = sp(labelSp)
      balancePaint.textSize = sp(balanceSp)
      pillPaint.textSize = sp(max(7f, labelSp - 2f))
    }

    fun textHeight(paint: Paint): Float {
      val fm = paint.fontMetrics
      return fm.descent - fm.ascent
    }

    val verticalGap = max(dp(1.5f), innerHeight * 0.035f)

    fun pillWidth(): Float = pillPaint.measureText(pillText) + dp(6f) * 2f

    fun pillHeight(): Float = textHeight(pillPaint) + dp(3f)

    // Cadangkan tinggi pill Minus selalu agar posisi vertikal label & nominal tidak bergeser.
    fun labelBlockHeight(): Float = max(textHeight(labelPaint), pillHeight())

    fun groupHeight(): Float = labelBlockHeight() + verticalGap + textHeight(balancePaint)

    // Cadangkan lebar label + pill selalu agar ukuran label konsisten di semua status.
    fun labelReservedWidth(): Float =
      labelPaint.measureText(labelText) + dp(4f) + pillWidth()

    updatePaints()
    val maxContentHeight = max(dp(8f), innerHeight - dp(4f))
    while (groupHeight() > maxContentHeight && balanceSp > minBalanceSp) {
      balanceSp -= 0.5f
      updatePaints()
    }
    while (groupHeight() > maxContentHeight && labelSp > minLabelSp) {
      labelSp -= 0.5f
      updatePaints()
    }
    while (labelReservedWidth() > innerWidth - hPad * 2f && labelSp > minLabelSp) {
      labelSp -= 0.5f
      updatePaints()
    }

    val sunglassesWidth = min(dp(28f), max(dp(19f), sp(balanceSp) * 0.92f))
    val sunglassesGap = dp(7f)
    val glassesReserve = sunglassesWidth + sunglassesGap
    val reserve = if (hidden) glassesReserve else 0f

    // Ruang teks yang sama untuk kedua mode: toggle privasi tidak mengubah ukuran font.
    // Jika nominal sangat panjang, kompres horizontal (textScaleX) alih-alih mengecilkan font.
    val textAvailableWidth = max(dp(16f), innerWidth - hPad * 2f - glassesReserve)
    balancePaint.textScaleX = 1f
    val rawBalanceWidth = balancePaint.measureText(balanceText)
    val balanceScale = if (rawBalanceWidth > textAvailableWidth) {
      max(0.45f, textAvailableWidth / rawBalanceWidth)
    } else {
      1f
    }
    balancePaint.textScaleX = balanceScale
    val balanceTextWidth = rawBalanceWidth * balanceScale

    val labelBlock = labelBlockHeight()
    val balanceHeight = textHeight(balancePaint)
    val totalHeight = labelBlock + verticalGap + balanceHeight
    val top = (shapeBottom - totalHeight) / 2f
    val labelCenterY = top + labelBlock / 2f

    if (negative) {
      val labelWidth = labelPaint.measureText(labelText)
      val pWidth = pillWidth()
      val pHeight = pillHeight()
      val gap = dp(4f)
      val groupWidth = labelWidth + gap + pWidth
      val startX = centerX - groupWidth / 2f
      drawTextLeft(canvas, labelText, startX, labelCenterY, labelPaint)
      val pillLeft = startX + labelWidth + gap
      val pillTop = labelCenterY - pHeight / 2f
      drawNeoBox(
        canvas,
        pillLeft,
        pillTop,
        pillLeft + pWidth,
        pillTop + pHeight,
        pHeight / 2f,
        coral,
        ink,
        dp(1.5f),
        ink,
        0f,
      )
      drawTextCentered(canvas, pillText, pillLeft + pWidth / 2f, labelCenterY, pillPaint)
    } else {
      drawTextCentered(canvas, labelText, centerX, labelCenterY, labelPaint)
    }

    val balanceCenterY = top + labelBlock + verticalGap + balanceHeight / 2f
    val groupWidth = balanceTextWidth + reserve
    val startX = centerX - groupWidth / 2f
    drawTextLeft(canvas, balanceText, startX, balanceCenterY, balancePaint)
    if (hidden) {
      drawSunglasses(
        canvas,
        startX + balanceTextWidth + sunglassesGap + sunglassesWidth / 2f,
        balanceCenterY,
        sunglassesWidth,
      )
    }
    return bitmap
  }

  /**
   * Tombol aksi: radius 12dp (bukan kapsul), border 3dp tinta, hard shadow 3dp
   * tinta dengan clearance 3dp kanan/bawah di dalam bitmap. Teks 1 baris auto-fit.
   */
  fun renderActionButton(widthPx: Int, heightPx: Int, label: String, fill: Int): Bitmap {
    val bitmap = newBitmap(context, widthPx, heightPx)
    val canvas = Canvas(bitmap)
    val clearance = dp(3f)
    val shapeRight = max(1f, widthPx - clearance)
    val shapeBottom = max(1f, heightPx - clearance)
    val ink = palette.ink
    drawNeoBox(
      canvas,
      0f,
      0f,
      shapeRight,
      shapeBottom,
      dp(12f),
      fill,
      ink,
      dp(3f),
      ink,
      clearance,
    )

    var sizeSp = 15f
    val textPaint = textPaint(context, accentInk, sizeSp, spaceBold)
    val maxTextWidth = max(dp(12f), shapeRight - dp(14f))
    val maxByHeight = ((shapeBottom - dp(6f)) / sp(1f)).coerceAtLeast(8.5f)
    sizeSp = min(sizeSp, maxByHeight)
    textPaint.textSize = sp(sizeSp)
    while (textPaint.measureText(label) > maxTextWidth && sizeSp > 9.5f) {
      sizeSp -= 0.5f
      textPaint.textSize = sp(sizeSp)
    }
    drawTextCentered(canvas, label, shapeRight / 2f, shapeBottom / 2f, textPaint)
    return bitmap
  }
}
