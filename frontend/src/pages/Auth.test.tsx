import { cleanup, render, screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../lib/api';
import { useAuthStore } from '../stores/authStore';
import Auth from './Auth';

const PHONE = '12125550101';

function renderAuth(url: string) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[{ pathname: '/auth', search: url, state: { from: '/create' } }]}>
        <Routes>
          <Route path="/auth" element={<Auth />} />
          <Route path="/create" element={<p>New listing</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

async function fillRegistration(user: UserEvent) {
  await user.type(screen.getByLabelText('First name'), 'Anna');
  await user.type(screen.getByLabelText('Phone number'), '12125550101');
  await user.type(screen.getByLabelText('Password'), 'secret-password');
  await user.click(screen.getByRole('button', { name: 'Create account' }));
}

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(api, 'get').mockResolvedValue({ data: { user: { id: 1, phone_number: PHONE, email: null } } });
  vi.spyOn(api, 'post').mockImplementation(async url => ({
    data: url === '/register/' ? { sent_via: 'sms' } : { access: 'token' },
  }));
});

afterEach(() => {
  cleanup();
  useAuthStore.getState().clear();
});

describe('Auth', () => {
  it('signs in and returns to the page that required it', async () => {
    const user = userEvent.setup();
    renderAuth('');
    await user.type(screen.getByLabelText('Phone number'), '12125550101');
    await user.type(screen.getByLabelText('Password'), 'secret-password');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('New listing')).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith('/token/', { phone_number: PHONE, password: 'secret-password' });
  });

  it('registers after the phone number is confirmed', async () => {
    const user = userEvent.setup();
    renderAuth('?mode=register');
    await fillRegistration(user);

    await user.type(await screen.findByLabelText('Confirmation code'), '123456');
    expect(screen.getByText(/\+1 \(212\) 555-0101/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Confirm' }));

    expect(await screen.findByText('New listing')).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith('/register/confirm/', { code: '123456' });
  });

  it('repeats only signing in when it fails after the registration', async () => {
    const user = userEvent.setup();
    let attempts = 0;
    vi.mocked(api.post).mockImplementation(async url => {
      if (url === '/token/' && ++attempts === 1) throw new Error();
      return { data: url === '/register/' ? { sent_via: 'sms' } : { access: 'token' } };
    });
    renderAuth('?mode=register');
    await fillRegistration(user);
    await user.type(await screen.findByLabelText('Confirmation code'), '123456');
    await user.click(screen.getByRole('button', { name: 'Confirm' }));

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('New listing')).toBeInTheDocument();
    expect(vi.mocked(api.post).mock.calls.filter(([url]) => url === '/register/confirm/')).toHaveLength(1);
  });

  it('keeps the form when the user goes back to change the phone number', async () => {
    const user = userEvent.setup();
    renderAuth('?mode=register');
    await fillRegistration(user);
    await user.click(await screen.findByRole('button', { name: 'Change phone number' }));

    expect(screen.getByLabelText('Phone number')).toHaveValue('+1 (212) 555-0101');
    expect(screen.getByLabelText('First name')).toHaveValue('Anna');
  });
});
