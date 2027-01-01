# Satyam AgroTech — Targeted Update Architecture, Research & Deployment Guide

## 1. Root Cause Found in `SatyamAgrotech-v1.0.0-LOCAL-DEV-ONLY.apk`

Direct inspection of `SatyamAgrotech-v1.0.0-LOCAL-DEV-ONLY.apk` (package `com.satyamagrotech.app`, `versionCode 1`, `versionName 1.0.0`) confirmed it matches this repository (`agri ai project/`).

| Finding | Evidence in APK | Fix Implemented |
|---|---|---|
| Hardcoded laptop LAN API URL | `assets/public/_next/static/chunks/04729cb61c49d3c1.js` contains `http://10.107.126.38:5000/api` | `build-mobile.mjs` rejects localhost, private LAN IPs, and HTTP URLs for `staging`/`production` and probes `/health` + `/ready` |
| Cleartext WebView scheme | `assets/capacitor.config.json` has `"androidScheme": "http", "cleartext": true` | `capacitor.config.ts` enforces `androidScheme: 'https'` and `cleartext: false` whenever `APK_ENV !== 'local'` |
| Debug network config leaked LAN IP | `res/xml/network_security_config.xml` whitelisted `10.107.126.38` | Added strict HTTPS-only `main/res/xml/network_security_config.xml` referenced from `AndroidManifest.xml`; removed personal LAN IP from `debug/` |
| Website-only pages bundled | `assets/public/` included `about/`, `features/`, `solutions/`, `impact/`, `contact/`, `hero-farmer.jpg`, `chetan.jpg`, `satyam.png`, `satyam-new.jpg` | `build-mobile.mjs` strips all marketing routes & hero/team images and replaces `/` with `MobileEntry` (`LaunchIntro` → `/onboarding` or `/dashboard`) |
| Legacy icon background & splash | `ic_launcher_background.xml` used `#26A69A` grid | Switched to `#081E26` Midnight Ocean-Teal and added Android 12+ `values-v31/styles.xml` (`Theme.SplashScreen`) |
| Missing email OTP / onboarding | Auth only supported SMS OTP (`SMS_PROVIDER=unavailable` in prod) + required phone | Added additive `EmailOtp` model, Brevo transactional adapter, zero-cost email-first registration, and 7-screen interactive onboarding |

Note: Admin pages (`admin/` and `dashboard/admin/`) were already excluded from the supplied APK and remain strictly blocked in `build-mobile.mjs`.

## 2. Frontend-to-Backend Communication Flow

```text
Farmer opens Satyam AgroTech APK
                |
                v
   Capacitor mobile interface (https://localhost WebView)
                |
         HTTPS requests (Bearer JWT + refresh rotation)
                |
                v
        Live Express API (/api/*)
                |
  Strict CORS + Rate limits + Auth + RBAC + Email OTP checks
                |
                v
      PostgreSQL database (Prisma 6)
```

- **CORS**: Never uses wildcard `*` with credentials. Exact Capacitor origins (`https://localhost`, `capacitor://localhost`) are allowed only when `ALLOW_CAPACITOR_ORIGINS=true` alongside explicit `FRONTEND_URL` / `ALLOWED_ORIGINS`.
- **Error Distinction (EN / HI / MR)**: Backend emits structured `code` values (`INVALID_CREDENTIALS`, `INVALID_OTP`, `OTP_EXPIRED`, `OTP_MAX_ATTEMPTS`, `OTP_RATE_LIMITED`, `EMAIL_DELIVERY_UNAVAILABLE`, `EMAIL_NOT_VERIFIED`, `SESSION_EXPIRED`, `ACCOUNT_SUSPENDED`, `DUPLICATE_ACCOUNT`), translated cleanly in `src/lib/api.ts` and `src/locales/{en,hi,mr}.json` for:
  - Internet unavailable
  - Server unavailable / waking up timeout
  - Incorrect password
  - Invalid email OTP
  - Expired OTP
  - Session expired

## 3. Zero-Cost Authentication & Email Service Evaluation (₹0 Budget)

Mandatory paid SMS OTP is disabled by default (`SMS_PROVIDER=unavailable`). No fake OTP codes are used and production strictly disables `stub`.

### Evaluated Services

| Service | Free Allowance | Sender / Domain Requirement | Card / Approval | Verdict |
|---|---|---|---|---|
| **Brevo Free Transactional Email** | **300 emails/day** (shared pool: transactional + marketing, resets midnight UTC, 1,000 overflow retry queue, mandatory "Sent with Brevo" footer) | **Custom authenticated domain required** (TXT Brevo code + DKIM + DMARC). Free `@gmail.com` / `@yahoo.com` senders fail DMARC policies of Gmail/Yahoo/Microsoft and cannot be authenticated. | ₹0 / no credit card; account approval & DNS verification | **Implemented (`EMAIL_PROVIDER=brevo`)** — best zero-cost option *once you own a domain*. Do not use `@gmail.com` in production. |
| **Amazon SES (your account `213102790305`, `ap-southeast-2`)** | Currently **Sandbox**: 200 emails/24h, 1 email/sec, verified recipients only (`ProductionAccess: false`, 0 verified identities) | Requires verified domain/email identity + production access review | Free-plan credits (`$118.79` remaining until `2027-06-09`) | Good for internal testing with verified recipient emails; not usable for arbitrary public farmer sign-ups until production access is approved. |
| **Firebase Auth Email-Link (Spark Plan)** | **5 email-link emails/day** hard cap on free Spark plan (25,000/day requires Blaze pay-as-you-go). Also **email link ≠ 6-digit OTP code**. | Uses Firebase default sender | Free Spark plan (no card) | **Not substituted** — 5/day is unusable for real farmer onboarding, and a magic link is a different UX than a 6-digit OTP code. |

### Documented Fallback Policy (When No Custom Sender Domain Exists Yet)

Because buying a domain or SMS credits violates the ₹0 budget:
- Default `EMAIL_PROVIDER=unavailable` and `EMAIL_VERIFICATION_POLICY=optional_until_configured`.
- Farmers can register with **name + email + password** and sign in with password immediately.
- `emailVerified` **strictly remains `false`** until a real transactional email OTP is verified — never faked as verified!
- Password recovery via email returns `503 EMAIL_DELIVERY_UNAVAILABLE` until a real email provider is configured (no insecure recovery).
- Once Brevo + a verified sender domain are configured, set `EMAIL_PROVIDER=brevo`, `BREVO_API_KEY`, `EMAIL_FROM`, `EMAIL_VERIFICATION_POLICY=required`, and optionally `EMAIL_LOGIN_OTP_POLICY=required` to enforce 6-digit OTP at both sign-up and login.

## 4. Onboarding Research Notes (BharatAgri & DeHaat)

Documented public UX patterns observed from Indian agritech onboarding articles and app listings (note: proprietary live authenticated screens inside BharatAgri/DeHaat APKs were not directly executed or reverse-engineered here, so post-login internal A/B variations cannot be directly verified):
- **Pre-login native-script language cards** (`English`, `हिंदी`, `मराठी`) as the very first frictionless choice.
- **Large touch targets & progressive disclosure**: capture only essential account + basic crop/area details first; defer heavy polygon drawing to optional follow-up.
- **Permission-in-context GPS**: ask for location permission *only* after explaining why and tapping a button, with full manual fallback.
- **Immediate real workspace value**: avoid empty/fake demo tasks or fabricated scan histories.

Satyam AgroTech implements an original 7-screen flow at `/onboarding` (Welcome → Choose language → Account → Email verification → Farm information → First farm setup → Ready) with progress persistence across restarts (passwords are never persisted locally).

## 5. Cloud Deployment Evaluation (₹0 Budget)

### Checked AWS Account State (Read-Only)
- **Account**: `213102790305`
- **Plan**: AWS **Free Account Plan** (`ACTIVE`)
- **Remaining credits**: **`$118.79 USD`** (exact: `$118.788975`)
- **Expiration date**: **`2027-06-09T05:52:27Z`** (~5 months remaining from 2027-01-01)
- **Region & SCP findings**: `ap-south-1` and `us-east-1` returned explicit Organizations SCP denies (`p-9po7fvbs`) for EC2/RDS/Lightsail/SES. In `ap-southeast-2`, SES (sandbox) and ECR (`aws-satyam-backend`, `aws-satyam-frontend`) are accessible; S3 bucket `satyam-tf-state-213102790305` exists; `ec2:DescribeInstances` returned `AuthFailure`. **No billable AWS resources were created.**

### Comparison Matrix

| Option | Free / ₹0 Reality | Persistence & Backups | Expiration / Post-Free Continuity |
|---|---|---|---|
| **Render Free + Neon PostgreSQL Free + Cloudflare R2 Free (Recommended ₹0 Staging)** | Render Free: 750 hrs/mo, 512 MB RAM, 0.1 CPU, spins down after 15 min idle (~50–60s cold start), **no persistent disk**. Neon Free: 1 GB storage/project, 100 CU-hrs/mo, 5 GB egress, scales to zero (never auto-paused permanently). | Neon keeps PostgreSQL persistent across backend restarts; pair with S3-compatible R2/Supabase Storage (`STORAGE_DRIVER=s3`) for uploaded crop photos so nothing is lost on Render sleep/redeploy. | No hard 6-month credit cutoff (provider terms may change — no permanent free SLA guaranteed). Take scheduled `pg_dump` backups. Upgrade Render to Starter ($7/mo) later to eliminate cold starts. |
| **Supabase Free** | 500 MB DB, 1 GB Storage, 50k MAU, 5 GB egress; **no free backups**; **pauses after 1 week of inactivity**. | Persistent Postgres + built-in Storage (1 GB). | Requires manual dashboard unpause or activity keepalive if idle >7 days. |
| **AWS Free Plan (`$118.79` left)** | Credit-pool model (EC2/RDS/Lightsail/S3 burn credits continuously; **Lambda** retains always-free 1M req/mo + 400k GB-s/mo). | RDS Postgres + S3 persistent, automated backups available (consumes credits). | **Expires `2027-06-09`** (or when credits hit $0). Before expiry, either upgrade to Paid Plan with AWS Budgets alerts or run `pg_dump` → Neon + deploy container to Render/Railway using existing `Dockerfile`. |

### Tooling Decisions (Docker, Jenkins, Kubernetes)
- **Docker**: **Keep** — lean multi-stage `ai-agro-backend/Dockerfile` ensures identical Node 22 + OpenSSL + Prisma builds across Render, AWS, and local dev.
- **Jenkins**: **Do NOT add** — unnecessary server maintenance & cost on a ₹0 budget. **GitHub Actions** (`.github/workflows/ci-cd.yml` + `.github/workflows/android-apk.yml`) handles testing, health checks, and Capacitor APK builds at zero infrastructure cost.
- **Kubernetes**: **Do NOT deploy for a single small backend** — unnecessary control-plane cost and operational complexity. Existing `k8s/` manifests remain optional/archived for future multi-service scaling.

### Safe Production Database Migration
Run **additive** Prisma migrations only (never `db push --force-reset` or database wipes!):
```bash
# Always back up first!
pg_dump "$DATABASE_URL" > backup-$(date +%F).sql
# Apply 0001_init (if fresh) and 0002_email_auth_onboarding
npx prisma migrate deploy
```

### Exact Steps to Go Live & Build the Final Cloud-Connected APK
1. Create a **Neon** free PostgreSQL project and copy its `DATABASE_URL`.
2. Deploy `ai-agro-backend` on **Render** using `render.yaml` (free tier) and set `DATABASE_URL`, `FRONTEND_URL`, `ALLOWED_ORIGINS`, `ALLOW_CAPACITOR_ORIGINS=true`, and optional `S3_*` / `OPENWEATHER_API_KEY` / `AI_API_KEY`.
3. (Optional when you have a domain) Configure **Brevo** free sender domain DNS (TXT/DKIM/DMARC), then set `EMAIL_PROVIDER=brevo`, `BREVO_API_KEY`, `EMAIL_FROM`, `EMAIL_VERIFICATION_POLICY=required`.
4. Verify live endpoints:
   - `GET https://<your-api>/api/health` -> `200 ok`
   - `GET https://<your-api>/api/ready` -> `200 ready` (`database: connected`)
5. Trigger GitHub Actions workflow **Android APK Build (Cloud-Connected)** with `apk_env=staging` and `api_url=https://<your-api>/api`, OR run locally:
   ```powershell
   $env:APK_ENV="staging"
   $env:NEXT_PUBLIC_API_URL="https://<your-api>/api"
   cd ai-agro-platform
   node scripts/build-mobile.mjs --env=staging
   npx cap sync android
   cd android
   .\gradlew.bat assembleDebug
   ```
