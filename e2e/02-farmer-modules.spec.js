import { test, expect } from '@playwright/test';
import { TINY_PNG, adoptSession, createApprovedFarmer } from './helpers.js';

const ok = (data) => ({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data }) });

test.describe('Approved farmer: everyday modules', () => {
  let session;
  test.beforeEach(async ({ page, playwright }) => {
    session = await createApprovedFarmer(playwright);
    await adoptSession(page, session.api);
  });

  test('FLOW 4/9: add income and an expense, refresh, values and net profit persist', async ({ page }) => {
    await page.goto('/app/profit-loss?add=expense');
    await page.locator('#field-category').selectOption('Seeds');
    await page.locator('#field-amount').fill('1500');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByText('₹1,500.00').first()).toBeVisible();

    await page.getByRole('button', { name: 'Add Income' }).click();
    await page.locator('#field-category').selectOption('Crop Sale');
    await page.locator('#field-amount').fill('4000');
    await page.getByRole('button', { name: 'Save', exact: true }).click();

    await page.reload();
    await expect(page.getByText('Net Profit')).toBeVisible();
    await expect(page.getByText('₹2,500.00').first()).toBeVisible();
  });

  test('FLOW 5: work history add, edit, filter, delete and refresh', async ({ page }) => {
    await page.goto('/app/work?add=1');
    await page.locator('#field-workType').selectOption('Irrigation');
    await page.locator('#field-description').fill('Wheat field irrigated');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await page.reload();
    await expect(page.getByText('Wheat field irrigated')).toBeVisible();

    await page.getByRole('button', { name: 'Edit' }).click();
    await page.locator('#field-description').fill('Wheat field irrigated twice');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByText('Wheat field irrigated twice')).toBeVisible();

    await page.locator('#field-filterWorkType').selectOption('Sowing');
    await expect(page.getByText('No work entries match these filters.')).toBeVisible();
    await page.getByRole('button', { name: 'Clear filters' }).click();

    page.once('dialog', (d) => d.accept());
    await page.getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByText('Wheat field irrigated twice')).toHaveCount(0);
  });

  test('FLOW 6/12: family member is saved with permissions and shows who can sign in', async ({ page }) => {
    await page.goto('/app/family');
    await page.getByRole('button', { name: 'Add Family Member' }).click();
    await page.locator('#field-name').fill('Ramesh');
    await page.locator('#field-relationship').fill('Son');
    await page.locator('#field-mobileOrEmail').fill('9123456780');
    await page.getByLabel('View farm details').check();
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await page.reload();
    await expect(page.getByText('Ramesh · Son')).toBeVisible();
    await expect(page.getByText('Can sign in with OTP')).toBeVisible();
  });

  test('FLOW 6: AI chat (mocked) shows an AI-generated answer', async ({ page }) => {
    await page.route('**/api/ai/chat', (route) =>
      route.fulfill(ok({ message: { role: 'assistant', content: 'Mock AI answer' }, generatedByAI: true })),
    );
    await page.goto('/app/ai');
    await page.getByLabel('Your question').fill('Mujhe irrigation kab karni chahiye?');
    await page.getByRole('button', { name: 'Send', exact: true }).click();
    await expect(page.getByText('Mock AI answer')).toBeVisible();
    await expect(page.getByText('AI-generated', { exact: true })).toBeVisible();
  });

  test('FLOW 7: crop scan (mocked) shows a possible issue, never a confirmed diagnosis', async ({ page }) => {
    await page.route('**/api/ai/crop-scan', (route) =>
      route.fulfill(
        ok({
          result: {
            isCropImage: true, crop: 'Wheat', possibleIssue: 'Possible nitrogen deficiency', symptoms: ['Yellow leaves'],
            observations: [], confidence: 'medium', recommendedNextSteps: ['Show the plant to the local KVK'], warningSigns: [],
          },
          dosageRemoved: false,
          generatedByAI: true,
        }),
      ),
    );
    await page.goto('/app/ai?tab=scan');
    await page.locator('input[type=file]').setInputFiles({ name: 'leaf.png', mimeType: 'image/png', buffer: TINY_PNG });
    await page.getByRole('button', { name: 'Scan Crop' }).click();
    await expect(page.getByText('Possible nitrogen deficiency')).toBeVisible();
    await expect(page.getByText('not a confirmed diagnosis')).toBeVisible();
  });

  test('FLOW 15: weather (mocked provider) is shown, and failures show the honest message', async ({ page }) => {
    const day = (date) => ({ date, weatherCode: 0, condition: 'Clear sky', tempMaxC: 33, tempMinC: 22, precipitationMm: 0, precipitationProbabilityPercent: 10 });
    await page.route('**/api/weather', (route) =>
      route.fulfill(
        ok({
          location: { name: 'Prayagraj', state: 'Uttar Pradesh', district: 'Prayagraj' }, provider: 'Open-Meteo',
          attribution: 'Weather data by Open-Meteo.com', fetchedAt: new Date().toISOString(),
          current: { temperatureC: 31, humidityPercent: 40, precipitationMm: 0, windSpeedKmh: 10, weatherCode: 0, condition: 'Clear sky' },
          daily: ['2026-10-12', '2026-10-13', '2026-10-14', '2026-10-15', '2026-10-16'].map(day),
        }),
      ),
    );
    await page.goto('/app/weather');
    await expect(page.getByText('31°C')).toBeVisible();

    await page.unroute('**/api/weather');
    await page.route('**/api/weather', (route) =>
      route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ success: false, error: { code: 'WEATHER_UNAVAILABLE', message: 'x' } }) }),
    );
    await page.reload();
    await expect(page.getByRole('alert')).toContainText('Weather information is currently unavailable.');
  });

  test('FLOW 16: every government scheme link points to an official https site and opens safely', async ({ page }) => {
    await page.goto('/app/schemes');
    const links = page.getByRole('link', { name: 'Visit Official Website' });
    await expect(links.first()).toBeVisible();
    const all = await links.evaluateAll((els) => els.map((e) => ({ href: e.href, target: e.target, rel: e.rel })));
    expect(all.length).toBeGreaterThan(5);
    for (const l of all) {
      expect(l.href).toMatch(/^https:\/\/([\w-]+\.)+(gov\.in|nic\.in|org|in)\//);
      expect(l.target).toBe('_blank');
      expect(l.rel).toContain('noopener');
    }
  });

  test('language switching: Hindi and back; the choice is remembered', async ({ page }) => {
    await page.goto('/app');
    await page.getByRole('button', { name: /^Language/ }).click();
    await page.getByRole('radio', { name: 'हिन्दी' }).click();
    await expect(page.getByRole('navigation', { name: 'मुख्य नेविगेशन' }).getByRole('link', { name: 'डैशबोर्ड' })).toBeVisible();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
    await page.getByRole('button', { name: /^भाषा/ }).click();
    await page.getByRole('radio', { name: 'English' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('themes: dark, light and system default (default is system)', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/app');
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    await page.getByRole('button', { name: /^Theme: System default/ }).click();
    await page.getByRole('radio', { name: 'Dark' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.getByRole('button', { name: /^Theme: Dark/ }).click();
    await page.getByRole('radio', { name: 'System default' }).click();
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(page.locator('html')).toHaveClass(/dark/);
  });

  test('notifications: approval message appears in the bell', async ({ page }) => {
    await page.goto('/app');
    await page.getByRole('button', { name: /^Notifications/ }).click();
    await expect(page.getByText('Farmer Account Approved').last()).toBeVisible();
  });
});
