# Emect Android app

A thin Android shell (Capacitor) that opens the live site at https://emect.netlify.app,
so every website update shows up in the app immediately - no rebuild needed.

## Get the APK
1. Push this folder and `.github/workflows/android-apk.yml` to GitHub.
2. GitHub > Actions > "Build Android APK" > Run workflow (~5 minutes).
3. Open the finished run, download **Emect-debug-apk** (a zip), unzip it to get `app-debug.apk`.

## Install on a phone
Send `app-debug.apk` to a friend (WhatsApp, Drive...). They open it and allow
"Install unknown apps" for that app when Android asks.

## Change the site address
Edit `server.url` and `allowNavigation` in `capacitor.config.json`.

Note: a debug APK is for testing only. The Play Store needs a signed release `.aab`.
