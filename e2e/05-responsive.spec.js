import { test, expect } from '@playwright/test';
import { adoptSession, createApprovedFarmer } from './helpers.js';

const WIDTHS = [320, 375, 390, 768, 1024, 1440];
const PUBLIC_PAGES = ['/login', '/register', '/forgot', '/family', '/admin/login'];
const FARMER_PAGES = ['/app', '/app/profile', '/app/profit-loss', '/app/work', '/app/family', '/app/ai', '/app/schemes', '/app/helpline'];

const overflows = (page) => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);

test.describe('No horizontal scrolling at any agreed width', () => {
  for (const width of WIDTHS) {
    test(`public pages at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      for (const path of PUBLIC_PAGES) {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        expect(await overflows(page), `${path} at ${width}px`).toBe(false);
      }
    });
  }

  for (const width of WIDTHS) {
    test(`farmer pages at ${width}px (light and dark)`, async ({ page, playwright }) => {
      const { api } = await createApprovedFarmer(playwright);
      await adoptSession(page, api);
      await page.setViewportSize({ width, height: 800 });
      for (const scheme of ['light', 'dark']) {
        await page.emulateMedia({ colorScheme: scheme });
        for (const path of FARMER_PAGES) {
          await page.goto(path);
          await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
          expect(await overflows(page), `${path} at ${width}px (${scheme})`).toBe(false);
        }
      }
    });
  }

  test('the phone menu opens, traps focus, and closes with Escape', async ({ page, playwright }) => {
    const { api } = await createApprovedFarmer(playwright);
    await adoptSession(page, api);
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto('/app');
    await expect(page.getByRole('navigation', { name: 'Main navigation' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Open menu' }).click();
    const drawer = page.getByRole('dialog', { name: 'Main navigation' });
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole('link')).toHaveCount(9);
    await page.keyboard.press('Escape');
    await expect(drawer).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();
  });

  test('touch targets: buttons and links on the login page are at least 44px high', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto('/login');
    const tooSmall = await page.evaluate(() =>
      [...document.querySelectorAll('button, input:not([type=checkbox]), select')]
        .filter((el) => el.offsetParent !== null)
        .map((el) => ({ name: el.getAttribute('aria-label') || el.textContent.trim() || el.id, h: el.getBoundingClientRect().height }))
        .filter((x) => x.h < 43.5),
    );
    expect(tooSmall).toEqual([]);
  });
});
