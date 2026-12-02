import Link from 'next/link';

import { DataTable } from '../../../../components/DataTable';
import { EmptyState } from '../../../../components/EmptyState';
import { FilterToolbar } from '../../../../components/FilterToolbar';
import { PageHeader } from '../../../../components/PageHeader';
import { QueryPagination } from '../../../../components/QueryPagination';
import { SellerName } from '../../../../components/SellerName';
import { StatusBadge } from '../../../../components/StatusBadge';
import { SellerClearedAction } from '../../../../features/orders/SellerClearedAction';
import {
  type SearchParams,
  buildHref,
  compactParams,
  readEnum,
  readSearch,
} from '../../../../features/orders/filters';
import { fetchSellerOrderGroupPage } from '../../../../lib/admin-data';
import { formatCurrency } from '../../../../lib/admin-api';
import { EMPTY_VALUE, clampLimit, clampPage, formatShortDate } from '../../../../lib/format';

type SellerOrdersPageProps = {
  searchParams: Promise<SearchParams>;
};

const CLEARED_FILTERS = ['cleared', 'uncleared'] as const;

const SellerOrdersPage = async ({ searchParams }: SellerOrdersPageProps) => {
  const params = (await searchParams) ?? {};
  const page = clampPage(typeof params.page === 'string' ? params.page : undefined);
  // Upstream caps this route at 50 sellers per page.
  const limit = clampLimit(typeof params.limit === 'string' ? params.limit : undefined, 50);
  const search = readSearch(params);
  const clearedFilter = readEnum(params, 'clearedFilter', CLEARED_FILTERS);

  const queryParams = compactParams({ search, clearedFilter, limit: limit === 20 ? '' : String(limit) });
  const result = await fetchSellerOrderGroupPage({
    page,
    limit,
    ...(search ? { search } : {}),
    ...(clearedFilter ? { clearedFilter } : {}),
  }).catch(() => null);

  const clearedHref = (value: string) => buildHref('/orders/by-seller', { ...queryParams, clearedFilter: value });

  return (
    <>
      <PageHeader title="By seller" />

      <FilterToolbar
        action="/orders/by-seller"
        resetHref="/orders/by-seller"
        hiddenFields={
          <>
            {limit !== 20 ? <input type="hidden" name="limit" value={limit} /> : null}
            {clearedFilter ? <input type="hidden" name="clearedFilter" value={clearedFilter} /> : null}
          </>
        }
        search={
          <>
            <label htmlFor="seller-search" className="field-label">
              Search
            </label>
            <input
              id="seller-search"
              type="search"
              name="search"
              maxLength={100}
              defaultValue={search}
              placeholder="Seller or business name"
              className="input-base w-full"
            />
          </>
        }
        quickFilters={
          <>
            {[
              { value: '', label: 'All' },
              { value: 'uncleared', label: 'Not cleared' },
              { value: 'cleared', label: 'Cleared' },
            ].map((option) => (
              <Link
                key={option.value || 'all'}
                href={clearedHref(option.value)}
                aria-current={clearedFilter === option.value ? 'page' : undefined}
                className={clearedFilter === option.value ? 'filter-chip-active' : 'filter-chip'}
              >
                {option.label}
              </Link>
            ))}
          </>
        }
      />

      {result === null ? (
        <div className="card-shell card-padding flex flex-wrap items-center justify-between gap-3">
          <p role="alert" className="text-sm text-primary">
            Couldn&apos;t load sellers.
          </p>
          <Link href={buildHref('/orders/by-seller', { ...queryParams, page: String(page) })} className="btn-ghost">
            Retry
          </Link>
        </div>
      ) : (
        <DataTable
          data={result.items}
          getRowKey={(group) => group.sellerId}
          resultCount={`${result.pagination.total} ${result.pagination.total === 1 ? 'seller' : 'sellers'}`}
          emptyState={
            search || clearedFilter ? (
              <EmptyState
                title="No sellers match these filters"
                action={
                  <Link href="/orders/by-seller" className="btn-ghost">
                    Clear filters
                  </Link>
                }
              />
            ) : (
              <EmptyState title="No seller orders" />
            )
          }
          footer={
            <QueryPagination
              page={result.pagination.page}
              totalPages={result.pagination.totalPages}
              totalItems={result.pagination.total}
              pageSize={result.pagination.limit}
              params={queryParams}
            />
          }
          columns={[
            {
              key: 'seller',
              header: 'Seller',
              render: (group) => (
                <div className="min-w-0">
                  <SellerName id={group.sellerId} businessName={group.businessName} username={group.sellerName} />
                </div>
              ),
            },
            {
              key: 'orders',
              header: 'Orders',
              priority: 'secondary',
              className: 'whitespace-nowrap tabular-nums',
              render: (group) => (
                <Link href={`/orders?sellerId=${group.sellerId}`} className="link">
                  {group.orderCount}
                </Link>
              ),
            },
            {
              key: 'delivered',
              header: 'Delivered',
              priority: 'tertiary',
              className: 'tabular-nums',
              render: (group) => group.deliveredOrders,
            },
            {
              key: 'revenue',
              header: 'Paid revenue',
              priority: 'tertiary',
              className: 'whitespace-nowrap text-right tabular-nums',
              headerClassName: 'text-right',
              render: (group) => formatCurrency(group.totalAmount),
            },
            {
              key: 'payable',
              header: 'Net payable',
              className: 'whitespace-nowrap text-right tabular-nums',
              headerClassName: 'text-right',
              render: (group) => formatCurrency(group.amountPayable),
            },
            {
              key: 'cleared',
              header: 'Cleared',
              priority: 'secondary',
              render: (group) => (
                <div className="flex flex-col items-start gap-1">
                  <StatusBadge status={group.isCleared ? 'cleared' : 'uncleared'} />
                  {group.isCleared && group.clearedAt ? (
                    <span className="text-xs text-secondary">{formatShortDate(group.clearedAt)}</span>
                  ) : null}
                </div>
              ),
            },
            {
              key: 'actions',
              header: 'Action',
              priority: 'action',
              render: (group) =>
                // Upstream refuses to clear a seller with no delivered orders.
                group.isCleared || group.deliveredOrders > 0 ? (
                  <SellerClearedAction sellerId={group.sellerId} sellerName={group.businessName || group.sellerName || 'seller'} isCleared={group.isCleared} />
                ) : (
                  <span className="text-sm text-secondary">{EMPTY_VALUE}</span>
                ),
            },
          ]}
        />
      )}
    </>
  );
};

export default SellerOrdersPage;
