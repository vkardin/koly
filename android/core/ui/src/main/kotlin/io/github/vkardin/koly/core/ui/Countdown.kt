package io.github.vkardin.koly.core.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import io.github.vkardin.koly.core.model.PowerState
import io.github.vkardin.koly.core.model.Segment
import java.time.Duration

/**
 * The countdown with its units: big digits, small "год" and "хв" after them.
 * "2:14" alone reads as minutes and seconds to many people; "2 год 14 хв" cannot be misread.
 */
@Composable
fun CountdownText(
    duration: Duration,
    modifier: Modifier = Modifier,
    color: Color = LocalKolyColors.current.text,
    numberSize: TextUnit = 56.sp,
) {
    val minutes = ((duration.seconds.coerceAtLeast(0) + 59) / 60).toInt()
    val h = minutes / 60
    val m = minutes % 60
    val unitH = stringResource(R.string.unit_h)
    val unitM = stringResource(R.string.unit_m)
    val number = CountdownStyle.copy(fontSize = numberSize, lineHeight = numberSize * 1.08f)
    val unit = SpanStyle(
        fontSize = numberSize * 0.36f,
        fontWeight = FontWeight.SemiBold,
        letterSpacing = 0.sp,
        color = LocalKolyColors.current.textSecondary,
    )
    val text = buildAnnotatedString {
        if (h > 0) {
            append(h.toString())
            withStyle(unit) { append(" $unitH") }
            if (m > 0) append("  ")
        }
        if (m > 0 || h == 0) {
            append(m.toString())
            withStyle(unit) { append(" $unitM") }
        }
    }
    Text(text, style = number, color = color, modifier = modifier, maxLines = 1)
}

/** What each colour of the day strip means: only the states the strips actually show. */
@Composable
fun DayLegend(vararg days: List<Segment>?, modifier: Modifier = Modifier) {
    val c = LocalKolyColors.current
    val present = days.filterNotNull().flatten().map { it.state }.toSet()
    val items = listOf(
        PowerState.ON to R.string.legend_on,
        PowerState.OFF to R.string.legend_off,
        PowerState.MAYBE to R.string.legend_maybe,
    ).filter { it.first in present }
    if (items.size < 2) return
    FlowRow(
        modifier,
        horizontalArrangement = Arrangement.spacedBy(14.dp),
        verticalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        for ((state, label) in items) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Swatch(state)
                Spacer(Modifier.width(6.dp))
                Text(stringResource(label), style = MaterialTheme.typography.labelMedium, color = c.textSecondary)
            }
        }
    }
}

@Composable
private fun Swatch(state: PowerState) {
    val c = LocalKolyColors.current
    when (state) {
        PowerState.MAYBE -> androidx.compose.foundation.Canvas(Modifier.size(12.dp).clip(RoundedCornerShape(3.dp))) {
            drawHatch(androidx.compose.ui.geometry.Rect(androidx.compose.ui.geometry.Offset.Zero, size), c.maybeBase, c.maybeStripe, 4.dp.toPx())
        }
        else -> Box(
            Modifier
                .size(12.dp)
                .clip(RoundedCornerShape(3.dp))
                .background(c.stateColor(state)),
        )
    }
}

/** A caption above the countdown: "до відключення" / "до увімкнення". */
@Composable
fun countdownCaption(next: PowerState?): String = stringResource(
    when (next) {
        PowerState.OFF -> R.string.cd_until_off
        PowerState.MAYBE -> R.string.cd_until_maybe
        else -> R.string.cd_until_on
    },
)
