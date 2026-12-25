import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import api from '../../lib/api';
import type { Item, ListingCheck } from '../../types';
import { ListingCard } from './ListingCard';

const renderCard = (check: ListingCheck | null, is_published = false) => {
  const item = { id: 1, name: 'Tent', price_per_day: 18, views: 0, images: [], is_published, check };
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <ListingCard item={item as unknown as Item} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
};

const makeCheck = (check: Partial<ListingCheck>): ListingCheck => ({
  status: 'needs_changes',
  findings: [{ type: 'price', title: 'Check the price', detail: 'It costs more than a new tent.' }],
  note: '',
  can_ask_a_person: true,
  ...check,
});

it('the owner sees what to change and can ask a moderator', async () => {
  const post = vi.spyOn(api, 'post').mockResolvedValue({ data: { id: 1 } });
  renderCard(makeCheck({}));
  expect(screen.getByText('Needs changes')).toBeInTheDocument();
  expect(screen.getByText(/It costs more than a new tent/)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Edit listing' })).toHaveAttribute('href', '/edit/1');

  await userEvent.click(screen.getByRole('button', { name: /ask a moderator/ }));
  expect(post).toHaveBeenCalledWith('/items/1/ask_a_person/');
});

it('the decision of a moderator has no appeal', () => {
  renderCard(makeCheck({ findings: [], note: 'We do not allow this.', can_ask_a_person: false }));
  expect(screen.getByText('We do not allow this.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /ask a moderator/ })).not.toBeInTheDocument();
});

it.each([
  ['in review', makeCheck({ status: 'in_review', findings: [] }), false, 'In review', 'Unpublish'],
  ['published', null, true, 'Published', 'Unpublish'],
  ['hidden by the owner', null, false, 'Unpublished', 'Publish'],
] as const)('a listing that is %s', async (_name, check, isPublished, badge, action) => {
  renderCard(check, isPublished);
  expect(screen.getByText(badge)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Listing actions' }));
  const actions = screen.getAllByRole('menuitem').map(({ textContent }) => textContent);
  expect(actions).toEqual(['Edit', action, 'Blocked dates']);
});
