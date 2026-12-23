import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../lib/api';
import { useCityStore } from '../stores/cityStore';
import type { City } from '../types';
import { parseItemFilters, useItemSearch } from './useItemSearch';

const [chicago, denver]: City[] = ['Chicago', 'Denver'].map((name, index) => ({
  id: index + 1,
  name,
  region: '',
  country: 'United States',
}));

const getItemRequests = () =>
  vi
    .mocked(api.get)
    .mock.calls.filter(([url]) => url === '/public-items/')
    .map(([, config]) => JSON.parse(JSON.stringify(config?.params)));

function renderSearch(url: string) {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>
    </QueryClientProvider>
  );
  return renderHook(() => ({ ...useItemSearch(), query: useLocation().search }), { wrapper }).result;
}

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(api, 'get').mockImplementation(async url => ({
    data: url === '/cities/' ? [chicago, denver] : { count: 30, next: null, previous: null, results: [] },
  }));
  useCityStore.setState({ selectedCity: chicago });
});

afterEach(cleanup);

describe('parseItemFilters', () => {
  it('reads the filters and ignores invalid values', () => {
    const params = new URLSearchParams(
      'city=1&category=abc&search=+drill+&min_price=0&max_price=-5&start_date=2026-02-31&ordering=password&page=2',
    );
    expect(JSON.parse(JSON.stringify(parseItemFilters(params)))).toEqual({
      city: 1,
      search: 'drill',
      min_price: 0,
      page: 2,
    });
  });
});

describe('useItemSearch', () => {
  it('requests the items of the opened link and selects its city', async () => {
    const search = renderSearch('/catalog?city=2&category=5&max_price=100&page=3');
    await waitFor(() => expect(search.current.totalPages).toBe(3));
    expect(getItemRequests()).toEqual([{ city: 2, category: 5, max_price: 100, page: 3 }]);
    await waitFor(() => expect(useCityStore.getState().selectedCity).toEqual(denver));
    expect(search.current.city).toEqual(denver);
  });

  it('adds the selected city to a link without it before the first request', async () => {
    const search = renderSearch('/search?search=drill');
    await waitFor(() => expect(search.current.items).toBeDefined());
    expect(getItemRequests()).toEqual([{ city: 1, search: 'drill' }]);
  });

  it('replaces an unknown city with the selected one', async () => {
    const search = renderSearch('/catalog?city=999');
    await waitFor(() => expect(search.current.filters.city).toBe(1));
  });

  it('follows the city selected in the header and returns to the first page', async () => {
    const search = renderSearch('/catalog?city=1&max_price=100&page=2');
    await waitFor(() => expect(search.current.items).toBeDefined());
    act(() => useCityStore.getState().setSelectedCity(denver));
    await waitFor(() => expect(search.current.query).toBe('?city=2&max_price=100'));
    expect(useCityStore.getState().selectedCity).toEqual(denver);
  });

  it('keeps the city and the category when the filters are reset', async () => {
    const search = renderSearch('/catalog?city=1&category=5&min_price=10&ordering=-views&page=2');
    expect(search.current.hasActiveFilters).toBe(true);
    act(() => search.current.resetFilters());
    expect(search.current.query).toBe('?city=1&category=5');
    expect(search.current.hasActiveFilters).toBe(false);
  });
});
