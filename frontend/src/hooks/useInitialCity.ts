import { useEffect } from 'react';
import api from '../lib/api';
import { useCityStore } from '../stores/cityStore';
import type { City } from '../types';
import { useCities } from './useCatalogOptions';

async function detectCity() {
  try {
    return (await api.get<City>('/geoip/city/')).data;
  } catch {
    return null; // unknown or unsupported location
  }
}

/** Chooses a city on the first visit: from the link, by IP address, or just the first one. */
export const useInitialCity = () => {
  const { data: cities } = useCities();
  const { selectedCity, setSelectedCity } = useCityStore();

  useEffect(() => {
    if (!cities?.length) return;
    const findCity = (id: number | undefined) => cities.find(city => city.id === id);

    const cityFromUrl = findCity(Number(new URLSearchParams(window.location.search).get('city')));
    if (cityFromUrl) {
      setSelectedCity(cityFromUrl);
    } else if (!findCity(selectedCity?.id)) {
      detectCity().then(detected => setSelectedCity(findCity(detected?.id) ?? cities[0]));
    }
    // Only once, when the list of cities is loaded. Later the user changes the city in the header.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cities]);
};
