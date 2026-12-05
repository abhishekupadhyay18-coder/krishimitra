import { test, expect } from '@playwright/test';
import { adoptSession, createApprovedFarmer, newApi, registerFarmerApi, newFarmer, uiLogin, waitForOtp } from './helpers.js';

test.describe('Password change, account recovery and family sign-in', () => {
  test('change password in Profile: other devices are signed out, this one stays in', async ({ page, playwright }) => {
    const { api: firstDevice, farmer } = await registerFarmerApi(playwright, newFarmer());
    const secondDevice = await newApi(playwright);
    expect((await secondDevice.post('/api/auth/login', { data: { email: farmer.email, password: farmer.password } })).ok()).toBeTruthy();

    await adoptSession(page, firstDevice);
    await page.goto('/app/profile');
    await page.getByLabel('Current password', { exact: true }).fill(farmer.password);
    await page.getByLabel('New password', { exact: true }).fill('N3w-Passw0rd!');
    await page.getByLabel('Confirm new password', { exact: true }).fill('N3w-Passw0rd!');
    await page.getByRole('button', { name: 'Change password' }).click();
    await expect(page.getByText('Your password has been changed')).toBeVisible();

    expect((await secondDevice.get('/api/auth/me')).status()).toBe(401); // the other device is signed out
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Profile' })).toBeVisible(); // this one is still signed in
    expect((await (await newApi(playwright)).post('/api/auth/login', { data: { email: farmer.email, password: farmer.password } })).status()).toBe(401);
    expect((await (await newApi(playwright)).post('/api/auth/login', { data: { email: farmer.email, password: 'N3w-Passw0rd!' } })).ok()).toBeTruthy();
  });

  test('forgot BOTH email and password: name + mobile + OTP shows the login email and sets a new password', async ({ page, playwright }) => {
    const { api: oldSession, farmer } = await registerFarmerApi(playwright, newFarmer());
    const dev = await newApi(playwright);

    await page.goto('/forgot');
    await page.getByRole('radio', { name: 'I forgot my email' }).click();
    await page.getByLabel('Full Name').fill(farmer.name);
    await page.getByLabel('Mobile Number').fill(farmer.mobile);
    await page.getByRole('button', { name: 'Send OTP' }).click();
    await expect(page.getByText('If these details match an account')).toBeVisible();

    await page.getByLabel('Enter the 6-digit code').fill(await waitForOtp(dev, farmer.mobile));
    await page.getByRole('button', { name: 'Verify' }).click();
    await expect(page.getByText('Your account was found')).toBeVisible();
    await expect(page.getByText(farmer.email)).toBeVisible();

    await page.getByLabel('New password', { exact: true }).fill('Reset-Passw0rd!');
    await page.getByLabel('Confirm new password', { exact: true }).fill('Reset-Passw0rd!');
    await page.getByRole('button', { name: 'Save new password' }).click();
    await expect(page.getByText('Your password has been changed')).toBeVisible();

    expect((await oldSession.get('/api/auth/me')).status()).toBe(401); // every older session was ended
    await uiLogin(page, { email: farmer.email, password: 'Reset-Passw0rd!' });
  });

  test('forgot password with a known email works too', async ({ page, playwright }) => {
    const { farmer } = await registerFarmerApi(playwright, newFarmer());
    const dev = await newApi(playwright);
    await page.goto('/forgot');
    await page.getByLabel('Email').fill(farmer.email);
    await page.getByRole('button', { name: 'Send OTP' }).click();
    await page.getByLabel('Enter the 6-digit code').fill(await waitForOtp(dev, farmer.mobile));
    await page.getByRole('button', { name: 'Verify' }).click();
    await expect(page.getByText('Your account was found')).toBeVisible();
  });

  test('recovery never reveals whether an account exists, and wrong codes lock out', async ({ playwright }) => {
    const api = await newApi(playwright);
    const unknown = await api.post('/api/auth/recover/start', { data: { email: 'nobody-at-all@example.com' } });
    const { farmer } = await registerFarmerApi(playwright, newFarmer());
    const known = await api.post('/api/auth/recover/start', { data: { email: farmer.email } });
    expect(unknown.status()).toBe(200);
    expect(known.status()).toBe(200);
    const a = (await unknown.json()).data;
    const b = (await known.json()).data;
    expect(Object.keys(a).sort()).toEqual(Object.keys(b).sort()); // same shape, nothing to tell them apart
    expect(a.challengeId).toMatch(/^[0-9a-f-]{36}$/);

    // five wrong guesses use up the challenge: even the right code is then refused
    const code = await waitForOtp(api, farmer.mobile);
    const wrong = code === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i += 1) {
      const res = await api.post('/api/auth/recover/verify', { data: { challengeId: b.challengeId, code: wrong } });
      expect(res.status()).toBe(400);
    }
    const late = await api.post('/api/auth/recover/verify', { data: { challengeId: b.challengeId, code } });
    expect(late.status()).toBe(400);
    expect((await late.json()).error.code).toBe('INVALID_OTP');
  });

  test('FAMILY: a member signs in with a mobile OTP and sees only what the farmer allowed', async ({ page, playwright }) => {
    const { api: farmerApi } = await createApprovedFarmer(playwright);
    const memberMobile = `9${String(Math.floor(Math.random() * 1e9)).padStart(9, '0')}`;
    const added = await farmerApi.post('/api/family', {
      data: { name: 'Ramesh', relationship: 'Son', mobileOrEmail: memberMobile, permissions: ['VIEW_FARM', 'VIEW_EXPENSES'] },
    });
    expect(added.status()).toBe(201);
    const dev = await newApi(playwright);

    await page.goto('/family');
    await page.getByLabel('Mobile number').fill(memberMobile);
    await page.getByRole('button', { name: 'Send OTP' }).click();
    await page.getByLabel('Enter the 6-digit code').fill(await waitForOtp(dev, memberMobile));
    await page.getByRole('button', { name: 'Verify' }).click();

    await expect(page).toHaveURL(/\/family\/home/);
    await expect(page.getByRole('heading', { name: 'Farm overview' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Income and expenses' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'AI assistant' })).toHaveCount(0); // VIEW_AI was not granted
  });
});

test('the OTP sign-in for family says nothing about who is registered', async ({ playwright }) => {
  const api = await newApi(playwright);
  const res = await api.post('/api/family-access/otp/start', { data: { mobile: '9000000042' } });
  expect(res.status()).toBe(200);
  const noSms = await api.get('/api/dev/last-sms?mobile=9000000042');
  expect(noSms.status()).toBe(404); // nothing was actually sent to a number nobody added
});
