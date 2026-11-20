import { expect, test, type Page } from '@playwright/test';
import { apiUrl, backendToken, cardReferences, password, signIn, supervisorEmail } from './support';

type Task = { id: string; reference: string; staffId: string | null; status: string; title: string; visitWindow: string | null; dueAt: string | null };

/** Ravi's own list straight from the backend, through the portal's proxy with his session. */
async function apiTasks(page: Page): Promise<Task[]> {
  const res = await page.request.get('/api/v1/staff/me/work-orders');
  expect(res.ok()).toBe(true);
  return res.json();
}

test.describe('My tasks', () => {
  test.skip(!password, 'E2E_PASSWORD not set');

  test('Ravi sees exactly his work orders, in the backend’s order', async ({ page }) => {
    await signIn(page);
    await expect(page.locator('article[data-task]').first()).toBeVisible();
    const tasks = await apiTasks(page);

    // Every job is assigned to one staff member: Ravi.
    expect(new Set(tasks.map((t) => t.staffId)).size).toBe(1);
    // His seeded jobs are there; other technicians' seeded jobs are not.
    const refs = tasks.map((t) => t.reference);
    expect(refs).toEqual(expect.arrayContaining(['MNT-2384', 'MNT-2386']));
    for (const other of ['MNT-2379', 'MNT-2381', 'MNT-2377']) expect(refs).not.toContain(other);

    // The screen shows exactly that list, in that order.
    await expect.poll(() => cardReferences(page)).toEqual(refs);
    const open = tasks.filter((t) => !['Closed', 'Awaiting confirmation'].includes(t.status)).length;
    await expect(page.getByText(`${open} open`, { exact: true })).toBeVisible();

    const thermostat = page.locator('article[data-task="MNT-2384"]');
    await expect(thermostat.getByRole('heading', { name: 'Thermostat not responding in bedroom' })).toBeVisible();
    await expect(thermostat.getByText('A-0907 · Today after 6 PM')).toBeVisible();
    await expect(thermostat.getByText(/^(Due in \d+ (min|h)|Overdue by \d+ (min|h))$/)).toBeVisible();
    await expect(page.locator('article[data-task="MNT-2386"]').getByText('Gym, Tower A podium · Before 6 AM or after 10 PM')).toBeVisible();
  });

  test('"New" shows until the task is opened', async ({ page }) => {
    await signIn(page);
    const card = page.locator('article[data-task="MNT-2386"]');
    await expect(card.getByText('New', { exact: true })).toBeVisible();
    await card.getByRole('link').click();
    await expect(page).toHaveURL(/\/tasks\//);
    await expect(page.getByRole('heading', { name: 'Quarterly filter check, gym air-handling unit' })).toBeVisible();
    await page.getByRole('link', { name: 'Back' }).click();
    await expect(card.getByText('New', { exact: true })).toBeHidden();
    await expect(page.locator('article[data-task="MNT-2384"]').getByText('New', { exact: true })).toBeVisible();
  });

  test('pull to refresh reloads the list', async ({ page }) => {
    await signIn(page);
    await expect(page.locator('article[data-task]').first()).toBeVisible();
    const refetch = page.waitForRequest((r) => r.url().endsWith('/api/v1/staff/me/work-orders'));
    // Drag down from the top of the list with one finger.
    await page.locator('main').evaluate((main) => {
      const target = main.querySelector('article') as HTMLElement;
      const touch = (y: number) => new Touch({ identifier: 1, target, clientX: 200, clientY: y });
      target.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [touch(150)] }));
      target.dispatchEvent(new TouchEvent('touchmove', { bubbles: true, touches: [touch(400)] }));
      target.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [] }));
    });
    await refetch;
  });

  test('the live connection comes up through the app origin', async ({ page }) => {
    const connected = page.waitForResponse((r) => r.url().includes('/socket.io/') && r.request().method() === 'POST' && r.ok());
    await signIn(page);
    await connected;
    await expect(page.getByRole('status').filter({ hasText: 'Live' })).toBeVisible();
  });

  test.describe('live updates', () => {
    test.skip(process.env.E2E_MUTATE !== '1', 'Set E2E_MUTATE=1: reassigns a seeded job to Ravi and back');

    test('a job reassigned to Ravi appears without a reload', async ({ page, request }) => {
      await signIn(page);
      await expect(page.getByRole('status').filter({ hasText: 'Live' })).toBeVisible();
      const raviStaffId = (await apiTasks(page))[0]!.staffId!;

      const token = await backendToken(request, supervisorEmail);
      const auth = { Authorization: `Bearer ${token}` };
      const all: Task[] = await (await request.get(`${apiUrl}/v1/work-orders`, { headers: auth })).json();
      const job = all.find((w) => w.reference === 'MNT-2379')!;
      expect(job.staffId).not.toBe(raviStaffId);
      const back = { staffId: job.staffId!, visitWindow: job.visitWindow ?? 'Today', ...(job.dueAt ? { dueAt: job.dueAt } : {}) };

      try {
        const res = await request.post(`${apiUrl}/v1/work-orders/${job.id}/reassign`, { headers: auth, data: { ...back, staffId: raviStaffId } });
        expect(res.ok()).toBe(true);
        // No reload: the socket event refreshes the list.
        await expect(page.locator('article[data-task="MNT-2379"]').getByText('New', { exact: true })).toBeVisible({ timeout: 10_000 });
      } finally {
        await request.post(`${apiUrl}/v1/work-orders/${job.id}/reassign`, { headers: auth, data: back });
      }
      await page.reload();
      await expect(page.locator('article[data-task="MNT-2379"]')).toHaveCount(0);
    });
  });
});
