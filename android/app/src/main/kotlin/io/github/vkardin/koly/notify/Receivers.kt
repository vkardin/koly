package io.github.vkardin.koly.notify

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import dagger.hilt.android.AndroidEntryPoint
import io.github.vkardin.koly.sync.SyncManager
import io.github.vkardin.koly.sync.SyncWork
import io.github.vkardin.koly.MainActivity
import io.github.vkardin.koly.update.ReleaseUpdater
import io.github.vkardin.koly.update.UpdateNotice
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import javax.inject.Inject

private val receiverScope = CoroutineScope(SupervisorJob() + Dispatchers.Default)

private fun BroadcastReceiver.runAsync(block: suspend () -> Unit) {
    val pending = goAsync()
    receiverScope.launch {
        try {
            block()
        } finally {
            pending.finish()
        }
    }
}

/** The single upcoming alarm: a warning is due or some place changes state. */
@AndroidEntryPoint
class AlarmReceiver : BroadcastReceiver() {
    @Inject lateinit var sync: SyncManager

    override fun onReceive(context: Context, intent: Intent) {
        runAsync { sync.onAlarm() }
    }
}

/** Reboot, app update, clock or time zone change: plan everything again. */
@AndroidEntryPoint
class SystemEventsReceiver : BroadcastReceiver() {
    @Inject lateinit var sync: SyncManager
    @Inject lateinit var updater: ReleaseUpdater

    override fun onReceive(context: Context, intent: Intent) {
        SyncWork.schedulePeriodic(context)
        if (intent.action == Intent.ACTION_MY_PACKAGE_REPLACED) UpdateNotice.clear(context)
        // Android closes an app to update it and does not let it open itself again: a notification is the way back.
        if (intent.action == Intent.ACTION_MY_PACKAGE_REPLACED && updater.takeReopen()) {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
                runCatching { context.startActivity(Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
            } else {
                UpdateNotice.done(context)
            }
        }
        runAsync { sync.refreshLocal() }
    }
}
