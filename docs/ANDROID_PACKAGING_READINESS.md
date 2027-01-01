# Satyam Agrotech — Android Packaging Readiness Guide & Checklist

> **Important Status:** **No APK or Android App Bundle (`.aab`) has been built or Play-Store-submitted yet.** This document prepares the architecture and checklist for the next packaging phase while the mobile-first web app & PWA are completed first.

---

## 1. Recommended Packaging Approach Comparison

| Dimension | Chrome Trusted Web Activity (TWA via Bubblewrap / PWABuilder) | Capacitor (Native Android Shell) |
|---|---|---|
| **Next.js 16 Compatibility** | **Excellent** — loads live HTTPS Next.js SSR/App Router site directly inside Chrome engine. | **Good** (either static export `output: 'export'` or hosted URL inside Android WebView; SSR features require hosted URL). |
| **App Size** | ~0.5 – 1.5 MB | ~15 – 35 MB |
| **Offline Support** | Service Worker + IndexedDB (`sw.js` + `offlineService.ts` + `/offline`) works natively. | Same web APIs plus optional native SQLite / Filesystem plugins. |
| **Authentication / Cookies** | Shares Chrome's cookie jar and standard HTTPS SameSite cookies cleanly. | WebView cookies behave separately; Bearer JWT + secure native storage plugin strongly recommended. |
| **Camera / Microphone / GPS** | Standard Web APIs (`capture="environment"`, `Web Speech API`, `Geolocation`) — full support in Chrome Android. | Requires Android runtime permission declarations + Capacitor plugin bridges (especially Web Speech API, which is inconsistent in generic WebView!). |
| **Notifications** | Web Push (VAPID) supported via Chrome. | Native FCM (`@capacitor/push-notifications`) recommended. |
| **Android Back Button** | Chrome handles history navigation natively out-of-the-box. | Requires `@capacitor/app` back-button listener. |
| **Maintenance Cost** | Lowest — instant web deploys without rebuilding APK/AAB for UI updates. | Medium — Android SDK / Gradle upgrades & plugin maintenance required. |
| **Google Play Review Risk** | Must satisfy PWA quality checks & Digital Asset Links (`assetlinks.json`), plus 14-day closed testing on newer personal accounts. | Lower friction for native wrappers, still subject to User Data & Account Deletion policies. |

### Recommendation for Satyam Agrotech
**Phase 1 Android Release: Chrome Trusted Web Activity (TWA) via Bubblewrap** pointed exclusively at the **farmer-only deployment** (`NEXT_PUBLIC_APP_MODE=farmer`, `start_url: /dashboard`), because:
1. Next.js 16 uses App Router SSR/dynamic routes (`force-dynamic`).
2. `Web Speech API` (`en-IN`, `hi-IN`, `mr-IN`) works reliably inside **Chrome on Android**, whereas plain Android System WebView often lacks SpeechRecognition!
3. Smallest download footprint (~1 MB) for affordable Indian Android phones on slower networks.
4. Keep **Capacitor** as the Phase 2 upgrade path if offline on-device ML, native FCM push, or Play Billing are added later.

---

## 2. Strict Farmer-Only Android Build Requirement
- Set **`NEXT_PUBLIC_APP_MODE=farmer`** for the Android-facing host/build:
  - `src/components/dashboard/Sidebar.tsx` and `src/app/dashboard/layout.tsx` contain **ZERO** admin buttons, admin menus, or role switchers.
  - `src/app/admin/layout.tsx` immediately redirects away when `NEXT_PUBLIC_APP_MODE=farmer`.
  - **Backend enforcement:** Every `/api/admin/*` route requires verified `authMiddleware` + `requireAdminAccess` + least-privilege `requirePermission(...)`. Even calling admin URLs/APIs directly with a farmer token returns **HTTP 403**.
- Keep the secured web Admin Portal on a separate web-only deployment (`NEXT_PUBLIC_APP_MODE=web`).

---

## 3. Official Research Source Links
- Chrome Trusted Web Activity Overview: https://developer.chrome.com/docs/android/trusted-web-activity/overview/
- Android TWA Verification & Digital Asset Links: https://developer.android.com/training/app-links/verify-android-applinks
- Google Play User Data & Account Deletion Policy: https://support.google.com/googleplay/android-developer/answer/10144311
- MDN Web Speech API: https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API
- Google Cloud Speech-to-Text V2 (Chirp) Pricing: https://cloud.google.com/speech-to-text/pricing
- Google Cloud Text-to-Speech (`mr-IN` / `hi-IN`): https://cloud.google.com/text-to-speech/pricing
- Mapbox Satellite & Raster Tiles: https://docs.mapbox.com/api/maps/raster-tiles/
- Esri World Imagery Terms of Use: https://www.esri.com/en-us/legal/terms/static-maps
- Copernicus Data Space (Sentinel-2, 10m multispectral): https://dataspace.copernicus.eu/
- Google Maps Map Tiles API: https://developers.google.com/maps/documentation/tile/overview
- IBM Carbon Design System: https://carbondesignsystem.com/
- W3C WCAG 2.2 AA Guidance: https://www.w3.org/WAI/standards-guidelines/wcag/

---

## 4. Production Packaging Checklist (Next Phase)
- [ ] Host production frontend & API behind **HTTPS** with valid TLS certificates.
- [ ] Deploy farmer-only origin (e.g., `app.satyamagrotech.in`) with `NEXT_PUBLIC_APP_MODE=farmer`.
- [ ] Verify `/manifest.webmanifest` passes Chrome Installability checks (`192x192`, `512x512`, `maskable`, `standalone`, `id`, `start_url: /dashboard`).
- [ ] Choose unique Android Application ID (e.g., `in.satyamagrotech.farmer`).
- [ ] Generate **upload keystore outside git** (`keytool -genkeypair`), store securely in password manager / CI secret vault; **never commit `.jks` or keystore passwords**.
- [ ] Configure Google Play App Signing and upload `/.well-known/assetlinks.json` containing the **Play App Signing SHA-256 fingerprint** (not just local debug/upload key!).
- [ ] Configure Android Splash Screen using Ocean-Teal `#0E4D5C` and `public/brand/satyam-agrotech-symbol.svg`.
- [ ] Verify App Links and system Back-button handling (close modals -> previous route -> safe root exit).
- [ ] Configure Google Play Console **Data Safety Form**:
  - Account creation: **Yes**
  - In-app deletion path: **Settings → Privacy & Account Data → Delete Account**
  - External web deletion URL (Play requirement): `https://<domain>/account/delete`
  - Public privacy policy URL: `https://<domain>/privacy`
- [ ] Verify runtime permissions prompt **only on user gesture**:
  - Camera (`CAMERA`) — only when user taps "Use Camera" on Crop AI
  - Microphone (`RECORD_AUDIO`) — only when user taps Voice button
  - Location (`ACCESS_COARSE_LOCATION` / `ACCESS_FINE_LOCATION`) — only when user taps "My GPS"
  - Notifications (`POST_NOTIFICATIONS`) — only after opt-in explanation
- [ ] Test **release-signed APK** on real low-cost Android phones (360×800, Android 11–15, slow 3G/offline, Devanagari rendering, rotation, app background/resume, token refresh, logout cache purge).
- [ ] Verify **licensed satellite imagery terms**: configure `NEXT_PUBLIC_MAPBOX_TOKEN` (commercial terms/quota) or ArcGIS Developer/Location Platform licensing before commercial production use of Esri World Imagery tiles.
- [ ] Verify **speech provider fallback**: if targeting browsers/WebViews lacking `mr-IN` / `hi-IN` SpeechRecognition or TTS voices, optionally evaluate server-side Google Cloud STT V2 / TTS (standard tier free allowance: 4M chars/mo TTS WaveNet/Standard; STT ~$0.016/min initial tier — confirm current GCP pricing prior to enabling).
