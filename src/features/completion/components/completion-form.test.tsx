import 'fake-indexeddb/auto';
import { act, screen, waitFor } from '@testing-library/react';
import { requestVoiceFocus, resetVoiceFocus } from '@/hooks/use-voice-focus';
import { clearOfflineData, offlineDb } from '@/offline/db';
import { ok, renderWithProviders } from '@/test-utils';
import { CompletionForm } from './completion-form';

vi.mock('@/lib/api/client', () => ({
  refreshSession: vi.fn(async () => true),
  api: { GET: vi.fn(async () => ok({ workOrderId: 'w1', beforePhotoFileId: null, afterPhotoFileId: null, notes: 'Cleared the drain line', missing: [] })) },
}));

beforeEach(async () => {
  await clearOfflineData(offlineDb());
  resetVoiceFocus();
});

describe('CompletionForm voice focus', () => {
  it('opens the camera for the photo a voice command asked for', async () => {
    const click = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => undefined);
    renderWithProviders(<CompletionForm taskId="w1" />);
    act(() => requestVoiceFocus({ taskId: 'w1', target: 'after_photo' }));
    expect(click).toHaveBeenCalledTimes(1);
    const input = click.mock.contexts[0] as HTMLInputElement;
    expect(input.closest('label')).toHaveTextContent('Add after photo');
    expect(input.closest('label')?.className).toContain('ring-primary');
    click.mockRestore();
  });

  it('shows the note the backend saved from “Note: …”', async () => {
    renderWithProviders(<CompletionForm taskId="w1" />);
    act(() => requestVoiceFocus({ taskId: 'w1', target: 'notes' }));
    await waitFor(() => expect(screen.getByRole('textbox', { name: /What did you do/i })).toHaveValue('Cleared the drain line'));
    await waitFor(async () => expect((await offlineDb().drafts.get('w1'))?.notes).toBe('Cleared the drain line'));
  });
});
