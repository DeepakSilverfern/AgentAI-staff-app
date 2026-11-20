import { expect, test } from '@playwright/test';
import { password, signIn } from './support';

const prod = process.env.E2E_PROD === '1';

test('manifest makes the portal installable', async ({ request }) => {
  const res = await request.get('/manifest.webmanifest');
  expect(res.ok()).toBe(true);
  const m = await res.json();
  expect(m).toMatchObject({ name: 'Staff Portal', short_name: 'Staff', display: 'standalone', scope: '/', theme_color: '#16325c' });
  expect(m.start_url).toMatch(/^\//);
  const sizes = m.icons.map((i: { sizes: string }) => i.sizes);
  expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512']));
  for (const icon of m.icons) expect((await request.get(icon.src)).ok()).toBe(true);
  // iOS home screen icon and standalone meta.
  const html = await (await request.get('/login')).text();
  expect(html).toContain('apple-touch-icon');
  expect(html).toContain('rel="manifest"');
});

test.describe('service worker (production build)', () => {
  test.skip(!prod, 'Set E2E_PROD=1: the worker is disabled in dev');

  test('caches the app shell and shows /offline for pages it doesn’t keep', async ({ page, context }) => {
    await page.goto('/login');
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

    const cached = await page.evaluate(async () => {
      const urls: string[] = [];
      for (const name of await caches.keys()) for (const req of await (await caches.open(name)).keys()) urls.push(new URL(req.url).pathname);
      return urls;
    });
    expect(cached).toContain('/offline');
    expect(cached.filter((u) => u.startsWith('/api/') || u === '/login')).toEqual([]);

    await context.setOffline(true);
    await page.goto('/profile').catch(() => undefined);
    await expect(page.getByRole('heading', { name: 'You’re offline' })).toBeVisible();
    await context.setOffline(false);
  });

  test('My tasks opens offline from the saved copy', async ({ page, context }) => {
    test.skip(!password, 'E2E_PASSWORD not set');
    await signIn(page);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload(); // controlled by the worker: the page is now saved
    await expect(page.locator('article[data-task]').first()).toBeVisible();
    const refs = await page.locator('article[data-task]').evaluateAll((els) => els.map((e) => e.getAttribute('data-task')));

    await context.setOffline(true);
    await page.goto('/?source=pwa');
    await expect(page.getByText(/^Offline\. Showing tasks saved at/)).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: 'Offline' })).toBeVisible();
    expect(await page.locator('article[data-task]').evaluateAll((els) => els.map((e) => e.getAttribute('data-task')))).toEqual(refs);
    await context.setOffline(false);
  });
});

test.describe('add to home screen hint', () => {
  test.skip(!password, 'E2E_PASSWORD not set');

  test('shows on a phone’s first visit, then stays dismissed', async ({ page }) => {
    await signIn(page);
    const hint = page.getByRole('complementary', { name: 'Add Staff Portal to your home screen' });
    await expect(hint).toBeVisible();
    await hint.getByRole('button', { name: 'Not now' }).click();
    await expect(hint).toBeHidden();
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(hint).toBeHidden();
  });
});
