package com.creatordesk.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import org.json.JSONObject

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != Intent.ACTION_BOOT_COMPLETED) return
        val prefs = context.getSharedPreferences("scheduled_creator_reminders", Context.MODE_PRIVATE)
        val now = System.currentTimeMillis()
        prefs.all.forEach { (key, value) ->
            val raw = value as? String ?: return@forEach
            try {
                val data = JSONObject(raw)
                var at = data.optLong("triggerAt")
                val repeat = data.optLong("repeat")
                if (repeat > 0L) while (at <= now) at += repeat
                if (at > now) {
                    ReminderScheduler.schedule(
                        context,
                        data.optString("id", key),
                        data.optString("title", "CreatorDesk reminder"),
                        data.optString("body", "Your scheduled task is due."),
                        at,
                        repeat
                    )
                } else {
                    prefs.edit().remove(key).apply()
                }
            } catch (_: Exception) {
                prefs.edit().remove(key).apply()
            }
        }
    }
}
