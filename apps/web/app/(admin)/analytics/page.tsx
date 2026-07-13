import Link from 'next/link';

import { DataTable } from '../../../components/DataTable';
import { EmptyState } from '../../../components/EmptyState';
import { PageHeader } from '../../../components/PageHeader';
import { QueryPagination } from '../../../components/QueryPagination';
import { fetchContentPerformance, type ContentPerformanceParams } from '../../../lib/admin-data';
import { formatCurrency } from '../../../lib/admin-api';

const TABS: ContentPerformanceParams['tab'][] = ['reels', 'live', 'bargains', 'products'];
const TIME_RANGES = ['today', 'week', 'month', 'year'];
const TAB_LABELS: Record<ContentPerformanceParams['tab'], string> = {
  reels: 'Reels',
  live: 'Live sessions',
  bargains: 'Bargains',
  products: 'Product pages',
};

type AnalyticsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const AnalyticsPage = async ({ searchParams }: AnalyticsPageProps) => {
  const resolved = (await searchParams) ?? {};
  const requestedTab = typeof resolved.tab === 'string' ? resolved.tab : 'reels';
  const activeTab: ContentPerformanceParams['tab'] = TABS.includes(
    requestedTab as ContentPerformanceParams['tab'],
  )
    ? (requestedTab as ContentPerformanceParams['tab'])
    : 'reels';

  const requestedTimeRange = typeof resolved.timeRange === 'string' ? resolved.timeRange : 'week';
  const activeTimeRange = TIME_RANGES.includes(requestedTimeRange) ? requestedTimeRange : 'week';
  const sortBy = typeof resolved.sortBy === 'string' ? resolved.sortBy : 'revenue';
  const page = Number(resolved.page) > 0 ? Number(resolved.page) : 1;

  const result = await fetchContentPerformance({
    tab: activeTab,
    sortBy,
    timeRange: activeTimeRange,
    page,
    limit: 20,
  });

  const queryParams = { tab: activeTab, sortBy, timeRange: activeTimeRange };

  return (
    <section className="space-y-5">
      <PageHeader
        eyebrow="Analytics"
        title="Content Performance"
        description="Revenue and orders attributed to reels, live sessions, bargains, and product pages."
        tone="catalog"
        legend={
          <>
            {TABS.map((tab) => (
              <Link
                key={tab}
                href={`/analytics?tab=${tab}&sortBy=${sortBy}&timeRange=${activeTimeRange}`}
                className={activeTab === tab ? 'filter-chip-active' : 'filter-chip'}
              >
                {TAB_LABELS[tab]}
              </Link>
            ))}
          </>
        }
        actions={
          <>
            {TIME_RANGES.map((range) => (
              <Link
                key={range}
                href={`/analytics?tab=${activeTab}&sortBy=${sortBy}&timeRange=${range}`}
                className={activeTimeRange === range ? 'btn-primary px-3 text-xs' : 'btn-ghost px-3 text-xs'}
              >
                {range}
              </Link>
            ))}
          </>
        }
      />

      <DataTable
        data={result.items}
        getRowKey={(item) => item.id || item.label}
        title={TAB_LABELS[activeTab]}
        description={`Ranked by ${sortBy} for the selected time range.`}
        tone="catalog"
        density="compact"
        resultCount={`Page ${result.pagination.page} of ${result.pagination.totalPages}`}
        emptyState={
          <EmptyState
            title="No content performance data"
            description="No records were returned for this tab and time range."
          />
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
            key: 'label',
            header: TAB_LABELS[activeTab],
            className: 'min-w-[220px]',
            priority: 'primary',
            render: (item) => <span className="font-semibold text-primary">{item.label}</span>,
          },
          {
            key: 'orders',
            header: 'Orders',
            className: 'min-w-[100px]',
            priority: 'secondary',
            render: (item) => <span className="text-sm text-primary">{item.orders}</span>,
          },
          {
            key: 'revenue',
            header: 'Revenue',
            className: 'min-w-[140px]',
            priority: 'secondary',
            render: (item) => <span className="text-sm text-primary">{formatCurrency(item.revenue)}</span>,
          },
          {
            key: 'views',
            header: 'Views',
            className: 'min-w-[100px]',
            priority: 'tertiary',
            render: (item) => <span className="text-sm text-secondary">{item.views}</span>,
          },
          {
            key: 'conversion',
            header: 'Conversion',
            className: 'min-w-[120px]',
            priority: 'tertiary',
            render: (item) => (
              <span className="text-sm text-secondary">{item.conversionRate.toFixed(1)}%</span>
            ),
          },
        ]}
      />
    </section>
  );
};

export default AnalyticsPage;
