import Link from 'next/link';

import { DataTable } from '../../components/DataTable';
import { EmptyState } from '../../components/EmptyState';
import { MetricStrip } from '../../components/MetricStrip';
import { QueryPagination } from '../../components/QueryPagination';
import { StatusBadge, formatStatus } from '../../components/StatusBadge';
import { PAYOUT_STATUSES, formatCurrency, payoutStatusReason } from '../../lib/admin-api';
import { fetchSellerSettlement } from '../../lib/admin-data';
import { EMPTY_VALUE, formatShortDate } from '../../lib/format';

const PAGE_SIZE = 20;

const money = (value: number | undefined): string =>
  value === undefined ? EMPTY_VALUE : formatCurrency(value);

type SellerPayoutsProps = {
  sellerId: string;
  status: string;
  page: number;
};

export const SellerPayouts = async ({ sellerId, status, page }: SellerPayoutsProps) => {
  const baseHref = `/sellers/${sellerId}?tab=payouts`;
  let settlement: Awaited<ReturnType<typeof fetchSellerSettlement>>;

  try {
    settlement = await fetchSellerSettlement(sellerId, { status, page, limit: PAGE_SIZE });
  } catch {
    return (
      <p role="alert" className="card-shell card-padding text-sm text-secondary">
        Couldn&apos;t load payouts.
      </p>
    );
  }

  const { payouts, summary } = settlement;
  const deductions = summary.deductionBreakdown;
  const total = payouts.pagination.total;

  return (
    <>
      <MetricStrip
        items={[
          { label: 'Paid', value: formatCurrency(summary.totalEarned) },
          { label: 'Pending', value: formatCurrency(summary.totalPending) },
          { label: 'On hold', value: formatCurrency(summary.totalHeld) },
        ]}
      />

      {deductions ? (
        <section className="card-shell card-padding">
          <h2 className="section-title">Deductions on paid payouts</h2>
          <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-3">
            {([
              ['Order value', deductions.totalOrderValue],
              ['Commission', deductions.totalCommission],
              ['GST on commission', deductions.totalGstOnCommission],
              ['TCS', deductions.totalTcs],
              ['TDS', deductions.totalTds],
              ['Total deductions', deductions.totalDeductions],
            ] as const).map(([label, value]) => (
              <div key={label}>
                <dt className="label-meta">{label}</dt>
                <dd className="mt-0.5 text-sm">{formatCurrency(value)}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}

      <nav aria-label="Payout status" className="flex flex-wrap gap-2">
        <Link href={baseHref} className={status ? 'filter-chip' : 'filter-chip-active'} aria-current={status ? undefined : 'page'}>
          All
        </Link>
        {PAYOUT_STATUSES.map((value) => (
          <Link
            key={value}
            href={`${baseHref}&status=${value}`}
            className={status === value ? 'filter-chip-active' : 'filter-chip'}
            aria-current={status === value ? 'page' : undefined}
          >
            {formatStatus(value)}
          </Link>
        ))}
      </nav>

      <DataTable
        data={payouts.items}
        getRowKey={(payout) => payout.id}
        resultCount={`${total} ${total === 1 ? 'payout' : 'payouts'}`}
        emptyState={<EmptyState title={status ? `No ${formatStatus(status).toLowerCase()} payouts` : 'No payouts'} />}
        footer={
          <QueryPagination
            page={payouts.pagination.page}
            totalPages={payouts.pagination.totalPages}
            totalItems={total}
            // The seller settlement route omits `limit` from its pagination.
            pageSize={PAGE_SIZE}
            params={status ? { tab: 'payouts', status } : { tab: 'payouts' }}
          />
        }
        columns={[
          {
            key: 'order',
            header: 'Order',
            className: 'whitespace-nowrap',
            // Seller history sends the order number, not the order id, so this is plain text.
            render: (payout) => payout.orderRef || payout.orderId || EMPTY_VALUE,
          },
          {
            key: 'status',
            header: 'Status',
            render: (payout) => (
              <div>
                <StatusBadge status={payout.status} />
                {payoutStatusReason(payout) ? (
                  <p className="mt-1 max-w-[14rem] text-xs text-secondary">{payoutStatusReason(payout)}</p>
                ) : null}
              </div>
            ),
          },
          {
            key: 'orderTotal',
            header: 'Order total',
            priority: 'tertiary',
            className: 'text-right',
            render: (payout) => money(payout.breakdown?.orderTotal ?? payout.orderTotal),
          },
          {
            key: 'commission',
            header: 'Commission',
            priority: 'tertiary',
            className: 'text-right',
            render: (payout) => money(payout.commission),
          },
          {
            key: 'gst',
            header: 'GST',
            priority: 'tertiary',
            className: 'text-right',
            render: (payout) => money(payout.breakdown?.gstOnCommission),
          },
          {
            key: 'tcs',
            header: 'TCS',
            priority: 'tertiary',
            className: 'text-right',
            render: (payout) => money(payout.breakdown?.tcs),
          },
          {
            key: 'tds',
            header: 'TDS',
            priority: 'tertiary',
            className: 'text-right',
            render: (payout) => (payout.breakdown?.tdsApplicable ? money(payout.breakdown.tds) : EMPTY_VALUE),
          },
          {
            key: 'deductions',
            header: 'Deductions',
            priority: 'secondary',
            className: 'text-right',
            render: (payout) => money(payout.breakdown?.totalDeductions),
          },
          {
            key: 'net',
            header: 'Net',
            className: 'text-right font-medium',
            render: (payout) => formatCurrency(payout.sellerAmount),
          },
          {
            key: 'utr',
            header: 'UTR',
            priority: 'tertiary',
            render: (payout) => payout.utrNumber || EMPTY_VALUE,
          },
          {
            key: 'settled',
            header: 'Settled',
            priority: 'secondary',
            className: 'whitespace-nowrap',
            render: (payout) => formatShortDate(payout.settlementDate),
          },
          {
            key: 'invoice',
            header: 'Invoice',
            priority: 'action',
            className: 'whitespace-nowrap',
            render: (payout) =>
              payout.sellerInvoiceUrl || payout.buyerInvoiceUrl ? (
                <span className="inline-flex gap-3">
                  {payout.sellerInvoiceUrl ? (
                    <a
                      href={payout.sellerInvoiceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Seller invoice"
                      className="link"
                    >
                      Seller
                    </a>
                  ) : null}
                  {payout.buyerInvoiceUrl ? (
                    <a
                      href={payout.buyerInvoiceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Buyer invoice"
                      className="link"
                    >
                      Buyer
                    </a>
                  ) : null}
                </span>
              ) : (
                EMPTY_VALUE
              ),
          },
        ]}
      />
    </>
  );
};
