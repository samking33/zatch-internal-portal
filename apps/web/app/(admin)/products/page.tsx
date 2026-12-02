import Link from 'next/link';

import { DataTable } from '../../../components/DataTable';
import { EmptyState } from '../../../components/EmptyState';
import { FilterToolbar } from '../../../components/FilterToolbar';
import { PageHeader } from '../../../components/PageHeader';
import { QueryPagination } from '../../../components/QueryPagination';
import { StatusBadge } from '../../../components/StatusBadge';
import { EXPLORE_ALL_SLUG, getCategoryLabel } from '../../../features/categories/utils';
import { ProductStatusActions } from '../../../features/products/ProductStatusActions';
import { ClearExpiredTopPicksButton } from '../../../features/products/TopPickActions';
import { fetchCategories, fetchProductPage } from '../../../lib/admin-data';
import { buildSearchParams, formatCurrency, type AdminCategory } from '../../../lib/admin-api';
import { EMPTY_VALUE, clampLimit, clampPage, escapeRegex, formatShortDate, isValidObjectId } from '../../../lib/format';

type ProductsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// Pending first: it is the status that needs an admin.
const STATUS_TABS = [
  { value: 'pending', label: 'Pending' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'out_of_stock', label: 'Out of stock' },
  { value: 'draft', label: 'Draft' },
] as const;

const SORTS = {
  newest: { label: 'Newest', sortBy: 'createdAt', sortOrder: 'desc' },
  oldest: { label: 'Oldest', sortBy: 'createdAt', sortOrder: 'asc' },
  price_desc: { label: 'Price: high to low', sortBy: 'price', sortOrder: 'desc' },
  price_asc: { label: 'Price: low to high', sortBy: 'price', sortOrder: 'asc' },
  stock_asc: { label: 'Stock: low to high', sortBy: 'totalStock', sortOrder: 'asc' },
  name_asc: { label: 'Name: A to Z', sortBy: 'name', sortOrder: 'asc' },
} as const;

type SortKey = keyof typeof SORTS;

const isSortKey = (value: string): value is SortKey => Object.hasOwn(SORTS, value);

const readParam = (value: string | string[] | undefined) => (typeof value === 'string' ? value.trim() : '');

const ProductsPage = async ({ searchParams }: ProductsPageProps) => {
  const params = (await searchParams) ?? {};
  const page = clampPage(readParam(params.page) || '1');
  const limit = clampLimit(readParam(params.limit) || '20');
  const statusParam = readParam(params.status);
  const status = STATUS_TABS.some((tab) => tab.value === statusParam) ? statusParam : '';
  const category = readParam(params.category).slice(0, 100);
  const search = readParam(params.search).slice(0, 100);
  const sortParam = readParam(params.sort);
  const sort: SortKey = isSortKey(sortParam) ? sortParam : 'newest';
  const sellerParam = readParam(params.sellerId);
  // A non-ObjectId sellerId makes the upstream query fail, so ignore it.
  const sellerId = isValidObjectId(sellerParam) ? sellerParam : '';

  const [productsResult, categoriesResult] = await Promise.allSettled([
    fetchProductPage({
      page,
      limit,
      status,
      category,
      sellerId,
      search: search ? escapeRegex(search) : '',
      sortBy: SORTS[sort].sortBy,
      sortOrder: SORTS[sort].sortOrder,
    }),
    fetchCategories(),
  ]);
  const categories: AdminCategory[] = categoriesResult.status === 'fulfilled' ? categoriesResult.value : [];

  // Everything except status and page, so a status tab keeps the other filters.
  const baseQuery = {
    search,
    category,
    sellerId,
    sort: sort === 'newest' ? '' : sort,
    limit: limit === 20 ? '' : limit,
  };
  const hrefFor = (query: Record<string, string | number>) => {
    const qs = buildSearchParams(query);
    return qs ? `/products?${qs}` : '/products';
  };
  const queryParams = Object.fromEntries(
    Object.entries({ ...baseQuery, status }).filter(([, value]) => value !== '').map(([key, value]) => [key, String(value)]),
  );
  const hasFilters = Boolean(status || search || category || sellerId);

  const header = <PageHeader title="Products" actions={<ClearExpiredTopPicksButton />} />;

  if (productsResult.status === 'rejected') {
    return (
      <>
        {header}
        <p role="alert" className="card-shell card-padding text-sm text-secondary">
          Couldn&apos;t load products.{' '}
          <a href={hrefFor({ ...baseQuery, status, page: page > 1 ? page : '' })} className="link">
            Retry
          </a>
        </p>
      </>
    );
  }

  const products = productsResult.value;
  const totalCount = Object.values(products.counts).reduce((sum, count) => sum + count, 0);
  const categoryKnown = categories.some((item) => item.slug === category);
  const sellerLabel = sellerId
    ? products.items[0]?.sellerBusinessName || products.items[0]?.sellerName || 'Seller'
    : '';

  return (
    <>
      {header}

      <FilterToolbar
        action="/products"
        resetHref="/products"
        hiddenFields={
          <>
            {status ? <input type="hidden" name="status" value={status} /> : null}
            {sellerId ? <input type="hidden" name="sellerId" value={sellerId} /> : null}
            {limit !== 20 ? <input type="hidden" name="limit" value={limit} /> : null}
          </>
        }
        search={
          <>
            <label htmlFor="product-search" className="field-label">
              Search
            </label>
            <input
              id="product-search"
              type="search"
              name="search"
              defaultValue={search}
              maxLength={100}
              placeholder="Name or SKU"
              className="input-base w-full"
            />
          </>
        }
        primaryFilters={
          <>
            <div>
              <label htmlFor="product-category" className="field-label">
                Category
              </label>
              <select id="product-category" name="category" defaultValue={category} className="select-base sm:w-48">
                <option value="">All</option>
                {category && !categoryKnown ? <option value={category}>{category}</option> : null}
                {categories.filter((item) => item.slug !== EXPLORE_ALL_SLUG).map((item) => (
                  <option key={item.id} value={item.slug}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="product-sort" className="field-label">
                Sort
              </label>
              <select id="product-sort" name="sort" defaultValue={sort} className="select-base sm:w-48">
                {Object.entries(SORTS).map(([value, option]) => (
                  <option key={value} value={value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </>
        }
        quickFilters={
          <>
            <Link
              href={hrefFor(baseQuery)}
              className={status ? 'filter-chip' : 'filter-chip-active'}
              aria-current={status ? undefined : 'page'}
            >
              All <span className="tabular-nums">{totalCount}</span>
            </Link>
            {STATUS_TABS.map((tab) => (
              <Link
                key={tab.value}
                href={hrefFor({ ...baseQuery, status: tab.value })}
                className={status === tab.value ? 'filter-chip-active' : 'filter-chip'}
                aria-current={status === tab.value ? 'page' : undefined}
              >
                {tab.label} <span className="tabular-nums">{products.counts[tab.value] ?? 0}</span>
              </Link>
            ))}
            {sellerId ? (
              <Link
                href={hrefFor({ ...baseQuery, sellerId: '', status })}
                className="filter-chip-active"
                aria-label={`Remove seller filter: ${sellerLabel}`}
              >
                {sellerLabel} <span aria-hidden="true">×</span>
              </Link>
            ) : null}
          </>
        }
      />

      <DataTable
        data={products.items}
        getRowKey={(item) => item.id}
        resultCount={`${products.pagination.total} ${products.pagination.total === 1 ? 'product' : 'products'}`}
        emptyState={
          <EmptyState
            title={hasFilters ? 'No products match these filters' : 'No products'}
            action={
              hasFilters ? (
                <Link href="/products" className="btn-ghost">
                  Clear filters
                </Link>
              ) : undefined
            }
          />
        }
        footer={
          <QueryPagination
            page={products.pagination.page}
            totalPages={products.pagination.totalPages}
            totalItems={products.pagination.total}
            pageSize={products.pagination.limit}
            params={queryParams}
          />
        }
        columns={[
          {
            key: 'product',
            header: 'Product',
            className: 'min-w-[240px]',
            render: (item) => (
              <div className="flex items-center gap-3">
                {item.images[0]?.url ? (
                  <img
                    src={item.images[0].url}
                    alt=""
                    loading="lazy"
                    className="h-10 w-10 shrink-0 rounded border border-border object-cover"
                  />
                ) : (
                  <div className="h-10 w-10 shrink-0 rounded border border-border bg-subtle" aria-hidden="true" />
                )}
                <div className="min-w-0">
                  <Link href={`/products/${item.id}`} className="link">
                    {item.name}
                  </Link>
                  {item.sku ? <div className="text-xs text-muted">{item.sku}</div> : null}
                </div>
              </div>
            ),
          },
          {
            key: 'seller',
            header: 'Seller',
            priority: 'tertiary',
            render: (item) =>
              item.sellerId ? (
                <Link href={`/sellers/${item.sellerId}`} className="link">
                  {item.sellerBusinessName || item.sellerName}
                </Link>
              ) : (
                EMPTY_VALUE
              ),
          },
          {
            key: 'category',
            header: 'Category',
            priority: 'tertiary',
            render: (item) => getCategoryLabel(categories, item.category, item.subCategory),
          },
          {
            key: 'price',
            header: 'Price',
            priority: 'secondary',
            className: 'text-right',
            headerClassName: 'text-right',
            render: (item) =>
              item.discountedPrice !== null && item.discountedPrice < item.price ? (
                <div>
                  <div>{formatCurrency(item.discountedPrice)}</div>
                  <div className="text-xs text-muted line-through">{formatCurrency(item.price)}</div>
                </div>
              ) : (
                formatCurrency(item.price)
              ),
          },
          {
            key: 'stock',
            header: 'Stock',
            priority: 'secondary',
            className: 'text-right',
            headerClassName: 'text-right',
            render: (item) => item.totalStock,
          },
          {
            key: 'status',
            header: 'Status',
            render: (item) => <StatusBadge status={item.status} />,
          },
          {
            key: 'created',
            header: 'Created',
            priority: 'tertiary',
            className: 'whitespace-nowrap',
            render: (item) => formatShortDate(item.createdAt),
          },
          {
            key: 'actions',
            header: 'Actions',
            priority: 'action',
            render: (item) => (
              <div className="flex justify-end">
                <ProductStatusActions
                  productId={item.id}
                  productName={item.name}
                  status={item.status}
                  variant="row"
                />
              </div>
            ),
          },
        ]}
      />
    </>
  );
};

export default ProductsPage;
