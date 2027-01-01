#!/usr/bin/env node
/**
 * Generate crisp Android launcher icons, adaptive foreground/background layers,
 * notification silhouette icon, and splash screen drawables directly from the
 * official Satyam Agrotech Ocean-Teal vector SVGs using Playwright Chromium.
 * Zero extra npm dependencies required.
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const root = process.cwd();
const resDir = path.join(root, 'android', 'app', 'src', 'main', 'res');
const symbolSvg = fs.readFileSync(path.join(root, 'public', 'brand', 'satyam-agrotech-symbol.svg'), 'utf8');
const darkLogoSvg = fs.readFileSync(path.join(root, 'public', 'brand', 'satyam-agrotech-dark.svg'), 'utf8');

function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

const MIPMAPS = [
  { name: 'mipmap-mdpi', legacy: 48, adaptive: 108 },
  { name: 'mipmap-hdpi', legacy: 72, adaptive: 162 },
  { name: 'mipmap-xhdpi', legacy: 96, adaptive: 216 },
  { name: 'mipmap-xxhdpi', legacy: 144, adaptive: 324 },
  { name: 'mipmap-xxxhdpi', legacy: 192, adaptive: 432 },
];

const SPLASHES = [
  { name: 'drawable', w: 480, h: 800 },
  { name: 'drawable-port-mdpi', w: 320, h: 480 },
  { name: 'drawable-port-hdpi', w: 480, h: 800 },
  { name: 'drawable-port-xhdpi', w: 720, h: 1280 },
  { name: 'drawable-port-xxhdpi', w: 960, h: 1600 },
  { name: 'drawable-port-xxxhdpi', w: 1280, h: 1920 },
  { name: 'drawable-land-mdpi', w: 480, h: 320 },
  { name: 'drawable-land-hdpi', w: 800, h: 480 },
  { name: 'drawable-land-xhdpi', w: 1280, h: 720 },
  { name: 'drawable-land-xxhdpi', w: 1600, h: 960 },
  { name: 'drawable-land-xxxhdpi', w: 1920, h: 1280 },
];

async function renderHtmlToPng(page, html, width, height, outPath, omitBackground = false) {
  await page.setViewportSize({ width, height });
  await page.setContent(html, { waitUntil: 'load' });
  ensureDir(path.dirname(outPath));
  await page.screenshot({ path: outPath, omitBackground });
}

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });

// 1. Mipmap icons (legacy square, round, and adaptive foreground inside 66% safe zone)
for (const m of MIPMAPS) {
  const dir = path.join(resDir, m.name);

  // Adaptive foreground (transparent background, shield centered at 60% width for safe zone)
  const fgHtml = `<!doctype html><html><body style="margin:0;width:${m.adaptive}px;height:${m.adaptive}px;display:flex;align-items:center;justify-content:center;background:transparent;">
    <div style="width:${Math.round(m.adaptive * 0.60)}px;height:${Math.round(m.adaptive * 0.60)}px;display:flex;">${symbolSvg.replace(/width="240" height="240"/, 'style="width:100%;height:100%"')}</div>
  </body></html>`;
  await renderHtmlToPng(page, fgHtml, m.adaptive, m.adaptive, path.join(dir, 'ic_launcher_foreground.png'), true);

  // Legacy square icon (Ocean-Teal deep bg + centered shield)
  const sqHtml = `<!doctype html><html><body style="margin:0;width:${m.legacy}px;height:${m.legacy}px;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 30%, #113D4B 0%, #061920 100%);border-radius:${Math.round(m.legacy * 0.2)}px;overflow:hidden;">
    <div style="width:${Math.round(m.legacy * 0.72)}px;height:${Math.round(m.legacy * 0.72)}px;display:flex;">${symbolSvg.replace(/width="240" height="240"/, 'style="width:100%;height:100%"')}</div>
  </body></html>`;
  await renderHtmlToPng(page, sqHtml, m.legacy, m.legacy, path.join(dir, 'ic_launcher.png'), true);

  // Legacy round icon
  const rdHtml = `<!doctype html><html><body style="margin:0;width:${m.legacy}px;height:${m.legacy}px;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 30%, #113D4B 0%, #061920 100%);border-radius:50%;overflow:hidden;">
    <div style="width:${Math.round(m.legacy * 0.68)}px;height:${Math.round(m.legacy * 0.68)}px;display:flex;">${symbolSvg.replace(/width="240" height="240"/, 'style="width:100%;height:100%"')}</div>
  </body></html>`;
  await renderHtmlToPng(page, rdHtml, m.legacy, m.legacy, path.join(dir, 'ic_launcher_round.png'), true);
}

// 2. Notification small icon (white monochrome shield silhouette)
const notifHtml = `<!doctype html><html><body style="margin:0;width:96px;height:96px;display:flex;align-items:center;justify-content:center;background:transparent;">
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="76" height="76" fill="#FFFFFF">
    <path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3zm-1 14.5l-3.5-3.5 1.41-1.41L11 13.67l4.59-4.59L17 10.5l-6 6z"/>
  </svg>
</body></html>`;
await renderHtmlToPng(page, notifHtml, 96, 96, path.join(resDir, 'drawable', 'ic_stat_satyam.png'), true);

// 3. Splash screens (Deep Ocean-Teal canvas + horizontal dark logo + subtle tagline)
for (const s of SPLASHES) {
  const logoW = Math.round(Math.min(s.w, s.h) * (s.w > s.h ? 0.68 : 0.72));
  const shieldS = Math.round(Math.min(s.w, s.h) * 0.24);
  const spHtml = `<!doctype html><html><body style="margin:0;width:${s.w}px;height:${s.h}px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${Math.round(shieldS * 0.16)}px;background:radial-gradient(circle at 50% 35%, #0E4D5C 0%, #081E26 68%, #051318 100%);font-family:system-ui,-apple-system,sans-serif;">
    <div style="width:${shieldS}px;height:${shieldS}px;display:flex;">${symbolSvg.replace(/width="240" height="240"/, 'style="width:100%;height:100%"')}</div>
    <div style="width:${logoW}px;display:flex;justify-content:center;">${darkLogoSvg.replace(/width="\d+" height="\d+"/, 'style="width:100%;height:auto"')}</div>
    <div style="color:#9EC9D2;font-size:${Math.max(12, Math.round(Math.min(s.w, s.h) * 0.03))}px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;">Farmer App</div>
  </body></html>`;
  await renderHtmlToPng(page, spHtml, s.w, s.h, path.join(resDir, s.name, 'splash.png'), false);
}

// 4. Adaptive icon background color resource is maintained in res/values/colors.xml

await browser.close();
console.log('[android-assets] Generated crisp launcher icons, adaptive layers, notification icon, and splash screens.');
