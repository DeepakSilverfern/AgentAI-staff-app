import { render, screen } from '@testing-library/react';
import { Timeline } from './timeline';

describe('Timeline', () => {
  it('lists entries with Dubai times in the order given', () => {
    render(
      <Timeline
        title="Timeline"
        entries={[
          { at: '2026-11-19T02:18:00Z', text: 'In progress (Ravi Kumar)' },
          { at: Date.parse('2026-11-19T02:10:00Z'), text: 'En route (Ravi Kumar)' },
        ]}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Timeline' })).toBeInTheDocument();
    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('06:18In progress (Ravi Kumar)');
    expect(items[1]).toHaveTextContent('06:10En route (Ravi Kumar)');
  });

  it('renders nothing without entries', () => {
    const { container } = render(<Timeline title="Timeline" entries={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
