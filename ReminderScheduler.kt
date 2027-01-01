package com.creatordesk.app

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build

object ReminderScheduler {
    fun schedule(context: Context, id: String, title: String, body: String, triggerAtMillis: Long, repeatMillis: Long) {
        val record = org.json.JSONObject().apply {
            put("id", id); put("title", title); put("body", body)
            put("triggerAt", triggerAtMillis); put("repeat", repeatMillis)
        }
        context.getSharedPreferences("scheduled_creator_reminders", Context.MODE_PRIVATE)
            .edit().putString(id, record.toString()).apply()
        val intent = Intent(context, ReminderReceiver::class.java).apply {
            action = "com.creatordesk.app.REMINDER.$id"
            putExtra(ReminderReceiver.EXTRA_ID, id)
            putExtra(ReminderReceiver.EXTRA_TITLE, title)
            putExtra(ReminderReceiver.EXTRA_BODY, body)
            putExtra(ReminderReceiver.EXTRA_REPEAT, repeatMillis)
        }
        val pendingIntent = PendingIntent.getBroadcast(
            context,
            id.hashCode(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val whenMillis = triggerAtMillis.coerceAtLeast(System.currentTimeMillis() + 1000L)
        // Inexact allow-while-idle alarms do not require the special exact-alarm access.
        // Android may defer these slightly to protect battery life.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, whenMillis, pendingIntent)
        } else {
            alarmManager.set(AlarmManager.RTC_WAKEUP, whenMillis, pendingIntent)
        }
    }

    fun cancel(context: Context, id: String) {
        context.getSharedPreferences("scheduled_creator_reminders", Context.MODE_PRIVATE)
            .edit().remove(id).apply()
        val intent = Intent(context, ReminderReceiver::class.java).apply {
            action = "com.creatordesk.app.REMINDER.$id"
        }
        val pendingIntent = PendingIntent.getBroadcast(
            context,
            id.hashCode(),
            intent,
            PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
        )
        if (pendingIntent != null) {
            val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
            alarmManager.cancel(pendingIntent)
            pendingIntent.cancel()
        }
    }
}
