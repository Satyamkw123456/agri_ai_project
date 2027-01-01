# Satyam Agrotech — India SMS OTP & DLT Setup Guide (MSG91)

## 1. Provider Comparison (India `+91`, Official Docs)

| Criteria | **MSG91 (Selected)** | Firebase Phone Auth | Twilio Verify |
|---|---|---|---|
| **Indicative India Cost** | **~₹0.16 – ₹0.25 / SMS** + 18% GST (pre-funded wallet) | **\$0.07 / SMS** (~₹6 / SMS); first 10/day free on Blaze | **\$0.05 / verified** + **\$0.08+/SMS segment** (~₹11+/login) |
| **Billing Risk** | Low (~25–40× cheaper per OTP) | High (billed per SMS *sent*, including abandoned retries & bots) | High (SMS fee still applies on failed/abandoned attempts) |
| **DLT Support** | Native domestic India DLT routing | Global aggregator routes; requires Play Integrity/SHA-256 setup | Domestic DLT or higher-cost international routes |
| **Express 5 Fit** | **Direct REST v5** (`src/lib/sms.js`) — zero extra SDKs | Requires Firebase Admin SDK + client Firebase SDK + SHA-256 fingerprints | Extra SDK + Verify Service SID |

Official references:
- MSG91 OTP API v5: https://docs.msg91.com/otp/sendotp
- MSG91 DLT Guide: https://msg91.com/help/dlt-registration
- Firebase Auth Pricing: https://firebase.google.com/pricing
- Twilio Verify Pricing: https://www.twilio.com/en-us/verify/pricing

---

## 2. Mandatory India TRAI DLT Steps (Before Real SMS Delivery)

1. **Principal Entity (PE) Registration** on Airtel DLT, Jio TrueConnect, Vi, or BSNL (~₹5,000 + 18% GST registration fee). Submit PAN/GSTIN/incorporation proof to obtain your 19-digit **PE ID**.
2. **Sender ID (Header)** — 6-character header representing Satyam Agrotech (with TRAI-mandated category suffix `-T` / `-S`).
3. **Approved Content Templates** (Service Inferred / Transactional OTP category):
   - Login OTP template example: `Your Satyam Agrotech login code is {#numeric#}. Valid for 5 minutes. Do not share it.`
   - Password reset template example: `Your Satyam Agrotech password reset code is {#numeric#}. Valid for 10 minutes. Do not share it.`
   - Save both **DLT Template IDs** and map PE ID + Header + Templates inside your MSG91 dashboard.
4. **Add Billing Wallet Balance** in MSG91 (SMS is NOT free in India; DLT operators also apply a ~₹0.025/SMS scrubbing fee).

---

## 3. Environment Variables (Set in Render / Hosting Dashboard — NEVER Commit or Embed in APK!)

```env
SMS_PROVIDER=msg91
MSG91_AUTH_KEY=<your-private-server-authkey>
MSG91_TEMPLATE_ID=<your-approved-login-template-id>
MSG91_RESET_TEMPLATE_ID=<your-approved-reset-template-id>
MSG91_OTP_EXPIRY_MINUTES=5
```

- When `SMS_PROVIDER` is unset or `unavailable` in production, the development stub is **strictly disabled**, `GET /api/auth/otp-status` returns `{ available: false }`, and the login screen honestly guides farmers to **Email / Password** sign-in.
- Zero broad Android `READ_SMS` permissions are requested — OTP inputs use `autocomplete="one-time-code"` + `inputMode="numeric"` for OS autofill.

---

## 4. Safe Database Migration Policy (Existing Databases)

`render.yaml` now runs **`npx prisma migrate deploy && node server.js`** using committed baseline migration `ai-agro-backend/prisma/migrations/0001_init/migration.sql` (NO `prisma db push` in production!).

- **Fresh Neon PostgreSQL DB:** `prisma migrate deploy` creates every table and index cleanly on first boot.
- **Existing populated DB (e.g. local PostgreSQL):**
  1. Take a backup first: `pg_dump "$DATABASE_URL" > backup-before-migrate.sql`
  2. Apply only additive schema delta (`Otp.purpose` column + indexes).
  3. Baseline once: `npx prisma migrate resolve --applied 0001_init`
