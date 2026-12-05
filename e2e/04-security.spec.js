import { test, expect } from '@playwright/test';
import {
  API, ADMINS, createApprovedFarmer, createPendingFarmer, loginAdminApi, newApi, newFarmer, registerFarmerApi, waitForOtp,
} from './helpers.js';

const FUTURE_DAY = '2026-10-01';

async function familySession(playwright, farmerApi, permissions) {
  const mobile = `9${String(Math.floor(Math.random() * 1e9)).padStart(9, '0')}`;
  const added = await farmerApi.post('/api/family', { data: { name: 'Meena', relationship: 'Daughter', mobileOrEmail: mobile, permissions } });
  expect(added.status()).toBe(201);
  const member = await newApi(playwright);
  const start = await member.post('/api/family-access/otp/start', { data: { mobile } });
  const { challengeId } = (await start.json()).data;
  const code = await waitForOtp(member, mobile);
  expect((await member.post('/api/family-access/otp/verify', { data: { challengeId, code } })).ok()).toBeTruthy();
  return member;
}

test.describe('FLOW 18: unauthorized access', () => {
  test('every protected endpoint refuses an anonymous caller with 401', async ({ playwright }) => {
    const api = await newApi(playwright);
    const get = ['/api/auth/me', '/api/profile', '/api/approval/status', '/api/expenses', '/api/work-history', '/api/family', '/api/weather', '/api/schemes', '/api/admin/stats', '/api/family-access/me'];
    for (const url of get) expect((await api.get(url)).status(), url).toBe(401);
    for (const url of ['/api/ai/chat', '/api/approval/submit', '/api/auth/change-password']) {
      expect((await api.post(url, { data: {} })).status(), url).toBe(401);
    }
  });

  test('a pending farmer cannot use approved-only services (403 NOT_APPROVED)', async ({ playwright }) => {
    const { api } = await createPendingFarmer(playwright);
    for (const url of ['/api/expenses', '/api/work-history', '/api/family', '/api/weather', '/api/schemes']) {
      const res = await api.get(url);
      expect(res.status(), url).toBe(403);
      expect((await res.json()).error.code).toBe('NOT_APPROVED');
    }
  });

  test('a farmer cannot reach admin endpoints, and admin accounts cannot use the farmer portal', async ({ playwright }) => {
    const { api } = await createApprovedFarmer(playwright);
    expect((await api.get('/api/admin/stats')).status()).toBe(403);
    const other = await newApi(playwright);
    const res = await other.post('/api/auth/login', { data: { email: ADMINS.UP.email, password: ADMINS.UP.password, portal: 'farmer' } });
    expect(res.status()).toBe(401);
  });
});

test.describe('Ownership and state isolation', () => {
  test('farmer B can never read, change or delete farmer A records', async ({ playwright }) => {
    const a = await createApprovedFarmer(playwright);
    const b = await createApprovedFarmer(playwright);
    const created = await a.api.post('/api/expenses', { data: { type: 'EXPENSE', category: 'Seeds', amount: 100, date: FUTURE_DAY } });
    const expenseId = (await created.json()).data.item.id;

    const listB = (await (await b.api.get('/api/expenses')).json()).data;
    expect(listB.items.find((e) => e.id === expenseId)).toBeUndefined();
    expect((await b.api.patch(`/api/expenses/${expenseId}`, { data: { amount: 1 } })).status()).toBe(404);
    expect((await b.api.delete(`/api/expenses/${expenseId}`)).status()).toBe(404);
    const stillThere = (await (await a.api.get('/api/expenses')).json()).data.items.find((e) => e.id === expenseId);
    expect(stillThere.amount).toBe(100);
  });

  test('a State Admin only sees farmers of their own state', async ({ playwright }) => {
    const { id } = await createPendingFarmer(playwright, { state: 'Uttar Pradesh' });
    const bihar = await loginAdminApi(playwright, ADMINS.BR);
    expect((await bihar.get(`/api/admin/farmers/${id}`)).status()).toBe(404);
    expect((await bihar.post(`/api/admin/farmers/${id}/approve`)).status()).toBe(404);
    const pending = (await (await bihar.get('/api/admin/farmers/pending')).json()).data.farmers;
    expect(pending.find((f) => f.id === id)).toBeUndefined();
    const up = await loginAdminApi(playwright, ADMINS.UP);
    expect((await up.get(`/api/admin/farmers/${id}`)).status()).toBe(200);
  });

  test('sending role/approval fields at registration does not grant anything', async ({ playwright }) => {
    const api = await newApi(playwright);
    const farmer = newFarmer();
    const res = await api.post('/api/auth/register', { data: { ...farmer, role: 'SUPER_ADMIN', approvalStatus: 'APPROVED', userId: 'x' } });
    expect(res.status()).toBe(201);
    const me = (await (await api.get('/api/auth/me')).json()).data.user;
    expect(me.role).toBe('FARMER');
    expect(me.approvalStatus).toBe('PENDING');
    expect((await api.get('/api/admin/stats')).status()).toBe(403);
  });
});

test.describe('Family permissions are enforced by the server', () => {
  test('VIEW_FARM only: overview yes; expenses, adding work and AI are refused', async ({ playwright }) => {
    const { api: farmerApi, id } = await createApprovedFarmer(playwright);
    const member = await familySession(playwright, farmerApi, ['VIEW_FARM']);
    expect((await member.get(`/api/family-access/farms/${id}/overview`)).status()).toBe(200);
    const exp = await member.get(`/api/family-access/farms/${id}/expenses`);
    expect(exp.status()).toBe(403);
    expect((await exp.json()).error.code).toBe('PERMISSION_DENIED');
    expect((await member.post(`/api/family-access/farms/${id}/work-history`, { data: { date: FUTURE_DAY, workType: 'Sowing', description: 'x1' } })).status()).toBe(403);
    expect((await member.post(`/api/family-access/farms/${id}/ai/chat`, { data: { messages: [{ role: 'user', content: 'hello' }] } })).status()).toBe(403);
  });

  test('the overview never exposes the farmer email or mobile', async ({ playwright }) => {
    const { api: farmerApi, id, farmer } = await createApprovedFarmer(playwright);
    const member = await familySession(playwright, farmerApi, ['VIEW_FARM']);
    const text = await (await member.get(`/api/family-access/farms/${id}/overview`)).text();
    expect(text).not.toContain(farmer.email);
    expect(text).not.toContain(farmer.mobile);
  });

  test('ADD_WORK lets a member add an entry (recorded as added by them) but not list, edit or delete', async ({ playwright }) => {
    const { api: farmerApi, id } = await createApprovedFarmer(playwright);
    const member = await familySession(playwright, farmerApi, ['ADD_WORK']);
    const added = await member.post(`/api/family-access/farms/${id}/work-history`, { data: { date: FUTURE_DAY, workType: 'Weeding', description: 'Weeded the north field' } });
    expect(added.status()).toBe(201);
    expect((await member.get(`/api/family-access/farms/${id}/work-history`)).status()).toBe(403);
    const mine = (await (await farmerApi.get('/api/work-history')).json()).data.items.find((w) => w.description === 'Weeded the north field');
    expect(mine.addedBy).toBe('Meena (Daughter)');
    expect((await member.patch(`/api/work-history/${mine.id}`, { data: { description: 'hacked' } })).status()).toBe(401); // not a farmer session
  });

  test('a member cannot open a farm they were not added to, nor use a farmer-only route', async ({ playwright }) => {
    const one = await createApprovedFarmer(playwright);
    const two = await createApprovedFarmer(playwright);
    const member = await familySession(playwright, one.api, ['VIEW_FARM', 'VIEW_EXPENSES']);
    expect((await member.get(`/api/family-access/farms/${two.id}/overview`)).status()).toBe(404);
    expect((await member.get('/api/expenses')).status()).toBe(401);
    expect((await member.get('/api/auth/me')).status()).toBe(401);
  });

  test('removing a member takes effect immediately', async ({ playwright }) => {
    const { api: farmerApi, id } = await createApprovedFarmer(playwright);
    const member = await familySession(playwright, farmerApi, ['VIEW_FARM']);
    expect((await member.get(`/api/family-access/farms/${id}/overview`)).status()).toBe(200);
    const list = (await (await farmerApi.get('/api/family')).json()).data.items;
    expect((await farmerApi.delete(`/api/family/${list[0].id}`)).ok()).toBeTruthy();
    expect((await member.get(`/api/family-access/farms/${id}/overview`)).status()).toBe(404);
  });
});

test.describe('Request hardening', () => {
  test('a request from a foreign origin is refused (CSRF defence)', async ({ playwright }) => {
    const api = await newApi(playwright);
    const evil = await api.post('/api/auth/logout', { headers: { Origin: 'https://evil.example' } });
    expect(evil.status()).toBe(403);
    expect((await evil.json()).error.code).toBe('BAD_ORIGIN');
    expect((await api.post('/api/auth/logout', { headers: { Origin: 'http://localhost:5173' } })).ok()).toBeTruthy();
  });

  test('security headers: no x-powered-by, Google sign-in allowed in the CSP, popup-safe COOP', async ({ playwright }) => {
    const api = await newApi(playwright);
    const res = await api.get('/api/health');
    const h = res.headers();
    expect(h['x-powered-by']).toBeUndefined();
    expect(h['content-security-policy']).toContain('https://accounts.google.com/gsi/client');
    expect(h['content-security-policy']).toContain('blob:');
    expect(h['cross-origin-opener-policy']).toBe('same-origin-allow-popups');
    expect(h['x-content-type-options']).toBe('nosniff');
  });

  test('errors are sanitised: no stack traces or database details', async ({ playwright }) => {
    const api = await newApi(playwright);
    const res = await api.post('/api/auth/login', { data: '{ not json', headers: { 'Content-Type': 'application/json' } });
    const text = await res.text();
    expect(res.status()).toBe(400);
    expect(text).not.toMatch(/at .*\.js:\d+|prisma|postgres|node_modules/i);
  });

  test('server field errors are translation keys, not English sentences', async ({ playwright }) => {
    const api = await newApi(playwright);
    const res = await api.post('/api/auth/register', { data: { name: 'A', mobile: '1', email: 'x', state: 'Mars', district: '', landSize: 0, password: 'short' } });
    expect(res.status()).toBe(400);
    const fields = (await res.json()).error.fields;
    for (const value of Object.values(fields)) expect(value).toMatch(/^v\./);
  });

  test('mobile clients get a Bearer token; it works and it stops working after a password change', async ({ playwright }) => {
    const { farmer, api: web } = await registerFarmerApi(playwright, newFarmer());
    const mobile = await playwright.request.newContext({ baseURL: API, extraHTTPHeaders: { 'X-Client': 'mobile' } });
    const login = await mobile.post('/api/auth/login', { data: { email: farmer.email, password: farmer.password } });
    const token = (await login.json()).data.token;
    expect(token).toBeTruthy();
    const bearer = await playwright.request.newContext({ baseURL: API, extraHTTPHeaders: { Authorization: `Bearer ${token}` } });
    expect((await bearer.get('/api/auth/me')).status()).toBe(200);
    const change = await web.post('/api/auth/change-password', { data: { currentPassword: farmer.password, newPassword: 'Another-Passw0rd!' } });
    expect(change.ok()).toBeTruthy();
    expect((await bearer.get('/api/auth/me')).status()).toBe(401);
  });
});
