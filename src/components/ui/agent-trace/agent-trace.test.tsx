import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AgentTrace } from './agent-trace';
import { stageIndex, stageLabel } from './stages';

const steps = [
  { stage: 'understand', text: 'Pet registration question for A-1204' },
  { stage: 'check', text: 'Pet policy allows dogs up to 25 kg' },
  { stage: 'decide', text: '30 kg is above the limit; needs an exception' },
  { stage: 'execute', text: 'Created approval APR-2423' },
  { stage: 'follow_through', text: 'Told the resident the admin will decide' },
];

const segs = () => Array.from(screen.getByTestId('trace-track').children) as HTMLElement[];

describe('stage helpers', () => {
  it('normalises backend stage names', () => {
    expect(stageIndex('Follow through')).toBe(4);
    expect(stageIndex('follow_through')).toBe(4);
    expect(stageIndex('CHECK')).toBe(1);
    expect(stageIndex('route')).toBe(-1);
    expect(stageLabel('route')).toBe('route');
  });
});

describe('AgentTrace', () => {
  it('when done, collapses to a summary and expands to steps and source', async () => {
    render(<AgentTrace steps={steps} source="Community Handbook v3.2, §7.1" live={false} />);
    const summary = screen.getByText('How this was handled');
    expect(segs().every((s) => s.dataset.on === 'true')).toBe(true);
    expect(segs().some((s) => s.className.includes('animate-seg-pulse'))).toBe(false);
    await userEvent.click(summary);
    expect(screen.getByText('Follow through:')).toBeVisible();
    expect(screen.getByText('Source: Community Handbook v3.2, §7.1')).toBeVisible();
  });

  it('steps variant: a “Completed N steps” pill that opens the step list', async () => {
    render(<AgentTrace steps={steps} source="Pet policy v2" live={false} variant="steps" />);
    expect(screen.queryByTestId('trace-track')).not.toBeInTheDocument();
    await userEvent.click(screen.getByText('Completed 5 steps'));
    expect(screen.getByText('Follow through')).toBeVisible();
    expect(screen.getByText('Created approval APR-2423')).toBeVisible();
    expect(screen.getByText('Source: Pet policy v2')).toBeVisible();
  });

  it('fills only the stages reached', () => {
    render(<AgentTrace steps={steps.slice(0, 2)} live={false} />);
    expect(segs().map((s) => s.dataset.on)).toEqual(['true', 'true', 'false', 'false', 'false']);
  });

  it('while live, pulses left to right and names the current stage', () => {
    render(<AgentTrace steps={steps.slice(0, 3)} live />);
    expect(screen.getByRole('status')).toHaveTextContent('Decide…');
    const s = segs();
    expect(s.every((x) => x.className.includes('animate-seg-pulse'))).toBe(true);
    expect(s.map((x) => x.style.animationDelay)).toEqual(['0ms', '150ms', '300ms', '450ms', '600ms']);
    expect(s.map((x) => x.dataset.on)).toEqual(['true', 'true', 'true', 'false', 'false']);
    expect(screen.queryByText('How this was handled')).not.toBeInTheDocument();
  });

  it('starts at Understand when live with no steps yet', () => {
    render(<AgentTrace steps={[]} live />);
    expect(screen.getByRole('status')).toHaveTextContent('Understand…');
  });
});
