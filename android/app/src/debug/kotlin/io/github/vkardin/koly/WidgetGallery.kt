package io.github.vkardin.koly

import android.app.Activity
import android.appwidget.AppWidgetHost
import android.appwidget.AppWidgetManager
import android.os.Bundle
import android.util.SizeF
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.ScrollView

/** Shows the home screen widgets at their usual sizes. Needs `adb shell appwidget grantbind --package io.github.vkardin.koly --user 0`. */
class WidgetGallery : Activity() {
    private val host by lazy { AppWidgetHost(this, 1) }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val d = resources.displayMetrics.density
        val page = FrameLayout(this)
        page.setBackgroundColor(0xFF5C6E80.toInt())
        val manager = AppWidgetManager.getInstance(this)
        // Receiver, left, top, width, height in dp.
        val items = if (intent.getIntExtra("page", 0) == 0) listOf(
            listOf("CardsSmall", 10, 40, 170, 180), listOf("Ring", 200, 40, 170, 180),
            listOf("TwoDays", 10, 235, 380, 180), listOf("Pill", 10, 430, 380, 100), listOf("Pill", 10, 545, 380, 60), listOf("Next", 10, 620, 380, 84), listOf("Text", 10, 715, 380, 120),
        ) else listOf(
            listOf("Ring", 10, 40, 380, 170), listOf("Ring", 10, 225, 250, 330), listOf("Ring", 275, 225, 115, 115), listOf("CardsLarge", 10, 570, 380, 260),
        )
        for (i in items) {
            val provider = manager.installedProviders.first { it.provider.packageName == packageName && it.provider.shortClassName.endsWith("." + i[0] + "Receiver") }
            val id = host.allocateAppWidgetId()
            if (!manager.bindAppWidgetIdIfAllowed(id, provider.provider)) continue
            val view = host.createView(this, id, provider)
            val (x, y, w, h) = i.drop(1).map { it as Int }
            view.setPadding(0, 0, 0, 0)
            page.addView(view, FrameLayout.LayoutParams((w * d).toInt(), (h * d).toInt()).apply { leftMargin = (x * d).toInt(); topMargin = (y * d).toInt() })
            if (android.os.Build.VERSION.SDK_INT >= 31) view.updateAppWidgetSize(Bundle(), listOf(SizeF(w.toFloat(), h.toFloat())))
        }
        setContentView(ScrollView(this).apply { addView(page, ViewGroup.LayoutParams.MATCH_PARENT, (850 * d).toInt()) })
    }

    override fun onStart() { super.onStart(); host.startListening() }
    override fun onStop() { super.onStop(); host.stopListening(); host.deleteHost() }
}
