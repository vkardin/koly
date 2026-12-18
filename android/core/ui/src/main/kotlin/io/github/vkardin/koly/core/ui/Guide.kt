package io.github.vkardin.koly.core.ui

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import io.github.vkardin.koly.core.model.PowerState
import io.github.vkardin.koly.core.model.Segment
import kotlinx.coroutines.launch
import java.time.Duration

private class GuidePage(val title: Int, val body: Int, val sample: @Composable () -> Unit)

/**
 * The short guide: four screens, each with a working piece of the real interface above two lines of text.
 * Shown once after setup (and once to everyone updating to 1.9.0); "Як користуватися" in settings opens it again.
 */
@Composable
fun KolyGuide(onDone: () -> Unit) {
    val pages = listOf(
        GuidePage(R.string.guide_1_title, R.string.guide_1_body) { StatusSample() },
        GuidePage(R.string.guide_2_title, R.string.guide_2_body) { DaySample() },
        GuidePage(R.string.guide_3_title, R.string.guide_3_body) { PlacesSample() },
        GuidePage(R.string.guide_4_title, R.string.guide_4_body) { AlertSample() },
    )
    val pager = rememberPagerState { pages.size }
    val scope = rememberCoroutineScope()
    val c = LocalKolyColors.current
    val last = pager.currentPage == pages.lastIndex
    Dialog(
        onDismissRequest = onDone,
        properties = DialogProperties(usePlatformDefaultWidth = false, decorFitsSystemWindows = false),
    ) {
        SystemBarIcons()
        Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
            Column(Modifier.fillMaxSize().safeDrawingPadding()) {
                Row(
                    Modifier.fillMaxWidth().padding(start = 20.dp, end = 8.dp, top = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        stringResource(R.string.guide_title),
                        style = MaterialTheme.typography.titleMedium,
                        color = c.textSecondary,
                        modifier = Modifier.weight(1f),
                    )
                    if (!last) TextButton(onClick = onDone) { Text(stringResource(R.string.guide_skip)) }
                }
                HorizontalPager(pager, Modifier.weight(1f)) { i ->
                    val p = pages[i]
                    Column(
                        Modifier.fillMaxSize().padding(horizontal = 24.dp),
                        verticalArrangement = Arrangement.Center,
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        Box(
                            Modifier.widthIn(max = 420.dp).fillMaxWidth().heightIn(min = 220.dp),
                            contentAlignment = Alignment.Center,
                        ) { p.sample() }
                        Spacer(Modifier.height(36.dp))
                        Column(Modifier.widthIn(max = 420.dp).fillMaxWidth()) {
                            Text(
                                stringResource(p.title),
                                style = MaterialTheme.typography.headlineSmall,
                                color = c.text,
                                modifier = Modifier.semantics { heading() },
                            )
                            Spacer(Modifier.height(10.dp))
                            Text(stringResource(p.body), style = MaterialTheme.typography.bodyLarge, color = c.textSecondary)
                        }
                    }
                }
                val step = stringResource(R.string.guide_step, pager.currentPage + 1, pages.size)
                Row(
                    Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 16.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Row(
                        Modifier.weight(1f).semantics { contentDescription = step },
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        repeat(pages.size) { i ->
                            val active = i == pager.currentPage
                            val w by animateDpAsState(if (active) 22.dp else 8.dp, label = "dot")
                            val color by animateColorAsState(if (active) MaterialTheme.colorScheme.primary else c.track, label = "dot-color")
                            Box(Modifier.height(8.dp).width(w).clip(CircleShape).background(color))
                        }
                    }
                    Button(
                        onClick = { if (last) onDone() else scope.launch { pager.animateScrollToPage(pager.currentPage + 1) } },
                        modifier = Modifier.heightIn(min = 48.dp),
                    ) { Text(stringResource(if (last) R.string.guide_start else R.string.next)) }
                }
            }
        }
    }
}

// ---- samples: the same components the app uses, with made-up but typical numbers ----

private val sampleDay = listOf(
    Segment(0, 6 * 60, PowerState.ON),
    Segment(6 * 60, 9 * 60, PowerState.OFF),
    Segment(9 * 60, 15 * 60, PowerState.ON),
    Segment(15 * 60, 16 * 60 + 30, PowerState.MAYBE),
    Segment(16 * 60 + 30, 18 * 60, PowerState.ON),
    Segment(18 * 60, 22 * 60, PowerState.OFF),
    Segment(22 * 60, 24 * 60, PowerState.ON),
)

@Composable
private fun StatusSample() {
    val c = LocalKolyColors.current
    KolyCard(Modifier.fillMaxWidth()) {
        Text(stringResource(R.string.widget_preview_place), style = MaterialTheme.typography.bodySmall, color = c.textSecondary)
        Spacer(Modifier.height(10.dp))
        StatusLabel(PowerState.ON)
        Spacer(Modifier.height(12.dp))
        Text(countdownCaption(PowerState.OFF), style = MaterialTheme.typography.bodyMedium, color = c.textSecondary)
        CountdownText(Duration.ofMinutes(134), numberSize = 48.sp)
        Text(stringResource(R.string.widget_preview_change), style = MaterialTheme.typography.bodyLarge, color = c.text)
    }
}

@Composable
private fun DaySample() {
    val c = LocalKolyColors.current
    KolyCard(Modifier.fillMaxWidth()) {
        Text(stringResource(R.string.today), style = MaterialTheme.typography.titleSmall, color = c.textSecondary)
        Spacer(Modifier.height(10.dp))
        DayBar(sampleDay, nowMinutes = 14.0 * 60 + 10)
        Spacer(Modifier.height(12.dp))
        DayLegend(sampleDay)
    }
}

@Composable
private fun PlacesSample() {
    val c = LocalKolyColors.current
    Column(Modifier.fillMaxWidth()) {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilterChip(selected = true, onClick = {}, label = { Text(stringResource(R.string.default_place_label)) })
            FilterChip(selected = false, onClick = {}, label = { Text(stringResource(R.string.guide_sample_work)) })
            FilterChip(
                selected = false,
                onClick = {},
                label = { Text(stringResource(R.string.add)) },
                leadingIcon = { Icon(painterResource(R.drawable.ic_add), contentDescription = null, Modifier.size(18.dp)) },
            )
        }
        Spacer(Modifier.height(12.dp))
        // A street from above: buildings in the colours of the map, one of them picked.
        Box(Modifier.fillMaxWidth().aspectRatio(1.9f).clip(RoundedCornerShape(20.dp)).background(c.card)) {
            Canvas(Modifier.fillMaxSize()) {
                val w = size.width
                val h = size.height
                val road = c.track
                drawRect(road, Offset(0f, h * 0.46f), Size(w, h * 0.08f))
                drawRect(road, Offset(w * 0.55f, 0f), Size(w * 0.05f, h))
                val houses = listOf(
                    Triple(0.06f, 0.10f, true), Triple(0.24f, 0.12f, true), Triple(0.40f, 0.08f, false),
                    Triple(0.66f, 0.10f, true), Triple(0.82f, 0.14f, false),
                    Triple(0.06f, 0.62f, false), Triple(0.24f, 0.64f, true), Triple(0.40f, 0.60f, true),
                    Triple(0.66f, 0.62f, false), Triple(0.82f, 0.60f, true),
                )
                houses.forEachIndexed { i, (x, y, on) ->
                    drawRoundRect(
                        if (on) c.on else c.off,
                        Offset(w * x, h * y),
                        Size(w * 0.12f, h * 0.27f),
                        CornerRadius(4.dp.toPx()),
                    )
                    if (i == 7) {
                        drawRoundRect(
                            c.text,
                            Offset(w * x - 3.dp.toPx(), h * y - 3.dp.toPx()),
                            Size(w * 0.12f + 6.dp.toPx(), h * 0.27f + 6.dp.toPx()),
                            CornerRadius(7.dp.toPx()),
                            style = Stroke(2.dp.toPx()),
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun AlertSample() {
    val c = LocalKolyColors.current
    Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        // A notification, drawn like the system one.
        KolyCard(Modifier.fillMaxWidth()) {
            Row(verticalAlignment = Alignment.Top) {
                Box(
                    Modifier.size(36.dp).clip(CircleShape).background(MaterialTheme.colorScheme.primary.copy(alpha = 0.16f)),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(painterResource(R.drawable.ic_bell), contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(20.dp))
                }
                Spacer(Modifier.width(12.dp))
                Column {
                    Text(
                        stringResource(R.string.n_off_title, stringResource(R.string.default_place_label), 15),
                        style = MaterialTheme.typography.titleSmall,
                        color = c.text,
                    )
                    Text(stringResource(R.string.n_off_body, "18:00", "22:00"), style = MaterialTheme.typography.bodyMedium, color = c.textSecondary)
                }
            }
        }
        // The small widget.
        Row(
            Modifier
                .clip(RoundedCornerShape(24.dp))
                .background(c.card)
                .padding(horizontal = 18.dp, vertical = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            StatusDot(PowerState.ON, size = 14.dp)
            Spacer(Modifier.width(10.dp))
            Column {
                Text(stringResource(R.string.widget_preview_place_short), style = MaterialTheme.typography.labelMedium, color = c.textSecondary)
                Text(stringResource(R.string.widget_preview_until_off), style = MaterialTheme.typography.titleMedium, color = c.text)
            }
        }
    }
}

