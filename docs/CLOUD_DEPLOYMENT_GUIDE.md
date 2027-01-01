# Satyam Agrotech — Cloud Deployment & Shareable APK Guide

This guide deploys the **live HTTPS backend**, **managed PostgreSQL**, **persistent object storage**, **web app + web-only admin portal**, and produces a **shareable farmer-only Android APK** that works on any Android phone **without keeping your laptop running**.

---

## 1. Recommended Free / Low-Cost Architecture & Official Limits

| Layer | Recommended Provider | Current Free-Tier Highlights (Official Docs) | Important Catch / Scaling Cost |
|---|---|---|---|
| **Backend API (Express 5 + Prisma 6)** | **Render** (`render.yaml` Blueprint included at repo root) | Free Node.js web service, **750 instance hrs/mo** | **Spins down after 15 min idle** (~50–60s cold start); ephemeral local disk (must use S3/R2 for uploads!). Always-on paid tier starts at Starter (no sleep). |
| **PostgreSQL Database** | **Neon** | **1 GB storage**, **100 CU-hrs/mo**, up to 100 projects / 10 branches, 5 GB transfer, 6h restore window | **Scales to zero after 5 min idle** (~300ms–1s wake). |
| **Object Storage (Scan Photos & Uploads)** | **Cloudflare R2** *(preferred)* or **Supabase Storage (S3)** | **R2:** 10 GB storage, 1M writes/mo, 100M reads/mo, **\$0 egress**. **Supabase:** 1 GB storage, 5 GB egress, 50 MB max file. | R2 requires a payment method on file even within free tier; Supabase pauses free projects after **7 days of zero DB activity**. |
| **Web App + Web Admin Portal (Next.js 16)** | **Vercel** *(non-commercial Hobby)* or **Render** | **Vercel Hobby:** 100 GB fast transfer/mo, 100 deploys/day | Hobby is **strictly non-commercial** and hard-stops on cap; commercial launches require Vercel Pro (\$20/seat/mo) or Render web service. |

Official documentation links:
- Render Free Web Services: https://render.com/docs/free
- Render Blueprints (`render.yaml`): https://render.com/docs/blueprint-spec
- Neon Plans & Limits: https://neon.com/docs/introduction/plans
- Cloudflare R2 Pricing: https://developers.cloudflare.com/r2/pricing/
- Supabase Pricing: https://supabase.com/pricing
- Vercel Hobby Plan Limits: https://vercel.com/docs/limits/overview

---

## 2. Step-by-Step Deployment (Once Accounts Are Created)

### Step 1 — Create Neon PostgreSQL Database
1. Sign up at https://neon.tech and create a project (`satyam-agrotech`, region closest to India such as Singapore `ap-southeast-1`).
2. Copy the **pooled** or direct PostgreSQL connection string (`postgresql://...?sslmode=require`).

### Step 2 — Create Object Storage (Cloudflare R2 or Supabase Storage)
- **Cloudflare R2 (recommended for zero egress):**
  - Create private bucket `satyam-agrotech-uploads`.
  - Generate an R2 API token (Object Read & Write).
  - Backend env vars:
    ```env
    STORAGE_DRIVER=s3
    AWS_REGION=auto
    AWS_S3_BUCKET=satyam-agrotech-uploads
    S3_ENDPOINT=https://<ACCOUNT_ID>.r2.cloudflarestorage.com
    S3_FORCE_PATH_STYLE=false
    AWS_ACCESS_KEY_ID=<your-r2-access-key>
    AWS_SECRET_ACCESS_KEY=<your-r2-secret-key>
    ```
- **Supabase Storage S3 alternative:**
  ```env
  STORAGE_DRIVER=s3
  AWS_REGION=<project-region>
  AWS_S3_BUCKET=<bucket-name>
  S3_ENDPOINT=https://<PROJECT_REF>.supabase.co/storage/v1/s3
  S3_FORCE_PATH_STYLE=true
  AWS_ACCESS_KEY_ID=<your-s3-key-id>
  AWS_SECRET_ACCESS_KEY=<your-s3-secret-key>
  ```

### Step 3 — Deploy Backend on Render (`render.yaml`)
1. Push the latest repository changes to `https://github.com/Satyamkw123456/agri_ai_project.git`.
2. In Render Dashboard → **New → Blueprint** → select the repo. Render reads [render.yaml](file:///c:/Users/satyam/Downloads/agri_ai_project/agri%20ai%20project/render.yaml).
3. Fill in the prompted `sync: false` secrets in Render Dashboard:
   - `DATABASE_URL` (Neon connection string)
   - `FRONTEND_URL` (your deployed web URL, e.g. `https://satyam-agrotech.vercel.app`)
   - `ALLOWED_ORIGINS` (comma-separated web URLs; `ALLOW_CAPACITOR_ORIGINS=true` already allows `https://localhost` & `capacitor://localhost`)
   - `OPENWEATHER_API_KEY`, `AGMARKNET_API_KEY`
   - Cloud AI OpenAI-compatible endpoint (`AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL_PRIMARY`, `AI_MODEL_VISION`, `AI_MODEL_FALLBACK`) — note: local laptop Ollama (`localhost:11434`) is NOT reachable from Render!
   - R2 / S3 storage credentials above
4. Wait for Render deploy to pass `GET /api/health`.
5. Verify **both** endpoints from outside your laptop (e.g., mobile browser or curl):
   - `https://<YOUR-RENDER-URL>/api/health` → `{"status":"ok",...}`
   - `https://<YOUR-RENDER-URL>/api/ready` → `{"status":"ready","database":"connected",...}`
6. Provision the first admin securely via Render Shell (never via public registration):
   ```bash
   ADMIN_EMAIL=you@yourdomain.com ADMIN_PHONE=9XXXXXXXXX ADMIN_PASSWORD=<12+ chars> node scripts/provision-admin.js
   ```

### Step 4 — Deploy Web App + Web Admin Portal
1. Import `ai-agro-platform/` in Vercel (or Render Web Service).
2. Set `NEXT_PUBLIC_API_URL=https://<YOUR-RENDER-URL>/api` and `NEXT_PUBLIC_APP_MODE=web`.
3. Optionally set `NEXT_PUBLIC_MAPBOX_TOKEN` for commercial Mapbox satellite tiles.
4. Keep admin login at `/admin/login` (web-only).

---

## 3. Build the Shareable Cloud-Connected Android APK

`scripts/build-mobile.mjs` enforces a **hard security & liveliness gate** for `--env=staging` and `--env=production`:
- Rejects missing URLs, `http://` URLs, `localhost`, private LAN IPs (`10.*`, `192.168.*`, `172.16–31.*`), and placeholder domains.
- Calls `GET <API_URL>/health` and `GET <API_URL>/ready` and aborts if either fails!

```powershell
cd ai-agro-platform
$env:NEXT_PUBLIC_API_URL = "https://<YOUR-RENDER-URL>/api"
npm run build:mobile:staging   # or build:mobile:prod for production
npx cap sync android

$env:JAVA_HOME = "C:\Users\satyam\AppData\Local\Programs\jdk-21\jdk-21.0.12.1+1"
$env:ANDROID_HOME = "C:\Users\satyam\AppData\Local\Android\Sdk"
cd android
.\gradlew.bat assembleDebug    # or bundleRelease / assembleRelease with external keystore
```

Output: `ai-agro-platform/android/app/build/outputs/apk/debug/app-debug.apk`

> **Release Security:** `android/app/src/main/AndroidManifest.xml` enforces `usesCleartextTraffic="false"` and `allowBackup="false"`. For production distribution, sign with an external `.jks` keystore stored outside version control.

---

## 4. Cold-Start & Outage Handling Built Into the App
- `src/lib/api.ts` uses a **45s timeout** (`fetchWithTimeout`) so waking a sleeping Render free service (~50s) succeeds instead of throwing an abrupt error.
- Raw `"Failed to fetch"` is replaced everywhere with localized **EN / HI / MR** recovery messages (`offline`, `timeout`, `serverUnavailable`, `invalidCredentials`, `sessionExpired`, `duplicateAccount`, `invalidOtp`, `suspended`).
- The `/login` screen checks server reachability and offers a **Retry** button without wiping tokens on temporary outages.
- Tokens mirror into `@capacitor/preferences` so Android WebView eviction doesn't unexpectedly sign farmers out. (Note: true hardware-backed Android Keystore encryption is recommended as a follow-up plugin before large-scale production.)

---

## 5. Why Deployment Was Not Auto-Executed From This Machine
During inspection, **no cloud hosting CLI or account session** (`render`, `vercel`, `neonctl`, `supabase`, `gcloud`, `firebase`, `gh`, `flyctl`, `railway`) was installed or authenticated on this machine. Follow Steps 1–3 above, then share your live `https://.../api` URL to build & verify the cloud-connected APK immediately.
