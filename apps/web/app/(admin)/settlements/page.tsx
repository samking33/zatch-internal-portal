import Link from 'next/link';

import { FilterToolbar } from '../../../components/FilterToolbar';
import { MetricStrip } from '../../../components/MetricStrip';
import { PageHeader } from '../../../components/PageHeader';
import { Tabs } from '../../../components/Tabs';
import { SettlementsManager } from '../../../features/settlements/SettlementsManager';
import { PAYOUT_STATUSES, formatCurrency } from '../../../lib/admin-api';
import { fetchPayoutPage } from '../../../lib/admin-data';
import { clampLimit, clampPage, escapeRegex, isValidObjectId } from '../../../lib/format';

type SettlementsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

type PayoutStatus = (typeof PAYOUT_STATUSES)[number];

const isPayoutStatus = (value: string): value is PayoutStatus =>
  (PAYOUT_STATUSES as readonly string[]).includes(value);

const EMPTY_LABELS: Record<PayoutStatus | 'all', string> = {
  pending: 'No pending payouts',
  hold: 'No payouts on hold',
  approved: 'No approved payouts',
  processing: 'No payouts processing',
  paid: 'No paid payouts',
  failed: 'No failed payouts',
  all: 'No payouts',
};

const SettlementsPage = async ({ searchParams }: SettlementsPageProps) => {
  const params = (await searchParams) ?? {};
  const read = (key: string) => {
    const value = params[key];
    return typeof value === 'string' ? value.trim() : '';
  };

  const page = clampPage(read('page'));
  const limit = clampLimit(read('limit') || undefined);
  const search = read('search').slice(0, 100);
  const sellerId = isValidObjectId(read('sellerId')) ? read('sellerId') : '';
  const rawStatus = read('status');
  // Pending is the work to do; a seller link shows everything for that seller.
  const status: PayoutStatus | 'all' = isPayoutStatus(rawStatus)
    ? rawStatus
    : rawStatus === 'all' || sellerId
      ? 'all'
      : 'pending';

  const buildHref = (next: Record<string, string>) => {
    const query = new URLSearchParams(next);
    return `/settlements?${query.toString()}`;
  };
  const filterParams: Record<string, string> = {
    ...(search ? { search } : {}),
    ...(sellerId ? { sellerId } : {}),
    ...(limit !== 20 ? { limit: String(limit) } : {}),
  };
  const queryParams = { status, ...filterParams };

  const payoutResult = await fetchPayoutPage({
    page,
    limit,
    ...(status === 'all' ? {} : { status }),
    ...(sellerId ? { sellerId } : {}),
    ...(search ? { search: escapeRegex(search) } : {}),
  }).catch(() => null);

  const header = <PageHeader title="Settlements" />;

  if (!payoutResult) {
    return (
      <>
        {header}
        <div className="card-shell card-padding flex flex-wrap items-center justify-between gap-3">
          <p role="alert" className="text-sm text-primary">
            Couldn&apos;t load payouts.
          </p>
          <Link href={buildHref(queryParams)} className="btn-ghost">
            Retry
          </Link>
        </div>
      </>
    );
  }

  const { counts, pendingAmount, paidAmount, commission } = payoutResult.listStats;
  const totalCount = PAYOUT_STATUSES.reduce((sum, key) => sum + counts[key], 0);
  const withCount = (label: string, count: number) => `${label} (${count})`;
  const payouts = (count: number) => `${count} ${count === 1 ? 'payout' : 'payouts'}`;

  const tabs = [
    { key: 'pending', label: withCount('Pending', counts.pending) },
    { key: 'hold', label: withCount('On hold', counts.hold) },
    // Approve moves a payout straight to processing, so approved is rarely non-empty.
    ...(counts.approved > 0 || status === 'approved'
      ? [{ key: 'approved', label: withCount('Approved', counts.approved) }]
      : []),
    { key: 'processing', label: withCount('Processing', counts.processing) },
    { key: 'paid', label: withCount('Paid', counts.paid) },
    { key: 'failed', label: withCount('Failed', counts.failed) },
    { key: 'all', label: withCount('All', totalCount) },
  ];

  const sellerName = sellerId ? payoutResult.items[0]?.sellerBusinessName || payoutResult.items[0]?.sellerName || 'Selected seller' : '';
  const filtered = Boolean(search || sellerId);

  return (
    <>
      {header}

      <MetricStrip
        items={[
          // The backend's pending amount covers pending and approved payouts.
          {
            label: 'To pay',
            value: formatCurrency(pendingAmount),
            helper: payouts(counts.pending + counts.approved),
          },
          { label: 'Paid', value: formatCurrency(paidAmount), helper: payouts(counts.paid) },
          // Summed over payouts of every status by the backend, so not only earned commission.
          { label: 'Commission', value: formatCurrency(commission) },
        ]}
      />

      <Tabs
        tabs={tabs}
        activeTab={status}
        buildHref={(key) => buildHref({ status: key, ...filterParams })}
      />

      <FilterToolbar
        action="/settlements"
        resetHref={buildHref({ status })}
        hiddenFields={
          <>
            <input type="hidden" name="status" value={status} />
            {sellerId ? <input type="hidden" name="sellerId" value={sellerId} /> : null}
            {limit !== 20 ? <input type="hidden" name="limit" value={limit} /> : null}
          </>
        }
        search={
          <>
            <label htmlFor="payout-search" className="field-label">
              Order number
            </label>
            <input
              id="payout-search"
              type="search"
              name="search"
              defaultValue={search}
              maxLength={100}
              className="input-base w-full"
            />
          </>
        }
        quickFilters={
          sellerId ? (
            <Link
              href={buildHref({ status, ...(search ? { search } : {}) })}
              className="filter-chip-active"
              aria-label={`Remove seller filter ${sellerName}`}
            >
              Seller: {sellerName} <span aria-hidden="true">×</span>
            </Link>
          ) : null
        }
      />

      <SettlementsManager
        key={`${status}|${page}|${search}|${sellerId}|${limit}`}
        result={payoutResult}
        queryParams={queryParams}
        emptyLabel={filtered ? 'No payouts match these filters' : EMPTY_LABELS[status]}
        clearFiltersHref={filtered ? buildHref({ status }) : undefined}
      />
    </>
  );
};

export default SettlementsPage;
