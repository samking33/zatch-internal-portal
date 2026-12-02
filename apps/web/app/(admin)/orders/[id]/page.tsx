import type { ReactNode } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { PageHeader } from '../../../../components/PageHeader';
import { SellerName } from '../../../../components/SellerName';
import { StatusBadge, formatStatus } from '../../../../components/StatusBadge';
import { OrderNoteForm } from '../../../../features/orders/OrderNoteForm';
import { RetryRefundAction } from '../../../../features/orders/RetryRefundAction';
import { UpdateShippingAction } from '../../../../features/orders/UpdateShippingAction';
import { SHIPPING_LOCKED_STATUSES } from '../../../../features/orders/filters';
import { fetchOrderDetail } from '../../../../lib/admin-data';
import {
  type AdminOrder,
  type OrderItem,
  canRetryRefund,
  formatCurrency,
  pickFirstValue,
} from '../../../../lib/admin-api';
import { EMPTY_VALUE, formatFullDateTime, formatShortDate, isValidObjectId } from '../../../../lib/format';
import { UpstreamError } from '../../../../lib/server-fetch';

type OrderDetailPageProps = {
  params: Promise<{ id: string }>;
};

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  card: 'Card',
  upi: 'UPI',
  wallet: 'Wallet',
  cod: 'Cash on delivery',
  netbanking: 'Net banking',
  emi: 'EMI',
  paylater: 'Pay later',
};

const FULFILMENT_LABELS: Record<string, string> = {
  zatch_pickup: 'Zatch pickup',
  self_ship: 'Self ship',
};

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="min-w-0">
    <dt className="label-meta">{label}</dt>
    <dd className="mt-0.5 break-words text-sm text-primary">{children}</dd>
  </div>
);

const Card = ({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) => (
  <section className="card-shell card-padding">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h2 className="section-title">{title}</h2>
      {action}
    </div>
    {children}
  </section>
);

const readString = (record: Record<string, unknown>, path: string): string => {
  const value = pickFirstValue(record, [path]);
  return typeof value === 'string' ? value : '';
};

const readNumber = (record: Record<string, unknown>, path: string): number => {
  const value = pickFirstValue(record, [path]);
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
};

// Where an item came from: reel, bargain, share link or search.
const itemSourceDetails = (item: OrderItem): string[] =>
  [
    item.bitTitle ? `Reel: ${item.bitTitle}` : '',
    item.bargain
      ? `Bargain: ${formatCurrency(item.bargain.offeredPrice)} (was ${formatCurrency(item.bargain.originalPrice)})`
      : '',
    item.sharedByName ? `Shared by ${item.sharedByName}` : '',
    item.searchKeyword ? `Search: “${item.searchKeyword}”` : '',
  ].filter(Boolean);

const deliveryLines = (order: AdminOrder): string[] => {
  const cityLine = [[order.deliveryCity, order.deliveryState].filter(Boolean).join(', '), order.deliveryPincode]
    .filter(Boolean)
    .join(' ');
  const lines = [order.deliveryAddressLine, order.deliveryLandmark ? `Near ${order.deliveryLandmark}` : '', cityLine].filter(
    Boolean,
  );
  return lines.length > 0 ? lines : [order.deliveryFullAddress].filter(Boolean);
};

const loadOrder = async (id: string): Promise<AdminOrder | null> => {
  try {
    return await fetchOrderDetail(id);
  } catch (error) {
    if (error instanceof UpstreamError && error.status === 404) notFound();
    return null;
  }
};

const OrderDetailPage = async ({ params }: OrderDetailPageProps) => {
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();

  const order = await loadOrder(id);

  if (!order) {
    return (
      <>
        <PageHeader title="Order" backHref="/orders" />
        <div className="card-shell card-padding flex flex-wrap items-center justify-between gap-3">
          <p role="alert" className="text-sm text-primary">
            Couldn&apos;t load this order.
          </p>
          <Link href={`/orders/${id}`} className="btn-ghost">
            Retry
          </Link>
        </div>
      </>
    );
  }

  const canEditShipping = !SHIPPING_LOCKED_STATUSES.includes(order.status);
  const showRefund = order.refund !== null || canRetryRefund(order);
  const couponCode = readString(order.raw, 'coupon.code');
  const couponDiscount = readNumber(order.raw, 'coupon.discount');
  const refundError = readString(order.raw, 'refund.lastError');
  const refundAttempts = readNumber(order.raw, 'refund.attempts');
  const address = deliveryLines(order);
  // Stored invoice URLs are sanitized; without them the download route generates the PDF.
  const invoiceHref = (type: 'buyer' | 'seller') =>
    (type === 'buyer' ? order.buyerInvoiceUrl : order.sellerInvoiceUrl) ||
    `/api/admin/orders/${id}/invoice/download?type=${type}`;

  return (
    <>
      <PageHeader
        title={order.orderId}
        backHref="/orders"
        badge={<StatusBadge status={order.status} />}
        actions={
          <>
            <a href={invoiceHref('buyer')} target="_blank" rel="noopener noreferrer" className="btn-ghost">
              Buyer invoice
            </a>
            <a href={invoiceHref('seller')} target="_blank" rel="noopener noreferrer" className="btn-ghost">
              Seller invoice
            </a>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 space-y-4 lg:col-span-2">
          <Card title="Summary">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
              <Field label="Payment">
                {order.paymentStatus ? <StatusBadge status={order.paymentStatus} /> : EMPTY_VALUE}
              </Field>
              <Field label="Method">{PAYMENT_METHOD_LABELS[order.paymentMethod] ?? (order.paymentMethod || EMPTY_VALUE)}</Field>
              <Field label="Type">{order.orderType || EMPTY_VALUE}</Field>
              <Field label="Source">
                {order.orderSource ? formatStatus(order.orderSource) : EMPTY_VALUE}
                {order.liveSessionTitle ? <span className="text-secondary"> · {order.liveSessionTitle}</span> : null}
              </Field>
              <Field label="Coupon">
                {couponCode ? `${couponCode}${couponDiscount ? ` (−${formatCurrency(couponDiscount)})` : ''}` : EMPTY_VALUE}
              </Field>
              <Field label="Placed">{formatFullDateTime(order.createdAt)}</Field>
              <Field label="Paid on">{formatFullDateTime(order.paidAt)}</Field>
              <Field label="Expected delivery">{formatShortDate(order.expectedDelivery)}</Field>
              <Field label="Transaction ID">{order.paymentTransactionId || EMPTY_VALUE}</Field>
            </dl>

            <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-border pt-4 sm:grid-cols-5">
              <Field label="Subtotal">{formatCurrency(order.subtotal)}</Field>
              <Field label="Discount">{formatCurrency(order.discount)}</Field>
              <Field label="Shipping">{formatCurrency(order.shipping)}</Field>
              <Field label="Tax">{formatCurrency(order.tax)}</Field>
              <Field label="Total">
                <span className="font-semibold">{formatCurrency(order.total)}</span>
              </Field>
            </dl>

            {order.cancellation ? (
              <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-border pt-4 sm:grid-cols-3">
                <Field label="Cancelled by">
                  {order.cancellation.cancelledBy ? formatStatus(order.cancellation.cancelledBy) : EMPTY_VALUE}
                </Field>
                <Field label="Cancelled on">{formatFullDateTime(order.cancellation.cancelledAt)}</Field>
                <Field label="Reason">{order.cancellation.reason || EMPTY_VALUE}</Field>
              </dl>
            ) : null}
          </Card>

          <Card title={`Items (${order.items.length})`}>
            {order.items.length === 0 ? (
              <p className="text-sm text-secondary">No items</p>
            ) : (
              <ul className="divide-y divide-border">
                {order.items.map((item, index) => {
                  const variant = [item.color, item.size].filter(Boolean).join(' / ');
                  const sources = itemSourceDetails(item);

                  return (
                    <li key={`${item.productId}-${index}`} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt="" className="h-12 w-12 shrink-0 rounded-md border border-border object-cover" />
                      ) : (
                        <div className="h-12 w-12 shrink-0 rounded-md border border-border bg-subtle" aria-hidden="true" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                          {item.productId ? (
                            <Link href={`/products/${item.productId}`} className="link font-medium">
                              {item.name}
                            </Link>
                          ) : (
                            <span className="font-medium">{item.name}</span>
                          )}
                          <span className="text-sm tabular-nums">{formatCurrency(item.total)}</span>
                        </div>
                        <p className="mt-0.5 text-xs text-secondary">
                          {[`${item.qty} × ${formatCurrency(item.price)}`, variant, item.sku ? `SKU ${item.sku}` : '']
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                        {sources.length > 0 ? <p className="mt-0.5 text-xs text-secondary">{sources.join(' · ')}</p> : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card
            title="Shipping"
            action={
              canEditShipping ? (
                <UpdateShippingAction orderId={id} orderNumber={order.orderId} currentShippingPrice={order.shipping} />
              ) : undefined
            }
          >
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3">
              <Field label="Charge">{formatCurrency(order.shipping)}</Field>
              <Field label="Fulfilment">{FULFILMENT_LABELS[order.fulfilmentMode] ?? EMPTY_VALUE}</Field>
              <div className="col-span-2">
                <Field label="Pickup address">{order.pickupAddress || EMPTY_VALUE}</Field>
              </div>
            </dl>

            {order.shipments.length > 0 ? (
              <ul className="mt-4 divide-y divide-border border-t border-border">
                {order.shipments.map((shipment, index) => (
                  <li key={`${shipment.awb}-${index}`} className="flex flex-wrap items-center justify-between gap-2 pt-3">
                    <div className="min-w-0 text-sm">
                      <div className="font-medium">{shipment.courier || EMPTY_VALUE}</div>
                      <div className="text-xs text-secondary">
                        AWB {shipment.awb || EMPTY_VALUE}
                        {shipment.statusAt ? ` · ${formatFullDateTime(shipment.statusAt)}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {shipment.status ? <StatusBadge status={shipment.status} /> : null}
                      {shipment.trackingUrl ? (
                        <a href={shipment.trackingUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost">
                          Track
                        </a>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 border-t border-border pt-3 text-sm text-secondary">No shipments</p>
            )}
          </Card>

          <Card title="Timeline">
            {order.statusHistory.length === 0 ? (
              <p className="text-sm text-secondary">No updates</p>
            ) : (
              <ol className="space-y-3">
                {order.statusHistory.map((event, index) => (
                  <li key={`${event.status}-${event.timestamp}-${index}`} className="flex flex-wrap items-start gap-x-3 gap-y-1">
                    <StatusBadge status={event.status || 'unknown'} />
                    <span className="text-sm text-secondary">{formatFullDateTime(event.timestamp)}</span>
                    {event.note ? <p className="w-full text-sm text-primary">{event.note}</p> : null}
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>

        <div className="min-w-0 space-y-4">
          {showRefund ? (
            <Card title="Refund" action={order.refund ? <StatusBadge status={order.refund.status} /> : undefined}>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-3">
                <Field label="Amount">{order.refund ? formatCurrency(order.refund.amount) : EMPTY_VALUE}</Field>
                <Field label="Attempts">{refundAttempts || EMPTY_VALUE}</Field>
                <Field label="Processed">{formatFullDateTime(order.refund?.processedAt)}</Field>
                <Field label="Reason">{order.refund?.reason || EMPTY_VALUE}</Field>
                {refundError ? (
                  <div className="col-span-2">
                    <Field label="Error">{refundError}</Field>
                  </div>
                ) : null}
              </dl>
              {canRetryRefund(order) ? (
                <div className="mt-4">
                  <RetryRefundAction orderId={id} orderNumber={order.orderId} amount={order.total} />
                </div>
              ) : null}
            </Card>
          ) : null}

          <Card title="Buyer">
            <dl className="space-y-3">
              <Field label="Name">{order.buyerName || EMPTY_VALUE}</Field>
              <Field label="Phone">{order.buyerPhone || EMPTY_VALUE}</Field>
              <Field label="Email">{order.buyerEmail || EMPTY_VALUE}</Field>
              <Field label="Delivery phone">{order.deliveryPhone || EMPTY_VALUE}</Field>
              <Field label="Delivery address">
                {address.length > 0 ? address.map((line) => <span key={line} className="block">{line}</span>) : EMPTY_VALUE}
              </Field>
            </dl>
          </Card>

          <Card title="Seller">
            <dl className="space-y-3">
              <Field label="Name">
                <SellerName id={order.sellerId} businessName={order.sellerBusinessName} username={order.sellerName} />
              </Field>
              <Field label="Phone">{order.sellerPhone || EMPTY_VALUE}</Field>
            </dl>
          </Card>

          <Card title="Admin note">
            {/* Remount when the stored note changes (e.g. a shipping edit appended to it). */}
            <OrderNoteForm key={order.adminNote} orderId={id} note={order.adminNote} />
          </Card>
        </div>
      </div>
    </>
  );
};

export default OrderDetailPage;
