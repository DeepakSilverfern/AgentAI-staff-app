import { render, screen } from '@testing-library/react';
import { StaffPageHeader, StaffShell } from './staff-shell';

describe('StaffShell', () => {
  it('puts the brand and shell toolbar in the top bar, and the page title in main', () => {
    render(
      <StaffShell
        brand={{ name: 'Resident Services', portal: 'Staff portal', href: '/' }}
        toolbar={<button type="button">Mute voice replies</button>}
        notices={<aside aria-label="Install">Add to home screen</aside>}
      >
        <StaffPageHeader title="My tasks" subtitle="Ravi Kumar, Technician" />
        <p>Tasks</p>
      </StaffShell>,
    );
    const top = screen.getByRole('banner');
    expect(top).toHaveTextContent('Resident Services');
    expect(top).toHaveTextContent('Staff portal');
    expect(screen.getByRole('link', { name: /Resident Services/ })).toHaveAttribute('href', '/');
    expect(top).toContainElement(screen.getByRole('button', { name: 'Mute voice replies' }));
    const main = screen.getByRole('main');
    expect(main).toContainElement(screen.getByRole('heading', { level: 1, name: 'My tasks' }));
    expect(main).toHaveTextContent('Ravi Kumar, Technician');
    expect(main).toHaveTextContent('Tasks');
    expect(screen.getByRole('complementary', { name: 'Install' })).toBeInTheDocument();
  });

  it('has no side navigation (staff portal: brand in the top bar)', () => {
    render(
      <StaffShell toolbar={null}>
        <p>Tasks</p>
      </StaffShell>,
    );
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });
});
