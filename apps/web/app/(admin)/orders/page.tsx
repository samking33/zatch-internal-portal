import Link from 'next/link';

import { DataTable } from '../../../components/DataTable';
import { EmptyState } from '../../../components/EmptyState';
import { FilterToolbar } from '../../../components/FilterToolbar';
import { PageHeader } from '../../../components/PageHeader';
import { QueryPagination } from '../../../components/QueryPagination';
import { SellerName } from '../../../components/SellerName';
import { StatusBadge, formatStatus } from '../../../components/StatusBadge';
import {
  ORDER_STATUSES,
  ORDER_TYPES,
  PAYMENT_STATUSES,
  type SearchParams,
  buildHref,
  compactParams,
  readDate,
  readEnum,
  readObjectId,
  readSearch,
} from '../../../features/orders/filters';
import { fetchOrderPage, fetchSellerDetail } from '../../../lib/admin-data';
import { ORDER_SOURCES, formatCurrency } from '../../../lib/admin-api';
import { EMPTY_VALUE, clampLimit, clampPage, escapeRegex, formatFullDateTime } from '../../../lib/format';

type OrdersPageProps = {
  searchParams: Promise<SearchParams>;
};

const OrdersPage = async ({ searchParams }: OrdersPageProps) => {
  const params = (await searchParams) ?? {};
  const page = clampPage(typeof params.page === 'string' ? params.page : undefined);
  const limit = clampLimit(typeof params.limit === 'string' ? params.limit : undefined);
  const sellerId = readObjectId(params, 'sellerId');
  const status = readEnum(params, 'status', ORDER_STATUSES);
  const source = readEnum(params, 'source', ORDER_SOURCES);
  // The seller route upstream only supports status and source.
  const paymentStatus = sellerId ? '' : readEnum(params, 'paymentStatus', PAYMENT_STATUSES);
  const orderType = sellerId ? '' : readEnum(params, 'orderType', ORDER_TYPES);
  const startDate = sellerId ? '' : readDate(params, 'startDate');
  const endDate = sellerId ? '' : readDate(params, 'endDate');
  const search = sellerId ? '' : readSearch(params);

  const filters = { sellerId, status, source, paymentStatus, orderType, startDate, endDate, search };
  const queryParams = compactParams({ ...filters, limit: limit === 20 ? '' : String(limit) });

  const [result, seller] = await Promise.all([
    fetchOrderPage({
      ...compactParams({ ...filters, search: escapeRegex(search) }),
      page,
      limit,
    }).catch(() => null),
    sellerId ? fetchSellerDetail(sellerId).catch(() => null) : null,
  ]);

  const hasFilters = Object.values(filters).some(Boolean);
  const counts = result && !sellerId ? result.summary.counts : {};
  const totalCount = Object.values(counts).reduce((sum, count) => sum + count, 0);
  // Counts are all-time and ignore filters, so only show numbers when nothing else narrows the list.
  const showCounts = !search && !source && !paymentStatus && !orderType && !startDate && !endDate;
  const statusHref = (value: string) => buildHref('/orders', { ...queryParams, status: value });
  const sellerLabel = seller ? seller.businessName || seller.username || sellerId : sellerId;

  return (
    <>
      <PageHeader title="Orders" />

      <FilterToolbar
        action="/orders"
        resetHref="/orders"
        hiddenFields={
          <>
            {limit !== 20 ? <input type="hidden" name="limit" value={limit} /> : null}
            {sellerId ? <input type="hidden" name="sellerId" value={sellerId} /> : null}
            {status && !sellerId ? <input type="hidden" name="status" value={status} /> : null}
          </>
        }
        search={
          sellerId ? undefined : (
            <>
              <label htmlFor="order-search" className="field-label">
                Search
              </label>
              <input
                id="order-search"
                type="search"
                name="search"
                maxLength={100}
                defaultValue={search}
                placeholder="Order number, city or phone"
                className="input-base w-full"
              />
            </>
          )
        }
        primaryFilters={
          <>
            {/* The status chips below replace this select, except on a seller's orders (no counts there). */}
            {sellerId ? (
              <div>
                <label htmlFor="order-status" className="field-label">
                  Status
                </label>
                <select id="order-status" name="status" defaultValue={status} className="select-base w-full sm:w-44">
                  <option value="">All</option>
                  {ORDER_STATUSES.map((value) => (
                    <option key={value} value={value}>
                      {formatStatus(value)}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
            <div>
              <label htmlFor="order-source" className="field-label">
                Source
              </label>
              <select id="order-source" name="source" defaultValue={source} className="select-base w-full sm:w-36">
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
        secondaryFilters={
          sellerId ? undefined : (
            <>
              <div>
                <label htmlFor="order-payment" className="field-label">
                  Payment
                </label>
                <select id="order-payment" name="paymentStatus" defaultValue={paymentStatus} className="select-base w-full">
                  <option value="">All</option>
                  {PAYMENT_STATUSES.map((value) => (
                    <option key={value} value={value}>
                      {formatStatus(value)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="order-type" className="field-label">
                  Type
                </label>
                <select id="order-type" name="orderType" defaultValue={orderType} className="select-base w-full">
                  <option value="">All</option>
                  {ORDER_TYPES.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="order-from" className="field-label">
                  From
                </label>
                <input id="order-from" type="date" name="startDate" defaultValue={startDate} className="input-base w-full" />
              </div>
              <div>
                <label htmlFor="order-to" className="field-label">
                  To
                </label>
                <input
                  id="order-to"
                  type="date"
                  name="endDate"
                  min={startDate || undefined}
                  defaultValue={endDate}
                  className="input-base w-full"
                />
              </div>
            </>
          )
        }
        quickFilters={
          sellerId ? (
            <Link
              href={buildHref('/orders', { ...queryParams, sellerId: '' })}
              className="filter-chip-active"
              aria-label={`Remove seller filter ${sellerLabel}`}
            >
              Seller: {sellerLabel}
              <span aria-hidden="true">×</span>
            </Link>
          ) : totalCount > 0 ? (
            <>
              <Link
                href={statusHref('')}
                aria-current={status === '' ? 'page' : undefined}
                className={status === '' ? 'filter-chip-active' : 'filter-chip'}
              >
                All{showCounts ? ` ${totalCount}` : ''}
              </Link>
              {ORDER_STATUSES.filter((value) => (counts[value] ?? 0) > 0 || value === status).map((value) => (
                <Link
                  key={value}
                  href={statusHref(value)}
                  aria-current={status === value ? 'page' : undefined}
                  className={status === value ? 'filter-chip-active' : 'filter-chip'}
                >
                  {formatStatus(value)}
                  {showCounts ? ` ${counts[value] ?? 0}` : ''}
                </Link>
              ))}
            </>
          ) : undefined
        }
      />

      {result === null ? (
        <div className="card-shell card-padding flex flex-wrap items-center justify-between gap-3">
          <p role="alert" className="text-sm text-primary">
            Couldn&apos;t load orders.
          </p>
          <Link href={buildHref('/orders', { ...queryParams, page: String(page) })} className="btn-ghost">
            Retry
          </Link>
        </div>
      ) : (
        <DataTable
          data={result.items}
          getRowKey={(order) => order.id}
          resultCount={`${result.pagination.total} ${result.pagination.total === 1 ? 'order' : 'orders'}`}
          emptyState={
            hasFilters ? (
              <EmptyState
                title="No orders match these filters"
                action={
                  <Link href="/orders" className="btn-ghost">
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
              page={result.pagination.page}
              totalPages={result.pagination.totalPages}
              totalItems={result.pagination.total}
              // The seller route's pagination has no limit, so use the one requested.
              pageSize={limit}
              params={queryParams}
            />
          }
          columns={[
            {
              key: 'order',
              header: 'Order',
              className: 'whitespace-nowrap',
              render: (order) => (
                <Link href={`/orders/${order.id}`} className="link font-medium">
                  {order.orderId}
                </Link>
              ),
            },
            {
              key: 'buyer',
              header: 'Buyer',
              priority: 'tertiary',
              render: (order) => order.buyerName || EMPTY_VALUE,
            },
            {
              key: 'seller',
              header: 'Seller',
              priority: 'secondary',
              render: (order) =>
                order.sellerId ? (
                  <SellerName id={order.sellerId} businessName={order.sellerBusinessName} username={order.sellerName} />
                ) : (
                  // Multi-seller orders have no top-level seller.
                  EMPTY_VALUE
                ),
            },
            {
              key: 'total',
              header: 'Total',
              className: 'whitespace-nowrap text-right tabular-nums',
              headerClassName: 'text-right',
              render: (order) => formatCurrency(order.total),
            },
            {
              key: 'payment',
              header: 'Payment',
              priority: 'secondary',
              render: (order) => (
                <div className="flex flex-col items-start gap-1">
                  {order.paymentStatus ? <StatusBadge status={order.paymentStatus} /> : EMPTY_VALUE}
                  {order.orderType ? <span className="text-xs text-secondary">{order.orderType}</span> : null}
                </div>
              ),
            },
            {
              key: 'status',
              header: 'Status',
              render: (order) => <StatusBadge status={order.status} />,
            },
            {
              key: 'source',
              header: 'Source',
              priority: 'tertiary',
              render: (order) => (order.orderSource ? formatStatus(order.orderSource) : EMPTY_VALUE),
            },
            {
              key: 'created',
              header: 'Created',
              priority: 'tertiary',
              className: 'whitespace-nowrap text-secondary',
              render: (order) => formatFullDateTime(order.createdAt),
            },
          ]}
        />
      )}
    </>
  );
};

export default OrdersPage;
