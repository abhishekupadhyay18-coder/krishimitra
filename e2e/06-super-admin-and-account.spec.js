import { test, expect } from '@playwright/test';
import { ADMINS, SUPER, createApprovedFarmer, loginAdminApi, newApi, newFarmer, registerFarmerApi, uiLogin, PASSWORD } from './helpers.js';

const superApi = async (playwright) => loginAdminApi(playwright, { email: SUPER.email, password: SUPER.password });

test.describe('Super Admin', () => {
  test('only a Super Admin can use /api/super (State Admins, farmers and anonymous callers are refused)', async ({ playwright }) => {
    const anon = await newApi(playwright);
    expect((await anon.get('/api/super/overview')).status()).toBe(401);
    const stateAdmin = await loginAdminApi(playwright, ADMINS.UP);
    expect((await stateAdmin.get('/api/super/overview')).status()).toBe(403);
    expect((await stateAdmin.post('/api/super/state-admins', { data: {} })).status()).toBe(403);
    const { api: farmer } = await registerFarmerApi(playwright, newFarmer());
    expect((await farmer.get('/api/super/state-admins')).status()).toBe(403);
    expect((await (await superApi(playwright)).get('/api/super/overview')).status()).toBe(200);
  });

  test('create a State Admin, who can then sign in; reset the password; remove the admin', async ({ playwright }) => {
    const sup = await superApi(playwright);
    const email = `e2e.new.admin.${Date.now()}@example.com`;
    const created = await sup.post('/api/super/state-admins', { data: { name: 'New Admin', email, state: 'Punjab', password: 'FirstPassw0rd!' } });
    expect(created.status()).toBe(201);
    const id = (await created.json()).data.item.id;
    expect((await sup.post('/api/super/state-admins', { data: { name: 'New Admin', email, state: 'Punjab', password: 'FirstPassw0rd!' } })).status()).toBe(409);

    const admin = await newApi(playwright);
    expect((await admin.post('/api/auth/login', { data: { email, password: 'FirstPassw0rd!', portal: 'admin' } })).ok()).toBeTruthy();
    expect((await admin.get('/api/admin/stats')).status()).toBe(200);

    expect((await sup.post(`/api/super/state-admins/${id}/reset-password`, { data: { newPassword: 'SecondPassw0rd!' } })).ok()).toBeTruthy();
    expect((await admin.get('/api/admin/stats')).status()).toBe(401); // signed out everywhere
    const again = await newApi(playwright);
    expect((await again.post('/api/auth/login', { data: { email, password: 'FirstPassw0rd!', portal: 'admin' } })).status()).toBe(401);
    expect((await again.post('/api/auth/login', { data: { email, password: 'SecondPassw0rd!', portal: 'admin' } })).ok()).toBeTruthy();

    expect((await sup.delete(`/api/super/state-admins/${id}`)).ok()).toBeTruthy();
    expect((await sup.delete(`/api/super/state-admins/${id}`)).status()).toBe(404);
  });

  test('a Super Admin cannot change or remove another Super Admin through this API', async ({ playwright }) => {
    const sup = await superApi(playwright);
    const me = (await (await sup.get('/api/auth/me')).json()).data.user;
    expect((await sup.delete(`/api/super/state-admins/${me.id}`)).status()).toBe(404);
    expect((await sup.post(`/api/super/state-admins/${me.id}/reset-password`, { data: { newPassword: 'Whatever123!' } })).status()).toBe(404);
  });

  test('the Super Admin page shows the overview and the admin list', async ({ page }) => {
    await page.goto('/admin/login');
    await page.getByLabel('Email').fill(SUPER.email);
    await page.getByLabel('Password', { exact: true }).fill(SUPER.password);
    await page.getByRole('button', { name: 'Login', exact: true }).click();
    await expect(page).toHaveURL(/\/super/);
    await expect(page.getByRole('heading', { name: 'Farmers by state' })).toBeVisible();
    await expect(page.getByText(ADMINS.UP.email)).toBeVisible();
  });
});

test.describe('Delete my account', () => {
  test('a wrong password is refused; the right one deletes everything and ends the session', async ({ page, playwright }) => {
    const { api, farmer } = await createApprovedFarmer(playwright);
    await api.post('/api/expenses', { data: { type: 'EXPENSE', category: 'Seeds', amount: 10, date: '2026-10-01' } });

    expect((await api.post('/api/account/delete', { data: { password: 'not-my-password' } })).status()).toBe(400);
    expect((await api.get('/api/auth/me')).status()).toBe(200); // still there

    await uiLogin(page, farmer);
    await page.goto('/app/profile');
    page.on('dialog', (d) => d.accept());
    await page.getByLabel('Your password', { exact: true }).fill(PASSWORD);
    await page.getByRole('button', { name: 'Delete my account permanently' }).click();
    await expect(page).toHaveURL(/\/login/);

    const after = await newApi(playwright);
    expect((await after.post('/api/auth/login', { data: { email: farmer.email, password: farmer.password } })).status()).toBe(401);
    expect((await api.get('/api/auth/me')).status()).toBe(401); // the old session no longer works
    expect((await api.get('/api/expenses')).status()).toBe(401);
  });

  test('admins cannot use the farmer deletion route', async ({ playwright }) => {
    const admin = await loginAdminApi(playwright, ADMINS.UP);
    expect((await admin.post('/api/account/delete', { data: { password: ADMINS.UP.password } })).status()).toBe(403);
  });
});
