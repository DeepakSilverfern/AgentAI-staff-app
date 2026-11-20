import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from './button';

describe('Button', () => {
  it('renders a type=button by default and calls onClick', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Review</Button>);
    const btn = screen.getByRole('button', { name: 'Review' });
    expect(btn).toHaveAttribute('type', 'button');
    await userEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('applies variant and size classes', () => {
    render(
      <Button variant="primary" size="sm">
        Publish
      </Button>,
    );
    const btn = screen.getByRole('button');
    expect(btn.className).toContain('paint-primary');
    expect(btn.className).toContain('rounded-btn-sm');
  });

  it('does not fire when disabled', async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Approve
      </Button>,
    );
    await userEvent.click(screen.getByRole('button'));
    expect(onClick).not.toHaveBeenCalled();
  });
});
