import { defineConfig, devices } from '@playwright/test';

/**
 * E2E against a running resident-backend (API_URL in .env.local) with the seed data loaded.
 * Credentials come from the environment, never from the repo:
 *   E2E_PASSWORD (the backend's SEED_PASSWORD), optional E2E_STAFF_EMAIL (default ravi@marinacrest.test).
 * PWA and offline checks need the production build (the service worker is off in dev): E2E_PROD=1 pnpm test:e2e.
 * The live-update check reassigns a seeded job to Ravi and back (writes audit entries): E2E_MUTATE=1.
 */
const port = Number(process.env.PORT ?? 3004);
const prod = process.env.E2E_PROD === '1';

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  // One worker: every test logs in, and the backend rate-limits per IP.
  workers: 1,
  reporter: [['list']],
  use: { baseURL: `http://localhost:${port}`, trace: 'retain-on-failure' },
  projects: [
    // Chromium with a phone viewport, touch and a mobile user agent (390 px wide, as designed).
    // Staff use phones only.
    { name: 'phone', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } },
  ],
  webServer: {
    command: prod ? 'pnpm build && pnpm start' : 'pnpm dev',
    port,
    reuseExistingServer: true,
    timeout: 240_000,
    env: { SHOW_DEMO: '1' },
  },
});
