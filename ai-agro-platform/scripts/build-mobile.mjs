#!/usr/bin/env node
/**
 * Farmer-Only Capacitor Static Export Builder (Safe Staged Build + Environment Gate)
 *
 * Environment Modes (set via APK_ENV=local|staging|production):
 * - local      : Developer-only build (may target localhost, 10.0.2.2, or LAN IP). Loud warning printed.
 * - staging    : Shareable cloud-connected build. STRICTLY requires live HTTPS /api + passing /health & /ready!
 * - production : Production release build. STRICTLY requires live HTTPS /api + passing /health & /ready!
 *
 * Also excludes ALL website-only marketing pages, hero/team media, and ALL admin routes from the APK bundle.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const root = process.cwd();
const stageDir = path.join(root, '.mobile-stage');
const outDir = path.join(root, 'out');
const envArg = process.argv.find((a) => a.startsWith('--env='));
const apkEnv = (envArg ? envArg.slice('--env='.length) : process.env.APK_ENV || 'local').toLowerCase();
const apiUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');

function isPrivateOrLocalHost(hostname) {
  const h = hostname.toLowerCase();
  if (h === 'localhost' || h === '127.0.0.1' || h === '0.0.0.0' || h === '::1') return true;
  if (h.endsWith('.local') || h.endsWith('.example') || h === 'example.com') return true;
  if (/^10\./.test(h)) return true;
  if (/^192\.168\./.test(h)) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(h)) return true;
  return false;
}

async function validateApiTarget() {
  if (!['local', 'staging', 'production'].includes(apkEnv)) {
    throw new Error(`Invalid APK_ENV="${apkEnv}". Must be one of: local, staging, production.`);
  }

  if (apkEnv === 'local') {
    console.warn('======================================================================');
    console.warn('[mobile-build] WARNING: APK_ENV=local (DEVELOPER-ONLY BUILD)');
    console.warn(`[mobile-build] API target: ${apiUrl || '(from .env.local)'}`);
    console.warn('[mobile-build] DO NOT SHARE this APK with farmers — it requires your PC!');
    console.warn('======================================================================');
    return;
  }

  if (!apiUrl) {
    throw new Error(
      `APK_ENV=${apkEnv} requires NEXT_PUBLIC_API_URL to be set to a live HTTPS API URL (e.g. https://api.yourdomain.com/api).`
    );
  }

  let parsed;
  try {
    parsed = new URL(apiUrl);
  } catch {
    throw new Error(`Invalid NEXT_PUBLIC_API_URL: "${apiUrl}".`);
  }

  if (parsed.protocol !== 'https:') {
    throw new Error(`SECURITY GATE: APK_ENV=${apkEnv} MUST use HTTPS (got "${parsed.protocol}").`);
  }
  if (isPrivateOrLocalHost(parsed.hostname)) {
    throw new Error(
      `SECURITY GATE: APK_ENV=${apkEnv} cannot target localhost, private LAN IP, or placeholder domain ("${parsed.hostname}").`
    );
  }

  console.log(`[mobile-build] Checking live backend health for APK_ENV=${apkEnv}: ${apiUrl}`);
  for (const probe of ['/health', '/ready']) {
    const res = await fetch(`${apiUrl}${probe}`, { signal: AbortSignal.timeout(65000) });
    if (!res.ok) {
      throw new Error(
        `LIVE GATE FAILED: GET ${apiUrl}${probe} returned HTTP ${res.status}. Deploy and fix backend before building a shareable APK.`
      );
    }
    console.log(`[mobile-build] OK ${probe} -> HTTP ${res.status}`);
  }
}

const COPY_ITEMS = [
  'src',
  'public',
  'next.config.ts',
  'tsconfig.json',
  'postcss.config.mjs',
  'package.json',
  '.env.local',
];

function rmSafe(target) {
  if (!fs.existsSync(target)) return;
  try {
    if (fs.lstatSync(target).isSymbolicLink()) {
      fs.unlinkSync(target);
      return;
    }
  } catch {
    // ignore
  }
  fs.rmSync(target, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 });
}

let failed = false;

try {
  await validateApiTarget();

  rmSafe(stageDir);
  rmSafe(outDir);
  fs.mkdirSync(stageDir, { recursive: true });

  for (const item of COPY_ITEMS) {
    if (item === '.env.local' && apiUrl) continue;
    const src = path.join(root, item);
    if (!fs.existsSync(src)) continue;
    fs.cpSync(src, path.join(stageDir, item), { recursive: true });
  }

  // Strictly exclude Admin AND website-only marketing routes & media from APK
  const excludedInStage = [
    path.join(stageDir, 'src', 'app', 'admin'),
    path.join(stageDir, 'src', 'app', 'dashboard', 'admin'),
    path.join(stageDir, 'src', 'app', 'about'),
    path.join(stageDir, 'src', 'app', 'features'),
    path.join(stageDir, 'src', 'app', 'solutions'),
    path.join(stageDir, 'src', 'app', 'impact'),
    path.join(stageDir, 'src', 'app', 'contact'),
    path.join(stageDir, 'src', 'proxy.ts'),
    path.join(stageDir, 'public', 'hero-farmer.jpg'),
    path.join(stageDir, 'public', 'chetan.jpg'),
    path.join(stageDir, 'public', 'satyam.png'),
    path.join(stageDir, 'public', 'satyam-new.jpg'),
    path.join(stageDir, 'public', 'solutions'),
    path.join(stageDir, 'public', 'next.svg'),
    path.join(stageDir, 'public', 'vercel.svg'),
    path.join(stageDir, 'public', 'globe.svg'),
    path.join(stageDir, 'public', 'window.svg'),
    path.join(stageDir, 'public', 'file.svg'),
  ];
  for (const target of excludedInStage) {
    if (fs.existsSync(target)) {
      rmSafe(target);
      console.log(`[mobile-build] Excluded from APK bundle: ${path.relative(stageDir, target)}`);
    }
  }

  // Replace root / route with farmer-only MobileEntry (never marketing LandingClient!)
  fs.writeFileSync(
    path.join(stageDir, 'src', 'app', 'page.tsx'),
    `import { MobileEntry } from '@/components/mobile/MobileEntry';\n\nexport default function HomePage() {\n  return <MobileEntry />;\n}\n`,
    'utf8'
  );
  console.log('[mobile-build] Replaced src/app/page.tsx with farmer-only MobileEntry.');

  const nmSrc = path.join(root, 'node_modules');
  const nmDst = path.join(stageDir, 'node_modules');
  fs.symlinkSync(nmSrc, nmDst, process.platform === 'win32' ? 'junction' : 'dir');

  const env = {
    ...process.env,
    BUILD_TARGET: 'mobile',
    NEXT_PUBLIC_APP_MODE: 'farmer',
    APK_ENV: apkEnv,
    ...(apiUrl ? { NEXT_PUBLIC_API_URL: apiUrl } : {}),
  };

  execSync(
    `"${path.join(root, 'node_modules', '.bin', process.platform === 'win32' ? 'next.cmd' : 'next')}" build`,
    {
      cwd: stageDir,
      stdio: 'inherit',
      env,
    }
  );

  const stageOut = path.join(stageDir, 'out');
  if (!fs.existsSync(path.join(stageOut, 'index.html'))) {
    throw new Error('Static export did not produce out/index.html');
  }

  const forbiddenOutPaths = [
    'admin',
    path.join('dashboard', 'admin'),
    'about',
    'features',
    'solutions',
    'impact',
    'contact',
    'hero-farmer.jpg',
    'chetan.jpg',
    'satyam.png',
    'satyam-new.jpg',
  ];
  for (const rel of forbiddenOutPaths) {
    if (fs.existsSync(path.join(stageOut, rel))) {
      throw new Error(`BUNDLE GATE FAILURE: out/${rel} must NOT exist in farmer mobile APK!`);
    }
  }

  fs.cpSync(stageOut, outDir, { recursive: true });
  console.log(
    `[mobile-build] Success: exported farmer-only bundle to out/ (APK_ENV=${apkEnv}, zero admin & website-only routes).`
  );
} catch (err) {
  failed = true;
  console.error('[mobile-build] Build failed:', err?.message || err);
} finally {
  const nmDst = path.join(stageDir, 'node_modules');
  if (fs.existsSync(nmDst)) {
    try {
      fs.unlinkSync(nmDst);
    } catch {
      // ignore
    }
  }
  rmSafe(stageDir);
}

if (failed) process.exit(1);
