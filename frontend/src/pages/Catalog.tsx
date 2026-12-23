import { Breadcrumbs, type Breadcrumb } from '../components/Breadcrumbs';
import { ItemSearchLayout } from '../components/catalog/ItemSearchLayout';
import { NoListingsYet } from '../components/catalog/NoListingsYet';
import { useCategories, useSubcategories } from '../hooks/useCatalogOptions';
import { useCatalogUrl } from '../hooks/useCatalogUrl';
import { useItemSearch } from '../hooks/useItemSearch';
import { usePageMeta } from '../hooks/usePageMeta';

const Catalog = () => {
  const search = useItemSearch();
  const { filters, city } = search;
  const getCatalogUrl = useCatalogUrl();
  const { data: categories } = useCategories();
  const { data: subcategories } = useSubcategories();
  const subcategory = subcategories?.find(({ id }) => id === filters.subcategory);
  const category = categories?.find(({ id }) => id === (filters.category ?? subcategory?.category));
  const sectionName = subcategory?.name ?? category?.name;

  const inCity = city ? ` in ${city.name}` : '';
  let description = `Everything you can rent${inCity} on AnyRent.`;
  if (subcategory) {
    description = `${subcategory.name} to rent${inCity || ' nearby'}.`;
  } else if (category) {
    description = `${category.name} to rent${inCity || ' nearby'}.`;
  }
  usePageMeta({
    title: `${sectionName ?? 'All listings'}${inCity} | AnyRent`,
    description: `${description} Compare prices and pick the dates you need.`,
  });

  const breadcrumbs: Breadcrumb[] = [{ label: 'Home', to: '/' }];
  if (category && subcategory) {
    breadcrumbs.push({ label: category.name, to: getCatalogUrl({ category: category.id }) });
  }
  breadcrumbs.push({ label: sectionName ?? 'Catalog' });

  return (
    <ItemSearchLayout
      title={(sectionName ?? 'All listings') + inCity}
      search={search}
      breadcrumbs={<Breadcrumbs items={breadcrumbs} />}
      emptyState={
        <NoListingsYet
          title={
            sectionName
              ? `There are no listings in this category${inCity} yet`
              : `There are no listings${inCity} yet`
          }
        />
      }
    />
  );
};

export default Catalog;
