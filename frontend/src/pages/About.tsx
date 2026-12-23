import { Lightbulb, Sparkles, Target, Users } from 'lucide-react';
import { LinkButton } from '../components/ui/LinkButton';
import { SUPPORT_EMAIL } from '../config';
import { useCatalogUrl } from '../hooks/useCatalogUrl';
import { usePageMeta } from '../hooks/usePageMeta';

const About = () => {
  usePageMeta({
    title: 'About | AnyRent',
    description: 'AnyRent helps people rent things from each other.',
  });
  const getCatalogUrl = useCatalogUrl();

  return (
    <div className="page-container max-w-4xl py-8 space-y-12 md:space-y-16">
      <section className="text-center">
        <Sparkles className="w-16 h-16 text-purple-main mx-auto mb-4" />
        <h1 className="text-3xl md:text-4xl font-bold mb-4">About AnyRent</h1>
        <p className="text-lg text-gray-600 max-w-3xl mx-auto">
          Most tools, tents and cameras spend the year on a shelf. AnyRent lets people rent them from each
          other.
        </p>
      </section>

      <section>
        <h2 className="text-2xl font-semibold mb-6 text-center">Who it's for</h2>
        <div className="grid md:grid-cols-2 gap-6 md:gap-8">
          <div className="bg-white p-6 rounded-xl shadow-sm">
            <h3 className="flex items-center gap-2 text-lg font-semibold text-green-main mb-2">
              <Users className="w-6 h-6" />
              Owners
            </h3>
            <p className="text-gray-600 text-sm">
              Earn money from things you rarely use. You choose the price, the dates and the person who gets
              the item.
            </p>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-sm">
            <h3 className="flex items-center gap-2 text-lg font-semibold text-purple-main mb-2">
              <Target className="w-6 h-6" />
              Renters
            </h3>
            <p className="text-gray-600 text-sm">
              Get what you need for a weekend or a month without buying it. Ask the owner anything in the chat
              first.
            </p>
          </div>
        </div>
      </section>

      <section className="text-center">
        <h2 className="text-2xl font-semibold mb-6">How payments work</h2>
        <div className="bg-purple-50 p-6 rounded-xl border border-purple-200 text-gray-700">
          <Lightbulb className="w-10 h-10 text-purple-main mx-auto mb-3" />
          <p className="mb-4">
            AnyRent takes no commission and doesn't handle money. The renter pays the owner directly, and both
            sides can sign the rental agreement that the site prepares for them.
          </p>
        </div>
      </section>

      <section className="text-center">
        <h2 className="text-2xl font-semibold mb-6">Try it</h2>
        <p className="text-gray-600 mb-6 max-w-xl mx-auto">
          Creating a listing takes a few minutes, and it's free.
        </p>
        <div className="flex flex-col sm:flex-row justify-center gap-4">
          <LinkButton to="/create">Rent out an item</LinkButton>
          <LinkButton to={getCatalogUrl()} variant="outline">
            Find an item
          </LinkButton>
        </div>
        <p className="text-sm text-gray-500 mt-10">
          Questions or ideas? Email us:{' '}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="text-purple-main hover:underline">
            {SUPPORT_EMAIL}
          </a>
        </p>
      </section>
    </div>
  );
};

export default About;
