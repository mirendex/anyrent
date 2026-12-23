import { useCallback } from 'react';
import { useCityStore } from '../stores/cityStore';

/** Builds links to the catalog for the selected city. */
export const useCatalogUrl = () => {
  const cityId = useCityStore(state => state.selectedCity?.id);
  return useCallback(
    (filters: { category?: number; subcategory?: number } = {}) => {
      const params = new URLSearchParams();
      Object.entries({ ...filters, city: cityId }).forEach(([name, value]) => {
        if (value) params.set(name, String(value));
      });
      const query = params.toString();
      return query ? `/catalog?${query}` : '/catalog';
    },
    [cityId],
  );
};
