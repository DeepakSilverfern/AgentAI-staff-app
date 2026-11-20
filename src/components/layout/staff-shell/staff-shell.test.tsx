import { render, screen } from '@testing-library/react';
import { StaffPageHeader, StaffShell } from './staff-shell';

describe('StaffShell', () => {
  it('puts the shell toolbar in each screen header', () => {
    render(
      <StaffShell toolbar={<button type="button">Mute voice replies</button>} notices={<aside aria-label="Install">Add to home screen</aside>}>
        <StaffPageHeader title="My tasks" subtitle="Ravi Kumar, Technician" />
        <p>Tasks</p>
      </StaffShell>,
    );
    const header = screen.getByRole('banner');
    expect(header).toHaveTextContent('My tasks');
    expect(header).toHaveTextContent('Ravi Kumar, Technician');
    expect(screen.getByRole('button', { name: 'Mute voice replies' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveTextContent('Tasks');
    expect(screen.getByRole('complementary', { name: 'Install' })).toBeInTheDocument();
  });
});
