import Link from 'next/link';

import { DataTable } from '../../components/DataTable';
import { EmptyState } from '../../components/EmptyState';
import { FilterToolbar } from '../../components/FilterToolbar';
import { QueryPagination } from '../../components/QueryPagination';
import { StatusBadge, formatStatus } from '../../components/StatusBadge';
import { ORDER_SOURCES, formatCurrency } from '../../lib/admin-api';
import { fetchOrderPage } from '../../lib/admin-data';
import { EMPTY_VALUE, formatShortDate } from '../../lib/format';
import { ORDER_STATUSES } from '../orders/filters';

const PAGE_SIZE = 20;

type SellerOrdersProps = {
  sellerId: string;
  status: string;
  source: string;
  page: number;
};

export const SellerOrders = async ({ sellerId, status, source, page }: SellerOrdersProps) => {
  const baseHref = `/sellers/${sellerId}`;
  let orders: Awaited<ReturnType<typeof fetchOrderPage>>;

  try {
    orders = await fetchOrderPage({ sellerId, status, source, page, limit: PAGE_SIZE });
  } catch {
    return (
      <p role="alert" className="card-shell card-padding text-sm text-secondary">
        Couldn&apos;t load orders.
      </p>
    );
  }

  const queryParams: Record<string, string> = { tab: 'orders' };
  if (status) queryParams.status = status;
  if (source) queryParams.source = source;
  const filtered = Boolean(status || source);
  const total = orders.pagination.total;

  return (
    <>
      <FilterToolbar
        action={baseHref}
        resetHref={`${baseHref}?tab=orders`}
        hiddenFields={<input type="hidden" name="tab" value="orders" />}
        primaryFilters={
          <>
            <div>
              <label htmlFor="order-status" className="field-label">
                Status
              </label>
              <select id="order-status" name="status" defaultValue={status} className="select-base w-full">
                <option value="">All</option>
                {ORDER_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {formatStatus(value)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="order-source" className="field-label">
                Source
              </label>
              <select id="order-source" name="source" defaultValue={source} className="select-base w-full">
                <option value="">All</option>
                {ORDER_SOURCES.map((value) => (
                  <option key={value} value={value}>
                    {formatStatus(value)}
                  </option>
                ))}
              </select>
            </div>
          </>
        }
      />

      <DataTable
        data={orders.items}
        getRowKey={(order) => order.id}
        resultCount={`${total} ${total === 1 ? 'order' : 'orders'}`}
        emptyState={
          filtered ? (
            <EmptyState
              title="No orders match these filters"
              action={
                <Link href={`${baseHref}?tab=orders`} className="btn-ghost">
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
            totalItems={total}
            // The seller orders route omits `limit` from its pagination.
            pageSize={PAGE_SIZE}
            params={queryParams}
          />
        }
        columns={[
          {
            key: 'order',
            header: 'Order',
            render: (order) => (
              <Link href={`/orders/${order.id}`} className="link">
                {order.orderId}
              </Link>
            ),
          },
          {
            key: 'buyer',
            header: 'Buyer',
            priority: 'secondary',
            render: (order) => order.buyerName,
          },
          {
            key: 'source',
            header: 'Source',
            priority: 'tertiary',
            render: (order) => (order.orderSource ? formatStatus(order.orderSource) : EMPTY_VALUE),
          },
          {
            key: 'status',
            header: 'Status',
            render: (order) => <StatusBadge status={order.status} />,
          },
          {
            key: 'payment',
            header: 'Payment',
            priority: 'tertiary',
            render: (order) => (order.paymentStatus ? <StatusBadge status={order.paymentStatus} /> : EMPTY_VALUE),
          },
          {
            key: 'total',
            header: 'Total',
            className: 'text-right',
            render: (order) => formatCurrency(order.total),
          },
          {
            key: 'created',
            header: 'Date',
            priority: 'secondary',
            className: 'whitespace-nowrap',
            render: (order) => formatShortDate(order.createdAt),
          },
        ]}
      />
    </>
  );
};
