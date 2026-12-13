package io.github.vkardin.koly.core.data

import android.content.Context
import androidx.core.content.edit
import org.json.JSONObject
import java.time.Duration
import java.time.Instant

/** A stop of the courier route still ahead, as the map page last planned it. */
data class RouteStop(
    val label: String,
    val regionId: String,
    val groups: List<String>,
    /** Minutes from [SavedRoute.savedAt] to getting there. */
    val offsetMinutes: Int,
)

data class SavedRoute(val savedAt: Instant, val stops: List<RouteStop>) {
    /** A route nobody touched for half a day is not being driven any more. */
    fun isActive(now: Instant): Boolean = stops.isNotEmpty() && Duration.between(savedAt, now) < Duration.ofHours(12)
}

/**
 * The route built on the map, kept by the app for route warnings and the route widget.
 * The map page sends it on every change; only plain values are kept, checked on the way in.
 */
object RouteStore {
    /**
     * The courier route is off in this app since 1.9.0: it moves to a separate courier app.
     * The code stays for that app; with this off nothing is saved and a route kept before is dropped.
     */
    const val ENABLED = false

    private const val PREFS = "route"
    private const val KEY = "route"
    private const val MAX_STOPS = 60

    fun save(context: Context, json: String) {
        if (!ENABLED) return
        val route = parse(json) ?: return
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit { putString(KEY, encode(route)) }
    }

    fun load(context: Context): SavedRoute? {
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        if (!ENABLED) {
            if (prefs.contains(KEY)) prefs.edit { remove(KEY) }
            return null
        }
        return prefs.getString(KEY, null)?.let { parse(it) }
    }

    fun parse(json: String): SavedRoute? = runCatching {
        if (json.length > 64_000) return null
        val o = JSONObject(json)
        val saved = Instant.ofEpochMilli(o.getLong("savedAt"))
        val arr = o.getJSONArray("stops")
        val stops = (0 until minOf(arr.length(), MAX_STOPS)).mapNotNull { i ->
            val s = arr.getJSONObject(i)
            val region = s.optString("region")
            if (!region.matches(Regex("[a-z-]{2,40}"))) return@mapNotNull null
            val g = s.optJSONArray("groups")
            val groups = (0 until (g?.length() ?: 0)).map { g!!.getString(it) }.filter { it.length in 1..10 }.take(4)
            RouteStop(s.optString("label").take(80), region, groups, s.optInt("offset").coerceIn(0, 48 * 60))
        }
        SavedRoute(saved, stops)
    }.getOrNull()

    private fun encode(r: SavedRoute): String = JSONObject().apply {
        put("savedAt", r.savedAt.toEpochMilli())
        put(
            "stops",
            org.json.JSONArray().apply {
                for (s in r.stops) {
                    put(
                        JSONObject()
                            .put("label", s.label)
                            .put("region", s.regionId)
                            .put("groups", org.json.JSONArray(s.groups))
                            .put("offset", s.offsetMinutes),
                    )
                }
            },
        )
    }.toString()
}
