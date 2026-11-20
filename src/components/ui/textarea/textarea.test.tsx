import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Textarea } from './textarea';

it('accepts multi-line text', async () => {
  render(<Textarea aria-label="Rules" />);
  const box = screen.getByRole('textbox', { name: 'Rules' });
  await userEvent.type(box, 'Line one{enter}Line two');
  expect(box).toHaveValue('Line one\nLine two');
});
