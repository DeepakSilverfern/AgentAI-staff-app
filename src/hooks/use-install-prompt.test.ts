import { act, renderHook } from '@testing-library/react';
import { INSTALL_HINT_KEY, useInstallPrompt } from './use-install-prompt';

function setMedia(matches: Record<string, boolean>) {
  window.matchMedia = vi.fn((q: string) => ({ matches: matches[q] ?? false, addEventListener: vi.fn(), removeEventListener: vi.fn() })) as never;
}

const phone = { '(pointer: coarse)': true, '(max-width: 1023px)': true };

describe('useInstallPrompt', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('shows on a phone’s first visit and not on the next one', () => {
    setMedia(phone);
    const first = renderHook(() => useInstallPrompt());
    expect(first.result.current.visible).toBe(true);
    expect(localStorage.getItem(INSTALL_HINT_KEY)).toBe('seen');
    act(() => first.result.current.dismiss());
    expect(first.result.current.visible).toBe(false);
    first.unmount();
    expect(renderHook(() => useInstallPrompt()).result.current.visible).toBe(false);
  });

  it('stays up across pages in the first session until dismissed', () => {
    setMedia(phone);
    renderHook(() => useInstallPrompt()).unmount();
    expect(renderHook(() => useInstallPrompt()).result.current.visible).toBe(true);
  });

  it('never shows on desktop or in the installed app', () => {
    setMedia({});
    expect(renderHook(() => useInstallPrompt()).result.current.visible).toBe(false);
    setMedia({ ...phone, '(display-mode: standalone)': true });
    expect(renderHook(() => useInstallPrompt()).result.current.visible).toBe(false);
  });

  it('switches to the Install button when the browser offers a prompt', () => {
    setMedia(phone);
    const { result } = renderHook(() => useInstallPrompt());
    const event = Object.assign(new Event('beforeinstallprompt'), { prompt: vi.fn(), userChoice: Promise.resolve({ outcome: 'accepted' }) });
    act(() => {
      window.dispatchEvent(event);
    });
    expect(result.current.platform).toBe('prompt');
  });
});
