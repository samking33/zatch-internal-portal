import Link from 'next/link';

import { DataTable } from '../../../components/DataTable';
import { EmptyState } from '../../../components/EmptyState';
import { FilterToolbar } from '../../../components/FilterToolbar';
import { MetricStrip } from '../../../components/MetricStrip';
import { PageHeader } from '../../../components/PageHeader';
import { QueryPagination } from '../../../components/QueryPagination';
import { StatusBadge, formatStatus } from '../../../components/StatusBadge';
import {
  ORDER_STATUSES,
  SHIPPING_LOCKED_STATUSES,
  type SearchParams,
  buildHref,
  compactParams,
  readDate,
  readEnum,
  readSearch,
} from '../../../features/orders/filters';
import { BulkShippingEditor } from '../../../features/shipping/BulkShippingEditor';
import { fetchOrderPage, fetchShippingStats } from '../../../lib/admin-data';
import { formatCurrency } from '../../../lib/admin-api';
import { clampPage, escapeRegex } from '../../../lib/format';

type ShippingPageProps = {
  searchParams: Promise<SearchParams>;
};

const EDITABLE_STATUSES = ORDER_STATUSES.filter((status) => !SHIPPING_LOCKED_STATUSES.includes(status));
// One page is one bulk request; upstream accepts at most 50 orders.
const PAGE_SIZE = 50;

const ShippingPage = async ({ searchParams }: ShippingPageProps) => {
  const params = (await searchParams) ?? {};
  const page = clampPage(typeof params.page === 'string' ? params.page : undefined);
  const status = readEnum(params, 'status', EDITABLE_STATUSES);
  const search = readSearch(params);
  const startDate = readDate(params, 'startDate');
  const endDate = readDate(params, 'endDate');

  const filters = { status, search, startDate, endDate };
  const queryParams = compactParams(filters);
  const dateRange = compactParams({ startDate, endDate });

  const [stats, orders] = await Promise.all([
    fetchShippingStats(dateRange).catch(() => null),
    fetchOrderPage({ ...compactParams({ ...filters, search: escapeRegex(search) }), page, limit: PAGE_SIZE }).catch(
      () => null,
    ),
  ]);
  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <>
      <PageHeader title="Shipping" />

      {stats ? (
        <MetricStrip
          items={[
            { label: 'Shipping collected', value: formatCurrency(stats.totalShippingCollected) },
            { label: 'Average', value: formatCurrency(stats.averageShipping), helper: `Max ${formatCurrency(stats.maxShipping)}` },
            { label: 'Orders', value: stats.totalOrders },
            { label: 'Free shipping', value: stats.freeShippingOrders },
          ]}
        />
      ) : (
        <p role="alert" className="card-shell card-padding text-sm text-primary">
          Couldn&apos;t load shipping totals.
        </p>
      )}

      <FilterToolbar
        action="/shipping"
        resetHref="/shipping"
        search={
          <>
            <label htmlFor="shipping-search" className="field-label">
              Search
            </label>
            <input
              id="shipping-search"
              type="search"
              name="search"
              maxLength={100}
              defaultValue={search}
              placeholder="Order number, city or phone"
              className="input-base w-full"
            />
          </>
        }
        primaryFilters={
          <>
            <div>
              <label htmlFor="shipping-status" className="field-label">
                Status
              </label>
              <select id="shipping-status" name="status" defaultValue={status} className="select-base w-full sm:w-44">
                <option value="">All</option>
                {EDITABLE_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {formatStatus(value)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="shipping-from" className="field-label">
                From
              </label>
              <input id="shipping-from" type="date" name="startDate" defaultValue={startDate} className="input-base w-full" />
            </div>
            <div>
              <label htmlFor="shipping-to" className="field-label">
                To
              </label>
              <input
                id="shipping-to"
                type="date"
                name="endDate"
                min={startDate || undefined}
                defaultValue={endDate}
                className="input-base w-full"
              />
            </div>
          </>
        }
      />

      {orders === null ? (
        <div className="card-shell card-padding flex flex-wrap items-center justify-between gap-3">
          <p role="alert" className="text-sm text-primary">
            Couldn&apos;t load orders.
          </p>
          <Link href={buildHref('/shipping', { ...queryParams, page: String(page) })} className="btn-ghost">
            Retry
          </Link>
        </div>
      ) : (
        <BulkShippingEditor
          orders={orders.items.map((order) => ({
            id: order.id,
            orderNumber: order.orderId,
            status: order.status,
            buyerName: order.buyerName,
            shipping: order.shipping,
            total: order.total,
            locked: SHIPPING_LOCKED_STATUSES.includes(order.status),
          }))}
          resultCount={`${orders.pagination.total} ${orders.pagination.total === 1 ? 'order' : 'orders'}`}
          emptyState={
            hasFilters ? (
              <EmptyState
                title="No orders match these filters"
                action={
                  <Link href="/shipping" className="btn-ghost">
                    Clear filters
                  </Link>
                }
              />
            ) : (
              <EmptyState title="No orders" />
            )
          }
          footer={
            <QueryPagination
              page={orders.pagination.page}
              totalPages={orders.pagination.totalPages}
              totalItems={orders.pagination.total}
              pageSize={orders.pagination.limit}
              params={queryParams}
            />
          }
        />
      )}

      {stats && stats.byStatus.length > 0 ? (
        <DataTable
          title="By status"
          data={stats.byStatus}
          getRowKey={(row) => row.status}
          columns={[
            { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
            { key: 'orders', header: 'Orders', className: 'tabular-nums', render: (row) => row.orderCount },
            {
              key: 'shipping',
              header: 'Shipping',
              className: 'whitespace-nowrap text-right tabular-nums',
              headerClassName: 'text-right',
              render: (row) => formatCurrency(row.totalShipping),
            },
          ]}
        />
      ) : null}
    </>
  );
};

export default ShippingPage;
