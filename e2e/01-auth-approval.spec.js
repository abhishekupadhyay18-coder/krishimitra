import { test, expect } from '@playwright/test';
import { ADMINS, adoptSession, createPendingFarmer, loginAdminApi, newFarmer, registerFarmerApi, uiLogin } from './helpers.js';

test.describe('Registration, approval and logout', () => {
  test('FLOW 1: register -> submit -> "Pending for State Approval"', async ({ page }) => {
    const f = newFarmer();
    await page.goto('/register');
    await page.getByLabel('Full Name').fill(f.name);
    await page.getByLabel('Mobile Number').fill(f.mobile);
    await page.getByLabel('Email').fill(f.email);
    await page.getByLabel('State').selectOption(f.state);
    await page.getByLabel('District').fill(f.district);
    await page.getByLabel('Land Size (acres)').fill(String(f.landSize));
    await page.getByLabel('Password', { exact: true }).fill(f.password);
    await page.getByRole('button', { name: 'Create Account' }).click();

    await expect(page).toHaveURL(/\/app/);
    await expect(page.getByText('Profile not submitted yet')).toBeVisible();
    await page.getByRole('link', { name: 'Go to Profile' }).click();
    await page.getByRole('button', { name: 'Submit for State Approval' }).click();
    await expect(page.getByText('Pending for State Approval')).toBeVisible();
  });

  test('invalid login shows a clear error', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill('nobody@example.com');
    await page.getByLabel('Password', { exact: true }).fill('wrong-password-1');
    await page.getByRole('button', { name: 'Login', exact: true }).click();
    await expect(page.getByRole('alert')).toContainText('Incorrect email or password');
  });

  test('FLOW 2: State Admin signs in, reviews and approves -> farmer sees "Approved"', async ({ page, browser, playwright }) => {
    const { farmer } = await createPendingFarmer(playwright);

    await page.goto('/admin/login');
    await page.getByLabel('Email').fill(ADMINS.UP.email);
    await page.getByLabel('Password', { exact: true }).fill(ADMINS.UP.password);
    await page.getByRole('button', { name: 'Login', exact: true }).click();
    await expect(page).toHaveURL(/\/admin$/);

    const card = page.getByRole('article').filter({ hasText: farmer.name });
    await expect(card).toBeVisible();
    await card.getByRole('link', { name: 'Review' }).click();
    await expect(page.getByText(farmer.email)).toBeVisible();
    await page.getByRole('button', { name: 'Approve Farmer' }).click();
    await expect(page).toHaveURL(/\/admin$/);

    const farmerPage = await (await browser.newContext({ locale: 'en-IN' })).newPage();
    await uiLogin(farmerPage, farmer);
    await expect(farmerPage.getByText('Farmer Account Approved').first()).toBeVisible();
  });

  test('FLOW 3: reject with a reason -> farmer sees it, updates and resubmits', async ({ page, playwright }) => {
    const { farmer, id } = await createPendingFarmer(playwright);
    const admin = await loginAdminApi(playwright);
    const res = await admin.post(`/api/admin/farmers/${id}/reject`, { data: { reason: 'Land size looks too large' } });
    expect(res.ok()).toBeTruthy();

    await uiLogin(page, farmer);
    await expect(page.getByText('Application Needs Update').first()).toBeVisible();
    await expect(page.getByText('Reason: Land size looks too large')).toBeVisible();
    await page.getByRole('link', { name: 'Go to Profile' }).click();
    await page.getByLabel('Land Size (acres)').fill('2');
    await page.getByRole('button', { name: 'Resubmit for Approval' }).click();
    await expect(page.getByText('Pending for State Approval')).toBeVisible();
  });

  test('FLOW 8: logout, then protected pages are not reachable', async ({ page, playwright }) => {
    const { farmer } = await registerFarmerApi(playwright, newFarmer());
    await uiLogin(page, farmer);
    await page.getByRole('button', { name: /^Account menu/ }).click();
    await page.getByRole('button', { name: 'Logout' }).click();
    await page.goto('/app');
    await expect(page).toHaveURL(/\/login/);
    await page.goto('/app/profit-loss');
    await expect(page).toHaveURL(/\/login/);
  });

  test('the farmer sidebar has exactly the nine agreed items', async ({ page, playwright }) => {
    const { farmer } = await registerFarmerApi(playwright, newFarmer());
    await uiLogin(page, farmer);
    const nav = page.getByRole('navigation', { name: 'Main navigation' });
    await expect(nav.getByRole('link')).toHaveCount(9);
    for (const label of ['Dashboard', 'AI Se Help', 'Weather', 'Government Schemes', 'Profit & Loss', 'Work History', 'Family Members', 'Profile', 'Farmer Helpline']) {
      await expect(nav.getByRole('link', { name: label })).toBeVisible();
    }
  });

  test('a pending farmer sees locked services', async ({ page, playwright }) => {
    const { api } = await createPendingFarmer(playwright);
    await adoptSession(page, api);
    await page.goto('/app/profit-loss');
    await expect(page.getByText('Available after state approval').first()).toBeVisible();
    await api.dispose();
  });
});
