package com.creatordesk.app

import android.Manifest
import android.app.Activity
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.widget.Toast
import androidx.core.content.ContextCompat
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewClientCompat

class MainActivity : Activity() {
    private lateinit var webView: WebView
    private val notificationPermissionRequest = 4102

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = android.graphics.Color.rgb(16, 19, 27)
        window.navigationBarColor = android.graphics.Color.rgb(16, 19, 27)
        NotificationHelper.ensureChannel(this)

        webView = WebView(this)
        webView.setBackgroundColor(android.graphics.Color.rgb(14, 17, 24))
        webView.settings.javaScriptEnabled = true
        webView.settings.domStorageEnabled = true
        webView.settings.allowFileAccess = false
        webView.settings.allowContentAccess = false
        webView.settings.javaScriptCanOpenWindowsAutomatically = false
        webView.settings.setSupportMultipleWindows(false)
        webView.settings.mixedContentMode = android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW
        webView.overScrollMode = View.OVER_SCROLL_NEVER
        webView.addJavascriptInterface(ReminderBridge(this), "NativeReminders")

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView.webViewClient = object : WebViewClientCompat() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): android.webkit.WebResourceResponse? {
                return assetLoader.shouldInterceptRequest(request.url)
            }

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                // Keep the app's bundled interface inside this WebView. External links open
                // in the user's browser instead of replacing the CreatorDesk workspace.
                val host = request.url.host
                if (host == "appassets.androidplatform.net") return false
                return try {
                    startActivity(android.content.Intent(android.content.Intent.ACTION_VIEW, request.url))
                    true
                } catch (_: Exception) {
                    true
                }
            }
        }
        webView.webChromeClient = WebChromeClient()
        setContentView(webView)
        webView.loadUrl("https://appassets.androidplatform.net/assets/index.html")
    }

    fun requestNotificationPermission() {
        if (Build.VERSION.SDK_INT < 33) {
            Toast.makeText(this, "Android notifications are available", Toast.LENGTH_SHORT).show()
            return
        }
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED) {
            Toast.makeText(this, "Notifications are enabled", Toast.LENGTH_SHORT).show()
        } else {
            requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), notificationPermissionRequest)
        }
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == notificationPermissionRequest) {
            val granted = grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED
            Toast.makeText(this, if (granted) "CreatorDesk notifications enabled" else "Notifications were not allowed", Toast.LENGTH_SHORT).show()
        }
    }

    @Suppress("DEPRECATION")
    override fun onBackPressed() {
        if (::webView.isInitialized && webView.canGoBack()) webView.goBack() else super.onBackPressed()
    }

    override fun onDestroy() {
        if (::webView.isInitialized) {
            webView.removeJavascriptInterface("NativeReminders")
            webView.stopLoading()
            webView.destroy()
        }
        super.onDestroy()
    }
}

class ReminderBridge(private val activity: MainActivity) {
    @JavascriptInterface
    fun scheduleReminder(id: String, title: String, body: String, atMillis: Double, repeatMillis: Double) {
        val safeId = id.take(120)
        if (safeId.isBlank()) return
        ReminderScheduler.schedule(
            activity.applicationContext,
            safeId,
            title.take(100),
            body.take(240),
            atMillis.toLong(),
            repeatMillis.toLong().coerceAtLeast(0L)
        )
    }

    @JavascriptInterface
    fun cancelReminder(id: String) {
        if (id.isNotBlank()) ReminderScheduler.cancel(activity.applicationContext, id.take(120))
    }

    @JavascriptInterface
    fun requestNotificationPermission() {
        activity.runOnUiThread { activity.requestNotificationPermission() }
    }

    @JavascriptInterface
    fun consumeDeliveredReminderIds(): String {
        val prefs = activity.getSharedPreferences("delivered_creator_reminders", android.content.Context.MODE_PRIVATE)
        val ids = prefs.getStringSet("ids", emptySet())?.toList() ?: emptyList()
        prefs.edit().remove("ids").apply()
        return org.json.JSONArray(ids).toString()
    }

    @JavascriptInterface
    fun isNativeApp(): Boolean = true
}
