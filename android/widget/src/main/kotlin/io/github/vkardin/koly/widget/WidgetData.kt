package io.github.vkardin.koly.widget

import android.content.Context
import androidx.core.content.edit
import dagger.hilt.EntryPoint
import dagger.hilt.InstallIn
import dagger.hilt.android.EntryPointAccessors
import dagger.hilt.components.SingletonComponent
import io.github.vkardin.koly.core.data.PlaceView
import io.github.vkardin.koly.core.data.ScheduleRepository
import io.github.vkardin.koly.core.data.SettingsRepository
import io.github.vkardin.koly.core.data.buildPlaceView
import io.github.vkardin.koly.core.model.KyivNow
import io.github.vkardin.koly.core.model.timeline
import io.github.vkardin.koly.core.ui.appLanguage

@EntryPoint
@InstallIn(SingletonComponent::class)
interface WidgetEntryPoint {
    fun settings(): SettingsRepository
    fun schedules(): ScheduleRepository
}

/** Which place each widget instance shows. */
object WidgetPlaces {
    private const val PREFS = "widget_places"

    fun get(context: Context, appWidgetId: Int): String? =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(appWidgetId.toString(), null)

    fun set(context: Context, appWidgetId: Int, placeId: String) =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit { putString(appWidgetId.toString(), placeId) }

    fun remove(context: Context, appWidgetIds: IntArray) =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit {
            appWidgetIds.forEach {
                remove(it.toString())
                remove("theme_$it")
            }
        }

    fun theme(context: Context, appWidgetId: Int): WidgetTheme? =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("theme_$appWidgetId", null)
            ?.let { v -> WidgetTheme.entries.firstOrNull { it.name == v } }

    fun setTheme(context: Context, appWidgetId: Int, theme: WidgetTheme) =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit { putString("theme_$appWidgetId", theme.name) }
}

/** Background of the "Картки" widgets, chosen when the widget is added. */
enum class WidgetTheme { DARK, LIGHT, SYSTEM }

data class WidgetModel(
    val now: KyivNow,
    val views: List<PlaceView>,
    /** The place chosen for this widget, or the main place. */
    val chosen: PlaceView?,
    /** Last successful check against the server, and whether the last attempt failed. */
    val checkedAt: java.time.Instant? = null,
    val offline: Boolean = false,
    val theme: WidgetTheme = WidgetTheme.DARK,
    /** Stops of the courier route still ahead, with their state on arrival (route widget). */
    val route: List<RouteRow> = emptyList(),
)

/** One stop of the route as the widget shows it. */
data class RouteRow(val label: String, val eta: java.time.Instant, val state: io.github.vkardin.koly.core.model.PowerState?)

private fun routeRows(context: Context, snapshot: io.github.vkardin.koly.core.data.DataSnapshot, now: KyivNow, lang: String): List<RouteRow> {
    val route = io.github.vkardin.koly.core.data.RouteStore.load(context) ?: return emptyList()
    if (!route.isActive(now.instant)) return emptyList()
    return route.stops.take(6).mapIndexed { i, stop ->
        val planned = route.savedAt.plusSeconds(stop.offsetMinutes * 60L)
        val eta = if (planned.isBefore(now.instant)) now.instant else planned
        val group = stop.groups.firstOrNull()
        val state = group?.let {
            val view = buildPlaceView(io.github.vkardin.koly.core.model.Place("route-$i", stop.label, stop.regionId, it), snapshot, now, lang)
            if (!view.hasData) return@let null
            val minute = (now.minutes + java.time.Duration.between(now.instant, eta).toMinutes()).toInt()
            view.status.timeline().firstOrNull { minute >= it.start && minute < it.end }?.state
        }
        RouteRow(stop.label, eta, state)
    }
}

private fun buildModel(
    context: Context,
    appWidgetId: Int?,
    settings: io.github.vkardin.koly.core.model.AppSettings,
    snapshot: io.github.vkardin.koly.core.data.DataSnapshot,
): WidgetModel {
    val now = KyivNow.now()
    val lang = context.appLanguage()
    val views = settings.places.map { buildPlaceView(it, snapshot, now, lang) }
    val wanted = appWidgetId?.let { WidgetPlaces.get(context, it) }
    val chosen = views.firstOrNull { it.place.id == wanted } ?: views.firstOrNull { it.place.id == settings.mainPlace?.id }
    // One theme for all widgets, set in the app.
    val theme = when (settings.widgetTheme) {
        io.github.vkardin.koly.core.model.ThemeMode.DARK -> WidgetTheme.DARK
        io.github.vkardin.koly.core.model.ThemeMode.LIGHT -> WidgetTheme.LIGHT
        io.github.vkardin.koly.core.model.ThemeMode.SYSTEM -> WidgetTheme.SYSTEM
    }
    return WidgetModel(now, views, chosen, snapshot.checkedAt, snapshot.offline, theme, routeRows(context, snapshot, now, lang))
}

suspend fun loadWidgetModel(context: Context, appWidgetId: Int?): WidgetModel {
    val ep = EntryPointAccessors.fromApplication(context.applicationContext, WidgetEntryPoint::class.java)
    return buildModel(context, appWidgetId, ep.settings().current(), ep.schedules().current())
}

/**
 * Live model for a running widget session: settings, data and the clock
 * (each new minute) all trigger a new model, so the widget never shows stale state.
 */
fun widgetModelFlow(context: Context, appWidgetId: Int?): kotlinx.coroutines.flow.Flow<WidgetModel> {
    val ep = EntryPointAccessors.fromApplication(context.applicationContext, WidgetEntryPoint::class.java)
    val minutes = kotlinx.coroutines.flow.flow {
        while (true) {
            emit(Unit)
            val now = System.currentTimeMillis()
            kotlinx.coroutines.delay(60_000 - now % 60_000 + 300)
        }
    }
    return kotlinx.coroutines.flow.combine(ep.settings().settings, ep.schedules().snapshot, minutes) { s, snap, _ ->
        buildModel(context, appWidgetId, s, snap)
    }
}
