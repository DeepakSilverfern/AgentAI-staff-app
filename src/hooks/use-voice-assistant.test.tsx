import 'fake-indexeddb/auto';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { clearOfflineData, offlineDb } from '@/offline/db';
import { queryKeys } from '@/lib/query-client';
import { fail, ok } from '@/test-utils';
import { resetVoiceFocus, useVoiceFocus } from './use-voice-focus';
import { useVoiceAssistant, type VoiceMessages } from './use-voice-assistant';

const W1 = '3f2b9c1e-7a6d-4c1b-9e2f-0a1b2c3d4e5f';
const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

const record = vi.fn<() => Promise<Blob | null>>();
vi.mock('./use-voice-recorder', async (orig) => ({
  ...(await orig<typeof import('./use-voice-recorder')>()),
  useVoiceRecorder: () => ({ record, stop: vi.fn(), recording: false, supported: true }),
}));

let status = 'Assigned';
const commands: { text: string; screenContext: unknown }[] = [];
/** The backend's answer to the next POST /v1/voice/command. */
let answer: Record<string, unknown>;
const briefing = {
  workOrderId: W1, reference: 'MNT-2442', title: 'Split AC not cooling', priority: 'P2', status: 'Assigned', where: 'A-1204', when: null, dueAt: null,
  slaText: 'Due in 3 h', access: '', residentName: null, residentNotes: null, history: [], isRepeat: false, summary: 'Template.', generatedBy: 'template',
};

vi.mock('@/lib/api/client', () => ({
  refreshSession: vi.fn(async () => true),
  api: {
    GET: vi.fn(async (path: string) => {
      if (path === '/v1/staff/me/work-orders') return ok([{ id: W1, reference: 'MNT-2442', title: 'Split AC not cooling', status, priority: 'P2' }]);
      if (path.endsWith('/briefing')) return ok(briefing);
      return ok({ workOrderId: W1, beforePhotoFileId: null, afterPhotoFileId: null, notes: 'Cleared the drain', missing: [] });
    }),
    POST: vi.fn(async (path: string, init: { body: { text: string; screenContext: unknown } }) => {
      if (path === '/v1/voice/transcribe') return ok({ text: 'Open my next task', language: 'en', durationSeconds: 2 });
      commands.push({ text: init.body.text, screenContext: init.body.screenContext });
      if (answer.http) return fail(answer.http as number);
      if (answer.becomes) status = answer.becomes as string;
      return ok({ status: 'done', command: null, matchedBy: 'rule', actions: [], confirmation: null, sources: [], error: null, ...answer });
    }),
  },
}));

const messages: VoiceMessages = {
  nothingHeard: 'I didn’t hear anything.',
  failed: 'Something went wrong running that command.',
  recorder: { unsupported: 'u', not_granted: 'Microphone access is off', no_device: 'n', failed: 'f' },
  http: { forbidden: 'Not for your role', tooLong: 't', unreadable: 'r', rateLimited: 'Too many', unavailable: 'Voice isn’t available' },
};

const spoken: string[] = [];
function setup(muted = false) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return { client, ...renderHook(() => useVoiceAssistant({ userId: 'u1', muted, actorName: 'Ravi Kumar', messages }), { wrapper }) };
}

beforeEach(async () => {
  await clearOfflineData(offlineDb());
  status = 'Assigned';
  commands.length = 0;
  spoken.length = 0;
  push.mockClear();
  resetVoiceFocus();
  window.history.replaceState(null, '', '/');
  class Utterance {
    lang = '';
    rate = 1;
    volume = 1;
    onend: (() => void) | null = null;
    onerror: (() => void) | null = null;
    constructor(readonly text: string) {}
  }
  vi.stubGlobal('SpeechSynthesisUtterance', Utterance);
  Object.defineProperty(window, 'speechSynthesis', {
    configurable: true,
    value: { speak: (u: Utterance) => u.text.trim() && spoken.push(u.text), cancel: vi.fn() },
  });
});

describe('useVoiceAssistant', () => {
  it('“Open my next task”: one tap records, transcribes, opens the task and reads the reply', async () => {
    answer = { command: 'open_task', reply: 'Opened MNT-2442: Split AC not cooling at A-1204.', actions: [{ type: 'open_task', workOrderId: W1, reference: 'MNT-2442' }] };
    record.mockResolvedValueOnce(new Blob(['x'], { type: 'audio/webm' }));
    const { result } = setup();
    await act(async () => result.current.onFab());
    await waitFor(() => expect(result.current.reply).toBe(answer.reply));
    expect(result.current.heard).toBe('Open my next task');
    expect(commands[0]).toEqual({ text: 'Open my next task', screenContext: { screen: 'tasks' } });
    expect(push).toHaveBeenCalledWith(`/tasks/${W1}`);
    expect(spoken).toEqual([answer.reply]);
    // No agent or trace in the result: no name row, no steps pill.
    expect(result.current.messages.at(-1)).toMatchObject({ from: 'ai', agent: null, steps: [] });
  });

  it('“Read the briefing”: reads the full briefing for the open task', async () => {
    window.history.replaceState(null, '', `/tasks/${W1}`);
    answer = { command: 'read_briefing', reply: 'Template.', actions: [{ type: 'open_task', workOrderId: W1, reference: 'MNT-2442' }] };
    const { result } = setup();
    await act(async () => result.current.run('Read the briefing'));
    await waitFor(() => expect(result.current.reply).toBe('Split AC not cooling, at A-1204. Priority P2, due in 3 h.'));
    expect(commands[0]!.screenContext).toEqual({ screen: 'task', taskId: W1 });
    expect(push).not.toHaveBeenCalled();
    expect(spoken).toEqual(['Split AC not cooling, at A-1204. Priority P2, due in 3 h.']);
  });

  it('“I’m on my way”: refreshes My tasks and adds the timeline entry', async () => {
    window.history.replaceState(null, '', `/tasks/${W1}`);
    answer = { command: 'update_task_status', reply: 'Marked on your way to A-1204.', becomes: 'En route', actions: [{ type: 'open_task', workOrderId: W1, reference: 'MNT-2442' }] };
    const { result, client } = setup();
    client.setQueryData(queryKeys.tasks, { tasks: [{ id: W1, status: 'Assigned' }], source: 'network', fetchedAt: 0 });
    await act(async () => result.current.run('I’m on my way'));
    await waitFor(async () => expect((await offlineDb().activity.toArray()).map((a) => a.text)).toEqual(['En route (Ravi Kumar)']));
  });

  it('“Note: …”: brings the notes field forward on the task screen', async () => {
    window.history.replaceState(null, '', `/tasks/${W1}`);
    answer = { command: 'add_work_note', reply: 'Note added: “Cleared the drain”.', actions: [{ type: 'focus', target: 'work_notes', id: W1 }] };
    const handler = vi.fn(() => true);
    renderHook(() => useVoiceFocus(W1, handler));
    const { result } = setup();
    await act(async () => result.current.run('Note: cleared the drain'));
    expect(handler).toHaveBeenCalledWith('notes');
    expect(commands[0]!.text).toBe('Note: cleared the drain');
  });

  it('“Add before photo”: asks the task screen for the camera and moves the sheet out of the way', async () => {
    window.history.replaceState(null, '', `/tasks/${W1}`);
    answer = { command: 'add_photo', reply: 'Take the before photo on screen.', actions: [{ type: 'open_task', workOrderId: W1, reference: 'MNT-2442' }, { type: 'focus', target: 'evidence_before', id: W1 }] };
    const handler = vi.fn(() => true);
    renderHook(() => useVoiceFocus(W1, handler));
    const { result } = setup();
    await act(async () => result.current.run('Add before photo'));
    expect(handler).toHaveBeenCalledWith('before_photo');
    expect(result.current.open).toBe(false);
  });

  it('“Mark complete”: goes back to My tasks and records the completion', async () => {
    window.history.replaceState(null, '', `/tasks/${W1}`);
    status = 'In progress';
    answer = { command: 'complete_task', reply: 'Job MNT-2442 complete.', becomes: 'Awaiting confirmation', actions: [{ type: 'navigate', screen: 'tasks' }] };
    const { result, client } = setup();
    client.setQueryData(queryKeys.tasks, { tasks: [{ id: W1, status: 'In progress' }], source: 'network', fetchedAt: 0 });
    await act(async () => result.current.run('Mark complete'));
    expect(push).toHaveBeenCalledWith('/');
    await waitFor(async () => expect((await offlineDb().drafts.get(W1))?.completedAt).toBeGreaterThan(0));
  });

  it('keeps a log: my words, then the reply with the agent and steps when the backend sends them', async () => {
    answer = {
      command: 'open_task',
      reply: 'Opened MNT-2442.',
      agent: { id: 'work_order', name: 'Work Order agent', short: 'Work order' },
      trace: [
        { stage: 'lookup', tool: 'get_my_tasks', status: 'ok', source: 'Work order MNT-2442' },
        { stage: 'act', tool: 'open_task', status: 'ok' },
      ],
      sources: ['Work order MNT-2442'],
      actions: [{ type: 'open_task', workOrderId: W1, reference: 'MNT-2442' }],
    };
    const { result } = setup();
    await act(async () => result.current.run('Open my next task'));
    expect(result.current.messages).toMatchObject([
      { from: 'me', text: 'Open my next task', voice: false },
      {
        from: 'ai',
        text: 'Opened MNT-2442.',
        agent: 'Work order agent',
        steps: [
          { stage: 'check', text: 'Get my tasks', error: false, source: 'Work order MNT-2442' },
          { stage: 'execute', text: 'Open task', error: false, source: null },
        ],
        source: null,
        confirm: null,
      },
    ]);

    answer = { command: null, reply: 'Approve it?', status: 'needs_confirmation', confirmation: { kind: 'approval' }, actions: [], agent: null, trace: [] };
    await act(async () => result.current.run('Approve it'));
    expect(result.current.messages.at(-1)).toMatchObject({ from: 'ai', text: 'Approve it?', agent: null, steps: [], confirm: 'approval' });
  });

  it('stays quiet when muted, but the play button still reads the reply', async () => {
    answer = { command: 'my_tasks', reply: 'You have 1 open task.', actions: [] };
    const { result } = setup(true);
    await act(async () => result.current.run('My tasks'));
    expect(result.current.reply).toBe('You have 1 open task.');
    expect(spoken).toEqual([]);
    act(() => void result.current.toggleReply());
    expect(spoken).toEqual(['You have 1 open task.']);
  });

  it('explains a refused command and a refused microphone', async () => {
    answer = { http: 403 };
    const { result } = setup();
    await act(async () => result.current.run('Open my next task'));
    expect(result.current.error).toBe('Not for your role');

    const { RecorderError } = await import('./use-voice-recorder');
    record.mockRejectedValueOnce(new RecorderError('not_granted'));
    await act(async () => result.current.onMic());
    expect(result.current.error).toBe('Microphone access is off');
    expect(result.current.state).toBe('idle');
  });
});
