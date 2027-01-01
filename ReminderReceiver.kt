package com.creatordesk.app

import android.Manifest
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import org.json.JSONObject

class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val id = intent.getStringExtra(EXTRA_ID).orEmpty()
        val title = intent.getStringExtra(EXTRA_TITLE).orEmpty().ifBlank { "CreatorDesk reminder" }
        val body = intent.getStringExtra(EXTRA_BODY).orEmpty().ifBlank { "Your scheduled task is due." }
        val repeat = intent.getLongExtra(EXTRA_REPEAT, 0L)
        if (id.isBlank()) return

        NotificationHelper.ensureChannel(context)
        val openApp = Intent(context, MainActivity::class.java)
        val contentIntent = PendingIntent.getActivity(
            context, id.hashCode(), openApp,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val notification = NotificationCompat.Builder(context, NotificationHelper.CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(contentIntent)
            .build()

        val permissionGranted = Build.VERSION.SDK_INT < 33 ||
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
        if (permissionGranted) {
            try { NotificationManagerCompat.from(context).notify(id.hashCode(), notification) } catch (_: SecurityException) { }
        }

        val scheduledPrefs = context.getSharedPreferences("scheduled_creator_reminders", Context.MODE_PRIVATE)
        if (repeat > 0L) {
            // Advance from the scheduled occurrence rather than delivery time, preventing drift.
            var nextAt = System.currentTimeMillis()
            try {
                val record = JSONObject(scheduledPrefs.getString(id, "{}") ?: "{}")
                nextAt = record.optLong("triggerAt", nextAt)
            } catch (_: Exception) { }
            val now = System.currentTimeMillis()
            do { nextAt += repeat } while (nextAt <= now)
            ReminderScheduler.schedule(context, id, title, body, nextAt, repeat)
        } else {
            scheduledPrefs.edit().remove(id).apply()
            if (id.startsWith("rem_")) {
                val deliveredPrefs = context.getSharedPreferences("delivered_creator_reminders", Context.MODE_PRIVATE)
                val delivered = deliveredPrefs.getStringSet("ids", emptySet())?.toMutableSet() ?: mutableSetOf()
                delivered.add(id)
                deliveredPrefs.edit().putStringSet("ids", delivered).apply()
            }
        }
    }

    companion object {
        const val EXTRA_ID = "reminder_id"
        const val EXTRA_TITLE = "reminder_title"
        const val EXTRA_BODY = "reminder_body"
        const val EXTRA_REPEAT = "reminder_repeat"
    }
}

object NotificationHelper {
    const val CHANNEL_ID = "creatordesk_reminders"
    fun ensureChannel(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            val channel = android.app.NotificationChannel(
                CHANNEL_ID,
                "CreatorDesk reminders",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Focus timer and scheduled creator task reminders"
                enableVibration(true)
            }
            manager.createNotificationChannel(channel)
        }
    }
}
