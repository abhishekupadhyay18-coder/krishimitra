import { expect } from '@playwright/test';

export const API = 'http://localhost:3000';
export const PASSWORD = 'E2ePassw0rd!';
export const SUPER = { email: 'e2e.super@example.com', password: 'E2eSuper123' };
export const ADMINS = {
  UP: { email: 'e2e.up.admin@example.com', password: 'E2eAdmin123', state: 'Uttar Pradesh' },
  BR: { email: 'e2e.bihar.admin@example.com', password: 'E2eAdmin123', state: 'Bihar' },
};

// A valid 1x1 PNG, used for the crop-scan upload.
export const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

let counter = 0;

/** A farmer that has never existed before (unique email and mobile). */
export function newFarmer(overrides = {}) {
  counter += 1;
  const tag = `${Date.now().toString(36)}${counter}${Math.floor(Math.random() * 1000)}`;
  const mobile = `9${String(Math.floor(Math.random() * 1e9)).padStart(9, '0')}`;
  return {
    name: `E2E Farmer ${tag}`,
    email: `e2e.${tag}@example.com`,
    mobile,
    state: 'Uttar Pradesh',
    district: 'Prayagraj',
    landSize: 2.5,
    password: PASSWORD,
    ...overrides,
  };
}

export const newApi = (playwright) => playwright.request.newContext({ baseURL: API });

async function ok(res, what) {
  expect(res.ok(), `${what} -> HTTP ${res.status()} ${await res.text()}`).toBeTruthy();
  return (await res.json()).data;
}

/** Registers through the API. The returned context holds the farmer's session cookie. */
export async function registerFarmerApi(playwright, farmer = newFarmer()) {
  const api = await newApi(playwright);
  const data = await ok(await api.post('/api/auth/register', { data: farmer }), 'register');
  return { api, farmer, id: data.user.id };
}

export async function loginAdminApi(playwright, admin = ADMINS.UP) {
  const api = await newApi(playwright);
  await ok(await api.post('/api/auth/login', { data: { email: admin.email, password: admin.password, portal: 'admin' } }), 'admin login');
  return api;
}

/** A registered farmer whose application is submitted but not yet reviewed. */
export async function createPendingFarmer(playwright, overrides = {}) {
  const made = await registerFarmerApi(playwright, newFarmer(overrides));
  await ok(await made.api.post('/api/approval/submit'), 'submit for approval');
  return made;
}

/** A farmer approved by the State Admin of their state. */
export async function createApprovedFarmer(playwright, overrides = {}) {
  const made = await createPendingFarmer(playwright, overrides);
  const admin = overrides.state === 'Bihar' ? ADMINS.BR : ADMINS.UP;
  const adminApi = await loginAdminApi(playwright, admin);
  await ok(await adminApi.post(`/api/admin/farmers/${made.id}/approve`), 'approve');
  await adminApi.dispose();
  return made;
}

/** Signs a browser page in through the real login form. */
export async function uiLogin(page, { email, password }) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await expect(page).toHaveURL(/\/app/);
}

/** Gives a browser page the session of an API context (fast sign-in without the form). */
export async function adoptSession(page, api) {
  const state = await api.storageState();
  await page.context().addCookies(state.cookies);
}

/** Reads the last development SMS sent to a mobile number and returns its 6-digit code. */
export async function waitForOtp(api, mobile) {
  let code = null;
  await expect
    .poll(
      async () => {
        const res = await api.get(`/api/dev/last-sms?mobile=${mobile}`);
        if (!res.ok()) return null;
        const body = (await res.json()).data.body;
        code = /(\d{6}) is your verification code/.exec(body)?.[1] ?? null;
        return code;
      },
      { timeout: 10_000 },
    )
    .not.toBeNull();
  return code;
}
