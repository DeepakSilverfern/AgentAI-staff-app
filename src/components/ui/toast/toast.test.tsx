import { act, render, screen } from '@testing-library/react';
import { Toast } from './toast';

describe('Toast', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('announces the message and dismisses after the duration', () => {
    const onDismiss = vi.fn();
    render(<Toast message="Approved APR-2423" onDismiss={onDismiss} duration={1000} />);
    expect(screen.getByRole('status')).toHaveTextContent('Approved APR-2423');
    act(() => vi.advanceTimersByTime(999));
    expect(onDismiss).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('renders an empty live region with no message', () => {
    render(<Toast message={null} onDismiss={() => {}} />);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
});
