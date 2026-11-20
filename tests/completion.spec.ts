import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';
import { apiUrl, backendToken, password, signIn } from './support';

/**
 * Briefing -> on my way -> arrived -> evidence -> complete, against the running backend, with the
 * resident portal open next to it. Needs E2E_MUTATE=1: it completes a resident-raised job assigned to
 * Ravi, then answers "Still not working" as the resident, which reopens it for Ravi (so it can run again).
 */
const residentUrl = (process.env.RESIDENT_URL ?? 'http://localhost:3002').replace(/\/+$/, '');
const residentEmail = process.env.E2E_RESIDENT_EMAIL ?? 'aisha@marinacrest.test';
const ACTIVE = ['Assigned', 'Reopened', 'Missed', 'En route', 'In progress'];

type Task = { id: string; reference: string; status: string; caseId: string | null; unitCode: string | null };

const photo = () => sharp({ create: { width: 640, height: 480, channels: 3, background: '#7a8899' } }).jpeg().toBuffer();

/** Takes (or retakes) a photo on the tile, whether it reads "Add before photo" or "✓ Before photo". */
async function addPhoto(page: Page, taken: string) {
  await page.getByLabel(new RegExp(`^(Add ${taken.toLowerCase()}|✓ ${taken})`)).setInputFiles({ name: 'IMG_0001.jpg', mimeType: 'image/jpeg', buffer: await photo() });
  await expect(page.getByText(`✓ ${taken}`)).toBeVisible();
  // Uploaded and attached: nothing left in the offline queue.
  await expect(page.getByText('Saved offline', { exact: true })).toHaveCount(0, { timeout: 15_000 });
}

test.describe('task completion', () => {
  test.skip(!password, 'E2E_PASSWORD not set');
  test.skip(process.env.E2E_MUTATE !== '1', 'Set E2E_MUTATE=1: completes a seeded job, then reopens it as the resident');

  test('missing after photo blocks completion; a complete job reaches the resident portal in under 2 s', async ({ page, browser, request }) => {
    test.setTimeout(120_000);
    await signIn(page);
    const tasks: Task[] = await (await page.request.get('/api/v1/staff/me/work-orders')).json();
    const job = tasks.find((t) => t.caseId && t.unitCode === 'A-1204' && ACTIVE.includes(t.status));
    test.skip(!job, 'No open resident-raised job for A-1204 assigned to Ravi');

    // Resident portal, signed in as Aisha, on the chat where the Work Order agent writes to her.
    const resident = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    await resident.goto(`${residentUrl}/login`);
    await resident.getByLabel('Email').fill(residentEmail);
    await resident.getByLabel('Password').fill(password!);
    await resident.getByRole('button', { name: 'Sign in' }).click();
    await expect(resident.getByRole('heading', { level: 1, name: /^Good (morning|afternoon|evening), / })).toBeVisible();
    await resident.goto(`${residentUrl}/chat`);
    const finished = resident.getByText(/has finished your repair/);
    await resident.waitForLoadState('networkidle');
    const before = await finished.count();

    // Briefing.
    await page.goto(`/tasks/${job!.id}`);
    await expect(page.getByRole('heading', { level: 1, name: job!.reference })).toBeVisible();
    const briefing = page.getByRole('region', { name: 'Briefing from Work Order agent' });
    await expect(briefing.getByText('Access', { exact: true })).toBeVisible({ timeout: 30_000 });
    await expect(briefing.getByText('Aisha Rahman', { exact: true })).toBeVisible();
    await expect(briefing.getByText(/^History:/)).toBeVisible();

    // I'm on my way -> I've arrived, start work.
    if (!['En route', 'In progress'].includes(job!.status)) await page.getByRole('button', { name: 'I’m on my way' }).click();
    if (job!.status !== 'In progress') await page.getByRole('button', { name: 'I’ve arrived, start work' }).click();
    await expect(page.getByRole('heading', { name: 'Complete the job' })).toBeVisible();
    // The timeline lists what was done on this device (the contract has no staff timeline yet).
    if (job!.status !== 'In progress') await expect(page.getByText('In progress (Ravi Kumar)')).toBeVisible();

    // Before photo and notes, but no after photo: the backend refuses and lists exactly what's missing.
    await addPhoto(page, 'Before photo');
    await page.getByLabel('What did you do?').fill('Cleared blocked condensate drain, topped up refrigerant, tested at 18°C');
    await page.getByLabel('Parts used').fill('R32 refrigerant 0.5 kg');
    await page.getByRole('button', { name: 'Mark complete' }).click();
    const missing = page.getByRole('alert').filter({ hasText: 'Work Order agent: missing before you can finish' });
    await expect(missing).toBeVisible();
    await expect(missing.getByRole('listitem')).toHaveText(['After photo']);
    const still: Task[] = await (await page.request.get('/api/v1/staff/me/work-orders')).json();
    expect(still.find((t) => t.id === job!.id)!.status).toBe('In progress');

    // After photo, then complete: time from the tap to the message on the resident's screen.
    await addPhoto(page, 'After photo');
    const tapped = Date.now();
    await page.getByRole('button', { name: 'Mark complete' }).click();
    await expect(finished).toHaveCount(before + 1, { timeout: 2_000 });
    const elapsed = Date.now() - tapped;
    test.info().annotations.push({ type: 'resident-latency-ms', description: String(elapsed) });
    console.log(`Completion reached the resident portal in ${elapsed} ms`);
    expect(elapsed).toBeLessThan(2_000);
    await expect(resident.getByText(/Parts used: R32 refrigerant 0\.5 kg/).last()).toBeVisible();
    await expect(page.getByText('Waiting for the resident to confirm')).toBeVisible();

    // Reset: the resident says it's still broken, which reopens it for Ravi.
    const token = await backendToken(request, residentEmail);
    const res = await request.post(`${apiUrl}/v1/work-orders/${job!.id}/verify`, { headers: { Authorization: `Bearer ${token}` }, data: { answer: 'no' } });
    expect(res.ok()).toBe(true);
  });
});
