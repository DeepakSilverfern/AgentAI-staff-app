import { act, fireEvent, render, screen } from '@testing-library/react';
import { PullToRefresh } from './pull-to-refresh';

const labels = { pull: 'Pull to refresh', release: 'Release to refresh', refreshing: 'Refreshing…' };
const drag = (el: HTMLElement, distance: number) => {
  fireEvent.touchStart(el, { touches: [{ clientY: 100 }] });
  fireEvent.touchMove(el, { touches: [{ clientY: 100 + distance }] });
};

describe('PullToRefresh', () => {
  it('refreshes once pulled far enough, and shows progress until done', async () => {
    let finish: () => void = () => undefined;
    const onRefresh = vi.fn(() => new Promise<void>((r) => (finish = r)));
    render(
      <PullToRefresh onRefresh={onRefresh} labels={labels}>
        <p>Tasks</p>
      </PullToRefresh>,
    );
    const list = screen.getByText('Tasks');
    drag(list, 200);
    expect(screen.getByText('Release to refresh')).toBeInTheDocument();
    fireEvent.touchEnd(list);
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Refreshing…')).toBeInTheDocument();
    await act(async () => finish());
    expect(screen.queryByText('Refreshing…')).not.toBeInTheDocument();
  });

  it('does nothing on a short pull', () => {
    const onRefresh = vi.fn(() => Promise.resolve());
    render(
      <PullToRefresh onRefresh={onRefresh} labels={labels}>
        <p>Tasks</p>
      </PullToRefresh>,
    );
    const list = screen.getByText('Tasks');
    drag(list, 40);
    expect(screen.getByText('Pull to refresh')).toBeInTheDocument();
    fireEvent.touchEnd(list);
    expect(onRefresh).not.toHaveBeenCalled();
  });
});
