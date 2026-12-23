import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useClickOutside } from '../../hooks/useClickOutside';

const POPULAR_SEARCHES = ['Tent', 'Camera', 'Drill', 'Guitar', 'Bike'];

export const SearchBar = () => {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const currentQuery = pathname === '/search' ? (new URLSearchParams(search).get('search') ?? '') : '';
  const [query, setQuery] = useState(currentQuery);
  const [isFocused, setIsFocused] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  useClickOutside(containerRef, () => setIsFocused(false));

  useEffect(() => setQuery(currentQuery), [currentQuery]);

  const openResults = (text: string) => {
    if (!text.trim()) return;
    navigate(`/search?${new URLSearchParams({ search: text.trim() })}`);
    setIsFocused(false);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    openResults(query);
  };

  return (
    <div className="relative w-full min-w-0 max-w-xl mx-auto" ref={containerRef}>
      <form onSubmit={handleSubmit} className="flex items-center rounded-full bg-purple-main p-0.5">
        <input
          type="search"
          value={query}
          onChange={event => setQuery(event.target.value)}
          onFocus={() => setIsFocused(true)}
          placeholder="Search AnyRent"
          aria-label="Search"
          className="flex-1 min-w-0 h-[42px] px-6 rounded-full bg-white text-base text-content-main placeholder:text-content-dop focus:outline-none"
        />
        <button
          type="submit"
          aria-label="Submit the search"
          className="flex items-center justify-center w-[46px] md:w-[64px] h-[42px] rounded-full hover:bg-purple-dark transition-colors duration-200"
        >
          <Search className="w-5 h-5 text-white" />
        </button>
      </form>

      {isFocused && (
        <div className="absolute z-50 w-full mt-2 p-3 bg-white rounded-[30px] shadow-lg animate-slide-down">
          <h3 className="text-sm text-content-dop mb-2 px-3">Popular searches</h3>
          {POPULAR_SEARCHES.map(text => (
            <button
              key={text}
              type="button"
              onClick={() => openResults(text)}
              className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 rounded-lg transition-colors duration-200"
            >
              {text}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
