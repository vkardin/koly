package io.github.vkardin.koly.route

import io.github.vkardin.koly.core.data.DataSnapshot
import io.github.vkardin.koly.core.data.SavedRoute
import io.github.vkardin.koly.core.data.buildPlaceView
import io.github.vkardin.koly.core.model.KyivNow
import io.github.vkardin.koly.core.model.Place
import io.github.vkardin.koly.core.model.PowerState
import io.github.vkardin.koly.core.model.Segment
import io.github.vkardin.koly.core.model.kyivInstant
import io.github.vkardin.koly.core.model.timeline
import java.time.Duration
import java.time.Instant

/** A stop of the route that will have no power by the time the courier gets there. */
data class RouteWarning(
    val key: String,
    val stopLabel: String,
    val eta: Instant,
    /** When the outage that covers the arrival starts. */
    val offAt: Instant,
    /** When it ends, if known. */
    val onAt: Instant?,
)

/** Where a stop will be at a moment, in minutes from today's midnight (up to the end of tomorrow). */
private fun stateAt(segments: List<Segment>, minute: Int): Segment? = segments.firstOrNull { minute >= it.start && minute < it.end }

/**
 * Stops still ahead whose arrival falls into an outage that has not started yet:
 * that is the moment a warning helps (go there first, or skip it).
 */
fun planRouteWarnings(route: SavedRoute, snapshot: DataSnapshot, now: KyivNow, lang: String): List<RouteWarning> {
    if (!route.isActive(now.instant)) return emptyList()
    val out = ArrayList<RouteWarning>()
    route.stops.forEachIndexed { i, stop ->
        val group = stop.groups.firstOrNull() ?: return@forEachIndexed
        val view = buildPlaceView(Place("route-$i", stop.label, stop.regionId, group), snapshot, now, lang)
        if (!view.hasData) return@forEachIndexed
        val tl = view.status.timeline()
        val planned = route.savedAt.plusSeconds(stop.offsetMinutes * 60L)
        val eta = if (planned.isBefore(now.instant)) now.instant else planned
        val etaMinute = (now.minutes + Duration.between(now.instant, eta).toMinutes()).toInt()
        val atEta = stateAt(tl, etaMinute) ?: return@forEachIndexed
        if (atEta.state != PowerState.OFF) return@forEachIndexed
        // Already off now: the map shows it; warn only about outages still ahead.
        if (atEta.start <= now.minutes) return@forEachIndexed
        val offAt = kyivInstant(now.date, atEta.start)
        val onAt = if (atEta.end < 2 * 24 * 60) kyivInstant(now.date, atEta.end) else null
        out += RouteWarning("route|${stop.label}|${offAt.epochSecond}", stop.label, eta, offAt, onAt)
    }
    return out
}

/** Moments when a warning may become due: an outage's start minus the time to get to the stop. */
fun routeMoments(route: SavedRoute, snapshot: DataSnapshot, now: KyivNow, lang: String): List<Instant> {
    if (!route.isActive(now.instant)) return emptyList()
    return route.stops.flatMapIndexed { i, stop ->
        val group = stop.groups.firstOrNull() ?: return@flatMapIndexed emptyList()
        val view = buildPlaceView(Place("route-$i", stop.label, stop.regionId, group), snapshot, now, lang)
        if (!view.hasData) return@flatMapIndexed emptyList()
        view.status.timeline().filter { it.state == PowerState.OFF }
            .map { kyivInstant(now.date, it.start).minusSeconds(stop.offsetMinutes * 60L) }
    }.filter { it.isAfter(now.instant) }.sorted()
}
