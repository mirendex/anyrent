import { Link } from 'react-router-dom';
import { NoListingsYet } from '../components/catalog/NoListingsYet';
import { CategoryTiles } from '../components/CategoryTiles';
import { HeroSection } from '../components/home/HeroSection';
import { HowItWorksSection } from '../components/home/HowItWorksSection';
import { ProductGrid } from '../components/ProductGrid';
import { Card } from '../components/ui/Card';
import { ErrorState } from '../components/ui/ErrorState';
import { useCities } from '../hooks/useCatalogOptions';
import { useCatalogUrl } from '../hooks/useCatalogUrl';
import { usePublicItems } from '../hooks/useItems';
import { usePageMeta } from '../hooks/usePageMeta';
import { useCityStore } from '../stores/cityStore';

const POPULAR_ITEMS_COUNT = 10;

/** Only full rows: two of five cards, or two of four without the last two cards. */
const POPULAR_ITEMS_COLUMNS = 'md:grid-cols-4 md:max-lg:[&>:nth-child(n+9)]:hidden lg:grid-cols-5';

const PopularItems = () => {
  const selectedCity = useCityStore(state => state.selectedCity);
  const getCatalogUrl = useCatalogUrl();
  const cities = useCities();
  const { data, error, refetch } = usePublicItems(
    { city: selectedCity?.id, ordering: '-views', limit: POPULAR_ITEMS_COUNT },
    // The city is chosen when the list of cities is loaded, see useInitialCity.
    { enabled: !!selectedCity || cities.isError || cities.data?.length === 0 },
  );

  return (
    <Card className="p-4 md:p-6 border border-gray-100">
      <div className="mb-4 flex items-baseline justify-between gap-3 md:mb-6">
        <h2 className="text-xl font-bold md:text-2xl">Popular {selectedCity && `in ${selectedCity.name}`}</h2>
        {/* On wide screens the button at the top leads to the catalog. */}
        <Link to={getCatalogUrl()} className="flex-shrink-0 text-sm font-medium text-purple-main md:hidden">
          See all
        </Link>
      </div>
      {error && !data ? (
        <ErrorState title="The listings couldn't be loaded" error={error} onRetry={() => refetch()} />
      ) : data?.count === 0 ? (
        <NoListingsYet title={`There are no listings${selectedCity ? ` in ${selectedCity.name}` : ''} yet`} />
      ) : (
        <ProductGrid
          items={data?.results}
          skeletonCount={POPULAR_ITEMS_COUNT}
          columns={POPULAR_ITEMS_COLUMNS}
        />
      )}
    </Card>
  );
};

const Home = () => {
  usePageMeta({
    title: 'AnyRent: rent things from people nearby',
    description:
      'Rent tools, camping gear, cameras and games from people in your city, or earn money by renting out things you rarely use.',
  });

  return (
    <div className="page-container pt-4 md:pt-8 pb-8 md:pb-10 space-y-4 md:space-y-8">
      <Card className="p-0 border border-gray-100">
        <HeroSection />
      </Card>
      <PopularItems />
      <Card className="p-4 md:p-6 border border-gray-100">
        <CategoryTiles />
      </Card>
      <HowItWorksSection />
    </div>
  );
};

export default Home;
