import { Search as SearchIcon } from 'lucide-react';
import { ItemSearchLayout } from '../components/catalog/ItemSearchLayout';
import { LinkButton } from '../components/ui/LinkButton';
import { EmptyState } from '../components/ui/EmptyState';
import { useCatalogUrl } from '../hooks/useCatalogUrl';
import { useItemSearch } from '../hooks/useItemSearch';
import { usePageMeta } from '../hooks/usePageMeta';

const Search = () => {
  const itemSearch = useItemSearch();
  const { filters, city } = itemSearch;
  const query = filters.search;
  const getCatalogUrl = useCatalogUrl();

  const inCity = city ? ` in ${city.name}` : '';
  usePageMeta({
    title: query ? `"${query}" for rent${inCity} | AnyRent` : `Search${inCity} | AnyRent`,
    description: query
      ? `Listings that match "${query}"${inCity}. Compare prices and pick the dates you need.`
      : `Find things to rent${inCity || ' nearby'}.`,
  });

  return (
    <ItemSearchLayout
      title={query ? `Results for “${query}”` : 'Search'}
      search={itemSearch}
      emptyState={
        <EmptyState
          icon={SearchIcon}
          title="Nothing found"
          message={`There is nothing${query ? ` for “${query}”` : ''}${
            city ? ` in ${city.name}` : ''
          }. Try other words or look through the catalog.`}
        >
          <LinkButton to={getCatalogUrl()}>Open the catalog</LinkButton>
        </EmptyState>
      }
    />
  );
};

export default Search;
