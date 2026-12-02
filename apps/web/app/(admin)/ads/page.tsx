import { FilterToolbar } from '../../../components/FilterToolbar';
import { MetricStrip } from '../../../components/MetricStrip';
import { PageHeader } from '../../../components/PageHeader';
import { formatStatus } from '../../../components/StatusBadge';
import { AdsTable, CreateAdButton } from '../../../features/ads/AdsManager';
import { PLACEMENT_LABELS } from '../../../features/ads/ad-form';
import { fetchAdPage, fetchAdStats } from '../../../lib/admin-data';
import { AD_PLACEMENTS, AD_STATUSES } from '../../../lib/admin-api';
import { EMPTY_VALUE, clampPage } from '../../../lib/format';

type AdsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const LIMIT = 20;

// The API answers 400 to unknown status/placement values, so only pass known ones.
const pickEnum = <T extends string>(value: unknown, allowed: readonly T[]): T | '' =>
  allowed.find((item) => item === value) ?? '';

const AdsPage = async ({ searchParams }: AdsPageProps) => {
  const resolved = (await searchParams) ?? {};
  const status = pickEnum(resolved.status, AD_STATUSES);
  const placement = pickEnum(resolved.placement, AD_PLACEMENTS);
  const search = typeof resolved.search === 'string' ? resolved.search.trim().slice(0, 80) : '';
  const page = clampPage(typeof resolved.page === 'string' ? resolved.page : undefined);

  const [ads, stats] = await Promise.allSettled([
    fetchAdPage({ status, placement, search, page, limit: LIMIT }),
    fetchAdStats(),
  ]);

  const params: Record<string, string> = {};
  if (status) params.status = status;
  if (placement) params.placement = placement;
  if (search) params.search = search;

  const statsValue = stats.status === 'fulfilled' ? stats.value : null;

  return (
    <>
      <PageHeader title="Ads" actions={<CreateAdButton />} />

      <MetricStrip
        items={[
          { label: 'Live', value: statsValue?.live ?? EMPTY_VALUE },
          { label: 'Scheduled', value: statsValue?.scheduled ?? EMPTY_VALUE },
          {
            label: 'Views',
            value: statsValue ? statsValue.impressions.toLocaleString('en-IN') : EMPTY_VALUE,
          },
          {
            label: 'Clicks',
            value: statsValue ? statsValue.clicks.toLocaleString('en-IN') : EMPTY_VALUE,
            ...(statsValue ? { helper: `${statsValue.ctr}% CTR` } : {}),
          },
        ]}
      />

      <FilterToolbar
        action="/ads"
        resetHref="/ads"
        search={
          <>
            <label htmlFor="ads-search" className="field-label">
              Search
            </label>
            <input
              id="ads-search"
              type="search"
              name="search"
              maxLength={80}
              defaultValue={search}
              className="input-base w-full"
            />
          </>
        }
        primaryFilters={
          <>
            <div>
              <label htmlFor="ads-status" className="field-label">
                Status
              </label>
              <select id="ads-status" name="status" defaultValue={status} className="select-base">
                <option value="">All</option>
                {AD_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {formatStatus(value)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ads-placement" className="field-label">
                Placement
              </label>
              <select id="ads-placement" name="placement" defaultValue={placement} className="select-base">
                <option value="">All</option>
                {AD_PLACEMENTS.map((value) => (
                  <option key={value} value={value}>
                    {PLACEMENT_LABELS[value]}
                  </option>
                ))}
              </select>
            </div>
          </>
        }
      />

      {ads.status === 'fulfilled' ? (
        <AdsTable
          ads={ads.value.items}
          pagination={ads.value.pagination}
          params={params}
          filtered={Object.keys(params).length > 0}
        />
      ) : (
        <section className="card-shell card-padding">
          <p className="text-sm text-secondary">Couldn&apos;t load ads.</p>
        </section>
      )}
    </>
  );
};

export default AdsPage;
