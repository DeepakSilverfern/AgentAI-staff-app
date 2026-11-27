import { render, screen } from '@testing-library/react';
import { AgentPill, Pill } from './pill';

describe('Pill', () => {
  it.each([
    ['info', 'bg-pill-info'],
    ['success', 'bg-pill-success'],
    ['danger', 'bg-pill-danger'],
    ['warning', 'bg-pill-warning'],
    ['agent', 'bg-pill-agent'],
    ['sample', 'border-dashed'],
  ] as const)('tone %s uses %s', (tone, cls) => {
    render(<Pill tone={tone}>Label</Pill>);
    expect(screen.getByText('Label').className).toContain(cls);
  });

  it('AgentPill renders "<Agent> agent" when suffixed', () => {
    render(<AgentPill agent="Policy" suffix />);
    expect(screen.getByText('Policy agent')).toBeInTheDocument();
  });
});
