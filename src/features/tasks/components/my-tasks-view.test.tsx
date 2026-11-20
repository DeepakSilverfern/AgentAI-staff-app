import 'fake-indexeddb/auto';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { StaffTask } from '@/lib/api/types';
import en from '@/messages/en.json';
import { clearOfflineData, markTaskSeen } from '@/offline/db';
import { MyTasksView } from './my-tasks-view';

const GET = vi.fn();
vi.mock('@/lib/api/client', () => ({ api: { GET: (...a: unknown[]) => GET(...a) } }));

const task = (id: string, t: Partial<StaffTask>) =>
  ({ id, reference: `MNT-${id}`, unitCode: 'A-0907', location: null, visitWindow: null, dueAt: null, priority: 'P3', status: 'Assigned', ...t }) as StaffTask;

function renderView() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <NextIntlClientProvider locale="en" messages={en} timeZone="Asia/Dubai">
        <MyTasksView userId="ravi" subtitle="Ravi Kumar, Technician" />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

beforeEach(async () => {
  GET.mockReset();
  await clearOfflineData();
});

describe('MyTasksView', () => {
  it('lists tasks in the backend’s order with the open count and New on unopened ones', async () => {
    GET.mockResolvedValue({
      data: [
        task('2384', { title: 'Thermostat not responding in bedroom', priority: 'P3' }),
        task('2386', { title: 'Quarterly filter check', priority: 'P4' }),
        task('2300', { title: 'Old job', status: 'Closed' }),
      ],
      response: new Response(null, { status: 200 }),
    });
    await markTaskSeen('2386');
    renderView();

    expect(screen.getByRole('heading', { level: 1, name: 'My tasks' })).toBeInTheDocument();
    expect(screen.getByText('Ravi Kumar, Technician')).toBeInTheDocument();
    expect(await screen.findByText('2 open')).toBeInTheDocument();

    const cards = screen.getAllByRole('article');
    expect(cards.map((c) => within(c).getByRole('heading').textContent)).toEqual(['Thermostat not responding in bedroom', 'Quarterly filter check', 'Old job']);
    expect(await within(cards[0]!).findByText('New')).toBeInTheDocument();
    expect(within(cards[1]!).queryByText('New')).not.toBeInTheDocument();
    expect(within(cards[2]!).queryByText('New')).not.toBeInTheDocument();
  });

  it('says so when nothing is assigned', async () => {
    GET.mockResolvedValue({ data: [], response: new Response(null, { status: 200 }) });
    renderView();
    expect(await screen.findByText('No tasks assigned to you right now.')).toBeInTheDocument();
    expect(screen.getByText('0 open')).toBeInTheDocument();
  });

  it('shows the copy saved on the phone when offline', async () => {
    GET.mockResolvedValueOnce({ data: [task('2384', { title: 'Thermostat not responding in bedroom' })], response: new Response(null, { status: 200 }) });
    const first = renderView();
    await screen.findByText('Thermostat not responding in bedroom');
    first.unmount();

    GET.mockRejectedValue(new TypeError('Failed to fetch'));
    renderView();
    expect(await screen.findByText(/^Offline\. Showing tasks saved at \d\d:\d\d\.$/)).toBeInTheDocument();
    expect(screen.getByText('Thermostat not responding in bedroom')).toBeInTheDocument();
  });
});
