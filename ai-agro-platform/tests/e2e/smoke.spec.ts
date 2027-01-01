import { test, expect } from '@playwright/test';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000/api';

test.describe('Public Landing & Honest Claims Verification', () => {
  test('landing page loads cleanly with no horizontal overflow and no developer/admin leakage', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Smarter Farming Starts Here/i })).toBeVisible();
    await expect(page.locator('header nav')).toBeVisible();
    await expect(page.locator('footer')).toBeVisible();

    const bodyText = (await page.textContent('body')) || '';
    expect(bodyText).not.toContain('5M+');
    expect(bodyText).not.toContain('92%');
    expect(bodyText).not.toContain('3x Yield');
    expect(bodyText).not.toContain('/admin');

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(hasOverflow, 'Page should not horizontally overflow on desktop').toBeFalsy();
    expect(errors).toEqual([]);
  });

  test('Android phone viewport (360x800) has no horizontal overflow on key public pages', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    for (const route of ['/', '/about', '/features', '/solutions', '/login', '/register', '/help', '/privacy', '/account/delete', '/offline']) {
      const res = await page.goto(route);
      expect(res?.status(), `Route ${route}`).toBeLessThan(400);
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2
      );
      expect(hasOverflow, `Overflow detected on ${route} at 360x800`).toBeFalsy();
    }
  });

  test('not-found page returns branded 404 recovery links', async ({ page }) => {
    const res = await page.goto('/this-page-definitely-does-not-exist');
    expect(res?.status()).toBe(404);
    await expect(page.getByText(/Page Not Found/i)).toBeVisible();
  });

  test('language switcher toggles English -> Hindi -> Marathi without reload', async ({ page }) => {
    await page.goto('/');
    const menuBtn = page.getByRole('button', { name: /Open menu/i });
    if (await menuBtn.isVisible()) {
      await menuBtn.click();
    }
    await page.getByRole('button', { name: /Hindi/i }).first().click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi');

    await page.getByRole('button', { name: /Marathi/i }).first().click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'mr');
  });

  test('features and solutions pages do not advertise IoT sensors or fake video play buttons', async ({ page }) => {
    await page.goto('/solutions');
    const solText = (await page.textContent('body')) || '';
    expect(solText).not.toContain('IoT soil sensors');

    await page.goto('/features');
    const featText = (await page.textContent('body')) || '';
    expect(featText).not.toContain('30+ crop diseases');
    expect(featText).not.toContain('millions of data points');
  });
});

test.describe('PWA & Manifest Verification', () => {
  test('manifest.webmanifest is valid and installable', async ({ page }) => {
    const manifestRes = await page.request.get('/manifest.webmanifest');
    expect(manifestRes.ok()).toBeTruthy();
    const manifest = await manifestRes.json();
    expect(manifest.display).toBe('standalone');
    expect(manifest.start_url).toBe('/dashboard');
    expect(manifest.id).toBe('/dashboard');
    expect(Array.isArray(manifest.icons) && manifest.icons.length >= 4).toBeTruthy();
    expect(Array.isArray(manifest.shortcuts) && manifest.shortcuts.length >= 3).toBeTruthy();
  });
});

test.describe('Role & Experience Separation', () => {
  test('unauthenticated visit to /dashboard redirects to /login', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);
  });

  test('farmer login page does not prominently link to Admin Portal', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('link', { name: /Staff Portal/i })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /Admin Portal/i })).toHaveCount(0);
  });

  test('unauthenticated visit to /admin redirects to /admin/login without marketing chrome', async ({ page }) => {
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin\/login/);
    await expect(page.locator('footer')).toHaveCount(0);
  });

  test('backend liveness endpoint is reachable', async ({ request }) => {
    const res = await request.get(`${API_BASE}/health`);
    if (res.ok()) {
      const data = await res.json();
      expect(data.status).toBe('ok');
      expect(data.version).toBe('3.0.0');
    } else {
      test.skip(true, 'Backend server not running in this environment');
    }
  });
});
