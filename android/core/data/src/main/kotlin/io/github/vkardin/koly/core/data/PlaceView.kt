package io.github.vkardin.koly.core.data

import io.github.vkardin.koly.core.model.KyivNow
import io.github.vkardin.koly.core.model.Place
import io.github.vkardin.koly.core.model.PlaceStatus
import io.github.vkardin.koly.core.model.RegionFile
import io.github.vkardin.koly.core.model.RegionIndexEntry
import io.github.vkardin.koly.core.model.RegionStatus
import io.github.vkardin.koly.core.model.placeStatus
import java.time.Duration
import java.time.Instant
import java.time.OffsetDateTime

/** Everything a screen, widget or notification needs to show one place. */
data class PlaceView(
    val place: Place,
    val regionName: String,
    val region: RegionFile?,
    val status: PlaceStatus,
    val regionStatus: RegionStatus,
    /** The source was not reachable for a while, or the region is marked stale. */
    val stale: Boolean,
    /** The operator no longer has this group (it renumbered its queues): the schedule would wrongly read "power all day". */
    val groupGone: Boolean = false,
    /** Emergency outages without hours: the schedule from before them. Shown dimmed, never as the current state. */
    val before: PlaceStatus? = null,
    /** Nobody has today's hours yet: [before] repeats yesterday's. */
    val beforeIsYesterdays: Boolean = false,
) {
    val noSchedules: Boolean get() = regionStatus == RegionStatus.NO_SCHEDULES
    val hasData: Boolean get() = region != null && status.hasToday && !noSchedules && !groupGone
    val emergency: Boolean get() = region?.emergency?.active == true

    /** The schedule to draw: the one in effect, or the one from before the emergency (then [dimmed]). */
    val shown: PlaceStatus? get() = if (hasData) status else before
    val dimmed: Boolean get() = !hasData && before != null
}

private val STALE_AFTER: Duration = Duration.ofHours(3)

fun regionName(entry: RegionIndexEntry?, fallbackId: String, lang: String): String =
    entry?.name?.forLanguage(lang)?.takeIf { it.isNotBlank() } ?: fallbackId

fun buildPlaceView(place: Place, snapshot: DataSnapshot, now: KyivNow, lang: String): PlaceView {
    val region = snapshot.regions[place.regionId]
    val entry = snapshot.index?.regions?.firstOrNull { it.id == place.regionId }
    val status = region?.status ?: entry?.status ?: RegionStatus.ERROR
    val fetchedAt = region?.fetchedAt?.let { runCatching { OffsetDateTime.parse(it).toInstant() }.getOrNull() }
    val stale = status == RegionStatus.STALE ||
        (fetchedAt != null && Duration.between(fetchedAt, now.instant) > STALE_AFTER) ||
        (snapshot.checkedAt != null && Duration.between(snapshot.checkedAt, now.instant) > STALE_AFTER)
    val groupGone = entry != null && entry.groups.isNotEmpty() && place.group !in entry.groups
    return PlaceView(
        place = place,
        regionName = regionName(entry, place.regionId, lang),
        region = region,
        status = placeStatus(region, place.group, now),
        regionStatus = status,
        stale = stale,
        groupGone = groupGone,
        before = region?.takeUnless { groupGone }?.beforeEmergency(now.date.toString())?.let { placeStatus(it, place.group, now) },
        beforeIsYesterdays = region?.beforeIsYesterdays(now.date) == true,
    )
}

/** Moment to refresh widgets again: the nearest state change across places. */
fun nextChange(views: List<PlaceView>): Instant? = views.mapNotNull { it.status.changeAt }.minOrNull()

/** Sorted events of the rest of today for the "Далі сьогодні" feed. */
data class DayEvent(val minutes: Int, val view: PlaceView, val state: io.github.vkardin.koly.core.model.PowerState)

fun upcomingEvents(views: List<PlaceView>, nowMinutes: Double): List<DayEvent> =
    views.flatMap { v ->
        v.shown?.today.orEmpty().drop(1).filter { it.start > nowMinutes }.map { DayEvent(it.start, v, it.state) }
    }.sortedBy { it.minutes }

