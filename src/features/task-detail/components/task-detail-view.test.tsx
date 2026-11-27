import 'fake-indexeddb/auto';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { StaffTask } from '@/lib/api/types';
import { clearOfflineData, offlineDb } from '@/offline/db';
import { renderWithProviders } from '@/test-utils';
import { useWorkOrderSync } from '../hooks/use-work-order-sync';
import { TaskDetailView } from './task-detail-view';

const task = (status: string) =>
  ({
    id: 'w1', reference: 'MNT-2442', title: 'Split AC not cooling', priority: 'P2', status, unitCode: 'A-1204', location: null,
    visitWindow: 'tomorrow, 9 AM–12 PM', dueAt: '2026-11-20T05:00:00Z', isRepeat: false, notes: 'Water dripping', createdAt: '2026-11-19T02:00:00Z',
  }) as StaffTask;

let current = task('Assigned');
const briefing = {
  workOrderId: 'w1', reference: 'MNT-2442', title: 'Split AC not cooling', priority: 'P2', status: 'Assigned', where: 'A-1204', when: 'tomorrow, 9 AM–12 PM',
  dueAt: '2026-11-20T05:00:00Z', slaText: 'Due in 24 h', access: 'Resident home tomorrow. A golden retriever lives in the apartment.', residentName: 'Aisha Rahman',
  residentNotes: 'Water dripping', history: [], isRepeat: false, summary: 'Check the drain line.', generatedBy: 'agent',
};
const evidence = { workOrderId: 'w1', beforePhotoFileId: 'f0', afterPhotoFileId: null, notes: null, missing: ['After photo'] };

vi.mock('@/lib/api/client', () => ({
  refreshSession: vi.fn(async () => true),
  api: {
    GET: vi.fn(async (path: string) => {
      const data = path === '/v1/staff/me/work-orders' ? [current] : path.endsWith('/briefing') ? briefing : evidence;
      return { data, error: undefined, response: new Response(null, { status: 200 }) };
    }),
  },
}));

/** What the backend answers to POST .../complete in each test. */
let completeAnswer: unknown;
const sent: { method: string; url: string; body: unknown }[] = [];
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

beforeEach(async () => {
  await clearOfflineData(offlineDb());
  sent.length = 0;
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
    sent.push({ method: init.method!, url, body: init.body ? JSON.parse(String(init.body)) : undefined });
    if (url.endsWith('/status')) return json(200, (current = task((sent.at(-1)!.body as { status: string }).status)));
    if (url.endsWith('/complete')) return json(200, completeAnswer);
    return json(404, {});
  }));
});

function Screen() {
  useWorkOrderSync('Ravi Kumar');
  return <TaskDetailView userId="u1" taskId="w1" userName="Ravi Kumar" roleLabel="Technician" />;
}

describe('TaskDetailView', () => {
  it('shows the briefing, then walks through on my way and arrived', async () => {
    current = task('Assigned');
    renderWithProviders(<Screen />);
    expect(await screen.findByText(/golden retriever lives in the apartment/)).toBeInTheDocument();
    expect(screen.getByText('Aisha Rahman')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'I’m on my way' }));
    await waitFor(() => expect(sent).toContainEqual({ method: 'PATCH', url: '/api/v1/work-orders/w1/status', body: { status: 'En route' } }));
    // Let the first change settle (synced, timeline written) before the next tap, as a technician would.
    await screen.findByText('En route (Ravi Kumar)');
    await waitFor(() => expect(screen.queryByText('Saved offline. It will be sent when you’re back online.')).not.toBeInTheDocument());
    await userEvent.click(await screen.findByRole('button', { name: 'I’ve arrived, start work' }));
    await waitFor(() => expect(sent.at(-1)!.body).toEqual({ status: 'In progress' }));
    expect(await screen.findByRole('heading', { name: 'Complete the job' })).toBeInTheDocument();
    expect(await screen.findByText('In progress (Ravi Kumar)')).toBeInTheDocument();
    expect(screen.getByText('En route (Ravi Kumar)')).toBeInTheDocument();
  });

  it('blocks completion without an after photo and shows exactly what the backend listed', async () => {
    current = task('In progress');
    completeAnswer = { outcome: 'missing', missing: ['After photo'] };
    renderWithProviders(<Screen />);
    await userEvent.type(await screen.findByLabelText('What did you do?'), 'Cleared blocked condensate drain');
    await userEvent.type(screen.getByLabelText('Parts used'), 'Drain pump');
    await userEvent.click(screen.getByRole('button', { name: 'Mark complete' }));

    await waitFor(() =>
      expect(sent).toContainEqual({ method: 'POST', url: '/api/v1/work-orders/w1/complete', body: { notes: 'Cleared blocked condensate drain\nParts used: Drain pump' } }),
    );
    const box = await screen.findByRole('alert');
    expect(box).toHaveTextContent('Work Order agent: missing before you can finish');
    expect(screen.getAllByRole('listitem').filter((li) => box.contains(li)).map((li) => li.textContent)).toEqual(['After photo']);
    // Still in progress: the form stays, nothing was closed.
    expect(screen.getByRole('button', { name: 'Mark complete' })).toBeEnabled();
    expect(screen.queryByText('Waiting for the resident to confirm')).not.toBeInTheDocument();
  });

  it('hands the job to the resident once the backend accepts the evidence', async () => {
    current = task('In progress');
    completeAnswer = { outcome: 'awaiting_confirmation', workOrder: task('Awaiting confirmation'), messageId: 'm1' };
    renderWithProviders(<Screen />);
    await userEvent.type(await screen.findByLabelText('What did you do?'), 'Cleared blocked condensate drain');
    current = task('Awaiting confirmation');
    await userEvent.click(screen.getByRole('button', { name: 'Mark complete' }));
    expect(await screen.findByText('Waiting for the resident to confirm')).toBeInTheDocument();
    expect(await screen.findByText('Completion submitted')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Complete the job' })).not.toBeInTheDocument();
  });
});
