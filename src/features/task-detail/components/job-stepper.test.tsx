import { render, screen } from '@testing-library/react';
import { JobStepper, jobStep } from './job-stepper';

const labels = { progress: 'Job progress', todo: 'To do', onTheWay: 'On the way', working: 'Working', done: 'Done' };

describe('JobStepper', () => {
  it('maps backend statuses to steps', () => {
    expect(jobStep('Assigned')).toBe(0);
    expect(jobStep('Reopened')).toBe(0);
    expect(jobStep('En route')).toBe(1);
    expect(jobStep('In progress')).toBe(2);
    expect(jobStep('Awaiting confirmation')).toBe(4);
  });

  it('marks the current step and checks the ones before it', () => {
    render(<JobStepper status="In progress" labels={labels} />);
    const list = screen.getByRole('list', { name: 'Job progress' });
    expect(list).toBeInTheDocument();
    const items = screen.getAllByRole('listitem');
    expect(items[2]).toHaveAttribute('aria-current', 'step');
    expect(items[0]).toHaveTextContent('✓');
    expect(items[3]).toHaveTextContent('4');
  });
});
