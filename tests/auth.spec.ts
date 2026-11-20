import { expect, test } from '@playwright/test';
import { password, signIn } from './support';

test.describe('sign in', () => {
  test.skip(!password, 'E2E_PASSWORD not set');

  test('Ravi signs in, tokens stay in httpOnly cookies', async ({ page, context }) => {
    await page.goto('/profile');
    await expect(page).toHaveURL(/\/login\?next=%2Fprofile/);
    await signIn(page);
    await expect(page.getByText('Ravi Kumar, Technician')).toBeVisible();

    const cookies = await context.cookies();
    const session = cookies.filter((c) => c.name.startsWith('rs_staff_'));
    expect(session.map((c) => c.name).sort()).toEqual(['rs_staff_access', 'rs_staff_refresh']);
    expect(session.every((c) => c.httpOnly)).toBe(true);
    expect(await page.evaluate(() => document.cookie)).not.toContain('rs_staff_');
  });

  test('residents are sent to their own app', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill('aisha@marinacrest.test');
    await page.getByLabel('Password').fill(password!);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByText('This account isn’t a staff account. Residents sign in to the resident app.')).toBeVisible();
  });

  test('sign-out clears the tasks saved on the phone', async ({ page }) => {
    await signIn(page);
    await expect(page.locator('article[data-task]').first()).toBeVisible();
    const saved = () =>
      page.evaluate(
        () =>
          new Promise<number>((resolve) => {
            const req = indexedDB.open('staff-portal');
            req.onsuccess = () => {
              const db = req.result;
              if (!db.objectStoreNames.contains('tasks')) return resolve(0);
              const count = db.transaction('tasks').objectStore('tasks').count();
              count.onsuccess = () => resolve(count.result);
            };
          }),
      );
    await expect.poll(saved).toBeGreaterThan(0);
    await page.getByRole('link', { name: 'Profile' }).click();
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/login/);
    expect(await saved()).toBe(0);
  });

  test('mute toggle', async ({ page }) => {
    await signIn(page);
    const mute = page.getByRole('button', { name: /(Mute|Unmute) voice replies/ });
    await expect(mute).toBeEnabled();
    const pressed = await mute.getAttribute('aria-pressed');
    await mute.click();
    await expect(mute).toHaveAttribute('aria-pressed', pressed === 'true' ? 'false' : 'true');
    await mute.click(); // restore the backend preference
    await expect(mute).toHaveAttribute('aria-pressed', pressed ?? 'false');
  });
});

test('wrong password shows a message', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('ravi@marinacrest.test');
  await page.getByLabel('Password').fill('not-the-password-1');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('Email or password is incorrect.')).toBeVisible();
});
