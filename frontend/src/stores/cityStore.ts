import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { City } from '../types';

interface CityState {
  /** The city whose listings are shown on the site. */
  selectedCity: City | null;
  setSelectedCity: (city: City) => void;
}

export const useCityStore = create<CityState>()(
  persist(
    set => ({
      selectedCity: null,
      setSelectedCity: selectedCity => set({ selectedCity }),
    }),
    { name: 'city-storage' },
  ),
);
