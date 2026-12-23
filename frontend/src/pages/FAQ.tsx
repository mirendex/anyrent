import DOMPurify from 'dompurify';
import { ChevronDown } from 'lucide-react';
import { ErrorState } from '../components/ui/ErrorState';
import { Spinner } from '../components/ui/Spinner';
import { useFaq } from '../hooks/useCatalogOptions';
import { usePageMeta } from '../hooks/usePageMeta';

const FAQ = () => {
  usePageMeta({
    title: 'Questions and answers | AnyRent',
    description: 'How renting on AnyRent works.',
  });
  const { data: categories, error, refetch } = useFaq();

  if (error)
    return <ErrorState title="The questions couldn't be loaded" error={error} onRetry={() => refetch()} />;

  return (
    <div className="page-container max-w-4xl py-8">
      <h1 className="text-3xl font-bold mb-8 text-center">Questions and answers</h1>
      {!categories && <Spinner />}
      {categories?.length === 0 && <p className="text-center text-gray-500">There are no questions yet.</p>}

      {categories?.map(category => (
        <section key={category.id} className="mb-10">
          <h2 className="text-2xl font-semibold mb-5 border-l-4 border-purple-main pl-3">{category.name}</h2>
          {category.items.length > 0 ? (
            <div className="bg-white rounded-2xl shadow-sm divide-y divide-gray-200 p-2 md:p-4">
              {category.items.map(({ id, question, answer }) => (
                <details key={id} className="group">
                  <summary className="flex justify-between items-center gap-2 py-4 px-1 cursor-pointer list-none font-medium text-gray-800 [&::-webkit-details-marker]:hidden">
                    {question}
                    <ChevronDown className="w-5 h-5 flex-shrink-0 text-gray-500 transition-transform duration-200 group-open:rotate-180" />
                  </summary>
                  <div
                    className="text-sm leading-6 text-gray-600 pb-4 px-1 whitespace-pre-line"
                    // The answers are HTML written in the admin panel.
                    dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(answer) }}
                  />
                </details>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 pl-4">There are no questions in this category yet.</p>
          )}
        </section>
      ))}
    </div>
  );
};

export default FAQ;
