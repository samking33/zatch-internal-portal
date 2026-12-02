'use client';

import Link from 'next/link';
import type { MouseEvent, ReactNode } from 'react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

import type { AdminListResult, AdminPayout } from '../../lib/admin-api';
import { PAYOUT_MODES, formatCurrency, isRecord, payoutStatusReason } from '../../lib/admin-api';
import { ConfirmModal } from '../../components/ConfirmModal';
import { DataTable } from '../../components/DataTable';
import { EmptyState } from '../../components/EmptyState';
import { OverflowMenu } from '../../components/OverflowMenu';
import { QueryPagination } from '../../components/QueryPagination';
import { StatusBadge } from '../../components/StatusBadge';
import { apiClient } from '../../lib/api-client';
import { EMPTY_VALUE, formatFullDateTime, formatShortDate } from '../../lib/format';
import { useSession } from '../../lib/hooks/useSession';

type SettlementsManagerProps = {
  result: AdminListResult<AdminPayout>;
  queryParams: Record<string, string>;
  emptyLabel: string;
  clearFiltersHref?: string | undefined;
};

type ActionState =
  | { type: 'approve' | 'hold' | 'release' | 'mark-paid'; payout: AdminPayout }
  | { type: 'bulk-approve'; payouts: AdminPayout[] };

type BulkFailure = { label: string; reason: string };

// Status rules from adminSettlementController.js.
const canApprove = (status: string) => status === 'pending' || status === 'failed';
const canHold = (status: string) => status === 'pending';
const canRelease = (status: string) => status === 'hold';
const canMarkPaid = (status: string) => ['pending', 'approved', 'processing', 'failed'].includes(status);

const BASE = '/api/v1/admin/settlements/payouts';

// Always orderTotal − net, so legacy payouts without a breakdown add up too.
const deductionsOf = (payout: AdminPayout) =>
  Math.round((payout.orderTotal - payout.sellerAmount) * 100) / 100;

const payoutLabel = (payout: AdminPayout) => payout.orderRef || payout.orderId || payout.id;

// bulk-approve always answers 200; failures come back in results.failed.
const readBulkResult = (data: unknown) => {
  const results = isRecord(data) && isRecord(data.results) ? data.results : {};
  const list = (key: string) => (Array.isArray(results[key]) ? results[key].filter(isRecord) : []);

  return {
    succeeded: list('success').length,
    failed: list('failed').map((item) => ({
      payoutId: typeof item.payoutId === 'string' ? item.payoutId : '',
      reason: typeof item.reason === 'string' && item.reason ? item.reason : 'Failed',
    })),
  };
};

// Upstream sends each payout to Razorpay one by one with no idempotency key, so keep a batch
// well inside the 30 s proxy timeout; a timed-out batch keeps running upstream.
const MAX_BULK = 10;

// OverflowMenu is a <details>; close it once an item is chosen.
const closeMenu = (event: MouseEvent<HTMLElement>) =>
  event.currentTarget.closest('details')?.removeAttribute('open');

const Detail = ({ label, children }: { label: string; children: ReactNode }) => (
  <div>
    <dt className="label-meta">{label}</dt>
    <dd className="mt-0.5 text-sm text-primary">{children}</dd>
  </div>
);

export const SettlementsManager = ({
  result,
  queryParams,
  emptyLabel,
  clearFiltersHref,
}: SettlementsManagerProps) => {
  const router = useRouter();
  const { notify } = useSession();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [action, setAction] = useState<ActionState | null>(null);
  const [mode, setMode] = useState<string>('UPI');
  const [note, setNote] = useState('');
  const [utrNumber, setUtrNumber] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [bulkFailures, setBulkFailures] = useState<BulkFailure[]>([]);

  const selectable = result.items.filter((item) => canApprove(item.status));
  const selected = selectable.filter((item) => selectedIds.includes(item.id));
  const selectLimit = Math.min(selectable.length, MAX_BULK);
  const allSelected = selectLimit > 0 && selected.length === selectLimit;

  const openAction = (next: ActionState) => {
    setAction(next);
    setMode(next.type === 'mark-paid' ? 'NEFT' : 'UPI');
    setNote('');
    setUtrNumber('');
    setError(null);
  };

  const closeAction = () => {
    if (!busy) setAction(null);
  };

  const post = (path: string, body: Record<string, unknown>) =>
    apiClient(`${BASE}/${path}`, { method: 'POST', body: JSON.stringify(body) });

  const submit = async () => {
    if (!action || busy) return;

    const trimmedNote = note.trim();
    const trimmedUtr = utrNumber.trim();

    if (action.type === 'hold' && !trimmedNote) {
      setError('Reason is required.');
      return;
    }
    if (action.type === 'mark-paid' && !trimmedUtr) {
      setError('UTR number is required.');
      return;
    }

    setBusy(true);
    setError(null);

    try {
      if (action.type === 'bulk-approve') {
        const response = await post('bulk-approve', {
          payoutIds: action.payouts.map((item) => item.id),
          mode,
        });
        const { succeeded, failed } = readBulkResult(response.data);
        const labels = new Map(action.payouts.map((item) => [item.id, payoutLabel(item)]));

        setBulkFailures(
          failed.map((item) => ({ label: labels.get(item.payoutId) ?? item.payoutId, reason: item.reason })),
        );
        setSelectedIds([]);
        notify(
          succeeded > 0
            ? { type: 'success', title: `${succeeded} ${succeeded === 1 ? 'payout' : 'payouts'} approved` }
            : { type: 'error', title: 'No payouts approved' },
        );
      } else {
        const { payout } = action;

        if (action.type === 'approve') {
          await post(`approve/${payout.id}`, { mode, ...(trimmedNote ? { note: trimmedNote } : {}) });
          notify({ type: 'success', title: 'Payout approved' });
        } else if (action.type === 'hold') {
          await post(`hold/${payout.id}`, { reason: trimmedNote });
          notify({ type: 'success', title: 'Payout held' });
        } else if (action.type === 'release') {
          await post(`release/${payout.id}`, trimmedNote ? { note: trimmedNote } : {});
          notify({ type: 'success', title: 'Payout released' });
        } else {
          await post(`mark-paid/${payout.id}`, {
            utrNumber: trimmedUtr,
            payoutMode: mode,
            ...(trimmedNote ? { note: trimmedNote } : {}),
          });
          notify({ type: 'success', title: 'Payout marked paid' });
        }
      }

      setAction(null);
      router.refresh();
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'Something went wrong.';
      // An approve that errors or times out may still be paying out upstream. Close and reload so
      // the same payouts can't be resent from a stale list.
      if (action.type === 'approve' || action.type === 'bulk-approve') {
        setAction(null);
        setSelectedIds([]);
        notify({ type: 'error', title: message, description: 'Check payout statuses before retrying.' });
        router.refresh();
      } else {
        setError(message);
      }
    } finally {
      setBusy(false);
    }
  };

  const modal = (() => {
    if (!action) return null;

    if (action.type === 'bulk-approve') {
      const total = action.payouts.reduce((sum, item) => sum + item.sellerAmount, 0);
      return {
        title: `Approve ${action.payouts.length} ${action.payouts.length === 1 ? 'payout' : 'payouts'}?`,
        description: `Sends ${formatCurrency(total)} through Razorpay.`,
        confirmLabel: 'Approve',
        tone: 'approve' as const,
      };
    }

    const ref = payoutLabel(action.payout);
    const amount = formatCurrency(action.payout.sellerAmount);

    switch (action.type) {
      case 'approve':
        return {
          title: `Approve payout for ${ref}?`,
          description: `Sends ${amount} to the seller through Razorpay.`,
          confirmLabel: 'Approve',
          tone: 'approve' as const,
        };
      case 'hold':
        return { title: `Hold payout for ${ref}?`, confirmLabel: 'Hold', tone: 'reject' as const };
      case 'release':
        return {
          title: `Release payout for ${ref}?`,
          description: 'It goes back to Pending.',
          confirmLabel: 'Release',
          tone: 'default' as const,
        };
      case 'mark-paid':
        return {
          title: `Mark ${ref} paid?`,
          description: `Records a ${amount} transfer made outside Razorpay.`,
          confirmLabel: 'Mark paid',
          tone: 'approve' as const,
        };
    }
  })();

  const modeField = (
    <div>
      <label htmlFor="payout-mode" className="field-label">
        Mode
      </label>
      <select
        id="payout-mode"
        value={mode}
        onChange={(event) => setMode(event.target.value)}
        className="select-base w-full"
      >
        {PAYOUT_MODES.map((value) => (
          <option key={value} value={value}>
            {value}
          </option>
        ))}
      </select>
    </div>
  );

  const noteField = (label: string, required = false) => (
    <div>
      <label htmlFor="payout-note" className="field-label">
        {label}
      </label>
      <textarea
        id="payout-note"
        rows={3}
        required={required}
        maxLength={500}
        value={note}
        onChange={(event) => setNote(event.target.value)}
        className="textarea-base w-full"
      />
    </div>
  );

  const actionButton = (label: string, next: ActionState, className = 'menu-action') => (
    <button
      type="button"
      className={className}
      onClick={(event) => {
        closeMenu(event);
        openAction(next);
      }}
    >
      {label}
    </button>
  );

  const renderActions = (item: AdminPayout) => {
    const { status } = item;
    const primary = canApprove(status)
      ? { label: 'Approve', next: { type: 'approve' as const, payout: item } }
      : canRelease(status)
        ? { label: 'Release', next: { type: 'release' as const, payout: item } }
        : canMarkPaid(status)
          ? { label: 'Mark paid', next: { type: 'mark-paid' as const, payout: item } }
          : null;
    const showMarkPaidInMenu = canMarkPaid(status) && primary?.next.type !== 'mark-paid';

    return (
      <div className="flex items-center justify-end gap-1">
        {primary ? actionButton(primary.label, primary.next, 'btn-ghost') : null}
        <OverflowMenu label={`More actions for ${payoutLabel(item)}`}>
          {canHold(status) ? actionButton('Hold', { type: 'hold', payout: item }, 'menu-action-danger') : null}
          {showMarkPaidInMenu ? actionButton('Mark paid', { type: 'mark-paid', payout: item }) : null}
          {item.sellerId ? (
            <Link
              href={`/settlements?${new URLSearchParams({ status: 'all', sellerId: item.sellerId }).toString()}`}
              className="menu-action"
            >
              Seller&apos;s payouts
            </Link>
          ) : null}
        </OverflowMenu>
      </div>
    );
  };

  const renderBreakdown = (item: AdminPayout) => {
    const b = item.breakdown;
    const reason = payoutStatusReason(item);

    return (
      <details>
        <summary className="cursor-pointer text-xs font-medium text-secondary hover:text-primary">
          Breakdown
        </summary>
        <dl className="table-secondary-row mt-2 grid grid-cols-2 gap-x-6 gap-y-3 md:grid-cols-4">
          <Detail label="Order total">{formatCurrency(item.orderTotal)}</Detail>
          <Detail label="Shipping">{b ? formatCurrency(b.shippingCharges) : EMPTY_VALUE}</Detail>
          <Detail label="Commission">{formatCurrency(item.commission)}</Detail>
          <Detail label="GST on commission">{b ? formatCurrency(b.gstOnCommission) : EMPTY_VALUE}</Detail>
          <Detail label="TCS">{b ? formatCurrency(b.tcs) : EMPTY_VALUE}</Detail>
          <Detail label="TDS">{b?.tdsApplicable ? formatCurrency(b.tds) : EMPTY_VALUE}</Detail>
          <Detail label="Deductions">{formatCurrency(deductionsOf(item))}</Detail>
          <Detail label="Net payout">{formatCurrency(item.sellerAmount)}</Detail>
          <Detail label="Delivered">{formatFullDateTime(item.deliveredAt)}</Detail>
          <Detail label="Approved">{formatFullDateTime(item.approvedAt)}</Detail>
          <Detail label="Paid">{formatFullDateTime(item.paidAt)}</Detail>
          <Detail label="Mode">{item.approvedAt || item.paidAt ? item.payoutMode : EMPTY_VALUE}</Detail>
          <Detail label="UTR">{item.utrNumber || EMPTY_VALUE}</Detail>
          {reason ? <Detail label={item.status === 'hold' ? 'Hold reason' : 'Failure reason'}>{reason}</Detail> : null}
          {item.adminNote ? <Detail label="Note">{item.adminNote}</Detail> : null}
        </dl>
      </details>
    );
  };

  const money = (value: number) => <span className="whitespace-nowrap">{formatCurrency(value)}</span>;

  return (
    <>
      {bulkFailures.length > 0 ? (
        <div role="alert" className="alert-error flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-medium">
              {bulkFailures.length} {bulkFailures.length === 1 ? 'payout' : 'payouts'} not approved
            </p>
            <ul className="mt-1 space-y-0.5">
              {bulkFailures.map((item) => (
                <li key={item.label}>
                  {item.label}: {item.reason}
                </li>
              ))}
            </ul>
          </div>
          <button type="button" className="btn-ghost" onClick={() => setBulkFailures([])}>
            Dismiss
          </button>
        </div>
      ) : null}

      <DataTable
        data={result.items}
        getRowKey={(item) => item.id}
        resultCount={`${result.pagination.total} ${result.pagination.total === 1 ? 'payout' : 'payouts'}`}
        stickyLastColumn
        rowTone={(item) => (item.status === 'failed' ? 'danger' : item.status === 'hold' ? 'warning' : null)}
        secondaryContent={renderBreakdown}
        actions={
          selectable.length > 0 ? (
            <>
              <button
                type="button"
                className="btn-ghost"
                onClick={() =>
                  setSelectedIds(allSelected ? [] : selectable.slice(0, MAX_BULK).map((item) => item.id))
                }
              >
                {allSelected
                  ? 'Clear selection'
                  : selectable.length > MAX_BULK
                    ? `Select first ${MAX_BULK}`
                    : 'Select all'}
              </button>
              {selected.length > 0 ? (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => openAction({ type: 'bulk-approve', payouts: selected })}
                >
                  Approve {selected.length} selected
                </button>
              ) : null}
            </>
          ) : null
        }
        emptyState={
          <EmptyState
            title={emptyLabel}
            action={
              clearFiltersHref ? (
                <Link href={clearFiltersHref} className="btn-ghost">
                  Clear filters
                </Link>
              ) : undefined
            }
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
          ...(selectable.length > 0
            ? [
                {
                  key: 'select',
                  header: '',
                  className: 'w-10',
                  render: (item: AdminPayout) =>
                    canApprove(item.status) ? (
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(item.id)}
                        disabled={!selectedIds.includes(item.id) && selected.length >= MAX_BULK}
                        onChange={(event) =>
                          setSelectedIds((current) =>
                            event.target.checked
                              ? [...current, item.id]
                              : current.filter((id) => id !== item.id),
                          )
                        }
                        aria-label={`Select ${payoutLabel(item)}`}
                      />
                    ) : null,
                },
              ]
            : []),
          {
            key: 'order',
            header: 'Order',
            render: (item) => (
              <>
                {item.orderId ? (
                  <Link href={`/orders/${item.orderId}`} className="link break-all md:break-normal md:whitespace-nowrap">
                    {payoutLabel(item)}
                  </Link>
                ) : (
                  <span className="break-all md:break-normal md:whitespace-nowrap">{payoutLabel(item)}</span>
                )}
                {/* Below md the net and status columns are hidden, so show them here. */}
                <div className="mt-1 flex flex-wrap items-center gap-2 md:hidden">
                  <StatusBadge status={item.status} />
                  <span className="text-sm font-medium">{money(item.sellerAmount)}</span>
                </div>
              </>
            ),
          },
          {
            key: 'seller',
            header: 'Seller',
            priority: 'secondary',
            render: (item) =>
              item.sellerId ? (
                <Link href={`/sellers/${item.sellerId}`} className="link">
                  {item.sellerBusinessName || item.sellerName}
                </Link>
              ) : (
                EMPTY_VALUE
              ),
          },
          {
            key: 'total',
            header: 'Order total',
            priority: 'tertiary',
            className: 'text-right',
            render: (item) => money(item.orderTotal),
          },
          {
            key: 'commission',
            header: 'Commission',
            priority: 'tertiary',
            className: 'text-right',
            render: (item) => money(item.commission),
          },
          {
            key: 'deductions',
            header: 'Deductions',
            priority: 'tertiary',
            className: 'text-right',
            render: (item) => money(deductionsOf(item)),
          },
          {
            key: 'net',
            header: 'Net payout',
            priority: 'secondary',
            className: 'text-right font-medium',
            render: (item) => money(item.sellerAmount),
          },
          {
            key: 'status',
            header: 'Status',
            priority: 'secondary',
            render: (item) => {
              const reason = payoutStatusReason(item);
              return (
                <div className="max-w-[16rem]">
                  <StatusBadge status={item.status} />
                  {reason ? <p className="mt-1 line-clamp-2 text-xs text-secondary">{reason}</p> : null}
                </div>
              );
            },
          },
          {
            key: 'created',
            header: 'Created',
            priority: 'tertiary',
            render: (item) => <span className="whitespace-nowrap">{formatShortDate(item.createdAt)}</span>,
          },
          {
            key: 'actions',
            header: 'Actions',
            priority: 'action',
            render: renderActions,
          },
        ]}
      />

      <ConfirmModal
        open={action !== null}
        title={modal?.title ?? ''}
        description={modal && 'description' in modal ? modal.description : undefined}
        confirmLabel={modal?.confirmLabel ?? 'Confirm'}
        tone={modal?.tone ?? 'default'}
        loading={busy}
        onConfirm={() => void submit()}
        onCancel={closeAction}
      >
        {action?.type === 'mark-paid' ? (
          <>
            <div>
              <label htmlFor="payout-utr" className="field-label">
                UTR number
              </label>
              <input
                id="payout-utr"
                type="text"
                required
                pattern="[A-Za-z0-9]{6,30}"
                title="6 to 30 letters or numbers"
                maxLength={30}
                autoComplete="off"
                value={utrNumber}
                onChange={(event) => setUtrNumber(event.target.value)}
                className="input-base w-full"
              />
            </div>
            {modeField}
            {noteField('Note')}
          </>
        ) : action?.type === 'approve' ? (
          <>
            {modeField}
            {noteField('Note')}
          </>
        ) : action?.type === 'bulk-approve' ? (
          modeField
        ) : action?.type === 'hold' ? (
          noteField('Reason', true)
        ) : action?.type === 'release' ? (
          noteField('Note')
        ) : null}
        {error ? (
          <p role="alert" className="alert-error">
            {error}
          </p>
        ) : null}
      </ConfirmModal>
    </>
  );
};
