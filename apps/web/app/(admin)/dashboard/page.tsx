import Link from 'next/link';

import { DataTable } from '../../../components/DataTable';
import { EmptyState } from '../../../components/EmptyState';
import { MetricStrip } from '../../../components/MetricStrip';
import { PageHeader } from '../../../components/PageHeader';
import { StatusBadge } from '../../../components/StatusBadge';
import {
  fetchOrderPage,
  fetchOrderStats,
  fetchPayoutPage,
  fetchSellerPage,
} from '../../../lib/admin-data';
import { formatCurrency } from '../../../lib/admin-api';
import { EMPTY_VALUE, formatRelativeTime } from '../../../lib/format';

const SectionError = ({ title, message }: { title: string; message: string }) => (
  <section className="card-shell card-padding">
    <h2 className="section-title">{title}</h2>
    <p className="mt-1 text-sm text-secondary">{message}</p>
  </section>
);

const plural = (count: number, word: string) => `${count} ${count === 1 ? word : `${word}s`}`;

const viewAll = (href: string) => (
  <Link href={href} className="btn-ghost">
    View all
  </Link>
);

const DashboardPage = async () => {
  // Each section loads on its own so one failing request does not blank the page.
  const [sellers, payouts, recentOrders, refundOrders, today] = await Promise.allSettled([
    fetchSellerPage({ status: 'pending', limit: 5 }),
    fetchPayoutPage({ status: 'pending', limit: 5 }),
    fetchOrderPage({ limit: 5 }),
    // Cancelled but still marked paid = the refund has not gone through yet.
    fetchOrderPage({ status: 'cancelled', paymentStatus: 'paid', limit: 5 }),
    fetchOrderStats({ timeRange: 'today' }),
  ]);

  const payoutCounts = payouts.status === 'fulfilled' ? payouts.value.listStats.counts : null;

  return (
    <>
      <PageHeader title="Dashboard" />

      <MetricStrip
        items={[
          {
            label: 'Pending sellers',
            value: sellers.status === 'fulfilled' ? (sellers.value.counts.pending ?? 0) : EMPTY_VALUE,
          },
          {
            label: 'Orders today',
            value: today.status === 'fulfilled' ? today.value.totalOrders : EMPTY_VALUE,
          },
          {
            // Pending and approved payouts, as on the settlements page.
            label: 'To pay',
            value:
              payouts.status === 'fulfilled'
                ? formatCurrency(payouts.value.listStats.pendingAmount)
                : EMPTY_VALUE,
            ...(payoutCounts ? { helper: plural(payoutCounts.pending + payoutCounts.approved, 'payout') } : {}),
          },
          {
            label: 'Paid revenue, all time',
            value:
              recentOrders.status === 'fulfilled'
                ? formatCurrency(recentOrders.value.summary.revenue)
                : EMPTY_VALUE,
            ...(recentOrders.status === 'fulfilled'
              ? { helper: plural(recentOrders.value.summary.paidOrders, 'order') }
              : {}),
          },
        ]}
      />

      <div className="grid gap-4 xl:grid-cols-2">
        {sellers.status === 'fulfilled' ? (
          <DataTable
            title="Sellers to review"
            data={sellers.value.items}
            getRowKey={(item) => item.id}
            actions={viewAll('/sellers?status=pending')}
            emptyState={<EmptyState title="No sellers to review" />}
            columns={[
              {
                key: 'seller',
                header: 'Seller',
                render: (item) => (
                  <Link href={`/sellers/${item.id}`} className="link">
                    {item.username || EMPTY_VALUE}
                  </Link>
                ),
              },
              {
                key: 'business',
                header: 'Business',
                priority: 'secondary',
                render: (item) => item.businessName || EMPTY_VALUE,
              },
              {
                key: 'created',
                header: 'Joined',
                className: 'text-right',
                render: (item) => formatRelativeTime(item.createdAt),
              },
            ]}
          />
        ) : (
          <SectionError title="Sellers to review" message="Couldn't load sellers." />
        )}

        {payouts.status === 'fulfilled' ? (
          <DataTable
            title="Payouts to approve"
            data={payouts.value.items}
            getRowKey={(item) => item.id}
            actions={viewAll('/settlements?status=pending')}
            emptyState={<EmptyState title="No payouts to approve" />}
            columns={[
              {
                key: 'seller',
                header: 'Seller',
                render: (item) => item.sellerBusinessName || item.sellerName || EMPTY_VALUE,
              },
              {
                key: 'order',
                header: 'Order',
                priority: 'secondary',
                render: (item) =>
                  item.orderId ? (
                    <Link href={`/orders/${item.orderId}`} className="link">
                      {item.orderRef || item.orderId}
                    </Link>
                  ) : (
                    item.orderRef || EMPTY_VALUE
                  ),
              },
              {
                key: 'amount',
                header: 'Amount',
                className: 'text-right',
                render: (item) => formatCurrency(item.sellerAmount),
              },
            ]}
          />
        ) : (
          <SectionError title="Payouts to approve" message="Couldn't load payouts." />
        )}

        {refundOrders.status === 'fulfilled' ? (
          <DataTable
            title="Cancelled, not refunded"
            data={refundOrders.value.items}
            getRowKey={(item) => item.id}
            actions={viewAll('/orders?status=cancelled&paymentStatus=paid')}
            rowTone={() => 'warning'}
            emptyState={<EmptyState title="No refunds waiting" />}
            columns={[
              {
                key: 'order',
                header: 'Order',
                render: (item) => (
                  <Link href={`/orders/${item.id}`} className="link">
                    {item.orderId}
                  </Link>
                ),
              },
              {
                key: 'buyer',
                header: 'Buyer',
                priority: 'secondary',
                render: (item) => item.buyerName || EMPTY_VALUE,
              },
              {
                key: 'total',
                header: 'Total',
                className: 'text-right',
                render: (item) => formatCurrency(item.total),
              },
            ]}
          />
        ) : (
          <SectionError title="Cancelled, not refunded" message="Couldn't load orders." />
        )}

        {recentOrders.status === 'fulfilled' ? (
          <DataTable
            title="Recent orders"
            data={recentOrders.value.items}
            getRowKey={(item) => item.id}
            actions={viewAll('/orders')}
            emptyState={<EmptyState title="No orders" />}
            columns={[
              {
                key: 'order',
                header: 'Order',
                render: (item) => (
                  <Link href={`/orders/${item.id}`} className="link">
                    {item.orderId}
                  </Link>
                ),
              },
              {
                key: 'status',
                header: 'Status',
                priority: 'secondary',
                render: (item) => <StatusBadge status={item.status} />,
              },
              {
                key: 'created',
                header: 'Placed',
                priority: 'secondary',
                render: (item) => formatRelativeTime(item.createdAt),
              },
              {
                key: 'total',
                header: 'Total',
                className: 'text-right',
                render: (item) => formatCurrency(item.total),
              },
            ]}
          />
        ) : (
          <SectionError title="Recent orders" message="Couldn't load orders." />
        )}
      </div>
    </>
  );
};

export default DashboardPage;
