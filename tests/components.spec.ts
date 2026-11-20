import { expect, test } from '@playwright/test';

test('demo page shows My tasks in light and dark without errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/dev/components');
  for (const theme of ['light', 'dark']) {
    for (const f of [`My tasks, ${theme}`, `Offline, ${theme}`]) await expect(page.getByTestId(`frame-${f}`)).toBeVisible();
  }
  const light = page.getByTestId('frame-My tasks, light');
  await expect(light.getByText('3 open')).toBeVisible();
  await expect(light.locator('article[data-task]')).toHaveCount(3);
  await expect(light.getByText('Due in 24 h')).toBeVisible();
  await expect(page.getByTestId('frame-Offline, light').getByText('Overdue by 2 h')).toHaveCSS('color', 'rgb(192, 57, 43)');
  // Dark scope really is dark.
  const bg = await page.getByTestId('frame-My tasks, dark').locator('main').evaluate((el) => getComputedStyle(el.closest('.bg-screen')!).backgroundColor);
  expect(bg).not.toBe('rgb(244, 246, 250)');
  expect(errors).toEqual([]);
});
