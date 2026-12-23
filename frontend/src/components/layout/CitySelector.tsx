import { useCallback, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';
import { useCities } from '../../hooks/useCatalogOptions';
import { useClickOutside } from '../../hooks/useClickOutside';
import { useUpdateMyProfile } from '../../hooks/useProfile';
import { useCurrentUser } from '../../stores/authStore';
import { useCityStore } from '../../stores/cityStore';
import type { City } from '../../types';

export const CitySelector = () => {
  const user = useCurrentUser();
  const { data: cities = [] } = useCities();
  const { selectedCity, setSelectedCity } = useCityStore();
  const { mutate: updateProfile } = useUpdateMyProfile();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useClickOutside(
    menuRef,
    useCallback(() => setIsOpen(false), []),
  );

  const handleSelect = (city: City) => {
    setSelectedCity(city);
    setIsOpen(false);
    if (user) updateProfile({ city_id: city.id });
  };

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setIsOpen(open => !open)}
        aria-expanded={isOpen}
        className="flex items-center gap-1 text-sm md:text-base text-gray-700 hover:text-purple-main transition-colors duration-200"
      >
        <MapPin className="h-5 w-5 md:h-6 md:w-6" />
        <span className="truncate max-w-[150px]">{selectedCity?.name ?? 'Choose a city'}</span>
      </button>
      {isOpen && (
        <div className="absolute right-0 md:right-auto md:left-0 z-[100] mt-2 w-48 max-h-[60vh] overflow-y-auto py-2 bg-white rounded-[30px] border border-gray-200 animate-slide-down">
          {cities.map(city => (
            <button
              key={city.id}
              type="button"
              onClick={() => handleSelect(city)}
              className={`block w-full text-left px-4 py-2 text-sm transition-colors ${
                city.id === selectedCity?.id
                  ? 'text-purple-main font-medium bg-purple-50'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              {city.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
