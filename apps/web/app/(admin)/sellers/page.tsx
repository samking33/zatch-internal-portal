import Link from 'next/link';

import { DataTable } from '../../../components/DataTable';
import { EmptyState } from '../../../components/EmptyState';
import { FilterToolbar } from '../../../components/FilterToolbar';
import { PageHeader } from '../../../components/PageHeader';
import { QueryPagination } from '../../../components/QueryPagination';
import { SellerName } from '../../../components/SellerName';
import { StatusBadge } from '../../../components/StatusBadge';
import { Tabs } from '../../../components/Tabs';
import { SellerStatusActions } from '../../../features/sellers/SellerStatusActions';
import { fetchSellerPage } from '../../../lib/admin-data';
import { EMPTY_VALUE, clampLimit, clampPage, escapeRegex, formatShortDate } from '../../../lib/format';

const STATUSES = ['pending', 'active', 'approved', 'rejected'] as const;

type SellersPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const SellersPage = async ({ searchParams }: SellersPageProps) => {
  const query = await searchParams;
  const page = clampPage(typeof query.page === 'string' ? query.page : undefined);
  const limit = clampLimit(typeof query.limit === 'string' ? query.limit : undefined);
  const status = STATUSES.find((value) => value === query.status) ?? '';
  const search = typeof query.search === 'string' ? query.search.trim().slice(0, 100) : '';

  let sellers: Awaited<ReturnType<typeof fetchSellerPage>>;
  try {
    sellers = await fetchSellerPage({
      page,
      limit,
      ...(status ? { status } : {}),
      ...(search ? { search: escapeRegex(search) } : {}),
    });
  } catch {
    return (
      <>
        <PageHeader title="Sellers" />
        <p role="alert" className="card-shell card-padding text-sm text-secondary">
          Couldn&apos;t load sellers.
        </p>
      </>
    );
  }

  const counts = sellers.counts;
  const hasPending = sellers.items.some((seller) => seller.sellerStatus === 'pending');
  const total = sellers.pagination.total;
  const statusTabs = [
    { key: 'pending', label: `Pending (${counts.pending ?? 0})` },
    // Approving a seller sets 'active'; older sellers may still carry 'approved'.
    { key: 'active', label: `Approved (${counts.active ?? 0})` },
    ...(counts.approved ? [{ key: 'approved', label: `Approved, legacy (${counts.approved})` }] : []),
    { key: 'rejected', label: `Rejected (${counts.rejected ?? 0})` },
    {
      key: 'all',
      label: `All (${(counts.pending ?? 0) + (counts.active ?? 0) + (counts.approved ?? 0) + (counts.rejected ?? 0)})`,
    },
  ];
  const statusHref = (key: string, withSearch = true) => {
    const params = new URLSearchParams();
    if (key !== 'all') params.set('status', key);
    if (withSearch && search) params.set('search', search);
    return params.size ? `/sellers?${params}` : '/sellers';
  };
  const clearSearchHref = statusHref(status || 'all', false);

  const queryParams: Record<string, string> = {};
  if (status) queryParams.status = status;
  if (search) queryParams.search = search;
  if (limit !== 20) queryParams.limit = String(limit);

  return (
    <>
      <PageHeader title="Sellers" />

      <Tabs tabs={statusTabs} activeTab={status || 'all'} buildHref={statusHref} />

      <FilterToolbar
        action="/sellers"
        resetHref={clearSearchHref}
        hiddenFields={
          <>
            {status ? <input type="hidden" name="status" value={status} /> : null}
            {limit !== 20 ? <input type="hidden" name="limit" value={limit} /> : null}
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
              placeholder="Name, business, phone or email"
              className="input-base w-full"
            />
          </>
        }
        submitLabel="Search"
      />

      <DataTable
        data={sellers.items}
        getRowKey={(seller) => seller.id}
        resultCount={`${total} ${total === 1 ? 'seller' : 'sellers'}`}
        rowTone={(seller) => (seller.sellerStatus === 'pending' ? 'warning' : null)}
        emptyState={
          search ? (
            <EmptyState
              title="No sellers match this search"
              action={
                <Link href={clearSearchHref} className="btn-ghost">
                  Clear search
                </Link>
              }
            />
          ) : (
            <EmptyState title="No sellers" />
          )
        }
        footer={
          <QueryPagination
            page={sellers.pagination.page}
            totalPages={sellers.pagination.totalPages}
            totalItems={total}
            pageSize={limit}
            params={queryParams}
          />
        }
        columns={[
          {
            key: 'seller',
            header: 'Seller',
            className: 'min-w-[12rem]',
            render: (seller) => (
              <div>
                <SellerName id={seller.id} businessName={seller.businessName} username={seller.username} />
              </div>
            ),
          },
          {
            key: 'phone',
            header: 'Phone',
            priority: 'tertiary',
            className: 'whitespace-nowrap',
            render: (seller) => [seller.countryCode, seller.phone].filter(Boolean).join(' ') || EMPTY_VALUE,
          },
          {
            key: 'products',
            header: 'Products',
            priority: 'secondary',
            className: 'text-right',
            render: (seller) => seller.productCount ?? EMPTY_VALUE,
          },
          {
            key: 'status',
            header: 'Status',
            render: (seller) => <StatusBadge status={seller.sellerStatus === 'active' ? 'approved' : seller.sellerStatus} />,
          },
          {
            key: 'joined',
            header: 'Joined',
            priority: 'secondary',
            className: 'whitespace-nowrap',
            render: (seller) => formatShortDate(seller.createdAt),
          },
          // Only pending rows get quick actions: the list can't tell a suspended seller from a rejected one.
          ...(hasPending
            ? [
                {
                  key: 'actions',
                  header: 'Actions',
                  priority: 'action' as const,
                  render: (seller: (typeof sellers.items)[number]) =>
                    seller.sellerStatus === 'pending' ? <SellerStatusActions seller={seller} compact /> : null,
                },
              ]
            : []),
        ]}
      />
    </>
  );
};

export default SellersPage;
