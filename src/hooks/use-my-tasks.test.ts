import 'fake-indexeddb/auto';
import type { StaffTask } from '@/lib/api/types';
import { clearOfflineData, loadTasks, saveTasks } from '@/offline/db';
import { fetchMyTasks } from './use-my-tasks';

const GET = vi.fn();
vi.mock('@/lib/api/client', () => ({ api: { GET: (...a: unknown[]) => GET(...a) } }));

const task = (id: string) => ({ id, reference: `MNT-${id}`, title: id, status: 'Assigned', priority: 'P3' }) as StaffTask;
const ok = (data: unknown) => ({ data, error: undefined, response: new Response(null, { status: 200 }) });
const fail = (status: number) => ({ data: undefined, error: { error: { message: 'Nope' } }, response: new Response(null, { status }) });

beforeEach(async () => {
  GET.mockReset();
  await clearOfflineData();
});

describe('fetchMyTasks', () => {
  it('loads the technician’s tasks and saves a copy on the device', async () => {
    GET.mockResolvedValue(ok([task('a'), task('b')]));
    const result = await fetchMyTasks('ravi');
    expect(GET).toHaveBeenCalledWith('/v1/staff/me/work-orders');
    expect(result.source).toBe('network');
    expect(result.tasks.map((t) => t.id)).toEqual(['a', 'b']);
    expect((await loadTasks()).tasks.map((t) => t.id)).toEqual(['a', 'b']);
  });

  it('shows the saved copy without a network', async () => {
    await saveTasks([task('a')]);
    GET.mockRejectedValue(new TypeError('Failed to fetch'));
    const result = await fetchMyTasks('ravi');
    expect(result.source).toBe('device');
    expect(result.tasks.map((t) => t.id)).toEqual(['a']);
  });

  it('shows the saved copy when the server is down, but not when access is refused', async () => {
    GET.mockResolvedValueOnce(ok([task('a')]));
    await fetchMyTasks('ravi');
    GET.mockResolvedValueOnce(fail(502));
    expect((await fetchMyTasks('ravi')).source).toBe('device');
    GET.mockResolvedValueOnce(fail(403));
    await expect(fetchMyTasks('ravi')).rejects.toMatchObject({ status: 403 });
  });

  it('never shows another user’s saved tasks', async () => {
    GET.mockResolvedValueOnce(ok([task('a')]));
    await fetchMyTasks('ravi');
    GET.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(fetchMyTasks('hassan')).rejects.toThrow(/offline/);
  });
});
