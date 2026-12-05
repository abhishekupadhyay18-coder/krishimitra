import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';

// The tests create and change data, so they run against a SEPARATE database. Put its URL in .env.e2e:
//   E2E_DATABASE_URL=postgresql://postgres:PASSWORD@localhost:5432/krishimitra_e2e?schema=public
dotenv.config({ path: '.env.e2e' });
dotenv.config({ path: '.env' }); // only used to make sure the two databases are different

const e2eDb = process.env.E2E_DATABASE_URL;
if (!e2eDb) {
  throw new Error('E2E_DATABASE_URL is missing. Create an empty database such as krishimitra_e2e and put its URL in .env.e2e');
}
if (e2eDb === process.env.DATABASE_URL) {
  throw new Error('E2E_DATABASE_URL must be a different database from DATABASE_URL (the tests write data).');
}

// Environment for the app under test. SMS goes to the server log (console provider) so tests can read OTP codes,
// Gemini and weather keys are blank so nothing real is ever called, and rate limits are relaxed for test speed.
const serverEnv = {
  NODE_ENV: 'development',
  PORT: '3000',
  APP_URL: 'http://localhost:5173',
  DATABASE_URL: e2eDb,
  JWT_SECRET: 'e2e-secret-e2e-secret-e2e-secret-1234',
  SMS_PROVIDER: 'console',
  RATE_LIMIT_MULTIPLIER: '50',
  GEMINI_API_KEY: '',
  WEATHER_API_KEY: '',
  GOOGLE_CLIENT_ID: '',
};

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.js',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:5173',
    locale: 'en-IN',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    { command: 'npm run server', url: 'http://localhost:3000/api/health', env: serverEnv, reuseExistingServer: false, timeout: 120_000 },
    { command: 'npm run client', url: 'http://localhost:5173', reuseExistingServer: false, timeout: 120_000 },
  ],
});
