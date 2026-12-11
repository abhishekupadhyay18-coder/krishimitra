import { execSync } from 'node:child_process';
import { ADMINS, SUPER } from './helpers.js';

/** Prepares the SEPARATE e2e database: applies migrations and creates a State Admin for Uttar Pradesh and one for Bihar, plus one Super Admin. */
export default async function globalSetup() {
  const env = { ...process.env, DATABASE_URL: process.env.E2E_DATABASE_URL };
  const run = (command) => execSync(command, { stdio: 'inherit', env });

  run('npx prisma migrate deploy');
  for (const admin of Object.values(ADMINS)) {
    run(`node prisma/create-admin.js --email ${admin.email} --name "E2E ${admin.state} Admin" --state "${admin.state}" --password "${admin.password}"`);
  }
  run(`node prisma/create-admin.js --email ${SUPER.email} --name "E2E Super Admin" --role SUPER_ADMIN --password "${SUPER.password}"`);
}
