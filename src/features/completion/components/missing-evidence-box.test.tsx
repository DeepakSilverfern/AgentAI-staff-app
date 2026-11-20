import { render, screen } from '@testing-library/react';
import { MissingEvidenceBox } from './missing-evidence-box';

describe('MissingEvidenceBox', () => {
  it('lists exactly the items it is given, as an alert', () => {
    render(<MissingEvidenceBox title="Work Order agent: missing before you can finish" items={['After photo', 'Work notes (at least a sentence)']} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Work Order agent: missing before you can finish');
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['After photo', 'Work notes (at least a sentence)']);
  });

  it('renders nothing when nothing is missing', () => {
    const { container } = render(<MissingEvidenceBox title="x" items={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
