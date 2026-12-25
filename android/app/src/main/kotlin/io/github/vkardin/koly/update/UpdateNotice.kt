package io.github.vkardin.koly.update

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import io.github.vkardin.koly.MainActivity
import io.github.vkardin.koly.core.ui.R

/** One quiet notification about updates: a version waits for a confirmation, or the app was just updated by hand. */
internal object UpdateNotice {
    private const val CHANNEL = "updates"
    private const val ID = 7001

    /** False when notifications are off: then the app offers the version when it is opened. */
    fun offer(context: Context, version: String): Boolean =
        show(context, context.getString(R.string.update_dialog_title), context.getString(R.string.update_notice, version))

    fun done(context: Context): Boolean =
        show(context, context.getString(R.string.update_done_title), context.getString(R.string.update_done_body))

    fun clear(context: Context) = context.getSystemService(NotificationManager::class.java).cancel(ID)

    private fun show(context: Context, title: String, text: String): Boolean {
        val manager = context.getSystemService(NotificationManager::class.java)
        if (!manager.areNotificationsEnabled()) return false
        if (Build.VERSION.SDK_INT >= 33 &&
            context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) {
            return false
        }
        manager.createNotificationChannel(
            NotificationChannel(CHANNEL, context.getString(R.string.update_title), NotificationManager.IMPORTANCE_LOW),
        )
        val open = PendingIntent.getActivity(
            context,
            ID,
            Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        manager.notify(
            ID,
            Notification.Builder(context, CHANNEL)
                .setSmallIcon(io.github.vkardin.koly.R.drawable.ic_notification)
                .setColor(0xFFFFC24A.toInt())
                .setContentTitle(title)
                .setContentText(text)
                .setContentIntent(open)
                .setAutoCancel(true)
                .build(),
        )
        return true
    }
}
