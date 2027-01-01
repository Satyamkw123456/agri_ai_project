<#
.SYNOPSIS
  Local CI/CD verification & optional Minikube deployment script for agri_ai_project.
  Runs zero-cost local checks equivalent to GitHub Actions before pushing or deploying.

.PARAMETER RunE2E
  Run Playwright E2E tests against live backend + frontend servers.

.PARAMETER DeployMinikube
  Build Docker images inside Minikube and deploy all Kubernetes manifests under k8s/.
#>
param(
  [switch]$RunE2E,
  [switch]$DeployMinikube
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

Write-Host "`n=== 1/4 Backend Unit, Stub & Route Tests ===" -ForegroundColor Cyan
Set-Location "$root\ai-agro-backend"
npm test
if ($LASTEXITCODE -ne 0) { throw "Backend tests failed" }

Write-Host "`n=== 2/4 Frontend ESLint, Typecheck & Production Build ===" -ForegroundColor Cyan
Set-Location "$root\ai-agro-platform"
npm run lint
if ($LASTEXITCODE -ne 0) { throw "Frontend ESLint failed" }
npx tsc --noEmit
if ($LASTEXITCODE -ne 0) { throw "Frontend TypeScript check failed" }
npm run build
if ($LASTEXITCODE -ne 0) { throw "Frontend build failed" }

Write-Host "`n=== 3/4 Docker Compose & Git Hygiene Check ===" -ForegroundColor Cyan
Set-Location $root
docker compose config --quiet
if ($LASTEXITCODE -ne 0) { throw "docker-compose.yml validation failed" }

$bad = git ls-files | Where-Object {
  ($_ -match '(^|/)\.env($|\.)' -and $_ -notmatch '\.example$') -or
  $_ -match '\.db$|\.sqlite|uploads/|scratch/'
}
if ($bad) {
  Write-Warning "Found unwanted tracked files:`n$($bad -join "`n")"
  throw "Git hygiene check failed"
}
Write-Host "Git hygiene clean (0 secrets/DBs/uploads/scratch tracked)." -ForegroundColor Green

if ($RunE2E) {
  Write-Host "`n=== 4/4 Playwright E2E (Desktop + Mobile) ===" -ForegroundColor Cyan
  $env:NODE_ENV = "test"
  $env:PORT = "5000"
  $env:AI_MOCK_MODE = "true"
  $env:ENABLE_CRON = "false"
  $env:JWT_SECRET = "local-ci-e2e-secret-min-32-characters!!"
  $env:FRONTEND_URL = "http://127.0.0.1:3000"
  $be = Start-Process -FilePath "node" -ArgumentList "server.js" -WorkingDirectory "$root\ai-agro-backend" -PassThru -WindowStyle Hidden
  $fe = Start-Process -FilePath "cmd.exe" -ArgumentList "/c npx next start -H 127.0.0.1 -p 3000" -WorkingDirectory "$root\ai-agro-platform" -PassThru -WindowStyle Hidden
  try {
    $ready = $false
    for ($i = 0; $i -lt 30; $i++) {
      Start-Sleep -Seconds 1
      try {
        $r1 = Invoke-WebRequest -Uri "http://127.0.0.1:5000/api/health" -UseBasicParsing -TimeoutSec 2
        $r2 = Invoke-WebRequest -Uri "http://127.0.0.1:3000/" -UseBasicParsing -TimeoutSec 2
        if ($r1.StatusCode -eq 200 -and $r2.StatusCode -eq 200) { $ready = $true; break }
      } catch {}
    }
    if (-not $ready) { throw "Servers failed to start for E2E" }
    Set-Location "$root\ai-agro-platform"
    $env:PLAYWRIGHT_BASE_URL = "http://127.0.0.1:3000"
    $env:NEXT_PUBLIC_API_URL = "http://127.0.0.1:5000/api"
    npm run test:e2e
    if ($LASTEXITCODE -ne 0) { throw "Playwright E2E failed" }
  } finally {
    if ($be -and -not $be.HasExited) { Stop-Process -Id $be.Id -Force -ErrorAction SilentlyContinue }
    if ($fe -and -not $fe.HasExited) { taskkill /PID $fe.Id /T /F | Out-Null }
  }
}

if ($DeployMinikube) {
  Write-Host "`n=== Building & Deploying to Minikube ===" -ForegroundColor Cyan
  Set-Location $root
  minikube image build -t agri-ai-backend-migrator:local --build-opt target=migrator ./ai-agro-backend
  minikube image build -t agri-ai-backend:local --build-opt target=runner ./ai-agro-backend
  minikube image build -t agri-ai-frontend:local --build-opt build-arg=NEXT_PUBLIC_API_URL=http://localhost:30500/api ./ai-agro-platform
  kubectl apply -k ./k8s
  Write-Host "Deployed! Check pods with: kubectl get pods -n agri-ai" -ForegroundColor Green
}

Write-Host "`nAll requested local CI/CD checks passed!" -ForegroundColor Green
