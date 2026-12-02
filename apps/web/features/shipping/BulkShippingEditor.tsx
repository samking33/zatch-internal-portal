'use client';

import { type ReactNode, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { ConfirmModal } from '../../components/ConfirmModal';
import { DataTable } from '../../components/DataTable';
import { StatusBadge } from '../../components/StatusBadge';
import { formatCurrency, isRecord, pickFirstValue } from '../../lib/admin-api';
import { apiClient } from '../../lib/api-client';
import { useSession } from '../../lib/hooks/useSession';
import { parseRupees } from '../orders/filters';

export type ShippingOrderRow = {
  id: string;
  orderNumber: string;
  status: string;
  buyerName: string;
  shipping: number;
  total: number;
  locked: boolean;
};

type BulkOutcome = {
  updated: Array<{ orderNumber: string; previousShipping: number; newShipping: number }>;
  skipped: Array<{ orderNumber: string; reason: string }>;
  failed: string[];
};

// Upstream rejects more than 50 updates per request.
const MAX_UPDATES = 50;

const readList = (data: unknown, path: string): Record<string, unknown>[] => {
  const value = pickFirstValue(data, [path]);
  return Array.isArray(value) ? value.filter(isRecord) : [];
};

const toText = (value: unknown): string => (typeof value === 'string' || typeof value === 'number' ? String(value) : '');
const toAmount = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? value : 0);

// Upstream reports updated/locked orders by order number and missing/failed ones by Mongo id.
const parseOutcome = (data: unknown, orderNumberById: Map<string, string>): BulkOutcome => {
  const label = (value: unknown) => {
    const text = toText(value);
    return orderNumberById.get(text) ?? text;
  };

  return {
    updated: readList(data, 'results.updated').map((entry) => ({
      orderNumber: label(entry.orderId),
      previousShipping: toAmount(entry.previousShipping),
      newShipping: toAmount(entry.newShipping),
    })),
    skipped: readList(data, 'results.skipped').map((entry) => ({
      orderNumber: label(entry.orderId),
      reason: toText(entry.reason),
    })),
    failed: readList(data, 'results.failed').map((entry) => label(entry.orderId)),
  };
};

type BulkShippingEditorProps = {
  orders: ShippingOrderRow[];
  resultCount: string;
  emptyState: ReactNode;
  footer: ReactNode;
};

export const BulkShippingEditor = ({ orders, resultCount, emptyState, footer }: BulkShippingEditorProps) => {
  const router = useRouter();
  const { notify } = useSession();
  const [isPending, startTransition] = useTransition();
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [open, setOpen] = useState(false);
  const [price, setPrice] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<BulkOutcome | null>(null);

  const editable = orders.filter((order) => !order.locked);
  // Only rows on the current page count, so changing page or filters drops stale ids.
  const selectedOrders = editable.filter((order) => selected.has(order.id));
  const allSelected = editable.length > 0 && selectedOrders.length === editable.length;

  const toggle = (id: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const submit = () => {
    const shippingPrice = parseRupees(price);
    if (shippingPrice === null) {
      setError('Shipping price must be 0 or more.');
      return;
    }
    if (!reason.trim()) {
      setError('Reason is required.');
      return;
    }
    if (selectedOrders.length === 0 || selectedOrders.length > MAX_UPDATES) {
      setError(`Select 1 to ${MAX_UPDATES} orders.`);
      return;
    }
    setError(null);

    const orderNumberById = new Map(selectedOrders.map((order) => [order.id, order.orderNumber]));

    startTransition(async () => {
      try {
        const response = await apiClient('/api/v1/admin/shipping/bulk', {
          method: 'PUT',
          body: JSON.stringify({
            updates: selectedOrders.map((order) => ({ orderId: order.id, shippingPrice })),
            reason: reason.trim(),
          }),
        });
        const result = parseOutcome(response.data, orderNumberById);

        setOutcome(result);
        notify({
          type: result.skipped.length + result.failed.length > 0 ? 'info' : 'success',
          title: `Shipping updated for ${result.updated.length} ${result.updated.length === 1 ? 'order' : 'orders'}`,
        });
        setOpen(false);
        setSelected(new Set());
        router.refresh();
      } catch (requestError) {
        setError(requestError instanceof Error ? requestError.message : "Couldn't update shipping.");
      }
    });
  };

  return (
    <>
      {outcome ? (
        <section role="status" className="card-shell card-padding space-y-3" aria-label="Update results">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-primary">
              {[
                `Updated ${outcome.updated.length}`,
                outcome.skipped.length > 0 ? `Skipped ${outcome.skipped.length}` : '',
                outcome.failed.length > 0 ? `Failed ${outcome.failed.length}` : '',
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
            <button type="button" className="btn-ghost" onClick={() => setOutcome(null)}>
              Dismiss
            </button>
          </div>
          <ul className="divide-y divide-border text-sm">
            {outcome.updated.map((row) => (
              <li key={`u-${row.orderNumber}`} className="flex flex-wrap justify-between gap-2 py-1.5">
                <span>{row.orderNumber}</span>
                <span className="tabular-nums text-secondary">
                  {formatCurrency(row.previousShipping)} → {formatCurrency(row.newShipping)}
                </span>
              </li>
            ))}
            {outcome.skipped.map((row) => (
              <li key={`s-${row.orderNumber}`} className="flex flex-wrap items-center justify-between gap-2 py-1.5">
                <span>{row.orderNumber}</span>
                <span className="flex items-center gap-2 text-secondary">
                  {row.reason}
                  <StatusBadge status="skipped" />
                </span>
              </li>
            ))}
            {outcome.failed.map((orderNumber) => (
              <li key={`f-${orderNumber}`} className="flex flex-wrap items-center justify-between gap-2 py-1.5">
                <span>{orderNumber}</span>
                <StatusBadge status="failed" />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <DataTable
        data={orders}
        getRowKey={(order) => order.id}
        resultCount={selectedOrders.length > 0 ? `${selectedOrders.length} selected` : resultCount}
        actions={
          <>
            <button
              type="button"
              className="btn-ghost"
              disabled={editable.length === 0}
              onClick={() => setSelected(allSelected ? new Set() : new Set(editable.map((order) => order.id)))}
            >
              {allSelected ? 'Clear selection' : 'Select all'}
            </button>
            <button
              type="button"
              className="btn-primary"
              disabled={selectedOrders.length === 0}
              onClick={() => {
                setPrice('');
                setReason('');
                setError(null);
                setOpen(true);
              }}
            >
              Edit shipping
            </button>
          </>
        }
        emptyState={emptyState}
        footer={footer}
        columns={[
          {
            key: 'select',
            header: '',
            className: 'w-10',
            render: (order) => (
              <input
                type="checkbox"
                className="h-4 w-4"
                checked={selected.has(order.id) && !order.locked}
                disabled={order.locked || isPending}
                onChange={() => toggle(order.id)}
                aria-label={order.locked ? `${order.orderNumber} can't be edited` : `Select ${order.orderNumber}`}
              />
            ),
          },
          {
            key: 'order',
            header: 'Order',
            className: 'whitespace-nowrap',
            render: (order) => (
              <Link href={`/orders/${order.id}`} className="link font-medium">
                {order.orderNumber}
              </Link>
            ),
          },
          { key: 'status', header: 'Status', render: (order) => <StatusBadge status={order.status} /> },
          { key: 'buyer', header: 'Buyer', priority: 'tertiary', render: (order) => order.buyerName },
          {
            key: 'shipping',
            header: 'Shipping',
            className: 'whitespace-nowrap text-right tabular-nums',
            headerClassName: 'text-right',
            render: (order) => formatCurrency(order.shipping),
          },
          {
            key: 'total',
            header: 'Total',
            priority: 'secondary',
            className: 'whitespace-nowrap text-right tabular-nums',
            headerClassName: 'text-right',
            render: (order) => formatCurrency(order.total),
          },
        ]}
      />

      <ConfirmModal
        open={open}
        title={`Edit shipping for ${selectedOrders.length} ${selectedOrders.length === 1 ? 'order' : 'orders'}`}
        confirmLabel="Save"
        loading={isPending}
        onCancel={() => setOpen(false)}
        onConfirm={submit}
      >
        <div>
          <label htmlFor="bulk-shipping-price" className="field-label">
            Shipping price (₹)
          </label>
          <input
            id="bulk-shipping-price"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            required
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            className="input-base w-full"
            disabled={isPending}
          />
        </div>
        <div>
          <label htmlFor="bulk-shipping-reason" className="field-label">
            Reason
          </label>
          <textarea
            id="bulk-shipping-reason"
            required
            maxLength={200}
            rows={3}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            className="textarea-base w-full"
            disabled={isPending}
          />
        </div>
        {error ? (
          <p role="alert" className="alert-error">
            {error}
          </p>
        ) : null}
      </ConfirmModal>
    </>
  );
};
