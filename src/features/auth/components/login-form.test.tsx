import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/messages/en.json';
import { LoginForm } from './login-form';

const renderForm = (next = '/') =>
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      <LoginForm next={next} />
    </NextIntlClientProvider>,
  );

const fill = async () => {
  await userEvent.type(screen.getByLabelText('Email'), 'ravi@marinacrest.test');
  await userEvent.type(screen.getByLabelText('Password'), 'secret-password');
};

describe('LoginForm', () => {
  const assign = vi.fn();
  beforeEach(() => {
    assign.mockReset();
    Object.defineProperty(window, 'location', { value: { assign }, writable: true });
  });

  it('signs in and goes to the requested page', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ user: { name: 'Ravi Kumar' } }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    renderForm('/chat');
    await fill();
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(assign).toHaveBeenCalledWith('/chat'));
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('/api/auth/login');
    expect(JSON.parse(init.body)).toMatchObject({ email: 'ravi@marinacrest.test', password: 'secret-password' });
  });

  it('shows the server’s message on failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect.' } }), { status: 401 })));
    renderForm();
    await fill();
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Email or password is incorrect.')).toBeInTheDocument();
    expect(assign).not.toHaveBeenCalled();
  });

  it('asks for the building when the account has several', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: { code: 'PROPERTY_REQUIRED', details: { properties: [{ id: 'p1', name: 'Marina Crest' }] } } }), { status: 400 }),
      ),
    );
    renderForm();
    await fill();
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByLabelText('Property')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeDisabled();
  });
});
