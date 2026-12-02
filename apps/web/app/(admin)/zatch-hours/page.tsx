import { DataTable } from '../../../components/DataTable';
import { EmptyState } from '../../../components/EmptyState';
import { PageHeader } from '../../../components/PageHeader';
import { StatusBadge } from '../../../components/StatusBadge';
import { SpecialHourToggle } from '../../../features/zatch-hours/SpecialHourToggle';
import { fetchSpecialHour } from '../../../lib/admin-data';
import { formatCurrency, type SpecialHourSeller } from '../../../lib/admin-api';
import { EMPTY_VALUE, formatFullDateTime } from '../../../lib/format';

const describeDiscount = (seller: SpecialHourSeller) => {
  if (seller.mode === 'flat') {
    return seller.percent === null ? EMPTY_VALUE : `${seller.percent}% off`;
  }
  if (seller.tiers.length === 0) return EMPTY_VALUE;
  return seller.tiers
    .map((tier) => `${tier.percent}% from ${formatCurrency(tier.minAmount)}`)
    .join(', ');
};

const ZatchHoursPage = async () => {
  const state = await fetchSpecialHour().catch(() => null);

  if (!state) {
    return (
      <>
        <PageHeader title="Zatch Hours" />
        <section className="card-shell card-padding">
          <p className="text-sm text-secondary">Couldn&apos;t load Zatch Hours.</p>
        </section>
      </>
    );
  }

  // Enabled with a past end time means it has already ended; prices are normal again.
  const status = state.liveNow ? 'live' : state.enabled ? 'expired' : 'off';

  return (
    <>
      <PageHeader
        title="Zatch Hours"
        badge={<StatusBadge status={status} />}
        actions={<SpecialHourToggle live={state.liveNow} />}
      />

      <section className="card-shell card-padding">
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-3">
          {state.enabled ? (
            <div>
              <dt className="label-meta">Ends</dt>
              <dd className="mt-0.5 text-sm">{state.endAt ? formatFullDateTime(state.endAt) : 'When turned off'}</dd>
            </div>
          ) : null}
          <div>
            <dt className="label-meta">Last turned on</dt>
            <dd className="mt-0.5 text-sm">{formatFullDateTime(state.enabledAt)}</dd>
          </div>
          <div>
            <dt className="label-meta">Last turned off</dt>
            <dd className="mt-0.5 text-sm">{formatFullDateTime(state.disabledAt)}</dd>
          </div>
        </dl>
      </section>

      <DataTable
        title="Sellers"
        data={state.sellers}
        getRowKey={(seller) => seller.sellerId}
        emptyState={<EmptyState title="No sellers set up" />}
        columns={[
          { key: 'seller', header: 'Seller', render: (seller) => seller.label || seller.sellerId },
          {
            key: 'discount',
            header: 'Discount',
            render: (seller) => (
              <>
                {describeDiscount(seller)}
                {seller.mode === 'tiered' ? (
                  <div className="text-xs text-secondary">At checkout</div>
                ) : null}
              </>
            ),
          },
          {
            key: 'products',
            header: 'Active products',
            className: 'text-right',
            render: (seller) => seller.activeProducts,
          },
        ]}
      />
    </>
  );
};

export default ZatchHoursPage;
