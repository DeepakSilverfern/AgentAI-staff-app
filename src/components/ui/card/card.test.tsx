import { render, screen } from '@testing-library/react';
import { Card, CardGrid } from './card';

describe('Card', () => {
  it('renders title, actions and children', () => {
    render(
      <Card title="Waiting for your decision" actions={<button>Show all</button>}>
        body
      </Card>,
    );
    expect(screen.getByRole('heading', { name: 'Waiting for your decision' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Show all' })).toBeInTheDocument();
    expect(screen.getByText('body')).toBeInTheDocument();
  });

  it('uses panel radius for the panel variant and dashed border when inactive', () => {
    const { container, rerender } = render(<Card variant="panel">x</Card>);
    expect(container.firstElementChild!.className).toContain('rounded-panel');
    rerender(<Card inactive>x</Card>);
    expect(container.firstElementChild!.className).toContain('border-dashed');
  });

  it('shows a muted subtitle under the title', () => {
    render(<Card title="Pet policy" subtitle="Community Handbook v3.2, §7.1 · updated 12 Aug 2026">x</Card>);
    expect(screen.getByText('Community Handbook v3.2, §7.1 · updated 12 Aug 2026')).toHaveClass('text-muted');
  });

  it('lays panels out in an auto-fit grid', () => {
    const { container } = render(
      <CardGrid>
        <Card variant="panel">a</Card>
        <Card variant="panel">b</Card>
      </CardGrid>,
    );
    expect(container.firstElementChild!.className).toContain('grid-cols-[repeat(auto-fit,minmax(min(100%,380px),1fr))]');
    expect(container.firstElementChild!.children).toHaveLength(2);
  });
});

describe('Card with href', () => {
  it('makes the title the link to the page', () => {
    render(<Card title="AC not cooling" href="/requests/1">MNT-2442</Card>);
    expect(screen.getByRole('link', { name: 'AC not cooling' })).toHaveAttribute('href', '/requests/1');
  });
});
