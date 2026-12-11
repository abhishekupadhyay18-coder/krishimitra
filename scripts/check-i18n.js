// Verifies the translations. Run: npm run i18n:check
//   1. every language file has exactly the same keys and {placeholders} as English
//   2. every translation key used in src/client exists (typos fail the check)
//   3. keys built at runtime (categories, work types, schemes, helplines, weather codes,
//      API error codes...) all exist
// Exits with code 1 when something is missing. Unused keys are only reported as warnings.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MESSAGES } from '../src/shared/i18n/index.js';
import { DEFAULT_LANGUAGE, LANGUAGES } from '../src/shared/i18n/languages.js';
import { EXPENSE_CATEGORIES, FAMILY_PERMISSION_VALUES, INCOME_CATEGORIES, WORK_TYPES } from '../src/shared/farmConstants.js';
import { HELPLINES } from '../src/shared/helplines.js';
import { SCHEME_CATEGORIES } from '../src/shared/schemes.js';
import { WEATHER_CODE_LABELS } from '../src/server/services/weather/weatherCodes.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const warnings = [];

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walk(full, out);
    else if (/\.(js|jsx)$/.test(name)) out.push(full);
  }
  return out;
}

const placeholders = (text) => [...String(text).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
const reference = MESSAGES[DEFAULT_LANGUAGE];

// 1. language parity
for (const { code } of LANGUAGES) {
  const messages = MESSAGES[code];
  if (!messages) {
    errors.push(`Language "${code}" is in languages.js but has no entry in MESSAGES (src/shared/i18n/index.js)`);
    continue;
  }
  if (code === DEFAULT_LANGUAGE) continue;
  for (const key of Object.keys(reference)) {
    if (!(key in messages)) errors.push(`[${code}] missing key: ${key}`);
    else if (placeholders(reference[key]) !== placeholders(messages[key])) {
      errors.push(`[${code}] placeholders differ from English for: ${key}`);
    }
  }
  for (const key of Object.keys(messages)) {
    if (!(key in reference)) warnings.push(`[${code}] key not in English: ${key}`);
  }
}

// 2. keys used in the client code
const used = new Set();
const dynamicPrefixes = new Set();
for (const file of walk(path.join(root, 'src/client'))) {
  const source = fs.readFileSync(file, 'utf8');
  for (const m of source.matchAll(/\b(?:t|tError)\(\s*'([^']+)'/g)) used.add(m[1]);
  for (const m of source.matchAll(/(?:labelKey|titleKey|bodyKey|fallbackKey)\s*[:=]\s*'([^']+)'/g)) used.add(m[1]);
  for (const m of source.matchAll(/'((?:v|error)\.[A-Za-z0-9_]+)'/g)) used.add(m[1]);
  for (const m of source.matchAll(/(?:\bt|tError)\(\s*`([^`$]*)\$\{/g)) dynamicPrefixes.add(m[1]);
}
for (const key of used) {
  if (!(key in reference)) errors.push(`key used in code but missing from en.js: ${key}`);
}

// 3. keys built at runtime
const need = (key) => {
  if (!(key in reference)) errors.push(`runtime key missing from en.js: ${key}`);
  used.add(key);
};
['light', 'dark', 'system'].forEach((v) => need(`theme.${v}`));
['draft', 'pending', 'rejected', 'approved'].forEach((s) => { need(`status.${s}.title`); need(`status.${s}.body`); });
['PENDING', 'APPROVED', 'REJECTED', 'DRAFT'].forEach((s) => need(`approval.${s}`));
['weather', 'task', 'ai', 'system'].forEach((c) => need(`notif.cat.${c}`));
['low', 'medium', 'high'].forEach((c) => need(`scan.${c}`));
new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES]).forEach((c) => need(`category.${c}`));
WORK_TYPES.forEach((w) => need(`workType.${w}`));
FAMILY_PERMISSION_VALUES.forEach((p) => need(`permission.${p}`));
HELPLINES.forEach((h) => { need(`helpline.${h.id}.desc`); need(`helpline.${h.id}.source`); });
SCHEME_CATEGORIES.forEach((c) => {
  need(`schemeCategory.${c.id}`);
  c.schemes.forEach((s) => need(`scheme.${s.id}.desc`));
});
Object.keys(WEATHER_CODE_LABELS).forEach((code) => need(`weather.code.${code}`));

// API error codes (server HttpError/fail calls and client-side coded errors)
const codes = new Set();
for (const file of [...walk(path.join(root, 'src/server')), ...walk(path.join(root, 'src/client'))]) {
  const source = fs.readFileSync(file, 'utf8');
  for (const m of source.matchAll(/HttpError\(\s*\d+,\s*'([A-Z_]+)'/g)) codes.add(m[1]);
  for (const m of source.matchAll(/fail\(\s*res,\s*\d+,\s*'([A-Z_]+)'/g)) codes.add(m[1]);
  for (const m of source.matchAll(/\bcode:\s*'([A-Z_]+)'/g)) codes.add(m[1]);
  for (const m of source.matchAll(/\bfail\(\s*'(IMAGE_[A-Z_]+)'/g)) codes.add(m[1]);
}
const IGNORED_CODES = new Set(['DATABASE_UNAVAILABLE']); // health endpoint only, never shown to farmers
for (const code of codes) {
  if (IGNORED_CODES.has(code)) continue;
  if (!(`error.${code}` in reference)) warnings.push(`API error code without a translation: error.${code} (the server's English message will be shown)`);
  else used.add(`error.${code}`);
}
['error.generic', 'error.loadFailed'].forEach(need);

// keys the server sends as field errors (for example 'v.currentPasswordWrong') count as used
for (const file of walk(path.join(root, 'src/server'))) {
  for (const m of fs.readFileSync(file, 'utf8').matchAll(/'(v\.[A-Za-z0-9_]+)'/g)) used.add(m[1]);
}

// unused keys (informational). A key counts as used if its exact text appears as a quoted string anywhere in
// src/client (this covers keys kept in arrays/maps). API error keys are skipped: they are chosen at runtime
// from the server's error code.
const clientSource = walk(path.join(root, 'src/client')).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
for (const key of Object.keys(reference)) {
  if (key.startsWith('error.') || key.startsWith('v.') || used.has(key) || clientSource.includes(`'${key}'`)) continue;
  if ([...dynamicPrefixes].some((p) => key.startsWith(p))) continue;
  warnings.push(`unused key: ${key}`);
}

const total = Object.keys(reference).length;
console.log(`Languages: ${LANGUAGES.map((l) => l.code).join(', ')} | English keys: ${total} | keys used in code: ${used.size}`);
if (warnings.length) console.log(`\nWarnings (${warnings.length}):\n  ${warnings.join('\n  ')}`);
if (errors.length) {
  console.error(`\nErrors (${errors.length}):\n  ${errors.join('\n  ')}`);
  process.exit(1);
}
console.log('\ni18n check passed.');
