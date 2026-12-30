package io.github.vkardin.koly.widget

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.DashPathEffect
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.os.Build
import androidx.core.content.res.ResourcesCompat
import androidx.core.graphics.createBitmap
import io.github.vkardin.koly.core.model.DAY_MINUTES
import io.github.vkardin.koly.core.model.DIAL_MINUTES
import io.github.vkardin.koly.core.model.PlaceStatus
import io.github.vkardin.koly.core.model.PowerState
import io.github.vkardin.koly.core.model.Segment
import io.github.vkardin.koly.core.model.changeLabels
import io.github.vkardin.koly.core.model.dialParts
import io.github.vkardin.koly.core.model.formatHm
import io.github.vkardin.koly.core.ui.R as UiR
import kotlin.math.cos
import kotlin.math.min
import kotlin.math.sin

/** Colors for widget drawings, as ARGB ints. */
data class WidgetPalette(
    val on: Int,
    val off: Int,
    val maybeBase: Int,
    val maybeStripe: Int,
    val track: Int,
    val marker: Int,
) {
    companion object {
        /** Dark substrate of the "Картки" style. */
        val CARDS = WidgetPalette(
            on = 0xFFFFC24A.toInt(),
            off = 0xFF2A3350.toInt(),
            maybeBase = 0xFF2A3350.toInt(),
            maybeStripe = 0xFF8A6A2B.toInt(),
            track = 0xFF222A40.toInt(),
            marker = 0xFFF4F6FB.toInt(),
        )

        /** "Мінімал": wallpaper colors on Android 12+, the amber of "light on" stays. */
        fun minimal(context: Context, dark: Boolean): WidgetPalette {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
                return if (dark) CARDS else CARDS.copy(off = 0xFF3A4463.toInt(), maybeBase = 0xFF3A4463.toInt(), track = 0x33141A2B, marker = 0xFF141A2B.toInt())
            }
            fun c(id: Int) = context.getColor(id)
            val off = if (dark) c(android.R.color.system_accent2_700) else c(android.R.color.system_accent2_600)
            return WidgetPalette(
                on = 0xFFFFC24A.toInt(),
                off = off,
                maybeBase = off,
                maybeStripe = if (dark) c(android.R.color.system_accent1_300) else c(android.R.color.system_accent1_400),
                track = if (dark) c(android.R.color.system_neutral1_800) else c(android.R.color.system_neutral1_100),
                marker = if (dark) c(android.R.color.system_neutral1_10) else c(android.R.color.system_neutral1_900),
            )
        }
    }
}

object WidgetBitmaps {
    private fun paint(color: Int) = Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = color }

    private fun hatch(canvas: Canvas, rect: RectF, p: WidgetPalette, step: Float) {
        canvas.drawRect(rect, paint(p.maybeBase))
        canvas.save()
        canvas.clipRect(rect)
        val stripe = paint(p.maybeStripe)
        var x = rect.left - rect.height()
        while (x < rect.right) {
            val path = Path().apply {
                moveTo(x, rect.bottom)
                lineTo(x + step / 2, rect.bottom)
                lineTo(x + step / 2 + rect.height(), rect.top)
                lineTo(x + rect.height(), rect.top)
                close()
            }
            canvas.drawPath(path, stripe)
            x += step
        }
        canvas.restore()
    }

    /** The schedule from before an emergency: the same picture, paler, over a solid disc where the clock has one. */
    fun faded(source: Bitmap, disc: Int? = null): Bitmap {
        val bmp = createBitmap(source.width, source.height)
        val canvas = Canvas(bmp)
        if (disc != null) canvas.drawCircle(bmp.width / 2f, bmp.height / 2f, min(bmp.width, bmp.height) / 2f, paint(disc))
        canvas.drawBitmap(source, 0f, 0f, Paint().apply { alpha = 178 })
        return bmp
    }

    /** Horizontal day strip with an optional "now" marker. */
    fun bar(segments: List<Segment>, nowMinutes: Double?, width: Int, height: Int, p: WidgetPalette, density: Float): Bitmap {
        val w = width.coerceAtLeast(1)
        val h = height.coerceAtLeast(1)
        val bmp = createBitmap(w, h)
        val canvas = Canvas(bmp)
        val markerPad = if (nowMinutes != null) 3 * density else 0f
        val barRect = RectF(0f, markerPad, w.toFloat(), h - markerPad)
        val radius = min(barRect.height() / 2, 6 * density)
        canvas.save()
        canvas.clipPath(Path().apply { addRoundRect(barRect, radius, radius, Path.Direction.CW) })
        for (s in segments) {
            val r = RectF(w * s.start / DAY_MINUTES.toFloat(), barRect.top, w * s.end / DAY_MINUTES.toFloat(), barRect.bottom)
            when (s.state) {
                PowerState.ON -> canvas.drawRect(r, paint(p.on))
                PowerState.OFF -> canvas.drawRect(r, paint(p.off))
                PowerState.MAYBE -> hatch(canvas, r, p, 5 * density)
            }
        }
        canvas.restore()
        if (nowMinutes != null) {
            val x = (w * nowMinutes / DAY_MINUTES).toFloat()
            val m = 1.5f * density
            canvas.drawRoundRect(RectF(x - m, 0f, x + m, h.toFloat()), m, m, paint(p.marker))
        }
        return bmp
    }

    /** Day strip with the real moments of change written below it. */
    fun barWithLabels(
        segments: List<Segment>,
        nowMinutes: Double?,
        width: Int,
        height: Int,
        p: WidgetPalette,
        density: Float,
        labelColor: Int,
    ): Bitmap {
        val w = width.coerceAtLeast(1)
        val h = height.coerceAtLeast(1)
        val textSize = 10 * density
        val barHeight = (h - textSize - 4 * density).toInt().coerceAtLeast(4)
        val bmp = createBitmap(w, h)
        val canvas = Canvas(bmp)
        canvas.drawBitmap(bar(segments, nowMinutes, w, barHeight, p, density), 0f, 0f, null)
        val text = paint(labelColor).apply { this.textSize = textSize }
        val baseline = h - 2 * density
        var lastRight = -1f
        val labels = listOf(Pair(0, "00:00")) + changeLabels(segments).map { it.center to it.text }
        labels.forEachIndexed { i, (minutes, label) ->
            val tw = text.measureText(label)
            val x = if (i == 0) 0f else (w * minutes / DAY_MINUTES.toFloat() - tw / 2).coerceIn(0f, w - tw)
            if (x >= lastRight + 4 * density) {
                text.alpha = if (i == 0) 150 else 255
                canvas.drawText(label, x, baseline, text)
                lastRight = x + tw
            }
        }
        return bmp
    }

    /**
     * The clock without its hands: an ordinary face and the next twelve hours around it.
     * A small widget has room only for the ring and four numbers, a large one also names the times.
     */
    fun clock(context: Context, status: PlaceStatus, nowMinutes: Double, size: Int, large: Boolean, p: ClockPalette, disc: Boolean): Bitmap {
        val s = size.coerceAtLeast(1)
        val u = s / 360f
        val bmp = createBitmap(s, s)
        val canvas = Canvas(bmp)
        val c = s / 2f
        val ring = (if (large) 106f else 150f) * u
        val pen = (if (large) 30f else 40f) * u
        fun deg(m: Double) = (m / DIAL_MINUTES * 360.0).toFloat()
        fun at(d: Float, r: Float): Pair<Float, Float> {
            val a = Math.toRadians(d - 90.0)
            return c + r * cos(a).toFloat() to c + r * sin(a).toFloat()
        }
        fun line(d: Float, r0: Float, r1: Float, width: Float, color: Int) {
            val (x0, y0) = at(d, r0)
            val (x1, y1) = at(d, r1)
            canvas.drawLine(x0, y0, x1, y1, paint(color).apply { strokeWidth = width })
        }
        fun text(value: String, x: Float, y: Float, sizeUnits: Float, color: Int, align: Paint.Align = Paint.Align.CENTER) {
            val t = paint(color).apply {
                textSize = sizeUnits * u
                textAlign = align
                typeface = ResourcesCompat.getFont(context, UiR.font.geologica_semibold)
            }
            canvas.drawText(value, x, y - (t.ascent() + t.descent()) / 2, t)
        }
        fun stroke(color: Int) = paint(color).apply { style = Paint.Style.STROKE; strokeWidth = pen }

        // On a widget that already has a background of its own only the ring is drawn.
        if (disc) canvas.drawCircle(c, c, c, paint(p.ground))
        canvas.drawCircle(c, c, ring - pen / 2 - 1.5f * u, paint(p.face))
        canvas.drawCircle(c, c, ring, stroke(p.track))
        val oval = RectF(c - ring, c - ring, c + ring, c + ring)
        val parts = status.dialParts(nowMinutes)
        for (part in parts) {
            val color = when (part.state) {
                PowerState.ON -> p.on
                PowerState.OFF -> p.off
                PowerState.MAYBE -> p.maybe
            }
            val brush = stroke(color)
            if (part.state == PowerState.MAYBE) brush.pathEffect = DashPathEffect(floatArrayOf(5 * u, 5 * u), 0f)
            canvas.drawArc(oval, deg(part.from) - 90f, deg(part.to - part.from), false, brush)
        }
        var last = Double.NEGATIVE_INFINITY
        for (part in parts) {
            if (part.current) continue
            val d = deg(part.from) % 360f
            line(d, ring - pen / 2, ring + pen / 2, 3.5f * u, p.ground)
            if (!large || part.from - last < 45) continue
            last = part.from
            val (x, y) = at(d, ring + pen / 2 + 5 * u)
            val side = sin(Math.toRadians(d.toDouble()))
            text(formatHm(part.from.toInt()), x, y, 18f, p.ink, if (side > 0.3) Paint.Align.LEFT else if (side < -0.3) Paint.Align.RIGHT else Paint.Align.CENTER)
        }
        line(deg(nowMinutes), ring - pen / 2 - 3 * u, ring + pen / 2 + 3 * u, 5f * u, p.ink)
        val edge = ring - pen / 2 - 5 * u
        for (i in 0 until 12) line(i * 30f, edge - (if (i % 3 == 0) 11 else 7) * u, edge, (if (large) 2.4f else 3.4f) * u, p.ink)
        for (i in 1..12) {
            if (!large && i % 3 != 0) continue
            val (x, y) = at(i * 30f, edge - (if (large) 24 else 29) * u)
            text(i.toString(), x, y, if (large) 18f else 32f, p.ink)
        }
        return bmp
    }

    /** The mark as a small lamp: Є whose filament shows whether there is power (see PlaceStatus.filamentShare). */
    fun mark(state: PowerState, share: Float, size: Int, lit: Boolean, arc: Int? = null): Bitmap {
        val s = size.coerceAtLeast(1)
        val u = s / 64f
        val bmp = createBitmap(s, s)
        val canvas = Canvas(bmp)
        fun stroke(color: Int) = paint(color).apply { style = Paint.Style.STROKE; strokeWidth = 8.5f * u; strokeCap = Paint.Cap.ROUND }
        val mark = arc ?: 0xFF5B6B96.toInt()
        canvas.drawArc(RectF(8 * u, 8 * u, 56 * u, 56 * u), -53f, -254f, false, stroke(if (lit) 0xFF1D1400.toInt() else mark))
        val on = state == PowerState.ON
        if (!on) canvas.drawLine(18 * u, 32 * u, 42 * u, 32 * u, stroke(mark).apply { alpha = 128 })
        val bar = stroke(if (lit) 0xFFFFFFFF.toInt() else if (on) 0xFFFFC24A.toInt() else 0xFFE8872B.toInt())
        if (!on) bar.alpha = (255 * (0.2f + 0.8f * share)).toInt().coerceIn(0, 255)
        canvas.drawLine(18 * u, 32 * u, 42 * u, 32 * u, bar)
        return bmp
    }
}

/** Colours of the clock widget: amber while there is power, the night card while there is none. */
data class ClockPalette(val ground: Int, val face: Int, val ink: Int, val on: Int, val off: Int, val maybe: Int, val track: Int) {
    companion object {
        val LIT = ClockPalette(0xFFFFC65A.toInt(), 0xFFFFE1A0.toInt(), 0xFF1D1400.toInt(), 0xFFFFF8E8.toInt(), 0xFF2A3350.toInt(), 0xFF7A5A14.toInt(), 0xFFE0A22E.toInt())
        val DARK = ClockPalette(0xFF171E30.toInt(), 0xFF222C47.toInt(), 0xFFF4F6FB.toInt(), 0xFFFFC24A.toInt(), 0xFF3A4670.toInt(), 0xFF8A6A2B.toInt(), 0xFF222A40.toInt())
        val LIGHT = ClockPalette(0xFFFFFFFF.toInt(), 0xFFF4F5F9.toInt(), 0xFF1D1400.toInt(), 0xFFFFC24A.toInt(), 0xFF3A4463.toInt(), 0xFFD9A33A.toInt(), 0xFFE3E6EF.toInt())
    }
}
