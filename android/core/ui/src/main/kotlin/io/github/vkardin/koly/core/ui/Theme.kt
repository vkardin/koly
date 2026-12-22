package io.github.vkardin.koly.core.ui

import android.os.Build
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.ColorScheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.dynamicDarkColorScheme
import androidx.compose.material3.dynamicLightColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp
import io.github.vkardin.koly.core.model.PowerState
import io.github.vkardin.koly.core.model.ThemeMode

/** Brand colors that stay the same with or without Material You. */
@Immutable
data class KolyColors(
    val dark: Boolean,
    val background: Color,
    val card: Color,
    val text: Color,
    val textSecondary: Color,
    val on: Color,
    val onText: Color,
    val off: Color,
    val offText: Color,
    /** Text written on the [off] colour itself, as the hours inside the day strip. */
    val onOff: Color,
    val maybeStripe: Color,
    val maybeBase: Color,
    val maybeText: Color,
    val track: Color,
    val marker: Color,
    val emergency: Color,
    val mark: Color,
    /** Ground of the lamp card while there is no power. */
    val night: Color,
) {
    fun stateColor(state: PowerState): Color = when (state) {
        PowerState.ON -> on
        PowerState.OFF -> off
        PowerState.MAYBE -> maybeStripe
    }

    fun stateText(state: PowerState): Color = when (state) {
        PowerState.ON -> onText
        PowerState.OFF -> offText
        PowerState.MAYBE -> maybeText
    }

    /** Colours inside a card that is lit up because the power is on: dark ink on lamp amber. */
    fun lit(): KolyColors = copy(
        card = Color(0xFFFFC24A),
        text = Color(0xFF1D1400),
        textSecondary = Color(0xFF5A4100),
        on = Color(0xFFFFFBF0),
        onText = Color(0xFF1D1400),
        offText = Color(0xFF1D1400),
        maybeText = Color(0xFF5A4100),
    )
}

val DarkKolyColors = KolyColors(
    dark = true,
    background = Color(0xFF121A33),
    card = Color(0xFF121A33),
    text = Color(0xFFFFF3D6),
    textSecondary = Color(0xFFB9B9C4),
    on = Color(0xFFFFC24A),
    onText = Color(0xFFFFC24A),
    off = Color(0xFF33406D),
    offText = Color(0xFFC9D0E4),
    onOff = Color(0xFFC9D0E4),
    maybeStripe = Color(0xFFA27A2E),
    maybeBase = Color(0xFF33406D),
    maybeText = Color(0xFFE0B860),
    track = Color(0xFF28335A),
    marker = Color(0xFFFFF3D6),
    emergency = Color(0xFFFF8A65),
    mark = Color(0xFF5B6B96),
    night = Color(0xFF0B1125),
)

val LightKolyColors = KolyColors(
    dark = false,
    background = Color(0xFFFFFAF0),
    card = Color(0xFFFFFAF0),
    text = Color(0xFF121A33),
    textSecondary = Color(0xFF545D75),
    on = Color(0xFFFFC24A),
    onText = Color(0xFF8A5A00),
    off = Color(0xFF3A4463),
    offText = Color(0xFF3A4463),
    onOff = Color(0xFFF4F6FB),
    maybeStripe = Color(0xFFD9A33A),
    maybeBase = Color(0xFF3A4463),
    maybeText = Color(0xFF7A5200),
    track = Color(0xFFE8DCC0),
    marker = Color(0xFF121A33),
    emergency = Color(0xFFB3261E),
    mark = Color(0xFF5B6B96),
    night = Color(0xFFE9DFC8),
)

val LocalKolyColors = staticCompositionLocalOf { DarkKolyColors }

val Geologica = FontFamily(
    Font(R.font.geologica_semibold, FontWeight.SemiBold),
    Font(R.font.geologica_bold, FontWeight.Bold),
)

val Onest = FontFamily(
    Font(R.font.onest_regular, FontWeight.Normal),
    Font(R.font.onest_semibold, FontWeight.SemiBold),
)

private val base = Typography()

val KolyTypography = Typography(
    displayLarge = base.displayLarge.copy(fontFamily = Geologica, fontWeight = FontWeight.Bold, letterSpacing = (-0.03).em),
    displayMedium = base.displayMedium.copy(fontFamily = Geologica, fontWeight = FontWeight.Bold, letterSpacing = (-0.03).em),
    displaySmall = base.displaySmall.copy(fontFamily = Geologica, fontWeight = FontWeight.Bold, letterSpacing = (-0.03).em),
    headlineLarge = base.headlineLarge.copy(fontFamily = Geologica, fontWeight = FontWeight.Bold, letterSpacing = (-0.03).em),
    headlineMedium = base.headlineMedium.copy(fontFamily = Geologica, fontWeight = FontWeight.Bold, letterSpacing = (-0.03).em),
    headlineSmall = base.headlineSmall.copy(fontFamily = Geologica, fontWeight = FontWeight.SemiBold, letterSpacing = (-0.03).em),
    titleLarge = base.titleLarge.copy(fontFamily = Geologica, fontWeight = FontWeight.SemiBold, letterSpacing = (-0.03).em),
    titleMedium = base.titleMedium.copy(fontFamily = Onest, fontWeight = FontWeight.SemiBold),
    titleSmall = base.titleSmall.copy(fontFamily = Onest, fontWeight = FontWeight.SemiBold),
    bodyLarge = base.bodyLarge.copy(fontFamily = Onest),
    bodyMedium = base.bodyMedium.copy(fontFamily = Onest),
    bodySmall = base.bodySmall.copy(fontFamily = Onest),
    labelLarge = base.labelLarge.copy(fontFamily = Onest, fontWeight = FontWeight.SemiBold),
    labelMedium = base.labelMedium.copy(fontFamily = Onest, fontWeight = FontWeight.SemiBold),
    labelSmall = base.labelSmall.copy(fontFamily = Onest),
)

private val KolyShapes = Shapes(
    extraSmall = RoundedCornerShape(6.dp),
    small = RoundedCornerShape(8.dp),
    medium = RoundedCornerShape(8.dp),
    large = RoundedCornerShape(12.dp),
    extraLarge = RoundedCornerShape(12.dp),
)

/** Big countdown digits. */
val CountdownStyle = TextStyle(
    fontFamily = Geologica,
    fontWeight = FontWeight.Bold,
    fontSize = 64.sp,
    lineHeight = 68.sp,
    letterSpacing = (-0.06).em,
)

private fun brandScheme(c: KolyColors): ColorScheme {
    val scheme = if (c.dark) darkColorScheme() else lightColorScheme()
    val raised = if (c.dark) Color(0xFF1B2546) else Color(0xFFF6ECD6)
    return scheme.copy(
        primary = if (c.dark) c.on else Color(0xFF8A5A00),
        onPrimary = if (c.dark) Color(0xFF241A00) else Color.White,
        primaryContainer = if (c.dark) Color(0xFF3A2E10) else Color(0xFFFFE3A3),
        onPrimaryContainer = if (c.dark) Color(0xFFFFE3A3) else Color(0xFF2B1D00),
        secondary = c.mark,
        secondaryContainer = c.text,
        onSecondaryContainer = c.background,
        background = c.background,
        onBackground = c.text,
        surface = c.background,
        onSurface = c.text,
        surfaceVariant = raised,
        onSurfaceVariant = c.textSecondary,
        surfaceContainerLowest = c.background,
        surfaceContainerLow = raised,
        surfaceContainer = c.background,
        surfaceContainerHigh = raised,
        surfaceContainerHighest = if (c.dark) Color(0xFF202B50) else Color(0xFFF1E6CD),
        outline = if (c.dark) Color(0xFF4A5470) else Color(0xFF8D95AA),
        outlineVariant = c.track,
    )
}

@Composable
fun KolyTheme(
    mode: ThemeMode = ThemeMode.SYSTEM,
    dynamicColor: Boolean = false,
    content: @Composable () -> Unit,
) {
    val dark = when (mode) {
        ThemeMode.SYSTEM -> isSystemInDarkTheme()
        ThemeMode.LIGHT -> false
        ThemeMode.DARK -> true
    }
    val brand = if (dark) DarkKolyColors else LightKolyColors
    val scheme = if (dynamicColor && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        val ctx = LocalContext.current
        if (dark) dynamicDarkColorScheme(ctx) else dynamicLightColorScheme(ctx)
    } else {
        brandScheme(brand)
    }
    val colors = if (dynamicColor && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        brand.copy(
            background = scheme.background,
            card = scheme.surfaceContainer,
            text = scheme.onSurface,
            textSecondary = scheme.onSurfaceVariant,
            track = scheme.surfaceContainerHighest,
        )
    } else {
        brand
    }
    CompositionLocalProvider(LocalKolyColors provides colors) {
        SystemBarIcons()
        MaterialTheme(colorScheme = scheme, typography = KolyTypography, shapes = KolyShapes, content = content)
    }
}
