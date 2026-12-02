import Link from 'next/link';

import { DataTable } from '../../../components/DataTable';
import { EmptyState } from '../../../components/EmptyState';
import { PageHeader } from '../../../components/PageHeader';
import { CategoryEditor } from '../../../features/categories/CategoryEditor';
import { DeleteCategoryButton } from '../../../features/categories/DeleteCategoryButton';
import { EXPLORE_ALL_SLUG } from '../../../features/categories/utils';
import { fetchCategories } from '../../../lib/admin-data';
import { buildSearchParams, type AdminCategory } from '../../../lib/admin-api';
import { EMPTY_VALUE, formatShortDate } from '../../../lib/format';

const Thumb = ({ url, size = 'h-10 w-10' }: { url: string; size?: string }) =>
  url ? (
    <img src={url} alt="" loading="lazy" className={`${size} shrink-0 rounded border border-border object-cover`} />
  ) : (
    <div className={`${size} shrink-0 rounded border border-border bg-subtle`} aria-hidden="true" />
  );

const CategoriesPage = async () => {
  let categories: AdminCategory[];
  try {
    categories = await fetchCategories();
  } catch {
    return (
      <>
        <PageHeader title="Categories" />
        <p role="alert" className="card-shell card-padding text-sm text-secondary">
          Couldn&apos;t load categories.{' '}
          <a href="/categories" className="link">
            Retry
          </a>
        </p>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Categories" actions={<CategoryEditor />} />

      <DataTable
        data={categories}
        getRowKey={(item) => item.id}
        resultCount={`${categories.length} ${categories.length === 1 ? 'category' : 'categories'}`}
        emptyState={<EmptyState title="No categories" />}
        columns={[
          {
            key: 'category',
            header: 'Category',
            className: 'min-w-[200px]',
            render: (item) => (
              <div className="flex items-center gap-3">
                <Thumb url={item.imageUrl} />
                <div className="min-w-0">
                  <Link href={`/products?${buildSearchParams({ category: item.slug })}`} className="link">
                    {item.name}
                  </Link>
                  <div className="text-xs text-muted">{item.slug}</div>
                </div>
              </div>
            ),
          },
          {
            key: 'subcategories',
            header: 'Subcategories',
            priority: 'secondary',
            className: 'min-w-[220px]',
            render: (item) =>
              item.subCategories.length === 0 ? (
                EMPTY_VALUE
              ) : (
                <details>
                  <summary className="cursor-pointer text-sm text-secondary hover:text-primary">
                    {item.subCategories.length} {item.subCategories.length === 1 ? 'subcategory' : 'subcategories'}
                  </summary>
                  <ul className="mt-2 space-y-2">
                    {item.subCategories.map((sub) => (
                      <li key={sub.id} className="flex items-center gap-2 text-sm">
                        <Thumb url={sub.imageUrl} size="h-8 w-8" />
                        <span>{sub.name}</span>
                        <span className="text-xs text-muted">{sub.slug}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              ),
          },
          {
            key: 'created',
            header: 'Created',
            priority: 'tertiary',
            render: (item) => formatShortDate(item.createdAt),
          },
          {
            key: 'actions',
            header: 'Actions',
            priority: 'action',
            render: (item) => (
              <div className="flex justify-end gap-2">
                <CategoryEditor category={item} />
                {item.slug === EXPLORE_ALL_SLUG ? null : (
                  <DeleteCategoryButton categoryId={item.id} categoryName={item.name} />
                )}
              </div>
            ),
          },
        ]}
      />
    </>
  );
};

export default CategoriesPage;
