import { useCallback, useEffect } from 'react';
import { isValid, parseISO } from 'date-fns';
import { useSearchParams } from 'react-router-dom';
import { useCityStore } from '../stores/cityStore';
import { useCities } from './useCatalogOptions';
import { usePublicItems, type ItemFilters } from './useItems';

/** `ItemPagination.page_size` on the backend. */
const PAGE_SIZE = 12;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const ORDERING_PATTERN = /^-?(price_per_day|deposit|created_at|views)$/;

/** Everything that the "reset" button clears. The city, the category and the search text stay. */
const NO_FILTERS: Partial<ItemFilters> = {
  min_price: undefined,
  max_price: undefined,
  start_date: undefined,
  end_date: undefined,
  ordering: undefined,
};

/** Reads the filters from a query string. Invalid values are ignored, as in the server-side rendering. */
export function parseItemFilters(params: URLSearchParams): ItemFilters {
  const getText = (name: string, isCorrect: (value: string) => boolean) => {
    const value = params.get(name)?.trim();
    return value && isCorrect(value) ? value : undefined;
  };
  const getNumber = (name: string) => {
    const value = getText(name, text => /^\d+$/.test(text));
    return value === undefined ? undefined : Number(value);
  };
  const getDate = (name: string) => getText(name, text => DATE_PATTERN.test(text) && isValid(parseISO(text)));

  return {
    city: getNumber('city'),
    category: getNumber('category'),
    subcategory: getNumber('subcategory'),
    search: getText('search', () => true),
    min_price: getNumber('min_price'),
    max_price: getNumber('max_price'),
    start_date: getDate('start_date'),
    end_date: getDate('end_date'),
    ordering: getText('ordering', text => ORDERING_PATTERN.test(text)),
    page: getNumber('page'),
  };
}

/** The list of items for the catalog and the search page. All filters are stored in the URL. */
export const useItemSearch = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = parseItemFilters(searchParams);
  const cityId = filters.city;
  const { data: cities, isError: isCitiesError } = useCities();

  /** Changes some of the filters, undefined removes a filter. */
  const setFilters = useCallback(
    (changes: Partial<ItemFilters>) => {
      const params = new URLSearchParams(searchParams);
      params.delete('page');
      Object.entries(changes).forEach(([name, value]) => {
        if (value === undefined) params.delete(name);
        else params.set(name, String(value));
      });
      // The "back" button goes through the pages of the list, but not through every change of a filter.
      const isPageChange = 'page' in changes;
      setSearchParams(params, { replace: !isPageChange, preventScrollReset: !isPageChange });
    },
    [searchParams, setSearchParams],
  );

  // The city of an opened link becomes the selected one, a link without a city gets the selected one.
  useEffect(() => {
    if (!cities) return;
    const { selectedCity, setSelectedCity } = useCityStore.getState();
    const cityFromUrl = cities.find(({ id }) => id === cityId);
    if (cityFromUrl) {
      setSelectedCity(cityFromUrl);
    } else if (selectedCity) {
      setFilters({ city: selectedCity.id });
    }
  }, [cities, cityId, setFilters]);

  // Another city is selected in the header.
  useEffect(
    () =>
      useCityStore.subscribe(({ selectedCity }) => {
        if (selectedCity && selectedCity.id !== cityId) setFilters({ city: selectedCity.id });
      }),
    [cityId, setFilters],
  );

  // Without a city there would be one more request, for the items of all cities.
  const isWaitingForCity = !cityId && !isCitiesError && cities?.length !== 0;
  const { data, error, isPlaceholderData, refetch } = usePublicItems(filters, {
    enabled: !isWaitingForCity,
    isSearch: true,
  });

  return {
    filters,
    setFilters,
    resetFilters: () => setFilters(NO_FILTERS),
    hasActiveFilters: [filters.min_price, filters.max_price, filters.start_date].some(
      value => value !== undefined,
    ),
    city: cities?.find(({ id }) => id === cityId),
    items: data?.results,
    totalPages: Math.ceil((data?.count ?? 0) / PAGE_SIZE),
    /** The previous list is shown while the new one is loading. */
    isUpdating: isPlaceholderData,
    error,
    refetch,
  };
};

export type ItemSearch = ReturnType<typeof useItemSearch>;
