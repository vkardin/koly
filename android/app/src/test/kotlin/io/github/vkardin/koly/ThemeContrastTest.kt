package io.github.vkardin.koly

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import io.github.vkardin.koly.core.ui.DarkKolyColors
import io.github.vkardin.koly.core.ui.KolyColors
import io.github.vkardin.koly.core.ui.LightKolyColors
import org.junit.Assert.assertTrue
import org.junit.Test

/** Every text colour must be readable on what it is written on, in both themes (WCAG AA, 4.5:1). */
class ThemeContrastTest {
    private fun contrast(a: Color, b: Color): Float {
        val (hi, lo) = listOf(a.luminance(), b.luminance()).sortedDescending()
        return (hi + 0.05f) / (lo + 0.05f)
    }

    private fun check(name: String, c: KolyColors) {
        val pairs = mapOf(
            "hours on an outage" to (c.onOff to c.off),
            "text on a card" to (c.text to c.card),
            "secondary text on a card" to (c.textSecondary to c.card),
            "power on" to (c.onText to c.card),
            "power off" to (c.offText to c.card),
            "possible outage" to (c.maybeText to c.card),
        )
        for ((what, pair) in pairs) {
            val ratio = contrast(pair.first, pair.second)
            assertTrue("$name, $what: $ratio", ratio >= 4.5f)
        }
    }

    @Test
    fun darkThemeIsReadable() = check("dark", DarkKolyColors)

    @Test
    fun lightThemeIsReadable() = check("light", LightKolyColors)
}
