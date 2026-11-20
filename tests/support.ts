import { expect, type APIRequestContext, type Page } from '@playwright/test';

export const staffEmail = process.env.E2E_STAFF_EMAIL ?? 'ravi@marinacrest.test';
export const supervisorEmail = process.env.E2E_SUPERVISOR_EMAIL ?? 'karan@marinacrest.test';
export const password = process.env.E2E_PASSWORD;
export const apiUrl = (process.env.API_URL ?? 'http://localhost:3000').replace(/\/+$/, '');

export async function signIn(page: Page, email = staffEmail) {
  if (!password) throw new Error('Set E2E_PASSWORD to the backend SEED_PASSWORD');
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'My tasks' })).toBeVisible();
}

/** Backend token for another account (e.g. the supervisor), straight from the resident-backend. */
export async function backendToken(request: APIRequestContext, email: string): Promise<string> {
  const res = await request.post(`${apiUrl}/v1/auth/login`, { data: { email, password } });
  expect(res.ok()).toBe(true);
  return ((await res.json()) as { accessToken: string }).accessToken;
}

/** Task cards on My tasks, as their work order references, top to bottom. */
export async function cardReferences(page: Page): Promise<string[]> {
  return page.locator('article[data-task]').evaluateAll((els) => els.map((e) => e.getAttribute('data-task') ?? ''));
}
