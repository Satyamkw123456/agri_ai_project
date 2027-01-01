# Satyam Agrotech — Capacitor Android Build & Production Guide

## 1. Architecture Summary

Satyam Agrotech uses a **dual-mode architecture**:

| Target | Build Command | Output | Included Experiences |
|---|---|---|---|
| **Web Platform** | `npm run build` | `.next/standalone` (SSR) | Public site + Farmer app (`/dashboard/*`) + Web-only Admin portal (`/admin/*`) |
| **Android APK (Capacitor 7)** | `npm run build:mobile` | `out/` → `android/app/src/main/assets/public/` | Public site + Farmer app (`/dashboard/*`) **only**. `/admin/*`, `/dashboard/admin`, and `src/proxy.ts` are strictly excluded by `scripts/build-mobile.mjs`. |
| **Backend API** | `node server.js` | Express 5 + Prisma 6 + PostgreSQL | All APIs, auth/RBAC, AI routing, weather, market, reports, cron worker |

**Why Capacitor 7 over Capacitor 8 / TWA?**
- **Capacitor 7** matches the installed Android SDK (`platforms/android-35`, `build-tools/35.0.0`) and Microsoft OpenJDK 21 LTS (`jdk-21.0.12.1+1`) with mature plugin coverage across all 13 native plugins (`@capacitor/camera`, `@capacitor/geolocation`, `@capacitor/network`, `@capacitor/status-bar`, `@capacitor/splash-screen`, `@capacitor/app`, `@capacitor/local-notifications`, `@capacitor/preferences`, `@capacitor/keyboard`, `@capacitor/filesystem`, `@capacitor/share`, `@capacitor-community/speech-recognition@7`, `@capacitor-community/text-to-speech@6`).
- Unlike a pure WebView/TWA, Capacitor gives **native Android Camera, Gallery, GPS, SpeechRecognizer, TextToSpeech, Local Notifications, Network detection, Hardware Back Button, and File Share Sheet** directly inside a standalone farmer-only APK.

---

## 2. Installed Native Plugins (13)

| Plugin | Version | Purpose | Permission Handling |
|---|---|---|---|
| `@capacitor/app` | 7.1.2 | Hardware back button, resume sync, exit safeguard | None |
| `@capacitor/camera` | 7.0.5 | Crop leaf capture & gallery picker + client JPEG compression | `CAMERA`, `READ_MEDIA_IMAGES` (requested on tap) |
| `@capacitor/filesystem` | 7.1.9 | Save exported CSV/PDF/JSON reports to cache | Scoped cache (no broad storage) |
| `@capacitor/share` | 7.0.4 | Native Android Share Sheet for exports | None |
| `@capacitor/geolocation` | 7.1.8 | Farm GPS coordinates for mapping & weather | `ACCESS_FINE_LOCATION` / `ACCESS_COARSE_LOCATION` (requested on tap) |
| `@capacitor/keyboard` | 7.0.6 | `adjustResize` body scrolling so soft keyboard hides no inputs | None |
| `@capacitor/local-notifications` | 7.0.7 | Calendar task reminders (scheduled/cancelled on CRUD) | `POST_NOTIFICATIONS` (Android 13+, requested when saving) |
| `@capacitor/network` | 7.0.4 | Reliable offline detection & auto-sync on reconnect | `ACCESS_NETWORK_STATE` |
| `@capacitor/preferences` | 7.0.4 | Native language persistence across process kills | None |
| `@capacitor/splash-screen` | 7.0.5 | Ocean-Teal splash screen controlled on mount | None |
| `@capacitor/status-bar` | 7.0.6 | Ocean-Teal `#081E26` status bar styling | None |
| `@capacitor-community/speech-recognition` | 7.0.1 | Native Android `SpeechRecognizer` (`en-IN`, `hi-IN`, `mr-IN`) | `RECORD_AUDIO` (requested on mic tap) + `<queries>` |
| `@capacitor-community/text-to-speech` | 6.1.0 | Native Android `TextToSpeech` with strict language check & speed control (`0.8x`/`1.0x`/`1.2x`) | `<queries>` for `TTS_SERVICE` |

---

## 3. Environment & Toolchain Setup (Windows PowerShell)

```powershell
$env:JAVA_HOME = "C:\Users\satyam\AppData\Local\Programs\jdk-21\jdk-21.0.12.1+1"
$env:ANDROID_HOME = "C:\Users\satyam\AppData\Local\Android\Sdk"
$env:ANDROID_SDK_ROOT = "C:\Users\satyam\AppData\Local\Android\Sdk"
$env:PATH = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:PATH"
```

> **Note:** If your default system `java` is JDK 26, always set `JAVA_HOME` to **JDK 21** before invoking Gradle.

---

## 4. Building Debug vs Production Release APK / AAB

### A. Local LAN Debug APK (for testing against local backend on the same Wi-Fi)
```powershell
cd ai-agro-platform
$env:NEXT_PUBLIC_API_URL = "http://<YOUR-PC-LAN-IP>:5000/api"
npm run build:mobile
npx cap sync android
cd android
.\gradlew.bat assembleDebug
```
Output: `ai-agro-platform/android/app/build/outputs/apk/debug/app-debug.apk`

- **Cleartext safety:** `android/app/src/main/AndroidManifest.xml` enforces `android:usesCleartextTraffic="false"` and `android:allowBackup="false"`. Only `android/app/src/debug/` permits HTTP cleartext to listed developer hosts (`localhost`, `127.0.0.1`, `10.0.2.2`, and the current LAN dev IP).
- **Backend CORS for Capacitor:** set `ALLOW_CAPACITOR_ORIGINS=true` in `ai-agro-backend/.env` so `https://localhost` and `capacitor://localhost` are explicitly allowed without wildcards.

### B. Production HTTPS Release APK / Google Play AAB
1. Deploy `ai-agro-backend` on a public **HTTPS** domain (with PostgreSQL, S3/object storage, OpenWeather, Agmarknet, cloud AI endpoint, and MSG91/SMS OTP).
2. Rebuild strictly targeting HTTPS:
   ```powershell
   cd ai-agro-platform
   $env:NEXT_PUBLIC_API_URL = "https://api.yourdomain.com/api"
   npm run build:mobile
   npx cap sync android
   ```
   Because `NEXT_PUBLIC_API_URL` starts with `https://`, `capacitor.config.ts` automatically sets `server.androidScheme = "https"` and `server.cleartext = false`.
3. Create an upload keystore **outside the repository** (never commit `.jks`/`.keystore` or passwords):
   ```powershell
   keytool -genkey -v -keystore C:\secure\satyam-release.jks -alias satyam -keyalg RSA -keysize 2048 -validity 10000
   ```
4. Sign via Android Studio (`Build → Generate Signed Bundle / APK`) or Gradle environment properties:
   ```powershell
   cd android
   .\gradlew.bat bundleRelease   # Generates Play Store AAB
   .\gradlew.bat assembleRelease # Generates signed APK
   ```

---

## 5. Regenerating Launcher Icons & Splash Screens

```powershell
cd ai-agro-platform
node scripts/generate-android-assets.mjs
```
Uses Playwright Chromium to render pixel-crisp `mdpi`/`hdpi`/`xhdpi`/`xxhdpi`/`xxxhdpi` legacy, round, and adaptive foreground icons (`60%` safe zone), `ic_stat_satyam.png`, and all 11 portrait/landscape splash screens from the official SVGs in `public/brand/`.

---

## 6. Installing the Debug APK on an Android Phone

1. Enable **Developer options → USB debugging** (or copy `app-debug.apk` onto the phone and allow **Install unknown apps** for your file manager).
2. Via USB (`adb`):
   ```powershell
   & "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" install -r "ai-agro-platform\android\app\build\outputs\apk\debug\app-debug.apk"
   ```
3. To reach the local backend on your PC from the phone over the **same Wi-Fi network**:
   - Start PostgreSQL and Ollama (if testing local AI).
   - Start `ai-agro-backend` on port `5000` with `ALLOW_CAPACITOR_ORIGINS=true` (and allow TCP `5000` in Windows Firewall on Private network).
   - Confirm the phone can open `http://<YOUR-PC-LAN-IP>:5000/api/health`.
4. To switch to **production**, rebuild with your deployed `https://` backend URL (never use `localhost` or LAN IPs for farmer distribution).

---

## 7. Official References
- Capacitor 7 Android Docs: https://capacitorjs.com/docs/android
- Next.js Static Export (`output: 'export'`): https://nextjs.org/docs/app/guides/static-exports
- Android App Signing & Play App Signing: https://developer.android.com/studio/publish/app-signing
- Android 11+ Package Visibility (`<queries>`): https://developer.android.com/training/package-visibility
- Google Play User Data & Account Deletion Policy: https://support.google.com/googleplay/android-developer/answer/13327111
- Capacitor Camera / Geolocation / Local Notifications / Speech Plugins: https://capacitorjs.com/docs/apis
