# Satyam Agro Tech (KisanAI) — Redesign, Architecture & Operations Guide

## 1. Architecture Overview

- **Frontend (`ai-agro-platform`)**: Next.js 16.1.6 (App Router, `output: 'standalone'`), React 19, TypeScript 5, Tailwind CSS v4, Recharts 3, Leaflet / React-Leaflet, Framer Motion, Redux Toolkit, i18next (`en`, `hi`, `mr`), IndexedDB offline scan queue.
- **Backend (`ai-agro-backend`)**: Express 5, Prisma 6 + PostgreSQL, Helmet, strict CORS, Cookie + Bearer JWT authentication with refresh-token rotation, least-privilege RBAC, Zod validation, `exceljs` (`.xlsx`), `pdfkit` (`.pdf`), `multer` + magic-byte verification, `node-cron` standalone worker, 3-model OpenAI-compatible AI router (Ollama / OpenRouter / NIM).
- **Three Strictly Separated Experiences**:
  - **Public Website** (`/`, `/solutions`, `/features`, `/impact`, `/about`, `/contact`, `/privacy`, `/terms`, `/help`, `/login`, `/register`)
  - **Farmer Application** (`/dashboard/*`) — authenticated, own-record scoped, farm selector, notifications, quick actions
  - **Enterprise Admin Portal** (`/admin/*`, `/admin/login`) — separate dark-forest operations shell, server-verified RBAC via `/api/admin/me`

## 2. Database Migration (Safe, Non-Destructive)

> **Note:** New fields and models are additive (nullable or with defaults) to preserve existing records.

1. Ensure `DATABASE_URL` in `ai-agro-backend/.env` has valid PostgreSQL credentials.
2. Inspect and validate schema:
   ```powershell
   cd "ai-agro-backend"
   npx prisma validate
   ```
3. Generate migration against your PostgreSQL database:
   ```powershell
   npx prisma migrate dev --name v3_redesign_admin_analytics_reports
   ```
   For production deployments:
   ```powershell
   npx prisma migrate deploy
   ```
4. Regenerate Prisma client and run the truthful, idempotent seed:
   ```powershell
   npx prisma generate
   npm run db:seed
   ```
5. Provision an authorized administrator (public registration strictly creates `farmer` accounts):
   ```powershell
   $env:ADMIN_EMAIL="admin@satyamagrotech.in"
   $env:ADMIN_PHONE="9000000001"
   $env:ADMIN_PASSWORD="StrongPassword#2026!"
   $env:ADMIN_ROLE="super_admin"
   node scripts/provision-admin.js
   ```

## 3. Environment Variables Reference

### Backend (`ai-agro-backend/.env`)
- `NODE_ENV`, `PORT`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `REFRESH_EXPIRES_IN_DAYS`
- `FRONTEND_URL`, `ALLOWED_ORIGINS`
- `ENABLE_CRON` (`false` on API replicas when running standalone `worker.js`), `EXPORT_RETENTION_HOURS`
- `STORAGE_DRIVER` (`local` | `s3`), `AWS_REGION`, `AWS_S3_BUCKET`, `AWS_S3_PUBLIC_BASE_URL`, `AWS_S3_SIGNED_URL_TTL`
- `OPENWEATHER_API_KEY` (weather forecasts & spray-window insights; reports `unconfigured` when absent)
- `AGMARKNET_API_KEY` (data.gov.in mandi price sync)
- `AI_MOCK_MODE`, `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL_PRIMARY`, `AI_MODEL_VISION`, `AI_MODEL_FALLBACK`, `AI_TIMEOUT_MS`, `AI_MAX_RETRIES`
- `SMS_PROVIDER` (`stub` | `msg91` | `webhook`), `MSG91_AUTH_KEY`, `MSG91_TEMPLATE_ID`, `SMS_WEBHOOK_URL`

### Frontend (`ai-agro-platform/.env.local`)
- `NEXT_PUBLIC_API_URL` (e.g. `http://localhost:5000/api`)
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY` (optional web-push)

## 4. Run Commands

```powershell
# Backend API
cd ai-agro-backend
npm start

# Standalone Market Sync Worker (run 1 replica only)
cd ai-agro-backend
npm run worker

# Frontend Dev Server
cd ai-agro-platform
npm run dev

# Production Frontend Build
cd ai-agro-platform
npm run build
npm start

# Automated Tests
cd ai-agro-backend && npm test
cd ai-agro-platform && npm run lint && npx tsc --noEmit && npm run test:e2e
```

## 5. Role & Permission Matrix Summary

| Role | Access Scope |
|---|---|
| `farmer` | Farmer workspace only (`/dashboard/*`), own records exclusively. Zero `/admin` access. |
| `support_agent` | Support inquiries, masked/basic user lookup. Cannot suspend or change roles. |
| `content_editor` | Create/edit draft schemes, FAQs, articles. Cannot publish. |
| `analyst` | View analytics, aggregated farms, non-sensitive report exports. Cannot view PII/audit exports or mutate records. |
| `agri_expert` | Review crop AI scans, confirm/correct predictions, create alert drafts, inspect redacted advisor excerpts. |
| `ops_admin` | Suspend/reactivate accounts, approve/publish alerts, correct market prices, trigger sync retries, audit exports. |
| `super_admin` (legacy `admin`) | Full platform access including role assignments, precise coordinates, and sensitive exports. |

## 6. Analytics Metric Definitions

- **DAU / WAU / MAU**: Distinct `User` rows with `lastActiveAt` within rolling 24h / 7d / 30d windows.
- **Scan Completion Rate**: `(completed scans / total scans) * 100` in the selected window.
- **Measured Model Accuracy**: Calculated **strictly** from expert-labeled scans (`confirmed / (confirmed + corrected)`), never from model confidence scores.
- **Market Freshness**: `live` (<=12h from Agmarknet sync), `delayed` (12-48h), `stale` (>48h), `manual` (audited override), `seed` (sample seed), `unavailable` (empty).
- **System Telemetry**: In-memory rolling request count, 5xx error rate, average & P95 latency per API process boot (reset on restart).
