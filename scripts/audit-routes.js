// Lists every API route and checks them. Run: npm run audit:routes
//   - fails on DUPLICATE routes (same method + path defined twice)
//   - fails on a route that has NO authentication and is not on the explicit PUBLIC list below
// It is a static check of the route files (it does not start the server).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const routesDir = path.join(root, 'src/server/routes');
const appSource = fs.readFileSync(path.join(root, 'src/server/app.js'), 'utf8');

// Routes that are meant to be reachable without signing in. Anything else without auth is reported as an error.
const PUBLIC = new Set([
  'GET /api/health',
  'POST /api/auth/register',
  'POST /api/auth/login',
  'POST /api/auth/google',
  'POST /api/auth/logout',
  'POST /api/auth/recover/start',
  'POST /api/auth/recover/verify',
  'POST /api/auth/recover/reset',
  'POST /api/family-access/otp/start',
  'POST /api/family-access/otp/verify',
  'POST /api/family-access/logout',
  'GET /api/dev/demo-data', // development only: never mounted in production
  'GET /api/dev/last-sms', // development only: never mounted in production
]);
const AUTH_WORDS = /\b(requireAuth|requireFamily|requireFarmPermission)\b/;

// import name -> file, then app.use('/api/x', importName) -> prefix
const imports = new Map();
for (const m of appSource.matchAll(/import\s+(\w+)\s+from\s+'\.\/routes\/([\w.-]+)'/g)) imports.set(m[1], m[2]);
const mounts = [];
for (const m of appSource.matchAll(/app\.use\(\s*'(\/api[\w/-]*)'\s*,\s*(\w+)\s*\)/g)) {
  if (imports.has(m[2])) mounts.push({ prefix: m[1], file: imports.get(m[2]) });
}

const routes = [];
const problems = [];

for (const { prefix, file } of mounts) {
  const full = path.join(routesDir, file);
  if (!fs.existsSync(full)) {
    problems.push(`route file listed in app.js but not found: routes/${file}`);
    continue;
  }
  const source = fs.readFileSync(full, 'utf8');
  // helper functions that bundle auth middleware, e.g. const farm = (p) => [requireFamily, ...]
  const authHelpers = [...source.matchAll(/const\s+(\w+)\s*=\s*[^;\n]*(?:requireAuth|requireFamily)[^;\n]*/g)].map((m) => m[1]);
  const routerWide = /router\.use\([^)]*\b(requireAuth|requireFamily)\b/.test(source);

  for (const m of source.matchAll(/router\.(get|post|put|patch|delete)\(\s*'([^']*)'([\s\S]*?)\);/g)) {
    const [, method, sub, handlers] = m;
    const route = `${method.toUpperCase()} ${prefix}${sub === '/' ? '' : sub}`;
    const authed = routerWide || AUTH_WORDS.test(handlers) || authHelpers.some((h) => new RegExp(`\\b${h}\\(`).test(handlers));
    routes.push({ route, authed, file });
  }
}

const seen = new Map();
for (const r of routes) {
  if (seen.has(r.route)) problems.push(`DUPLICATE route ${r.route} (routes/${seen.get(r.route)} and routes/${r.file})`);
  else seen.set(r.route, r.file);
  if (!r.authed && !PUBLIC.has(r.route)) problems.push(`NOT AUTHENTICATED and not on the public list: ${r.route} (routes/${r.file})`);
}

console.log(`${routes.length} routes found\n`);
for (const r of [...routes].sort((a, b) => a.route.localeCompare(b.route))) {
  console.log(`${r.authed ? 'auth  ' : 'public'}  ${r.route}`);
}
if (problems.length) {
  console.error(`\nProblems (${problems.length}):\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log('\nRoute audit passed: no duplicates, no unexpected public routes.');
