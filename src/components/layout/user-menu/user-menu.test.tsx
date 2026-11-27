import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UserMenu } from './user-menu';

const labels = { account: 'Account', profile: 'Profile', logOut: 'Log out' };

describe('UserMenu', () => {
  it('opens from the avatar with who is signed in, Profile and Log out', async () => {
    const onLogOut = vi.fn();
    render(<UserMenu name="Ravi Kumar" detail="Marina Crest Residences" portal="Staff portal" profileHref="/profile" onLogOut={onLogOut} labels={labels} />);
    const avatar = screen.getByRole('button', { name: 'Account: Ravi Kumar' });
    expect(avatar).toHaveTextContent('RK');
    await userEvent.click(avatar);
    const menu = screen.getByRole('menu', { name: 'Account' });
    expect(menu).toHaveTextContent('Marina Crest Residences');
    expect(menu).toHaveTextContent('Staff portal');
    expect(screen.getByRole('menuitem', { name: 'Profile' })).toHaveAttribute('href', '/profile');
    expect(screen.getByRole('menuitem', { name: 'Profile' })).toHaveFocus();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Log out' }));
    expect(onLogOut).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('closes on Escape and returns focus to the avatar', async () => {
    render(<UserMenu name="Ravi" portal="Staff portal" onLogOut={vi.fn()} labels={labels} />);
    const avatar = screen.getByRole('button', { name: 'Account: Ravi' });
    await userEvent.click(avatar);
    expect(screen.getByRole('menuitem', { name: 'Log out' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(avatar).toHaveFocus();
  });
});
