package io.github.vkardin.koly.core.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.em
import io.github.vkardin.koly.core.model.DIAL_MINUTES
import io.github.vkardin.koly.core.model.PlaceStatus
import io.github.vkardin.koly.core.model.PowerState
import io.github.vkardin.koly.core.model.dialParts
import io.github.vkardin.koly.core.model.formatHm
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

/**
 * An ordinary clock: the hands show the time in Kyiv, the ring around it the next twelve hours.
 * Where the hour hand meets a dark stretch the power goes off; the times stand outside the ring,
 * the length of every stretch inside it.
 */
@Composable
fun PowerClock(status: PlaceStatus, nowMinutes: Double, modifier: Modifier = Modifier) {
    val c = LocalKolyColors.current
    val ctx = LocalContext.current
    val measurer = rememberTextMeasurer(cacheSize = 32)
    val lit = status.state == PowerState.ON
    val face = if (lit) Color(0xFFFFE1A0) else if (c.dark) Color(0xFF222C47) else Color(0xFFF4F5F9)
    val ringOn = if (lit) Color(0xFFFFF8E8) else Color(0xFFFFC24A)
    val ringOff = if (lit) Color(0xFF2A3350) else if (c.dark) Color(0xFF3A4670) else c.off
    val ringMaybe = if (lit) Color(0xFF7A5A14) else c.maybeStripe
    val track = if (lit) Color(0xFFE0A22E) else c.track
    val ink = c.text
    val description = remember(status, nowMinutes.toInt()) { formatHm(nowMinutes.toInt()) + ". " + KolyText.describeSegments(ctx, status.today) }
    Canvas(modifier.fillMaxWidth().aspectRatio(360f / 292f).semantics { contentDescription = description }) {
        // Everything is laid out on a 360-wide sheet, the text too: the drawing never falls apart at large type.
        val u = size.width / 360f
        val center = Offset(180f * u, 146f * u)
        val ring = 112f * u
        val pen = 28f * u
        fun deg(m: Double) = (m / DIAL_MINUTES * 360.0).toFloat()
        fun at(d: Float, r: Float): Offset {
            val a = (d - 90f) * PI.toFloat() / 180f
            return Offset(center.x + r * u * cos(a), center.y + r * u * sin(a))
        }
        fun text(value: String, sizeUnits: Float, color: Color, family: androidx.compose.ui.text.font.FontFamily): TextLayoutResult =
            measurer.measure(value, TextStyle(color = color, fontFamily = family, fontWeight = FontWeight.SemiBold, fontSize = (sizeUnits * u).toSp(), letterSpacing = (-0.02).em))

        drawCircle(face, 97f * u, center)
        drawCircle(track, ring, center, style = Stroke(pen))
        val parts = status.dialParts(nowMinutes)
        val box = Offset(center.x - ring, center.y - ring)
        for (p in parts) {
            val color = when (p.state) {
                PowerState.ON -> ringOn
                PowerState.OFF -> ringOff
                PowerState.MAYBE -> ringMaybe
            }
            val dashes = if (p.state == PowerState.MAYBE) PathEffect.dashPathEffect(floatArrayOf(4f * u, 4f * u)) else null
            drawArc(color, deg(p.from) - 90f, deg(p.to - p.from), false, box, Size(ring * 2, ring * 2), style = Stroke(pen, pathEffect = dashes))
        }
        for (p in parts) {
            val length = p.length
            if (p.current || length == null || p.state == PowerState.MAYBE) continue
            val t = text(ctx.getString(R.string.hours_short, KolyText.hours(length)), 13f, if (p.state == PowerState.ON) Color(0xFF1D1400) else Color(0xFFF4F6FB), Onest)
            if ((p.to - p.from) / DIAL_MINUTES * 2 * PI * ring < t.size.width + 10f * u) continue
            // Along the ring; on the lower half turned over, so that it is never upside down.
            val mid = deg((p.from + p.to) / 2) % 360f
            val spot = at(mid, 112f)
            rotate(if (mid > 90f && mid < 270f) mid + 180f else mid, spot) { drawText(t, topLeft = Offset(spot.x - t.size.width / 2f, spot.y - t.size.height / 2f)) }
        }
        val back = if (lit) Color(0xFFFFC65A) else c.night
        var last = Double.NEGATIVE_INFINITY
        for (p in parts) {
            if (p.current || p.from - last < 45) continue
            last = p.from
            val d = deg(p.from) % 360f
            drawLine(back, at(d, 96f), at(d, 128f), 3f * u)
            val t = text(formatHm(p.from.toInt()), 16f, ink, Geologica)
            val spot = at(d, 133f)
            val side = sin(d * PI.toFloat() / 180f)
            val x = if (kotlin.math.abs(side) < 0.3f) spot.x - t.size.width / 2f else if (side > 0) spot.x else spot.x - t.size.width
            drawText(t, topLeft = Offset(x, spot.y - t.size.height / 2f))
        }
        drawLine(ink, at(deg(nowMinutes), 94f), at(deg(nowMinutes), 130f), 4f * u)
        for (i in 0 until 60) {
            val big = i % 5 == 0
            drawLine(ink.copy(alpha = if (big) 0.8f else 0.3f), at(i * 6f, 92f), at(i * 6f, if (big) 85f else 89f), (if (big) 2f else 1.2f) * u)
        }
        for (i in 1..12) {
            val t = text(i.toString(), 17f, ink, Geologica)
            val spot = at(i * 30f, 72f)
            drawText(t, topLeft = Offset(spot.x - t.size.width / 2f, spot.y - t.size.height / 2f))
        }
        hand(ink, center, at(deg(nowMinutes), 50f), 9f * u)
        hand(ink, center, at((nowMinutes % 60 * 6).toFloat(), 80f), 4.5f * u)
        drawCircle(ink, 6f * u, center)
    }
}

private fun DrawScope.hand(color: Color, from: Offset, to: Offset, width: Float) = drawLine(color, from, to, width, StrokeCap.Round)
