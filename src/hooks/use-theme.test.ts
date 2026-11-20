import { act, renderHook } from '@testing-library/react';
import { THEME_STORAGE_KEY, useTheme } from './use-theme';

describe('useTheme', () => {
  beforeEach(() => {
    delete document.documentElement.dataset.theme;
    localStorage.clear();
    window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() });
  });

  it('starts from the OS preference and toggles to an explicit choice', () => {
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe('light');
    act(() => result.current.toggle());
    expect(result.current.theme).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    act(() => result.current.toggle());
    expect(document.documentElement.dataset.theme).toBe('light');
  });
});
