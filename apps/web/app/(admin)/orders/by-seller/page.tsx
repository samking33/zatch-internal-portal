import Link from 'next/link';

import { DataTable } from '../../../../components/DataTable';
import { EmptyState } from '../../../../components/EmptyState';
import { MetricStrip } from '../../../../components/MetricStrip';
import { PageHeader } from '../../../../components/PageHeader';
import { StatusBadge } from '../../../../components/StatusBadge';
import { SellerClearedAction } from '../../../../features/orders/SellerClearedAction';
import { fetchOrdersGroupedBySeller, fetchOrdersV1 } from '../../../../lib/admin-data';
import { formatCurrency } from '../../../../lib/admin-api';
import { formatRelativeTime } from '../../../../lib/format';

const SellerOrdersPage = async () => {
  const [groups, allOrders] = await Promise.all([
    fetchOrdersGroupedBySeller().catch(() => []),
    fetchOrdersV1({ limit: 1 }).catch(() => ({
      items: [],
      pagination: { page: 1, limit: 1, total: 0, totalPages: 1 },
      stats: {},
    })),
  ]);

  const clearedCount = groups.filter((g) => g.isCleared).length;
  const unclearedCount = groups.length - clearedCount;
  const totalOrdersInGroups = groups.reduce((sum, g) => sum + g.orderCount, 0);
  const totalOrdersFromApi = allOrders.pagination.total;

  return (
    <section className="space-y-5">
      <PageHeader
        eyebrow="Fulfillment"
        title="Seller Orders"
        description="Orders grouped by seller. Mark sellers as cleared once their orders have been financially reconciled."
        tone="fulfillment"
        legend={
          <>
            <span className="filter-chip-active">Grouped by seller</span>
            <span className="filter-chip">Cleared status tracks financial reconciliation</span>
          </>
        }
        actions={
          <>
            <Link href="/orders" className="btn-ghost px-4">
              Order ledger
            </Link>
            <Link href="/orders/insights?timeRange=month" className="btn-primary px-4">
              Order insights
            </Link>
          </>
        }
        insight={
          <div className="action-band w-full min-w-[280px]">
            <div className="chart-meta text-[color:var(--metric-brand)]">Reconciliation posture</div>
            <div className="mt-3 flex items-end justify-between gap-4">
              <div>
                <div className="text-3xl font-semibold tracking-[-0.04em] text-primary">
                  {unclearedCount}
                </div>
                <div className="mt-2 text-sm text-secondary">
                  sellers have uncleared orders pending reconciliation
                </div>
              </div>
              <span className="command-badge">{clearedCount} cleared</span>
            </div>
          </div>
        }
      />

      <MetricStrip
        items={[
          {
            label: 'Seller groups',
            value: groups.length,
            helper: `${totalOrdersFromApi || totalOrdersInGroups} total orders on record`,
            tone: 'brand',
          },
          {
            label: 'Cleared',
            value: clearedCount,
            helper: 'Sellers fully reconciled',
            tone: 'positive',
          },
          {
            label: 'Uncleared',
            value: unclearedCount,
            helper: 'Awaiting reconciliation',
            tone: 'warning',
          },
          {
            label: 'Orders in groups',
            value: totalOrdersInGroups,
            helper: 'Across all seller groups',
            tone: 'neutral',
          },
        ]}
      />

      <DataTable
        data={groups}
        getRowKey={(item) => item.sellerId}
        title="Seller order groups"
        description="Orders grouped by seller from the grouped-by-seller endpoint. Toggle cleared status to record financial reconciliation."
        tone="fulfillment"
        legend={
          <>
            <span className="filter-chip-active">Green rows are cleared</span>
            <span className="filter-chip">Amber rows are awaiting reconciliation</span>
          </>
        }
        resultCount={`${groups.length} seller groups`}
        density="compact"
        stickyLastColumn
        rowTone={(item) => (item.isCleared ? 'success' : 'warning')}
        secondaryContent={(item) => (
          <div className="table-secondary-row grid gap-2 text-sm text-secondary md:grid-cols-3">
            <span>
              {[item.phone].filter(Boolean).join(' ') || 'Phone unavailable'}
            </span>
            <span>{item.email || 'No email on record'}</span>
            <span>
              {item.clearedAt
                ? `Cleared ${formatRelativeTime(item.clearedAt)}`
                : 'Not yet cleared'}
            </span>
          </div>
        )}
        emptyState={
          <EmptyState
            title="No seller order groups returned"
            description="The grouped-by-seller endpoint did not return any data. Check the upstream API or try again."
          />
        }
        columns={[
          {
            key: 'seller',
            header: 'Seller',
            className: 'min-w-[260px]',
            priority: 'primary',
            render: (item) => (
              <div>
                <div className="font-semibold text-primary">{item.sellerName}</div>
                <div className="mt-1 text-xs text-secondary">{item.businessName}</div>
              </div>
            ),
          },
          {
            key: 'orders',
            header: 'Orders',
            className: 'min-w-[110px]',
            priority: 'secondary',
            render: (item) => (
              <span className="text-sm text-primary">{item.orderCount}</span>
            ),
          },
          {
            key: 'amount',
            header: 'Total amount',
            className: 'min-w-[150px]',
            priority: 'secondary',
            render: (item) => (
              <span className="text-sm text-primary">{formatCurrency(item.totalAmount)}</span>
            ),
          },
          {
            key: 'cleared',
            header: 'Cleared',
            className: 'min-w-[120px]',
            priority: 'secondary',
            render: (item) => (
              <StatusBadge status={item.isCleared ? 'cleared' : 'uncleared'} />
            ),
          },
          {
            key: 'actions',
            header: 'Actions',
            className: 'min-w-[220px]',
            priority: 'action',
            render: (item) => (
              <div className="flex items-center justify-end gap-2">
                <SellerClearedAction
                  sellerId={item.sellerId}
                  sellerName={item.sellerName}
                  isCleared={item.isCleared}
                  layout="compact"
                />
                <Link
                  href={`/orders?sellerId=${item.sellerId}`}
                  className="btn-ghost px-3 text-xs"
                >
                  View orders
                </Link>
              </div>
            ),
          },
        ]}
      />
    </section>
  );
};

export default SellerOrdersPage;
