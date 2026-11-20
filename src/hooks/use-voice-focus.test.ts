import { renderHook } from '@testing-library/react';
import { requestVoiceFocus, resetVoiceFocus, useVoiceFocus } from './use-voice-focus';

afterEach(() => resetVoiceFocus());

describe('useVoiceFocus', () => {
  it('delivers to the mounted screen for that task only', () => {
    const w1 = vi.fn(() => true);
    const w2 = vi.fn(() => true);
    renderHook(() => useVoiceFocus('w1', w1));
    renderHook(() => useVoiceFocus('w2', w2));
    requestVoiceFocus({ taskId: 'w1', target: 'notes' });
    expect(w1).toHaveBeenCalledWith('notes');
    expect(w2).not.toHaveBeenCalled();
  });

  it('waits for the screen the command is navigating to', () => {
    requestVoiceFocus({ taskId: 'w1', target: 'before_photo' });
    const handler = vi.fn(() => true);
    renderHook(() => useVoiceFocus('w1', handler));
    expect(handler).toHaveBeenCalledWith('before_photo');
    // Handled once: a later visit doesn't reopen the camera.
    const again = vi.fn(() => true);
    renderHook(() => useVoiceFocus('w1', again));
    expect(again).not.toHaveBeenCalled();
  });

  it('drops a request that waited too long', () => {
    vi.useFakeTimers();
    try {
      requestVoiceFocus({ taskId: 'w1', target: 'after_photo' });
      vi.advanceTimersByTime(11_000);
      const handler = vi.fn(() => true);
      renderHook(() => useVoiceFocus('w1', handler));
      expect(handler).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });
});
