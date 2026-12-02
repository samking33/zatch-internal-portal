import Link from 'next/link';

import { DataTable } from '../../../../components/DataTable';
import { EmptyState } from '../../../../components/EmptyState';
import { MetricStrip } from '../../../../components/MetricStrip';
import { PageHeader } from '../../../../components/PageHeader';
import { SellerName } from '../../../../components/SellerName';
import { StatusBadge, formatStatus } from '../../../../components/StatusBadge';
import { ORDER_STATUSES, type SearchParams, readEnum } from '../../../../features/orders/filters';
import { fetchOrderStats } from '../../../../lib/admin-data';
import { ORDER_SOURCES, type OrderConversion, type OrderSource, formatCurrency } from '../../../../lib/admin-api';
import { EMPTY_VALUE } from '../../../../lib/format';

type OrderInsightsPageProps = {
  searchParams: Promise<SearchParams>;
};

const TIME_RANGES = ['today', 'week', 'month', 'year'] as const;

const RANGE_LABELS: Record<(typeof TIME_RANGES)[number], string> = {
  today: 'Today',
  week: 'Last 7 days',
  month: 'This month',
  year: 'This year',
};

const formatCount = (value: number) => value.toLocaleString('en-IN');

// Conversion rate and its base, for the sources the backend can measure.
const conversionFor = (source: OrderSource, conversion: OrderConversion): { rate: number | null; base: string } | null => {
  switch (source) {
    case 'live':
      return { rate: conversion.live.rate, base: `${formatCount(conversion.live.viewers)} viewers` };
    case 'reel':
      return { rate: conversion.reel.rate, base: `${formatCount(conversion.reel.views)} views` };
    case 'bargain':
      return { rate: conversion.bargain.rate, base: `${formatCount(conversion.bargain.initiated)} bargains` };
    default:
      return null;
  }
};

const OrderInsightsPage = async ({ searchParams }: OrderInsightsPageProps) => {
  const params = (await searchParams) ?? {};
  // Same default as the backend.
  const timeRange = readEnum(params, 'timeRange', TIME_RANGES) || 'week';

  const stats = await fetchOrderStats({ timeRange }).catch(() => null);

  if (!stats) {
    return (
      <>
        <PageHeader title="Insights" />
        <div className="card-shell card-padding flex flex-wrap items-center justify-between gap-3">
          <p role="alert" className="text-sm text-primary">
            Couldn&apos;t load insights.
          </p>
          <Link href={`/orders/insights?timeRange=${timeRange}`} className="btn-ghost">
            Retry
          </Link>
        </div>
      </>
    );
  }

  const sourceRows = ORDER_SOURCES.map((source) => ({
    source,
    ...stats.bySource[source],
    conversion: conversionFor(source, stats.conversion),
  }));
  const statusRows = ORDER_STATUSES.map((status) => ({ status, count: stats.statusBreakdown[status] ?? 0 })).filter(
    (row) => row.count > 0,
  );

  return (
    <>
      <PageHeader title="Insights" />

      <nav aria-label="Time range" className="flex flex-wrap gap-2">
        {TIME_RANGES.map((range) => (
          <Link
            key={range}
            href={`/orders/insights?timeRange=${range}`}
            aria-current={timeRange === range ? 'page' : undefined}
            className={timeRange === range ? 'filter-chip-active' : 'filter-chip'}
          >
            {RANGE_LABELS[range]}
          </Link>
        ))}
      </nav>

      <MetricStrip
        items={[
          { label: 'Orders', value: stats.totalOrders },
          { label: 'Revenue', value: formatCurrency(stats.totalRevenue) },
          { label: 'Paid revenue', value: formatCurrency(stats.paidRevenue) },
          { label: 'Paid revenue, all time', value: formatCurrency(stats.allTimeTotalRevenue) },
        ]}
      />

      <DataTable
        title="By source"
        data={sourceRows}
        getRowKey={(row) => row.source}
        columns={[
          {
            key: 'source',
            header: 'Source',
            render: (row) => (
              <Link href={`/orders?source=${row.source}`} className="link">
                {formatStatus(row.source)}
              </Link>
            ),
          },
          { key: 'orders', header: 'Orders', className: 'tabular-nums', render: (row) => row.orders },
          {
            key: 'revenue',
            header: 'Revenue',
            priority: 'secondary',
            className: 'whitespace-nowrap text-right tabular-nums',
            headerClassName: 'text-right',
            render: (row) => formatCurrency(row.revenue),
          },
          {
            key: 'paid',
            header: 'Paid revenue',
            className: 'whitespace-nowrap text-right tabular-nums',
            headerClassName: 'text-right',
            render: (row) => formatCurrency(row.paidRevenue),
          },
          {
            key: 'conversion',
            header: 'Conversion',
            priority: 'secondary',
            className: 'whitespace-nowrap text-right tabular-nums',
            headerClassName: 'text-right',
            render: (row) =>
              row.conversion && row.conversion.rate !== null ? (
                <>
                  {row.conversion.rate}%<span className="block text-xs text-secondary">of {row.conversion.base}</span>
                </>
              ) : (
                EMPTY_VALUE
              ),
          },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <DataTable
          title="Top sellers, all time"
          data={stats.topSellers}
          getRowKey={(seller) => seller.id || seller.username}
          emptyState={<EmptyState title="No paid orders" />}
          columns={[
            {
              key: 'seller',
              header: 'Seller',
              render: (seller) => (
                <SellerName id={seller.id} businessName={seller.businessName} username={seller.username} />
              ),
            },
            {
              key: 'orders',
              header: 'Paid orders',
              className: 'tabular-nums',
              render: (seller) =>
                seller.id ? (
                  <Link href={`/orders?sellerId=${seller.id}`} className="link">
                    {seller.orderCount}
                  </Link>
                ) : (
                  seller.orderCount
                ),
            },
            {
              key: 'revenue',
              header: 'Revenue',
              className: 'whitespace-nowrap text-right tabular-nums',
              headerClassName: 'text-right',
              render: (seller) => formatCurrency(seller.totalRevenue),
            },
          ]}
        />

        <DataTable
          title="Status, all time"
          data={statusRows}
          getRowKey={(row) => row.status}
          emptyState={<EmptyState title="No orders" />}
          columns={[
            { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
            {
              key: 'count',
              header: 'Orders',
              className: 'text-right tabular-nums',
              headerClassName: 'text-right',
              render: (row) => (
                <Link href={`/orders?status=${row.status}`} className="link">
                  {row.count}
                </Link>
              ),
            },
          ]}
        />
      </div>
    </>
  );
};

export default OrderInsightsPage;
