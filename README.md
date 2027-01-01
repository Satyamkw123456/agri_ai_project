# Satyam Agro Tech (`agri_ai_project`)

Full-stack AI agriculture platform built with a microservice-ready architecture:

- **`ai-agro-platform/`** — Next.js 16 (App Router, standalone build, TypeScript, Tailwind CSS 4, PWA). Marketing/landing pages are cleanly separated from the `/dashboard/*` farmer app via `SiteChrome.tsx`.
- **`ai-agro-backend/`** — Express 5 API (`server.js`), decoupled scheduled worker (`worker.js`), PostgreSQL via Prisma 6 singleton, AWS S3 / local storage driver, pluggable SMS OTP driver, deterministic agronomic ML models (`src/ml/agroModels.js`), agentic tool context (`src/services/agentService.js`), and a 3-model OpenAI-compatible AI router (`src/services/aiService.js` — works with **local Ollama / Nemotron** or OpenRouter `:free` models).
- **`k8s/`** — Minikube / Kubernetes manifests (`Namespace`, `ConfigMap`, `Secret` template, PostgreSQL `StatefulSet`, `db-migrate-seed` `Job`, `backend-api` `Deployment` + `HPA`, single-replica `backend-worker`, `frontend` `Deployment`).
- **`docker-compose.yml`** — Local Docker Compose stack (PostgreSQL + `db-migrate` + `backend-api` + `backend-worker` + `frontend`).
- **`.github/workflows/ci-cd.yml`** — GitHub Actions CI/CD (Backend tests + Frontend lint/tsc/build + Playwright E2E + AWS ECR image push).
- **`scripts/local-ci.ps1`** — Zero-cost local CI/CD runner and Minikube deploy helper.

## Quick Local CI Check (No AWS Cost)
```powershell
.\scripts\local-ci.ps1 -RunE2E
```

## Run on Minikube (Local Kubernetes Demo)
1. Start **Docker Desktop** and **Minikube**:
   ```powershell
   minikube start
   ```
2. Optional — use local **Nemotron** via Ollama (instead of `AI_MOCK_MODE=true`):
   ```powershell
   ollama pull nemotron-mini
   ollama pull llava
   ollama pull gemma3
   ```
   Then set `AI_MOCK_MODE: "false"` in `k8s/01-configmap.yaml`.
3. Build images and deploy to Minikube:
   ```powershell
   .\scripts\local-ci.ps1 -DeployMinikube
   ```
4. Check status & open URLs:
   ```powershell
   kubectl get pods -n agri-ai
   minikube service frontend -n agri-ai --url
   ```

## Security Notes
- Never commit `.env`, `k8s/02-secret.yaml`, `*.db`, or `uploads/`.
- Always keep `backend-worker` at **1 replica** (and `ENABLE_CRON=false` on API replicas) to avoid duplicate Agmarknet fetches.
- AWS ECR/RDS/S3 + Terraform can be enabled later using the exact same Docker images and env vars.
