import 'fake-indexeddb/auto';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { StaffProfile, StaffTask } from '@/lib/api/types';
import en from '@/messages/en.json';
import { clearOfflineData, markTaskSeen } from '@/offline/db';
import { MyTasksView } from './my-tasks-view';

const GET = vi.fn();
vi.mock('@/lib/api/client', () => ({ api: { GET: (...a: unknown[]) => GET(...a) } }));

const task = (id: string, t: Partial<StaffTask>) =>
  ({ id, reference: `MNT-${id}`, unitCode: 'A-0907', location: null, visitWindow: null, dueAt: null, priority: 'P3', status: 'Assigned', ...t }) as StaffTask;

function renderView(profile: StaffProfile | null = null) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <NextIntlClientProvider locale="en" messages={en} timeZone="Asia/Dubai">
        <MyTasksView userId="ravi" userName="Ravi Kumar" roleLabel="Technician" profile={profile} />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

beforeEach(async () => {
  GET.mockReset();
  await clearOfflineData();
});

describe('MyTasksView', () => {
  it('lists open tasks in the backend’s order with counts, New on unopened ones, and the next task up', async () => {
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

    expect(screen.getByRole('heading', { level: 1, name: /^Good (morning|afternoon|evening), Ravi$/ })).toBeInTheDocument();
    expect(await screen.findByText('You have 2 open tickets today')).toBeInTheDocument();
    expect(screen.getByText('Ravi Kumar')).toBeInTheDocument();
    expect(screen.getByText('Technician')).toBeInTheDocument();
    // No staff profile: no building, shift hours or shift pill.
    expect(screen.queryByText(/shift/i)).not.toBeInTheDocument();

    const list = screen.getByRole('region', { name: 'My tickets' });
    expect(within(list).getByRole('button', { name: 'Open tickets 2' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(list).getByRole('button', { name: 'Closed 1' })).toBeInTheDocument();
    const cards = within(list).getAllByRole('article');
    expect(cards.map((c) => within(c).getByRole('heading').textContent)).toEqual(['Thermostat not responding in bedroom', 'Quarterly filter check']);
    expect(await within(cards[0]!).findByText('New')).toBeInTheDocument();
    expect(within(cards[1]!).queryByText('New')).not.toBeInTheDocument();

    const upNext = screen.getByRole('region', { name: 'Up next' });
    expect(within(upNext).getByRole('link', { name: /Open ticket/ })).toHaveAttribute('href', '/tasks/2384');
  });

  it('shows the tower, shift hours and on-shift state from the staff profile', async () => {
    GET.mockResolvedValue({ data: [task('2384', { title: 'Thermostat not responding in bedroom' })], response: new Response(null, { status: 200 }) });
    renderView({ staffId: 's1', skills: ['HVAC'], building: 'Tower A', shift: '07:00–16:00', onShift: true });
    expect(await screen.findByText('You have 1 open ticket today · Shift 07:00–16:00')).toBeInTheDocument();
    expect(screen.getByText('Technician · Tower A')).toBeInTheDocument();
    expect(screen.getByText('On shift')).toBeInTheDocument();
  });

  it('says so when nothing is assigned', async () => {
    GET.mockResolvedValue({ data: [], response: new Response(null, { status: 200 }) });
    renderView();
    expect(await screen.findAllByText('No open tickets. You’re all caught up.')).not.toHaveLength(0);
    expect(screen.getByText('You’re all caught up for today.')).toBeInTheDocument();
  });

  it('shows the copy saved on the phone when offline', async () => {
    GET.mockResolvedValueOnce({ data: [task('2384', { title: 'Thermostat not responding in bedroom' })], response: new Response(null, { status: 200 }) });
    const first = renderView();
    await screen.findAllByText('Thermostat not responding in bedroom');
    first.unmount();

    GET.mockRejectedValue(new TypeError('Failed to fetch'));
    renderView();
    expect(await screen.findByText(/^Offline\. Showing tickets saved at \d\d:\d\d\.$/)).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'My tickets' })).getByText('Thermostat not responding in bedroom')).toBeInTheDocument();
  });
});
