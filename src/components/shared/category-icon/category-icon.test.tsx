import { render } from '@testing-library/react';
import { CategoryIcon } from './category-icon';

describe('CategoryIcon', () => {
  it('is decorative and sized per variant', () => {
    const { container, rerender } = render(<CategoryIcon category="HVAC" />);
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(container.firstElementChild!.className).toContain('h-mark-sm');
    rerender(<CategoryIcon category="Plumbing" size="lg" />);
    expect(container.firstElementChild!.className).toContain('h-tile-lg');
  });
});
