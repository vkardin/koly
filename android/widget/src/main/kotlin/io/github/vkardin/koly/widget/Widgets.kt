package io.github.vkardin.koly.widget

import android.appwidget.AppWidgetManager
import android.content.Context
import android.content.res.Configuration
import android.widget.RemoteViews
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.ColorFilter
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.GlanceTheme
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.LocalContext
import androidx.glance.LocalSize
import androidx.glance.action.clickable
import androidx.glance.appwidget.AndroidRemoteViews
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetManager
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.SizeMode
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.appwidget.updateAll
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.ContentScale
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.layout.width
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider
import io.github.vkardin.koly.core.data.PlaceView
import io.github.vkardin.koly.core.model.KyivNow
import io.github.vkardin.koly.core.model.PowerState
import io.github.vkardin.koly.core.model.Segment
import io.github.vkardin.koly.core.model.formatHm
import io.github.vkardin.koly.core.ui.KolyText
import java.time.Instant
import io.github.vkardin.koly.core.ui.R as UiR

/** Refreshes every widget of the app and keeps the minute tick going while widgets exist. */
object KolyWidgets {
    suspend fun updateAll(context: Context) {
        for (w in listOf(CardsSmallWidget(), CardsMediumWidget(), CardsLargeWidget(), RingWidget(), PillWidget(), TextWidget(), NextWidget(), TwoDaysWidget(), RouteWidget())) {
            runCatching { w.updateAll(context) }
        }
        WidgetTicker.schedule(context)
    }
}

// ---------------------------------------------------------------- colors and text

/** Colors of the "Картки" style in its dark and light variants. */
private data class CardStyle(
    val background: Int,
    val badge: Int,
    val row: Int,
    val text: Color,
    val secondary: Color,
    val on: Color,
    val off: Color,
    val maybe: Color,
    val total: Color,
    val warn: Color,
    val palette: WidgetPalette,
) {
    fun state(s: PowerState) = when (s) {
        PowerState.ON -> on
        PowerState.OFF -> off
        PowerState.MAYBE -> maybe
    }

    companion object {
        val DARK = CardStyle(
            background = R.drawable.widget_bg_cards,
            badge = R.drawable.widget_badge_dark,
            row = R.drawable.widget_row_dark,
            text = Color(0xFFF4F6FB),
            secondary = Color(0xFFAEB6CA),
            on = Color(0xFFFFC24A),
            off = Color(0xFFC9D0E4),
            maybe = Color(0xFFE0B860),
            total = Color(0xFFFFC24A),
            warn = Color(0xFFFF8A65),
            palette = WidgetPalette.CARDS,
        )
        val LIGHT = CardStyle(
            background = R.drawable.widget_bg_cards_light,
            badge = R.drawable.widget_badge_light,
            row = R.drawable.widget_row_light,
            text = Color(0xFF141A2B),
            secondary = Color(0xFF545D75),
            on = Color(0xFF8A5A00),
            off = Color(0xFF3A4463),
            maybe = Color(0xFF7A5200),
            total = Color(0xFF8A5A00),
            warn = Color(0xFFB3261E),
            palette = WidgetPalette.CARDS.copy(off = 0xFF3A4463.toInt(), maybeBase = 0xFF3A4463.toInt(), maybeStripe = 0xFFD9A33A.toInt(), track = 0xFFE3E6EF.toInt(), marker = 0xFF141A2B.toInt()),
        )

        /** The widget is a lamp like the card in the app: amber while there is power, in either theme. */
        val LIT = CardStyle(
            background = R.drawable.widget_bg_lit,
            badge = R.drawable.widget_badge_lit,
            row = R.drawable.widget_row_lit,
            text = Color(0xFF1D1400),
            secondary = Color(0xFF553D00),
            on = Color(0xFF1D1400),
            off = Color(0xFF1D1400),
            maybe = Color(0xFF553D00),
            total = Color(0xFF1D1400),
            warn = Color(0xFF7A2E00),
            palette = WidgetPalette.CARDS.copy(on = 0xFFFFF8E8.toInt(), maybeStripe = 0xFFD9A33A.toInt(), track = 0xFFE0A22E.toInt(), marker = 0xFF1D1400.toInt()),
        )

        fun forPlace(context: Context, theme: WidgetTheme, v: PlaceView) =
            if (v.hasData && v.status.state == PowerState.ON) LIT else of(context, theme)

        fun of(context: Context, theme: WidgetTheme) = when (theme) {
            WidgetTheme.DARK -> DARK
            WidgetTheme.LIGHT -> LIGHT
            WidgetTheme.SYSTEM -> if (isNight(context)) DARK else LIGHT
        }
    }
}

private fun dotColor(s: PowerState) = when (s) {
    PowerState.ON -> Color(0xFFFFC24A)
    PowerState.OFF -> Color(0xFF6B7697)
    PowerState.MAYBE -> Color(0xFFB98E3A)
}

private fun isNight(context: Context) =
    (context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES

private fun GlanceModifier.openOnClick(context: Context): GlanceModifier =
    context.packageManager.getLaunchIntentForPackage(context.packageName)?.let { clickable(actionStartActivity(it)) } ?: this

private fun style(color: Color, size: TextUnit, bold: Boolean = false) =
    TextStyle(color = ColorProvider(color), fontSize = size, fontWeight = if (bold) FontWeight.Bold else FontWeight.Normal)

private fun style(color: ColorProvider, size: TextUnit, bold: Boolean = false) =
    TextStyle(color = color, fontSize = size, fontWeight = if (bold) FontWeight.Bold else FontWeight.Normal)

/** "3 год", "3 год 30 хв" or "45 хв". */
private fun duration(context: Context, minutes: Int): String {
    val h = minutes / 60
    val m = minutes % 60
    return when {
        h > 0 && m > 0 -> context.getString(UiR.string.duration_hm, h, m)
        h > 0 -> context.getString(UiR.string.duration_h, h)
        else -> context.getString(UiR.string.duration_m, m)
    }
}

/** Whole minutes left until the next change, rounded up. */
private fun minutesLeft(v: PlaceView): Int? {
    val d = v.status.untilChange(Instant.now()) ?: return null
    return ((d.seconds.coerceAtLeast(0) + 59) / 60).toInt()
}

private fun beforeTitle(v: PlaceView): Int = if (v.beforeIsYesterdays) UiR.string.yesterday_schedule else UiR.string.schedule_before

/** "до відключення · о 18:00": what the countdown counts to, and when. */
private fun countdownCaption(context: Context, v: PlaceView): String? {
    if (v.dimmed) return context.getString(beforeTitle(v))
    if (!v.hasData) return null
    val at = v.status.changeAtMinutes ?: return context.getString(UiR.string.no_changes_today)
    val what = context.getString(
        when (v.status.nextState) {
            PowerState.OFF -> UiR.string.cd_until_off
            PowerState.MAYBE -> UiR.string.cd_until_maybe
            else -> UiR.string.cd_until_on
        },
    )
    return what + ", " + context.getString(UiR.string.at_time, KolyText.moment(context, at))
}

/** "Вимкнуть о 18:00", or null when nothing changes before the end of the published days. */
private fun nextText(context: Context, v: PlaceView): String? {
    val at = v.status.changeAtMinutes?.takeIf { v.hasData } ?: return null
    return context.getString(
        when (v.status.nextState) {
            PowerState.OFF -> UiR.string.next_off
            PowerState.MAYBE -> UiR.string.next_maybe
            else -> UiR.string.next_on
        },
        KolyText.moment(context, at),
    )
}

/** "на 4 год · через 2 год 14 хв". */
private fun nextDetails(context: Context, v: PlaceView): String? {
    val at = v.status.changeAtMinutes ?: return null
    val left = minutesLeft(v) ?: return null
    val parts = mutableListOf<String>()
    v.status.nextStateEnd?.let { end ->
        val len = end - at
        if (len > 0) parts += context.getString(UiR.string.next_for, duration(context, len))
    }
    parts += context.getString(UiR.string.next_in, duration(context, left))
    return parts.joinToString(" · ")
}

/**
 * The countdown with its units: big digits, small "год" and "хв". "2:18" alone reads like a clock time.
 * Draws nothing when no change is known.
 */
@Composable
private fun CountdownRow(v: PlaceView, color: ColorProvider, size: TextUnit) {
    val left = minutesLeft(v)?.takeIf { v.hasData } ?: return
    val ctx = LocalContext.current
    val h = left / 60
    val m = left % 60
    val num = style(color, size, true)
    val unit = style(color, size * 0.42f, true)
    val lift = GlanceModifier.padding(start = 2.dp, bottom = (size.value * 0.14f).dp)
    Row(verticalAlignment = Alignment.Bottom) {
        if (h > 0) {
            Text("$h", style = num, maxLines = 1)
            Text(ctx.getString(UiR.string.unit_h), style = unit, maxLines = 1, modifier = lift)
        }
        if (m > 0 || h == 0) {
            if (h > 0) Spacer(GlanceModifier.width((size.value * 0.22f).dp))
            Text("$m", style = num, maxLines = 1)
            Text(ctx.getString(UiR.string.unit_m), style = unit, maxLines = 1, modifier = lift)
        }
    }
}

private fun stateText(context: Context, v: PlaceView): String = when {
    v.groupGone -> context.getString(UiR.string.group_gone_short)
    v.noSchedules && v.emergency -> context.getString(UiR.string.emergency_title)
    v.noSchedules -> context.getString(UiR.string.no_schedules)
    v.region == null -> context.getString(UiR.string.region_unavailable)
    !v.status.hasToday -> context.getString(UiR.string.no_data_today)
    else -> KolyText.stateLabel(context, v.status.state)
}

private fun untilText(context: Context, v: PlaceView): String? =
    v.status.changeAtMinutes?.takeIf { v.hasData }?.let { context.getString(UiR.string.until_time, KolyText.moment(context, it)) }

/** "Графік до аварії: 12:00–16:00": what is still ahead today by the schedule from before the emergency. */
private fun hoursBefore(context: Context, v: PlaceView, nowMinutes: Double): String? {
    val ahead = v.before?.today.orEmpty().filter { it.state != PowerState.ON && it.end > nowMinutes }
    if (!v.dimmed || ahead.isEmpty()) return null
    return context.getString(if (v.beforeIsYesterdays) UiR.string.yesterday_hours else UiR.string.emergency_before, ahead.joinToString(", ") { formatHm(it.start) + "–" + formatHm(it.end, allowMidnightEnd = true) })
}

private fun tomorrowText(context: Context, v: PlaceView): String = when {
    v.shown?.hasTomorrow != true -> context.getString(UiR.string.tomorrow_not_published)
    v.shown?.outagesTomorrow == 0 -> context.getString(UiR.string.tomorrow_no_outages)
    else -> context.resources.getQuantityString(UiR.plurals.tomorrow_outages, v.shown?.outagesTomorrow ?: 0, v.shown?.outagesTomorrow ?: 0)
}

/** Shown on every widget when the data may be out of date: "офлайн · оновлено 2 год тому". */
private fun staleNote(context: Context, model: WidgetModel, v: PlaceView?): String? =
    if (model.offline || v?.stale == true || (v == null && model.views.any { it.stale })) updatedText(context, model, v) else null

private fun updatedText(context: Context, model: WidgetModel, v: PlaceView?): String {
    val parts = mutableListOf(context.getString(UiR.string.updated_ago, KolyText.ago(context, model.checkedAt, model.now.instant)))
    if (model.offline) parts += context.getString(UiR.string.offline)
    if (v?.stale == true) parts += context.getString(UiR.string.data_stale)
    return parts.joinToString(" · ")
}

// ---------------------------------------------------------------- building blocks

/**
 * Every widget keeps one layout at every size; only its scale changes.
 * [k] multiplies text, spacing and drawings relative to the design size.
 */
private data class Scale(val k: Float) {
    fun sp(v: Float): TextUnit = (v * k).sp
    fun dp(v: Float) = (v * k).dp
    fun px(v: Float) = v * k
}

private fun scaleFor(w: Float, h: Float, baseW: Float, baseH: Float, min: Float = 0.72f, max: Float = 1.35f) =
    Scale(minOf(w / baseW, h / baseH).coerceIn(min, max))

@Composable
private fun Dot(state: PowerState, size: Dp = 10.dp) {
    Image(
        ImageProvider(R.drawable.widget_dot),
        contentDescription = null,
        colorFilter = ColorFilter.tint(ColorProvider(dotColor(state))),
        modifier = GlanceModifier.size(size),
    )
}

/** The mark in place of a status dot: its filament is lit, cold or warming up. */
@Composable
private fun Mark(model: WidgetModel, v: PlaceView, size: Dp, lit: Boolean = false, arc: Int? = null) {
    val px = (size.value * LocalContext.current.resources.displayMetrics.density).toInt()
    Image(
        ImageProvider(WidgetBitmaps.mark(v.status.state, v.status.filamentShare(model.now.minutes), px, lit, arc)),
        contentDescription = null,
        modifier = GlanceModifier.size(size),
    )
}

@Composable
private fun Badge(text: String, s: CardStyle, sc: Scale) {
    Box(GlanceModifier.background(ImageProvider(s.badge)).padding(horizontal = sc.dp(7f), vertical = sc.dp(2f))) {
        Text(text, style = style(s.text, sc.sp(11f), true), maxLines = 1)
    }
}

@Composable
private fun DayImage(segments: List<Segment>, now: Double?, widthDp: Float, heightDp: Float, palette: WidgetPalette, dimmed: Boolean = false) {
    val ctx = LocalContext.current
    val d = ctx.resources.displayMetrics.density
    val bar = WidgetBitmaps.bar(segments, now, (widthDp * d).toInt().coerceAtLeast(1), (heightDp * d).toInt().coerceAtLeast(1), palette, d)
    Image(
        ImageProvider(if (dimmed) WidgetBitmaps.faded(bar) else bar),
        contentDescription = KolyText.describeSegments(ctx, segments),
        contentScale = ContentScale.FillBounds,
        modifier = GlanceModifier.width(widthDp.dp).height(heightDp.dp),
    )
}

/** One outage row: "10:30–17:30 · 7 год". */
@Composable
private fun OutageRow(o: Segment, nowMinutes: Double?, s: CardStyle, sc: Scale) {
    val ctx = LocalContext.current
    val past = nowMinutes != null && o.end <= nowMinutes
    val current = nowMinutes != null && nowMinutes >= o.start && nowMinutes < o.end
    Column(GlanceModifier.fillMaxWidth().padding(top = sc.dp(3f))) {
        Row(
            GlanceModifier.fillMaxWidth().background(ImageProvider(s.row)).padding(horizontal = sc.dp(8f), vertical = sc.dp(3f)),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Dot(o.state, sc.dp(7f))
            Spacer(GlanceModifier.width(sc.dp(6f)))
            val range = formatHm(o.start) + "–" + formatHm(o.end, allowMidnightEnd = true)
            val suffix = if (o.state == PowerState.MAYBE) " · " + ctx.getString(UiR.string.maybe_short) else ""
            Text(range + suffix, style = style(if (past) s.secondary else s.text, sc.sp(13f), current), maxLines = 1, modifier = GlanceModifier.defaultWeight())
            Text(duration(ctx, o.length), style = style(s.secondary, sc.sp(12f)), maxLines = 1)
        }
    }
}

/** Outages of a day, as many rows as fit, then "+N" and the total. */
@Composable
private fun OutageList(title: String, segments: List<Segment>, nowMinutes: Double?, s: CardStyle, sc: Scale, rows: Int, showTotal: Boolean) {
    val ctx = LocalContext.current
    val outages = segments.filter { it.state != PowerState.ON }
    Column(GlanceModifier.fillMaxWidth()) {
        Text(title, style = style(s.text, sc.sp(12f), true), maxLines = 1)
        if (outages.isEmpty()) {
            Text(ctx.getString(UiR.string.no_more_outages), style = style(s.secondary, sc.sp(12f)), maxLines = 1)
            return@Column
        }
        val limit = rows.coerceIn(1, 6)
        // When space is short, the outages that are already over go first.
        val visible = if (outages.size > limit && nowMinutes != null) {
            outages.filter { it.end > nowMinutes }.ifEmpty { outages }.take(limit)
        } else {
            outages.take(limit)
        }
        for (o in visible) OutageRow(o, nowMinutes, s, sc)
        val hidden = outages.size - visible.size
        val off = segments.filter { it.state == PowerState.OFF }.sumOf { it.length }
        val footer = listOfNotNull(
            if (hidden > 0) "+$hidden" else null,
            if (showTotal && off > 0) ctx.getString(UiR.string.total_off, duration(ctx, off)) else null,
        ).joinToString(" · ")
        if (footer.isNotEmpty()) {
            Text(footer, style = style(s.total, sc.sp(12f), true), maxLines = 1, modifier = GlanceModifier.padding(top = sc.dp(4f)))
        }
    }
}

@Composable
private fun NoPlace(s: CardStyle = CardStyle.DARK) {
    val ctx = LocalContext.current
    Box(
        GlanceModifier.fillMaxSize().background(ImageProvider(s.background)).padding(12.dp).openOnClick(ctx),
        contentAlignment = Alignment.Center,
    ) {
        Text(ctx.getString(UiR.string.widget_no_places), style = style(s.text, 13.sp))
    }
}

abstract class KolyWidget : GlanceAppWidget() {
    /** Exact size, so the one layout can be scaled to the real widget size. */
    override val sizeMode: SizeMode = SizeMode.Exact

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val appWidgetId = runCatching { GlanceAppWidgetManager(context).getAppWidgetId(id) }.getOrNull()
        val initial = loadWidgetModel(context, appWidgetId)
        val updates = widgetModelFlow(context, appWidgetId)
        provideContent {
            val model by updates.collectAsState(initial)
            Content(model)
        }
    }

    @Composable
    abstract fun Content(model: WidgetModel)
}

// ---------------------------------------------------------------- «Картки», one place

/**
 * One layout for every size: header with the group, status with the countdown,
 * day bar, today's outages with the total, and tomorrow when there is room.
 * Designed for 180×180 dp and scaled from there.
 */
@Composable
private fun PlaceCard(model: WidgetModel) {
    val ctx = LocalContext.current
    val size = LocalSize.current
    val v = model.chosen ?: return NoPlace(CardStyle.of(ctx, model.theme))
    val s = CardStyle.forPlace(ctx, model.theme, v)
    val w = size.width.value
    val h = size.height.value
    val sc = scaleFor(w, h, 180f, 180f)
    val pad = sc.px(12f)
    val inner = w - 2 * pad
    // Height of the fixed parts, to know how many outage rows fit.
    val fixed = sc.px(22f + 44f + 21f + 18f + 20f) + 2 * pad
    val rowH = sc.px(25f)
    val free = h - fixed
    val shown = v.shown
    // The hours from before an emergency are written in the quieter colour.
    val hs = if (v.dimmed) s.copy(text = s.secondary) else s
    val tomorrow = shown?.tomorrow
    val todayCount = shown?.today.orEmpty().count { it.state != PowerState.ON }
    val rowsToday = (free / rowH).toInt()
    val showTomorrow = tomorrow != null && free - todayCount * rowH > sc.px(18f) + 2 * rowH
    Column(GlanceModifier.fillMaxSize().background(ImageProvider(s.background)).padding(pad.dp).openOnClick(ctx)) {
        Row(GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            // A narrow card has no room for the mark beside the status: it stands by the name there.
            if (v.hasData && w < 220) {
                Mark(model, v, sc.dp(20f), lit = s === CardStyle.LIT)
                Spacer(GlanceModifier.width(sc.dp(6f)))
            }
            Text(v.place.label, style = style(s.text, sc.sp(15f), true), maxLines = 1, modifier = GlanceModifier.defaultWeight())
            Badge(if (w >= 200) ctx.getString(UiR.string.group_value, v.place.group) else v.place.group, s, sc)
        }
        staleNote(ctx, model, v)?.let { Text(it, style = style(s.warn, sc.sp(10f), true), maxLines = 1) }
        Row(GlanceModifier.fillMaxWidth().padding(top = sc.dp(6f)), verticalAlignment = Alignment.CenterVertically) {
            Column(GlanceModifier.defaultWeight()) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    if (v.hasData && w >= 220) {
                        Mark(model, v, sc.dp(24f), lit = s === CardStyle.LIT)
                        Spacer(GlanceModifier.width(sc.dp(7f)))
                    }
                    Text(stateText(ctx, v), style = style(if (v.hasData) s.state(v.status.state) else s.text, sc.sp(14f), true), maxLines = 1)
                }
                (countdownCaption(ctx, v) ?: untilText(ctx, v))?.let {
                    Text(it, style = style(s.secondary, sc.sp(11f)), maxLines = 2)
                }
            }
            CountdownRow(v, ColorProvider(s.text), sc.sp(28f))
        }
        if (shown != null) {
            Column(GlanceModifier.fillMaxWidth()) {
                Box(GlanceModifier.padding(top = sc.dp(6f))) { DayImage(shown.today, model.now.minutes, inner, sc.px(13f), s.palette, v.dimmed) }
                Box(GlanceModifier.padding(top = sc.dp(6f))) {
                    OutageList(ctx.getString(UiR.string.today), shown.today, model.now.minutes, hs, sc, rowsToday, showTotal = true)
                }
                if (showTomorrow) {
                    Box(GlanceModifier.padding(top = sc.dp(6f))) {
                        OutageList(ctx.getString(UiR.string.tomorrow), tomorrow!!, null, hs, sc, ((free - todayCount * rowH - sc.px(40f)) / rowH).toInt(), showTotal = false)
                    }
                } else if (free - todayCount * rowH > sc.px(30f)) {
                    Text(tomorrowText(ctx, v), style = style(s.secondary, sc.sp(11f)), maxLines = 1, modifier = GlanceModifier.padding(top = sc.dp(4f)))
                }
            }
        }
        Spacer(GlanceModifier.defaultWeight())
        if (staleNote(ctx, model, v) == null && h - fixed - todayCount * rowH > sc.px(60f)) {
            Text(updatedText(ctx, model, v), style = style(s.secondary, sc.sp(10f)), maxLines = 1)
        }
    }
}

class CardsSmallWidget : KolyWidget() {
    @Composable
    override fun Content(model: WidgetModel) = PlaceCard(model)
}

class CardsMediumWidget : KolyWidget() {
    @Composable
    override fun Content(model: WidgetModel) = PlaceCard(model)
}

// ---------------------------------------------------------------- «Картки», several places

/** Every place gets the same row (name, group, countdown, mini bar); designed for 250×180 dp. */
class CardsLargeWidget : KolyWidget() {
    @Composable
    override fun Content(model: WidgetModel) {
        val ctx = LocalContext.current
        val size = LocalSize.current
        val s = CardStyle.of(ctx, model.theme)
        if (model.views.isEmpty()) return NoPlace(s)
        val w = size.width.value
        val h = size.height.value
        val sc = scaleFor(w, h, 250f, 180f, min = 0.68f)
        val pad = sc.px(12f)
        val inner = w - 2 * pad
        val perPlace = sc.px(53f)
        val places = ((h - 2 * pad - sc.px(22f)) / perPlace).toInt().coerceIn(1, minOf(4, model.views.size))
        val spare = h - 2 * pad - sc.px(22f) - places * perPlace
        Column(GlanceModifier.fillMaxSize().background(ImageProvider(s.background)).padding(pad.dp).openOnClick(ctx)) {
            Row(GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Text(ctx.getString(UiR.string.app_name), style = style(s.total, sc.sp(14f), true), modifier = GlanceModifier.defaultWeight())
                val note = staleNote(ctx, model, null)
                Text(note ?: updatedText(ctx, model, null), style = style(if (note != null) s.warn else s.secondary, sc.sp(10f), note != null), maxLines = 1)
            }
            for (v in model.views.take(places)) {
                Column(GlanceModifier.fillMaxWidth().padding(top = sc.dp(6f))) {
                    Row(GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                        if (v.hasData) {
                            Dot(v.status.state, sc.dp(9f))
                            Spacer(GlanceModifier.width(sc.dp(6f)))
                        }
                        Column(GlanceModifier.defaultWeight()) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text(v.place.label, style = style(s.text, sc.sp(13f), true), maxLines = 1)
                                Spacer(GlanceModifier.width(sc.dp(6f)))
                                Badge(v.place.group, s, sc)
                            }
                            Text((if (v.dimmed) null else countdownCaption(ctx, v)) ?: stateText(ctx, v), style = style(s.secondary, sc.sp(11f)), maxLines = 1)
                        }
                        CountdownRow(v, ColorProvider(s.state(v.status.state)), sc.sp(18f))
                    }
                    v.shown?.let { shown ->
                        Box(GlanceModifier.padding(top = sc.dp(3f))) { DayImage(shown.today, model.now.minutes, inner, sc.px(12f), s.palette, v.dimmed) }
                    }
                }
            }
            val first = model.views.first()
            val firstShown = first.shown
            if (spare >= sc.px(60f) && firstShown != null) {
                Box(GlanceModifier.padding(top = sc.dp(8f))) {
                    OutageList(
                        ctx.getString(UiR.string.today) + " · " + first.place.label,
                        firstShown.today,
                        model.now.minutes,
                        if (first.dimmed) s.copy(text = s.secondary) else s,
                        sc,
                        ((spare - sc.px(40f)) / sc.px(25f)).toInt(),
                        showTotal = true,
                    )
                }
            }
        }
    }
}

// ---------------------------------------------------------------- «Мінімал»

@Composable
private fun themedColor(p: ColorProvider): Color = p.getColor(LocalContext.current)

/** «Мінімал» colors: wallpaper colors when following the system, otherwise the chosen dark or light set. */
private data class MinimalColors(val background: ColorProvider, val text: ColorProvider, val secondary: ColorProvider, val warn: ColorProvider, val palette: WidgetPalette)

@Composable
private fun minimalColors(model: WidgetModel): MinimalColors {
    val ctx = LocalContext.current
    if (model.theme == WidgetTheme.SYSTEM) {
        return MinimalColors(
            GlanceTheme.colors.widgetBackground,
            GlanceTheme.colors.onSurface,
            GlanceTheme.colors.onSurfaceVariant,
            ColorProvider(CardStyle.of(ctx, model.theme).warn),
            WidgetPalette.minimal(ctx, isNight(ctx)),
        )
    }
    val s = CardStyle.of(ctx, model.theme)
    val bg = if (s == CardStyle.DARK) Color(0xFF1B2236) else Color(0xFFF7F8FB)
    return MinimalColors(ColorProvider(bg), ColorProvider(s.text), ColorProvider(s.secondary), ColorProvider(s.warn), s.palette)
}

/** An ordinary clock, live, with the next twelve hours around it; beside or under it the status in words when there is room. */
class RingWidget : KolyWidget() {
    @Composable
    override fun Content(model: WidgetModel) {
        GlanceTheme {
            val ctx = LocalContext.current
            val size = LocalSize.current
            val v = model.chosen ?: return@GlanceTheme NoPlace(CardStyle.of(ctx, model.theme))
            val w = size.width.value
            val h = size.height.value
            val wide = w >= h * 1.6f && w >= 220
            val tall = h >= w + 44
            val side = if (wide) h else minOf(w, h)
            val lit = v.hasData && v.status.state == PowerState.ON
            val palette = if (lit) ClockPalette.LIT else if (CardStyle.of(ctx, model.theme) === CardStyle.LIGHT) ClockPalette.LIGHT else ClockPalette.DARK
            val s = CardStyle.forPlace(ctx, model.theme, v)
            val warn = staleNote(ctx, model, v) != null
            val clock = @Composable {
                Box(GlanceModifier.size(side.dp), contentAlignment = Alignment.Center) {
                    val shown = v.shown
                    if (shown != null) {
                        val px = (side * ctx.resources.displayMetrics.density).toInt().coerceAtMost(520)
                        val disc = !wide && !tall
                        val face = WidgetBitmaps.clock(ctx, shown, model.now.minutes, px, large = side >= 230, palette, disc = disc)
                        Image(
                            ImageProvider(if (v.dimmed) WidgetBitmaps.faded(face, palette.ground.takeIf { disc }) else face),
                            contentDescription = stateText(ctx, v) + ". " + KolyText.describeSegments(ctx, shown.today),
                            modifier = GlanceModifier.size(side.dp),
                        )
                        val hands = if (palette === ClockPalette.DARK) R.layout.widget_hands_light else R.layout.widget_hands_dark
                        AndroidRemoteViews(RemoteViews(ctx.packageName, hands), GlanceModifier.size((if (side >= 230) side * 0.68f else side).dp))
                        if ((warn || v.dimmed) && disc) {
                            Box(GlanceModifier.size(side.dp).padding(bottom = (side * 0.27f).dp), contentAlignment = Alignment.BottomCenter) {
                                Text(ctx.getString(if (v.dimmed) UiR.string.emergency_short else if (model.offline) UiR.string.offline else UiR.string.data_stale), style = style(s.warn, 10.sp, true), maxLines = 1)
                            }
                        }
                    } else {
                        Box(
                            GlanceModifier.size(side.dp).background(ColorProvider(Color(palette.ground))).cornerRadius((side / 2).dp).padding(14.dp),
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(stateText(ctx, v), style = style(s.text, 13.sp, true), maxLines = 3)
                        }
                    }
                }
            }
            if (!wide && !tall) {
                Box(GlanceModifier.fillMaxSize().openOnClick(ctx), contentAlignment = Alignment.Center) { clock() }
                return@GlanceTheme
            }
            val words = @Composable {
                Text(v.place.label + ", " + ctx.getString(UiR.string.group_value, v.place.group), style = style(s.secondary, 12.sp), maxLines = 1)
                Text(stateText(ctx, v), style = style(s.text, 16.sp, true), maxLines = 1)
                countdownCaption(ctx, v)?.let { Text(it, style = style(s.secondary, 12.sp), maxLines = 2) }
                if (wide) CountdownRow(v, ColorProvider(s.text), 26.sp)
                staleNote(ctx, model, v)?.let { Text(it, style = style(s.warn, 11.sp, true), maxLines = 1) }
            }
            if (wide) {
                Row(GlanceModifier.fillMaxSize().background(ImageProvider(s.background)).openOnClick(ctx), verticalAlignment = Alignment.CenterVertically) {
                    clock()
                    Column(GlanceModifier.defaultWeight().padding(start = 10.dp, end = 12.dp)) { words() }
                }
            } else {
                Column(GlanceModifier.fillMaxSize().background(ImageProvider(s.background)).openOnClick(ctx), horizontalAlignment = Alignment.CenterHorizontally) {
                    clock()
                    if (h - side >= 70) words() else Text(stateText(ctx, v), style = style(s.text, 15.sp, true), maxLines = 1)
                }
            }
        }
    }
}

/** One-line pill; grows to two lines and a day bar when there is room. */


/** The pill: always the same two lines and bar, scaled to the widget height; designed for 250×110 dp. */
class PillWidget : KolyWidget() {
    @Composable
    override fun Content(model: WidgetModel) {
        GlanceTheme {
            val ctx = LocalContext.current
            val size = LocalSize.current
            val v = model.chosen ?: return@GlanceTheme NoPlace(CardStyle.of(ctx, model.theme))
            val w = size.width.value
            val h = size.height.value
            // A one-row pill only has room for the first line.
            val oneLine = h < 70
            val sc = if (oneLine) scaleFor(w, h, 250f, 48f, min = 0.7f, max = 1.2f) else scaleFor(w, h, 250f, 100f)
            val mc = minimalColors(model)
            val onSurface = mc.text
            val variant = mc.secondary
            Column(
                GlanceModifier.fillMaxSize().background(mc.background)
                    .cornerRadius(if (oneLine) (h / 2).dp else 28.dp)
                    .padding(horizontal = sc.dp(16f), vertical = sc.dp(6f)).openOnClick(ctx),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    if (v.hasData) {
                        Mark(model, v, sc.dp(22f))
                        Spacer(GlanceModifier.width(sc.dp(8f)))
                    }
                    Text(v.place.label + " · " + stateText(ctx, v), style = style(onSurface, sc.sp(14f), true), maxLines = 1, modifier = GlanceModifier.defaultWeight())
                    CountdownRow(v, onSurface, sc.sp(18f))
                }
                val shown = v.shown
                if (!oneLine && shown != null) {
                    val note = staleNote(ctx, model, v)
                    (note ?: countdownCaption(ctx, v))?.let { Text(it, style = style(if (note != null) mc.warn else variant, sc.sp(12f)), maxLines = 1) }
                    Box(GlanceModifier.padding(top = sc.dp(6f))) {
                        DayImage(shown.today, model.now.minutes, w - 2 * sc.px(16f), sc.px(14f), mc.palette, v.dimmed)
                    }
                }
            }
        }
    }
}

/** Text right on the wallpaper: status, place, then the coming outages; scaled to the widget. */
class TextWidget : KolyWidget() {
    @Composable
    override fun Content(model: WidgetModel) {
        GlanceTheme {
            val ctx = LocalContext.current
            val size = LocalSize.current
            val v = model.chosen ?: return@GlanceTheme NoPlace()
            val w = size.width.value
            val h = size.height.value
            val sc = scaleFor(w, h, 220f, 110f, min = 0.75f, max = 1.4f)
            val white = Color(0xFFFFFFFF)
            val soft = Color(0xD9FFFFFF)
            val outages = v.shown?.today.orEmpty().filter { it.state != PowerState.ON && it.end > model.now.minutes }
            val rows = ((h - sc.px(56f)) / sc.px(18f)).toInt().coerceIn(0, 4)
            Column(GlanceModifier.fillMaxSize().padding(4.dp).openOnClick(ctx), verticalAlignment = Alignment.CenterVertically) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    if (v.hasData) {
                        Mark(model, v, sc.dp(26f), arc = 0xFFFFFFFF.toInt())
                        Spacer(GlanceModifier.width(sc.dp(8f)))
                    }
                    Text(stateText(ctx, v) + (minutesLeft(v)?.takeIf { v.hasData }?.let { " · " + duration(ctx, it) } ?: ""), style = style(white, sc.sp(20f), true), maxLines = 1)
                }
                Text(
                    listOfNotNull(v.place.label + ", " + ctx.getString(UiR.string.group_value, v.place.group), untilText(ctx, v)).joinToString(" · "),
                    style = style(soft, sc.sp(12f)),
                    maxLines = 1,
                )
                staleNote(ctx, model, v)?.let { Text(it, style = style(Color(0xFFFFB199), sc.sp(11f), true), maxLines = 1) }
                if (v.dimmed && rows > 0) Text(ctx.getString(beforeTitle(v)), style = style(soft, sc.sp(12f)), maxLines = 1)
                if (v.shown != null && rows > 0) {
                    for (o in outages.take(rows)) {
                        Text(
                            formatHm(o.start) + "–" + formatHm(o.end, allowMidnightEnd = true) + " · " + duration(ctx, o.length),
                            style = style(if (v.dimmed) soft else white, sc.sp(13f)),
                            maxLines = 1,
                        )
                    }
                    if (outages.isEmpty()) Text(ctx.getString(UiR.string.no_more_outages), style = style(soft, sc.sp(12f)), maxLines = 1)
                }
            }
        }
    }
}

// ---------------------------------------------------------------- «Наступна зміна»

/** One glance: what happens next, when, and for how long. Wallpaper colours like the pill; designed for 250×64 dp. */
class NextWidget : KolyWidget() {
    @Composable
    override fun Content(model: WidgetModel) {
        GlanceTheme {
            val ctx = LocalContext.current
            val size = LocalSize.current
            val v = model.chosen ?: return@GlanceTheme NoPlace(CardStyle.of(ctx, model.theme))
            val w = size.width.value
            val h = size.height.value
            val sc = scaleFor(w, h, 250f, 64f, min = 0.75f, max = 1.5f)
            val mc = minimalColors(model)
            Row(
                GlanceModifier.fillMaxSize().background(mc.background).cornerRadius(minOf(h / 2, 28f).dp)
                    .padding(horizontal = sc.dp(18f), vertical = sc.dp(6f)).openOnClick(ctx),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                if (v.hasData) {
                    Dot(v.status.nextState ?: v.status.state, sc.dp(12f))
                    Spacer(GlanceModifier.width(sc.dp(12f)))
                }
                Column(GlanceModifier.defaultWeight()) {
                    Text(
                        v.place.label + ", " + ctx.getString(UiR.string.group_value, v.place.group),
                        style = style(mc.secondary, sc.sp(11f)),
                        maxLines = 1,
                    )
                    Text(
                        nextText(ctx, v) ?: stateText(ctx, v),
                        style = style(mc.text, sc.sp(16f), true),
                        maxLines = 1,
                    )
                    val note = staleNote(ctx, model, v)
                    val sub = note ?: nextDetails(ctx, v) ?: if (v.hasData) ctx.getString(UiR.string.no_changes_today) else hoursBefore(ctx, v, model.now.minutes)
                    sub?.let {
                        Text(it, style = if (note != null) style(mc.warn, sc.sp(11f), true) else style(mc.secondary, sc.sp(12f)), maxLines = 1)
                    }
                }
            }
        }
    }
}

// ---------------------------------------------------------------- «Сьогодні й завтра»

/** Status with the countdown over both days' strips and an hour scale; designed for 250×150 dp. */
class TwoDaysWidget : KolyWidget() {
    @Composable
    override fun Content(model: WidgetModel) {
        val ctx = LocalContext.current
        val size = LocalSize.current
        val v = model.chosen ?: return NoPlace(CardStyle.of(ctx, model.theme))
        val s = CardStyle.forPlace(ctx, model.theme, v)
        val w = size.width.value
        val h = size.height.value
        val sc = scaleFor(w, h, 250f, 150f, min = 0.72f, max = 1.4f)
        val pad = sc.px(14f)
        val inner = w - 2 * pad
        val label = sc.px(64f).coerceAtMost(inner * 0.3f)
        val bar = inner - label
        Column(GlanceModifier.fillMaxSize().background(ImageProvider(s.background)).padding(pad.dp).openOnClick(ctx)) {
            Row(GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Text(v.place.label, style = style(s.text, sc.sp(15f), true), maxLines = 1, modifier = GlanceModifier.defaultWeight())
                Badge(ctx.getString(UiR.string.group_value, v.place.group), s, sc)
            }
            Row(GlanceModifier.fillMaxWidth().padding(top = sc.dp(6f)), verticalAlignment = Alignment.CenterVertically) {
                Column(GlanceModifier.defaultWeight()) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        if (v.hasData) {
                            Mark(model, v, sc.dp(24f), lit = s === CardStyle.LIT)
                            Spacer(GlanceModifier.width(sc.dp(7f)))
                        }
                        Text(stateText(ctx, v), style = style(if (v.hasData) s.state(v.status.state) else s.text, sc.sp(14f), true), maxLines = 1)
                    }
                    val note = staleNote(ctx, model, v)
                    (note ?: countdownCaption(ctx, v))?.let {
                        Text(it, style = style(if (note != null) s.warn else s.secondary, sc.sp(11f), note != null), maxLines = 1)
                    }
                }
                CountdownRow(v, ColorProvider(s.text), sc.sp(24f))
            }
            val shown = v.shown
            if (shown != null) {
                Spacer(GlanceModifier.height(sc.dp(8f)))
                Row(GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Text(ctx.getString(UiR.string.today), style = style(s.secondary, sc.sp(11f)), maxLines = 1, modifier = GlanceModifier.width(label.dp))
                    DayImage(shown.today, model.now.minutes, bar, sc.px(15f), s.palette, v.dimmed)
                }
                Spacer(GlanceModifier.height(sc.dp(6f)))
                Row(GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Text(ctx.getString(UiR.string.tomorrow), style = style(s.secondary, sc.sp(11f)), maxLines = 1, modifier = GlanceModifier.width(label.dp))
                    val tomorrow = shown.tomorrow
                    if (tomorrow != null) {
                        DayImage(tomorrow, null, bar, sc.px(15f), s.palette, v.dimmed)
                    } else {
                        Text(ctx.getString(UiR.string.tomorrow_not_published), style = style(s.secondary, sc.sp(11f)), maxLines = 1)
                    }
                }
                // Hour scale under the strips.
                Row(GlanceModifier.fillMaxWidth().padding(top = sc.dp(3f))) {
                    Spacer(GlanceModifier.width(label.dp))
                    Row(GlanceModifier.width(bar.dp)) {
                        val hours = listOf("00", "06", "12", "18", "24")
                        hours.forEachIndexed { i, t ->
                            Text(t, style = style(s.secondary, sc.sp(9f)), maxLines = 1)
                            if (i < hours.lastIndex) Spacer(GlanceModifier.defaultWeight())
                        }
                    }
                }
            }
        }
    }
}

// ---------------------------------------------------------------- «Маршрут», the courier's next stops

class RouteWidget : KolyWidget() {
    @Composable
    override fun Content(model: WidgetModel) {
        val ctx = LocalContext.current
        val size = LocalSize.current
        val s = CardStyle.of(ctx, model.theme)
        val sc = scaleFor(size.width.value, size.height.value, 220f, 160f)
        val pad = sc.px(12f)
        Column(GlanceModifier.fillMaxSize().background(ImageProvider(s.background)).padding(pad.dp).openOnClick(ctx)) {
            Text(ctx.getString(UiR.string.widget_route), style = style(s.secondary, sc.sp(12f), true), maxLines = 1)
            val rows = model.route
            if (rows.isEmpty()) {
                Spacer(GlanceModifier.defaultWeight())
                Text(ctx.getString(UiR.string.widget_route_empty), style = style(s.text, sc.sp(13f)), maxLines = 3)
                Spacer(GlanceModifier.defaultWeight())
                return@Column
            }
            val next = rows.first()
            Text(next.label, style = style(s.text, sc.sp(17f), true), maxLines = 1, modifier = GlanceModifier.padding(top = sc.dp(4f)))
            Row(verticalAlignment = Alignment.CenterVertically, modifier = GlanceModifier.padding(top = sc.dp(2f))) {
                next.state?.let {
                    Dot(it, sc.dp(10f))
                    Spacer(GlanceModifier.width(sc.dp(6f)))
                }
                Text(routeLine(ctx, next), style = style(next.state?.let { s.state(it) } ?: s.secondary, sc.sp(13f), true), maxLines = 1)
            }
            val more = ((size.height.value - sc.px(84f)) / sc.px(20f)).toInt().coerceIn(0, rows.size - 1)
            for (r in rows.drop(1).take(more)) {
                Row(verticalAlignment = Alignment.CenterVertically, modifier = GlanceModifier.fillMaxWidth().padding(top = sc.dp(5f))) {
                    r.state?.let {
                        Dot(it, sc.dp(8f))
                        Spacer(GlanceModifier.width(sc.dp(6f)))
                    }
                    Text(r.label, style = style(s.text, sc.sp(12f)), maxLines = 1, modifier = GlanceModifier.defaultWeight())
                    Text(formatHm(KyivNow.at(r.eta).minutes.toInt()), style = style(s.secondary, sc.sp(12f)), maxLines = 1)
                }
            }
        }
    }

    private fun routeLine(ctx: Context, r: RouteRow): String {
        val at = formatHm(KyivNow.at(r.eta).minutes.toInt())
        return when (r.state) {
            PowerState.ON -> ctx.getString(UiR.string.widget_route_on, at)
            PowerState.OFF -> ctx.getString(UiR.string.widget_route_off, at)
            PowerState.MAYBE -> ctx.getString(UiR.string.widget_route_maybe, at)
            null -> ctx.getString(UiR.string.widget_route_unknown, at)
        }
    }
}

// ---------------------------------------------------------------- receivers

abstract class KolyWidgetReceiver : GlanceAppWidgetReceiver() {
    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        super.onUpdate(context, appWidgetManager, appWidgetIds)
        WidgetTicker.schedule(context)
    }

    override fun onDeleted(context: Context, appWidgetIds: IntArray) {
        super.onDeleted(context, appWidgetIds)
        WidgetPlaces.remove(context, appWidgetIds)
    }

    override fun onDisabled(context: Context) {
        super.onDisabled(context)
        WidgetTicker.schedule(context)
    }
}

class CardsSmallReceiver : KolyWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = CardsSmallWidget()
}

class CardsMediumReceiver : KolyWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = CardsMediumWidget()
}

class CardsLargeReceiver : KolyWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = CardsLargeWidget()
}

class RingReceiver : KolyWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = RingWidget()
}

class PillReceiver : KolyWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = PillWidget()
}

class TextReceiver : KolyWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = TextWidget()
}

class NextReceiver : KolyWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = NextWidget()
}

class TwoDaysReceiver : KolyWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = TwoDaysWidget()
}

class RouteReceiver : KolyWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = RouteWidget()
}

