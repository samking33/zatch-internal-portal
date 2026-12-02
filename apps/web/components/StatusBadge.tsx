import { getStatusLabel } from '../lib/admin-api';
import { EMPTY_VALUE } from '../lib/format';

type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

// Every status the backend returns (seller, account, product, order, payment, refund,
// shipment, payout, ad, cleared), keyed by its lowercase API value.
const statusMap: Record<string, { label: string; tone: StatusTone }> = {
  // Seller / account
  buyer: { label: 'Buyer', tone: 'neutral' },
  pending: { label: 'Pending', tone: 'warning' },
  approved: { label: 'Approved', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
  active: { label: 'Active', tone: 'success' },
  inactive: { label: 'Inactive', tone: 'neutral' },
  suspended: { label: 'Suspended', tone: 'danger' },
  enabled: { label: 'Enabled', tone: 'success' },
  disabled: { label: 'Disabled', tone: 'neutral' },
  // Product
  draft: { label: 'Draft', tone: 'neutral' },
  out_of_stock: { label: 'Out of stock', tone: 'warning' },
  // Order / shipment
  confirmed: { label: 'Confirmed', tone: 'info' },
  processing: { label: 'Processing', tone: 'info' },
  ready_to_ship: { label: 'Ready to ship', tone: 'info' },
  shipped: { label: 'Shipped', tone: 'info' },
  out_for_delivery: { label: 'Out for delivery', tone: 'info' },
  delivered: { label: 'Delivered', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
  returned: { label: 'Returned', tone: 'neutral' },
  refunded: { label: 'Refunded', tone: 'neutral' },
  // Payment / refund / payout
  paid: { label: 'Paid', tone: 'success' },
  failed: { label: 'Failed', tone: 'danger' },
  processed: { label: 'Processed', tone: 'success' },
  needs_review: { label: 'Needs review', tone: 'warning' },
  hold: { label: 'On hold', tone: 'warning' },
  // Ads
  live: { label: 'Live', tone: 'success' },
  scheduled: { label: 'Scheduled', tone: 'info' },
  expired: { label: 'Expired', tone: 'neutral' },
  // Seller orders
  cleared: { label: 'Cleared', tone: 'success' },
  uncleared: { label: 'Not cleared', tone: 'warning' },
};

const toneClass: Record<StatusTone, string> = {
  success: 'border-[color:var(--success-border)] bg-[var(--success-bg)] text-[color:var(--success-text)]',
  warning: 'border-[color:var(--warning-border)] bg-[var(--warning-bg)] text-[color:var(--warning-text)]',
  danger: 'border-[color:var(--danger-border)] bg-[var(--danger-bg)] text-[color:var(--danger-text)]',
  info: 'border-[color:var(--info-border)] bg-[var(--info-bg)] text-[color:var(--info-text)]',
  neutral: 'border-[color:var(--neutral-border)] bg-[var(--neutral-bg)] text-[color:var(--neutral-text)]',
};

const normalize = (status: string) => status.trim().toLowerCase().replace(/[\s-]+/g, '_');

/** Human label for any backend status value. Use it for filter options too, so labels match badges. */
export const formatStatus = (status: string): string => {
  const key = normalize(status);
  return statusMap[key]?.label ?? (key ? getStatusLabel(key) : EMPTY_VALUE);
};

export const StatusBadge = ({ status }: { status: string }) => {
  const tone = statusMap[normalize(status)]?.tone ?? 'neutral';

  return <span className={`status-pill ${toneClass[tone]}`}>{formatStatus(status)}</span>;
};
