#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const localesDir = path.resolve(__dirname, '../src/locales');

function flattenKeys(obj, prefix = '') {
  const out = [];
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      out.push(...flattenKeys(v, key));
    } else {
      out.push({ key, value: v });
    }
  }
  return out;
}

const en = JSON.parse(fs.readFileSync(path.join(localesDir, 'en.json'), 'utf8'));
const hi = JSON.parse(fs.readFileSync(path.join(localesDir, 'hi.json'), 'utf8'));
const mr = JSON.parse(fs.readFileSync(path.join(localesDir, 'mr.json'), 'utf8'));

const enMap = new Map(flattenKeys(en).map((x) => [x.key, x.value]));
let missingCount = 0;

for (const [code, data] of [['hi', hi], ['mr', mr]]) {
  const targetMap = new Map(flattenKeys(data).map((x) => [x.key, x.value]));
  const missing = [];
  const empty = [];
  for (const [k] of enMap) {
    if (!targetMap.has(k)) missing.push(k);
    else if (String(targetMap.get(k) ?? '').trim() === '') empty.push(k);
  }
  const extra = [...targetMap.keys()].filter((k) => !enMap.has(k));
  console.log(`[i18n] ${code}: ${targetMap.size}/${enMap.size} keys, missing=${missing.length}, empty=${empty.length}, extra=${extra.length}`);
  if (missing.length) {
    console.error(`  Missing in ${code}:`, missing);
    missingCount += missing.length;
  }
  if (empty.length) {
    console.error(`  Empty in ${code}:`, empty);
    missingCount += empty.length;
  }
}

if (missingCount > 0) {
  process.exit(1);
}
console.log(`[i18n] OK — all ${enMap.size} keys present and non-empty across en, hi, mr.`);
