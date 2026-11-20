import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, devices, expect, test, type Browser, type Page } from '@playwright/test';
import sharp from 'sharp';
import { apiUrl, backendToken, password, signIn } from './support';

/**
 * Hands-free voice commands on a phone (Chromium, Pixel 7): each command is ONE tap on the voice button, then the
 * spoken words come from a fake microphone (a WAV made with macOS `say`). The real MediaRecorder records until the
 * speaker pauses; the real backend runs the command; the app opens the task, reads the reply aloud, and so on.
 *
 * Transcription: with E2E_WHISPER=1 the backend's Whisper transcribes the recording. Otherwise (no Whisper running)
 * /v1/voice/transcribe is answered here, after checking that a real recording arrived.
 *
 * Needs E2E_MUTATE=1: walks Ravi's A-1204 resident job through note -> complete, reopens it as the resident, then
 * on my way -> arrived, so it ends In progress again. Needs macOS (`say`) and ffmpeg.
 */
const residentEmail = process.env.E2E_RESIDENT_EMAIL ?? 'aisha@marinacrest.test';
const realWhisper = process.env.E2E_WHISPER === '1';
const audioDir = join(process.cwd(), 'test-results', 'voice-audio');
const port = Number(process.env.PORT ?? 3004);
const baseURL = `http://localhost:${port}`;

type Task = { id: string; reference: string; status: string; caseId: string | null; unitCode: string | null };

function hasTools(): boolean {
  try {
    execFileSync('which', ['say', 'ffmpeg']);
    return true;
  } catch {
    return false;
  }
}

/** Speech with 1 s of quiet before and 4 s after (the recorder stops 1.5 s after the speaker pauses). */
function utterance(text: string): string {
  mkdirSync(audioDir, { recursive: true });
  const name = text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const wav = join(audioDir, `${name}.wav`);
  if (existsSync(wav)) return wav;
  const aiff = join(audioDir, `${name}.aiff`);
  execFileSync('say', ['-o', aiff, text]);
  execFileSync('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-f', 'lavfi', '-t', '1', '-i', 'anullsrc=r=48000:cl=mono',
    '-i', aiff,
    '-f', 'lavfi', '-t', '4', '-i', 'anullsrc=r=48000:cl=mono',
    '-filter_complex', '[1]aresample=48000,aformat=channel_layouts=mono[s];[0][s][2]concat=n=3:v=0:a=1',
    '-c:a', 'pcm_s16le', wav,
  ]);
  return wav;
}

const photo = () => sharp({ create: { width: 640, height: 480, channels: 3, background: '#7a8899' } }).jpeg().toBuffer();

test.describe('voice commands, hands-free', () => {
  test.skip(!password, 'E2E_PASSWORD not set');
  test.skip(process.env.E2E_MUTATE !== '1', 'Set E2E_MUTATE=1: completes a seeded job, then reopens it as the resident');
  test.skip(!hasTools(), 'Needs macOS say and ffmpeg');

  test('open, brief, note, complete, on my way, arrived: one tap each', async ({ browser, request }) => {
    test.setTimeout(240_000);

    // Sign in once; every command then runs in a fresh phone browser whose microphone "says" that command.
    const signInPage = await browser.newPage();
    await signIn(signInPage);
    const state = await signInPage.context().storageState();
    const tasks: Task[] = await (await signInPage.request.get('/api/v1/staff/me/work-orders')).json();
    await signInPage.close();
    const next = tasks.find((t) => !['Closed', 'Awaiting confirmation', 'Cancelled'].includes(t.status));
    test.skip(!next?.caseId, 'Ravi’s next task is not a resident-raised job (the test reopens it as the resident)');
    const job = next!;

    let url = '/';
    const phones: Browser[] = [];
    test.info().annotations.push({ type: 'transcription', description: realWhisper ? 'Whisper' : 'stubbed after checking the recording' });

    /** One tap on the voice button; the fake microphone says `words`. Returns the reply shown in the sheet. */
    async function say(words: string, reply: RegExp, options: { muted?: boolean } = {}): Promise<Page> {
      const phone = await chromium.launch({
        args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-audio-capture=${utterance(words)}`],
      });
      phones.push(phone);
      const context = await phone.newContext({ ...devices['Pixel 7'], viewport: { width: 390, height: 844 }, baseURL, storageState: state, permissions: ['microphone'] });
      const page = await context.newPage();
      // Record what the app reads aloud.
      await page.addInitScript(() => {
        const w = window as unknown as { __spoken: string[] };
        w.__spoken = [];
        const speak = window.speechSynthesis.speak.bind(window.speechSynthesis);
        window.speechSynthesis.speak = (u: SpeechSynthesisUtterance) => {
          if (u.text.trim()) w.__spoken.push(u.text);
          speak(u);
        };
      });
      const recordings: number[] = [];
      if (!realWhisper) {
        await page.route('**/api/v1/voice/transcribe', async (route) => {
          const body = route.request().postDataBuffer();
          recordings.push(body?.length ?? 0);
          expect(route.request().headers()['content-type']).toContain('multipart/form-data');
          await route.fulfill({ json: { text: words, language: 'en', durationSeconds: 2 } });
        });
      }
      await page.goto(url);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

      await page.getByRole('button', { name: 'Open voice assistant' }).tap();
      const sheet = page.getByRole('dialog', { name: 'Voice assistant' });
      await expect(sheet.getByText('Listening… pause when you’re done')).toBeVisible();
      // No more taps: the recorder stops when the speaker pauses.
      await expect(sheet.getByText(reply)).toBeVisible({ timeout: 30_000 });
      if (!realWhisper) expect(recordings[0], 'a real recording was uploaded').toBeGreaterThan(2_000);
      const spoken = await page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken);
      if (options.muted) expect(spoken).toEqual([]);
      else expect(spoken.at(-1)).toMatch(reply);
      return page;
    }

    try {
      // “Open my next task”: from My tasks, opens the most urgent job.
      let page = await say('Open my next task', new RegExp(`^Opened ${job.reference}`));
      await expect(page).toHaveURL(new RegExp(`/tasks/${job.id}$`));
      url = `/tasks/${job.id}`;

      // “Read the briefing”: the full briefing, read aloud.
      page = await say('Read the briefing', /^AC not cooling, at A-1204/);

      // The job is In progress: photos are taken on screen (a photo can't be taken by voice).
      for (const taken of ['Before photo', 'After photo']) {
        await page.getByLabel(new RegExp(`^(Add ${taken.toLowerCase()}|✓ ${taken})`)).setInputFiles({ name: 'IMG_0001.jpg', mimeType: 'image/jpeg', buffer: await photo() });
        await expect(page.getByText(`✓ ${taken}`)).toBeVisible();
      }
      await expect(page.getByText('Saved offline', { exact: true })).toHaveCount(0, { timeout: 15_000 });

      // “Note: …”: saved at the backend and shown in the notes field.
      page = await say('Note: cleared the drain and topped up refrigerant', /^Note added: “Cleared the drain and topped up refrigerant”/);
      await page.getByRole('button', { name: 'Close' }).tap();
      await expect(page.getByLabel('What did you do?')).toHaveValue('Cleared the drain and topped up refrigerant');

      // “Mark complete”: the Work Order agent checks the evidence, then back to My tasks.
      page = await say('Mark complete', new RegExp(`^Job ${job.reference} complete`));
      await expect(page).toHaveURL(/\/$/);
      const done: Task[] = await (await page.request.get('/api/v1/staff/me/work-orders')).json();
      expect(done.find((t) => t.id === job.id)?.status ?? 'Awaiting confirmation').toBe('Awaiting confirmation');

      // Reset: the resident says it's still broken, which reopens it for Ravi.
      const token = await backendToken(request, residentEmail);
      const res = await request.post(`${apiUrl}/v1/work-orders/${job.id}/verify`, { headers: { Authorization: `Bearer ${token}` }, data: { answer: 'no' } });
      expect(res.ok()).toBe(true);

      // “I’m on my way” then “I’ve arrived”, on the reopened job; the timeline shows both.
      url = `/tasks/${job.id}`;
      page = await say('I’m on my way', /^Marked on your way to A-1204/);
      await page.getByRole('button', { name: 'Close' }).tap();
      await expect(page.getByText('En route (Ravi Kumar)')).toBeVisible();
      page = await say('I’ve arrived', new RegExp(`^Work started on ${job.reference}`));
      await page.getByRole('button', { name: 'Close' }).tap();
      await expect(page.getByRole('heading', { name: 'Complete the job' })).toBeVisible();

      // Muted: the reply is shown, not read; the play button still reads it.
      page = await say('Read the briefing', /^AC not cooling/, {});
      const sheet = page.getByRole('dialog', { name: 'Voice assistant' });
      await sheet.getByRole('button', { name: 'Mute voice replies' }).tap();
      await expect(sheet.getByText('Voice replies are muted')).toBeVisible();
      try {
        const muted = await say('Read the briefing', /^AC not cooling/, { muted: true });
        const before = await muted.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken.length);
        await muted.getByRole('dialog', { name: 'Voice assistant' }).getByRole('button', { name: 'Read this aloud' }).tap();
        expect(await muted.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken.length)).toBe(before + 1);
      } finally {
        // The preference is per user, in every app: put it back.
        const auth = state.cookies.map((c) => `${c.name}=${c.value}`).join('; ');
        await request.patch(`${baseURL}/api/v1/me/preferences`, { headers: { cookie: auth }, data: { muted: false } });
      }
    } finally {
      await Promise.all(phones.map((p) => p.close()));
    }
  });
});
