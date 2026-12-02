import Link from 'next/link';

import { DataTable } from '../../../components/DataTable';
import { EmptyState } from '../../../components/EmptyState';
import { PageHeader } from '../../../components/PageHeader';
import { QueryPagination } from '../../../components/QueryPagination';
import { Tabs } from '../../../components/Tabs';
import { fetchContentPerformance, type ContentPerformanceParams } from '../../../lib/admin-data';
import { formatCurrency } from '../../../lib/admin-api';
import { EMPTY_VALUE, clampPage } from '../../../lib/format';

type ContentTab = ContentPerformanceParams['tab'];

const RANGES = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'Last 7 days' },
  { key: 'month', label: 'This month' },
  { key: 'year', label: 'This year' },
] as const;

const CONTENT_TABS: { key: ContentTab; label: string }[] = [
  { key: 'reels', label: 'Reels' },
  { key: 'live', label: 'Live' },
  { key: 'bargains', label: 'Bargains' },
  { key: 'products', label: 'Products' },
];

const SORTS = [
  { key: 'orders', label: 'Orders' },
  { key: 'revenue', label: 'Revenue' },
  { key: 'views', label: 'Views' },
] as const;

const percent = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const formatRate = (rate: number | null) => (rate === null ? EMPTY_VALUE : `${percent.format(rate)}%`);

const pick = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.find((item) => item === value) ?? fallback;

type AnalyticsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const AnalyticsPage = async ({ searchParams }: AnalyticsPageProps) => {
  const resolved = (await searchParams) ?? {};
  const timeRange = pick(resolved.timeRange, RANGES.map((r) => r.key), 'week');
  const tab = pick(resolved.tab, CONTENT_TABS.map((t) => t.key), 'reels');
  const sortBy = pick(resolved.sortBy, SORTS.map((s) => s.key), 'orders');
  const page = clampPage(typeof resolved.page === 'string' ? resolved.page : undefined);

  const href = (next: Partial<{ timeRange: string; tab: string; sortBy: string }>) =>
    `/analytics?${new URLSearchParams({ timeRange, tab, sortBy, ...next }).toString()}`;

  const content = await fetchContentPerformance({ tab, sortBy, timeRange, page, limit: 20 }).catch(() => null);

  return (
    <>
      <PageHeader
        title="Analytics"
        actions={
          <>
            {RANGES.map((range) => (
              <Link
                key={range.key}
                href={href({ timeRange: range.key })}
                aria-current={range.key === timeRange ? 'page' : undefined}
                className={range.key === timeRange ? 'filter-chip-active' : 'filter-chip'}
              >
                {range.label}
              </Link>
            ))}
            {/* Orders by source live on Insights, so they are not repeated here. */}
            <Link href={`/orders/insights?timeRange=${timeRange}`} className="btn-ghost">
              Orders by source
            </Link>
          </>
        }
      />

      {content?.available ? (
        <section className="space-y-3">
          <Tabs tabs={CONTENT_TABS} activeTab={tab} buildHref={(key) => href({ tab: key })} />
          <DataTable
            title="Content"
            data={content.items}
            getRowKey={(item) => item.id || item.label}
            resultCount={`${content.pagination.total} items`}
            actions={SORTS.map((sort) => (
              <Link
                key={sort.key}
                href={href({ sortBy: sort.key })}
                aria-current={sort.key === sortBy ? 'page' : undefined}
                className={sort.key === sortBy ? 'filter-chip-active' : 'filter-chip'}
              >
                {sort.label}
              </Link>
            ))}
            emptyState={<EmptyState title="No data for this period" />}
            footer={
              <QueryPagination
                page={content.pagination.page}
                totalPages={content.pagination.totalPages}
                totalItems={content.pagination.total}
                pageSize={content.pagination.limit}
                params={{ timeRange, tab, sortBy }}
              />
            }
            columns={[
              {
                key: 'name',
                header: 'Name',
                render: (item) => (
                  <div className="min-w-0">
                    <div className="font-medium text-primary">{item.label}</div>
                    {item.sellerName ? <div className="text-xs text-secondary">{item.sellerName}</div> : null}
                  </div>
                ),
              },
              { key: 'orders', header: 'Orders', render: (item) => item.orders },
              {
                key: 'revenue',
                header: 'Revenue',
                priority: 'secondary',
                render: (item) => formatCurrency(item.revenue),
              },
              { key: 'views', header: 'Views', priority: 'tertiary', render: (item) => item.views },
              {
                key: 'conversion',
                header: 'Conversion',
                className: 'text-right',
                render: (item) => formatRate(item.conversionRate),
              },
            ]}
          />
        </section>
      ) : (
        <section className="card-shell card-padding">
          <h2 className="section-title">Content</h2>
          <p className="mt-1 text-sm text-secondary">
            {content ? 'Not available yet.' : "Couldn't load content."}
          </p>
        </section>
      )}
    </>
  );
};

export default AnalyticsPage;
