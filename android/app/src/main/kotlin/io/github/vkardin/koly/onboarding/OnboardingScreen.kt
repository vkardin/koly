package io.github.vkardin.koly.onboarding

import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import io.github.vkardin.koly.core.data.ScheduleRepository
import io.github.vkardin.koly.core.data.SettingsRepository
import io.github.vkardin.koly.core.data.SyncTrigger
import io.github.vkardin.koly.core.model.RegionIndexEntry
import io.github.vkardin.koly.core.ui.KolyCard
import io.github.vkardin.koly.core.ui.LocalKolyColors
import io.github.vkardin.koly.core.ui.R
import io.github.vkardin.koly.core.ui.Wordmark
import io.github.vkardin.koly.feature.places.GroupChips
import io.github.vkardin.koly.feature.places.HowToFindGroup
import io.github.vkardin.koly.feature.places.RegionList
import io.github.vkardin.koly.feature.settings.AppLanguage
import io.github.vkardin.koly.feature.settings.LanguagePicker
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import javax.inject.Inject

data class OnboardingState(
    val regions: List<RegionIndexEntry> = emptyList(),
    val loading: Boolean = false,
    val sourceUrls: Map<String, String> = emptyMap(),
)

@HiltViewModel
class OnboardingViewModel @Inject constructor(
    private val settings: SettingsRepository,
    private val schedules: ScheduleRepository,
    private val sync: SyncTrigger,
) : ViewModel() {
    private val loading = MutableStateFlow(false)
    private val sources = MutableStateFlow<Map<String, String>>(emptyMap())

    val state: StateFlow<OnboardingState> = combine(schedules.snapshot, loading, sources) { snap, busy, urls ->
        OnboardingState(snap.index?.regions.orEmpty(), busy, urls)
    }.stateIn(viewModelScope, SharingStarted.Eagerly, OnboardingState())

    init {
        loadRegions()
    }

    fun loadRegions() {
        if (loading.value) return
        viewModelScope.launch {
            loading.value = true
            try {
                if (schedules.current().index == null) sync.syncNow()
            } finally {
                loading.value = false
            }
        }
    }

    fun loadSource(regionId: String) {
        if (sources.value.containsKey(regionId)) return
        viewModelScope.launch {
            schedules.fetchRegion(regionId)?.sourceUrl?.let { sources.value = sources.value + (regionId to it) }
        }
    }

    fun finish(label: String, regionId: String, group: String) {
        viewModelScope.launch {
            if (settings.current().places.isEmpty()) settings.addPlace(label, regionId, group)
            settings.setOnboardingDone()
            sync.syncNow()
        }
    }
}

private const val STEPS = 4

@Composable
fun OnboardingScreen(viewModel: OnboardingViewModel = hiltViewModel()) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val ctx = LocalContext.current
    val c = LocalKolyColors.current
    var step by rememberSaveable { mutableIntStateOf(0) }
    var language by rememberSaveable { mutableStateOf(AppLanguage.current()) }
    var regionId by rememberSaveable { mutableStateOf<String?>(null) }
    var group by rememberSaveable { mutableStateOf<String?>(null) }
    var picking by rememberSaveable { mutableStateOf(false) }
    var pickedLabel by rememberSaveable { mutableStateOf<String?>(null) }
    var notifyAsked by rememberSaveable { mutableStateOf(false) }
    var notifyGranted by rememberSaveable {
        mutableStateOf(
            Build.VERSION.SDK_INT < 33 ||
                ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED,
        )
    }
    var exactAllowed by remember { mutableStateOf(io.github.vkardin.koly.feature.settings.canScheduleExact(ctx)) }
    androidx.lifecycle.compose.LifecycleResumeEffect(Unit) {
        exactAllowed = io.github.vkardin.koly.feature.settings.canScheduleExact(ctx)
        onPauseOrDispose { }
    }
    val permission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        notifyGranted = granted
        notifyAsked = true
    }
    val region = state.regions.firstOrNull { it.id == regionId }
    LaunchedEffect(regionId) { regionId?.let(viewModel::loadSource) }
    val defaultLabel = stringResource(R.string.default_place_label)

    val canGoNext = when (step) {
        1 -> region != null
        2 -> group != null && region?.groups?.contains(group) == true
        else -> true
    }

    if (picking) {
        AddressPicker(
            regionId = regionId,
            onDismiss = { picking = false },
            onPick = { r, g, label ->
                regionId = r
                group = g
                pickedLabel = label
                picking = false
            },
        )
    }
    Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        Column(Modifier.fillMaxSize().safeDrawingPadding().padding(horizontal = 20.dp)) {
            Spacer(Modifier.height(12.dp))
            StepIndicator(step)
            Spacer(Modifier.height(16.dp))
            AnimatedContent(
                targetState = step,
                transitionSpec = { fadeIn() togetherWith fadeOut() },
                modifier = Modifier.weight(1f),
                label = "onboarding-step",
            ) { current ->
                Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
                    when (current) {
                        0 -> {
                            Spacer(Modifier.height(32.dp))
                            io.github.vkardin.koly.core.ui.LogoMark(size = 64.dp)
                            Spacer(Modifier.height(20.dp))
                            Text(
                                stringResource(R.string.app_name),
                                style = MaterialTheme.typography.displaySmall.copy(fontWeight = androidx.compose.ui.text.font.FontWeight.Bold),
                                color = c.text,
                                modifier = Modifier.semantics { heading() },
                            )
                            Spacer(Modifier.height(10.dp))
                            Text(stringResource(R.string.onb_welcome_body), style = MaterialTheme.typography.bodyLarge, color = c.text)
                            Spacer(Modifier.height(32.dp))
                            Text(stringResource(R.string.onb_change_language), style = MaterialTheme.typography.labelLarge, color = c.textSecondary)
                            Spacer(Modifier.height(8.dp))
                            LanguagePicker(language, onSelect = {
                                language = it
                                AppLanguage.set(it)
                            })
                            Spacer(Modifier.height(28.dp))
                            Text(stringResource(R.string.onb_note), style = MaterialTheme.typography.bodySmall, color = c.textSecondary)
                        }
                        1 -> {
                            Title(R.string.onb_region_title)
                            when {
                                state.regions.isNotEmpty() -> RegionList(state.regions, regionId, onSelect = {
                                    if (it.id != regionId) {
                                        group = null
                                        pickedLabel = null
                                    }
                                    regionId = it.id
                                })
                                state.loading -> Box(Modifier.fillMaxWidth().padding(32.dp), contentAlignment = Alignment.Center) {
                                    CircularProgressIndicator()
                                }
                                else -> {
                                    Text(stringResource(R.string.load_failed), style = MaterialTheme.typography.bodyMedium)
                                    Spacer(Modifier.height(8.dp))
                                    OutlinedButton(onClick = viewModel::loadRegions) { Text(stringResource(R.string.retry)) }
                                }
                            }
                        }
                        2 -> {
                            Title(R.string.onb_group_title)
                            if (region != null) {
                                Text(
                                    region.name.forLanguage(language),
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = c.textSecondary,
                                )
                                Spacer(Modifier.height(4.dp))
                                Text(stringResource(R.string.onb_group_hint), style = MaterialTheme.typography.bodyMedium, color = c.textSecondary)
                                Spacer(Modifier.height(16.dp))
                                // The easy way first: most people know their address, not their group.
                                Button(
                                    onClick = { picking = true },
                                    modifier = Modifier.fillMaxWidth().heightIn(min = 52.dp),
                                    shape = RoundedCornerShape(16.dp),
                                ) {
                                    Icon(painterResource(R.drawable.ic_map), contentDescription = null, modifier = Modifier.size(20.dp))
                                    Spacer(Modifier.width(10.dp))
                                    Text(stringResource(R.string.find_by_address))
                                }
                                val picked = pickedLabel
                                if (picked != null && group != null) {
                                    Spacer(Modifier.height(10.dp))
                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        Icon(painterResource(R.drawable.ic_check), contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(18.dp))
                                        Spacer(Modifier.width(8.dp))
                                        Text(stringResource(R.string.picked_from_map, picked, group!!), style = MaterialTheme.typography.bodyMedium, color = c.text)
                                    }
                                }
                                Spacer(Modifier.height(20.dp))
                                GroupChips(region.groups, group, onSelect = {
                                    group = it
                                    pickedLabel = null
                                })
                                Spacer(Modifier.height(8.dp))
                                HowToFindGroup(state.sourceUrls[region.id])
                            }
                        }
                        else -> {
                            Title(R.string.onb_notify_title)
                            Text(stringResource(R.string.onb_notify_body), style = MaterialTheme.typography.bodyLarge)
                            Spacer(Modifier.height(16.dp))
                            if (notifyGranted) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Icon(painterResource(R.drawable.ic_check), contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                                    Spacer(Modifier.width(8.dp))
                                    Text(stringResource(R.string.onb_notify_granted), style = MaterialTheme.typography.titleMedium)
                                }
                                if (!exactAllowed) {
                                    Spacer(Modifier.height(16.dp))
                                    Text(stringResource(R.string.exact_alarms_hint), style = MaterialTheme.typography.bodyMedium, color = c.textSecondary)
                                    Spacer(Modifier.height(8.dp))
                                    OutlinedButton(onClick = {
                                        val intent = android.content.Intent(
                                            android.provider.Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
                                            android.net.Uri.parse("package:${ctx.packageName}"),
                                        )
                                        runCatching { ctx.startActivity(intent) }
                                    }) { Text(stringResource(R.string.exact_alarms)) }
                                }
                            } else {
                                Button(onClick = { permission.launch(Manifest.permission.POST_NOTIFICATIONS) }) {
                                    Icon(painterResource(R.drawable.ic_bell), contentDescription = null)
                                    Spacer(Modifier.width(8.dp))
                                    Text(stringResource(R.string.onb_notify_allow))
                                }
                                if (notifyAsked) {
                                    Spacer(Modifier.height(8.dp))
                                    Text(stringResource(R.string.onb_notify_denied), style = MaterialTheme.typography.bodySmall, color = c.textSecondary)
                                }
                            }
                        }
                    }
                    Spacer(Modifier.height(16.dp))
                }
            }
            Row(
                Modifier.fillMaxWidth().padding(vertical = 12.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                if (step > 0) {
                    TextButton(onClick = { step-- }) { Text(stringResource(R.string.back)) }
                } else {
                    Spacer(Modifier.width(1.dp))
                }
                if (step < STEPS - 1) {
                    Button(onClick = { step++ }, enabled = canGoNext) { Text(stringResource(R.string.next)) }
                } else {
                    Button(onClick = { viewModel.finish(pickedLabel ?: defaultLabel, regionId!!, group!!) }, enabled = region != null && group != null) {
                        Text(stringResource(R.string.guide_start))
                    }
                }
            }
        }
    }
}

/** "I don't know my group": the power map, where tapping a building picks its group. */
@Composable
internal fun AddressPicker(regionId: String?, onDismiss: () -> Unit, onPick: (String, String, String) -> Unit) {
    val c = LocalKolyColors.current
    androidx.compose.ui.window.Dialog(
        onDismissRequest = onDismiss,
        properties = androidx.compose.ui.window.DialogProperties(usePlatformDefaultWidth = false, decorFitsSystemWindows = false),
    ) {
        io.github.vkardin.koly.core.ui.SystemBarIcons()
        Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
            Column(Modifier.fillMaxSize().safeDrawingPadding()) {
                Row(Modifier.fillMaxWidth().padding(start = 4.dp, end = 16.dp, top = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                    androidx.compose.material3.IconButton(onClick = onDismiss) {
                        Icon(painterResource(R.drawable.ic_arrow_back), contentDescription = stringResource(R.string.back))
                    }
                    Text(stringResource(R.string.find_on_map_title), style = MaterialTheme.typography.titleLarge)
                }
                Text(
                    stringResource(R.string.find_on_map_hint),
                    style = MaterialTheme.typography.bodyMedium,
                    color = c.textSecondary,
                    modifier = Modifier.padding(start = 20.dp, end = 20.dp, bottom = 10.dp),
                )
                Box(Modifier.weight(1f).fillMaxWidth()) {
                    io.github.vkardin.koly.map.MapScreen(focusRegion = regionId, onPick = onPick)
                }
            }
        }
    }
}

@Composable
private fun Title(text: Int) {
    Text(
        stringResource(text),
        style = MaterialTheme.typography.headlineSmall,
        modifier = Modifier.padding(bottom = 12.dp).semantics { heading() },
    )
}

@Composable
private fun StepIndicator(step: Int) {
    val c = LocalKolyColors.current
    val description = stringResource(R.string.onb_step, step + 1, STEPS)
    Row(
        Modifier.fillMaxWidth().semantics { contentDescription = description },
        horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        repeat(STEPS) { i ->
            Box(
                Modifier
                    .weight(1f)
                    .height(4.dp)
                    .clip(RoundedCornerShape(2.dp))
                    .background(if (i <= step) MaterialTheme.colorScheme.primary else c.track),
            )
        }
    }
    Spacer(Modifier.size(4.dp))
    Text(description, style = MaterialTheme.typography.labelSmall, color = c.textSecondary)
}
