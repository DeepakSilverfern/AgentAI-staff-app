import { render, screen } from '@testing-library/react';
import { Input } from '../input';
import { FormField } from './form-field';

describe('FormField', () => {
  it('labels the control and links the hint', () => {
    render(
      <FormField label="Email" hint="Use your work email">
        <Input type="email" />
      </FormField>,
    );
    const input = screen.getByRole('textbox', { name: 'Email' });
    expect(input).toHaveAccessibleDescription('Use your work email');
  });

  it('marks the control invalid and announces the error', () => {
    render(
      <FormField label="Password" error="Enter your password" required>
        <Input type="password" />
      </FormField>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Enter your password');
    const input = screen.getByLabelText(/Password/);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toBeRequired();
  });
});
