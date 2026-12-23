import { PlusCircle, Search } from 'lucide-react';
import { useCatalogUrl } from '../../hooks/useCatalogUrl';
import { LinkButton } from '../ui/LinkButton';

export const HeroSection = () => {
  const getCatalogUrl = useCatalogUrl();
  return (
    <section className="flex flex-col gap-5 p-5 md:flex-row md:items-center md:justify-between md:gap-8 md:p-8">
      <div>
        <h1 className="mb-2 text-2xl font-bold md:text-4xl">Rent it instead of buying it</h1>
        <p className="max-w-xl text-pretty text-gray-700 md:text-lg">
          Tools, tents, cameras and more from people in your city. Or earn money from your own things.
        </p>
      </div>
      {/* Not on phones: the search is right above this block, and the bar at the bottom has a "plus". */}
      <div className="hidden flex-shrink-0 gap-3 md:flex md:flex-col lg:flex-row">
        <LinkButton to={getCatalogUrl()} icon={Search}>
          Find an item
        </LinkButton>
        <LinkButton to="/create" variant="outline" icon={PlusCircle}>
          Rent out
        </LinkButton>
      </div>
    </section>
  );
};
