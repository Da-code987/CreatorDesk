# CreatorDesk Android project

This is the Android Studio source project for CreatorDesk 2.1. It builds a hybrid Android APK with the workspace interface bundled into the application, Android-native scheduled notifications, timer/reminder alarm delivery and restore-after-reboot support.

## Cloud APK build from a phone

1. Create a private GitHub repository.
2. Upload the contents of this folder to the repository root. Include the hidden `.github/workflows/build-android.yml` file.
3. Open the repository's **Actions** tab.
4. Select **Build CreatorDesk Android APK** and tap **Run workflow**.
5. Download the `CreatorDesk-Android-debug-apk` artifact after a successful run.
6. Extract `app-debug.apk` from the artifact and install it on Android.

The workflow installs JDK 17 and Android SDK 35 in the GitHub runner, then builds the debug APK with Gradle 8.9. You do not need Android Studio on your phone.

## Android Studio build

Open this folder in Android Studio, sync Gradle, and choose **Build → Build Bundle(s) / APK(s) → Build APK(s)**. The output is `app/build/outputs/apk/debug/app-debug.apk`.

## Gemini connection

The APK has no embedded Gemini API key. Deploy the separate Node backend from the full CreatorDesk project using a Node.js HTTPS host. Set `GEMINI_API_KEY`, `APP_PASSWORD`, and `NODE_ENV=production` as private host environment variables. In the installed app, open **Settings & backup → AI server URL (Android app only)** and set the backend HTTPS origin. Then authenticate in **CreatorDesk AI**.

## Notifications

The app uses `AlarmManager.setAndAllowWhileIdle()` and Android notification channels. These are inexact alarms, not exact alarm-clock alarms. Android can defer them under Doze or battery restrictions. The app asks for notification permission on Android 13 and later. Reminders are stored for restoration after device reboot.

## Project scope

This is a hybrid Android app: its CreatorDesk screens are bundled HTML/CSS/JavaScript, but they are loaded locally inside an Android APK. Android provides the launcher app, app storage, notification permission and background reminder engine. It is not a pure Kotlin/Compose rewrite of every screen.
