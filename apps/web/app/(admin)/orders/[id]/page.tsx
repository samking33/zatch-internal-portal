import Link from 'next/link';
import { notFound } from 'next/navigation';

import { MetricStrip } from '../../../../components/MetricStrip';
import { PageHeader } from '../../../../components/PageHeader';
import { StatusBadge } from '../../../../components/StatusBadge';
import { Tabs } from '../../../../components/Tabs';
import { UpdateShippingAction } from '../../../../features/orders/UpdateShippingAction';
import { fetchOrderDetail, fetchOrderInvoice, fetchOrderShipping } from '../../../../lib/admin-data';
import { formatCurrency } from '../../../../lib/admin-api';
import { formatFullDateTime, isValidObjectId } from '../../../../lib/format';

const ORDER_TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'address', label: 'Buyer & Delivery' },
  { key: 'items', label: 'Line Items' },
  { key: 'timeline', label: 'Status Timeline' },
  { key: 'shipping', label: 'Shipping' },
];

type OrderDetailPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const OrderDetailPage = async ({ params, searchParams }: OrderDetailPageProps) => {
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();
  const resolved = await searchParams;
  const activeTab = typeof resolved.tab === 'string' ? resolved.tab : 'overview';

  const [order, shipping, invoice] = await Promise.all([
    fetchOrderDetail(id),
    fetchOrderShipping(id),
    fetchOrderInvoice(id).catch(() => null),
  ]);

  const rawItems = Array.isArray(order.raw.items) ? order.raw.items : [];
  const statusHistory = Array.isArray(order.raw.statusHistory) ? order.raw.statusHistory : [];

  const buildHref = (tab: string) => `/orders/${id}?tab=${tab}`;

  const deliveryLines = [
    order.deliveryFullAddress,
    order.deliveryAddressLine,
    order.deliveryLandmark ? `Near: ${order.deliveryLandmark}` : '',
    [order.deliveryCity, order.deliveryState, order.deliveryPincode].filter(Boolean).join(', '),
  ].filter(Boolean);

  return (
    <section className="space-y-5">
      <PageHeader
        eyebrow="Order"
        title={order.orderId}
        description="Payment, fulfillment, and delivery details."
        badge={<StatusBadge status={order.status} />}
        tone="fulfillment"
        legend={
          <>
            <span className="filter-chip-active">Order record</span>
            <span className="filter-chip">{order.itemCount} line items</span>
          </>
        }
        actions={
          <Link href="/orders" className="btn-ghost px-4">
            Back to orders
          </Link>
        }
        insight={
          <div className="action-band w-full min-w-[280px]">
            <div className="chart-meta text-[color:var(--metric-brand)]">Order value</div>
            <div className="mt-3 flex items-end justify-between gap-4">
              <div>
                <div className="text-3xl font-semibold tracking-[-0.04em] text-primary">
                  {formatCurrency(order.total)}
                </div>
                <div className="mt-2 text-sm text-secondary">
                  total order value
                </div>
              </div>
              <span className="command-badge">{order.paymentStatus || 'Unknown payment'}</span>
            </div>
          </div>
        }
      />

      <MetricStrip
        items={[
          {
            label: 'Total',
            value: formatCurrency(order.total),
            helper: `Subtotal ${formatCurrency(order.subtotal)}`,
            tone: 'brand',
          },
          {
            label: 'Items',
            value: order.itemCount,
            helper: 'Line items in this order',
            tone: 'neutral',
          },
          {
            label: 'Payment',
            value: order.paymentStatus || 'Unknown',
            helper: order.paymentMethod || 'Method unavailable',
            tone: 'positive',
          },
          {
            label: 'Order type',
            value: order.orderType || 'Unknown',
            helper: order.sellerName || 'Unknown seller',
            tone: 'warning',
          },
        ]}
      />

      <Tabs tabs={ORDER_TABS} activeTab={activeTab} buildHref={buildHref} />

      {activeTab === 'overview' && (
        <section className="card-shell card-padding">
          <div className="label-meta">Order summary</div>
          <h2 className="mt-2 text-lg font-semibold tracking-[-0.02em] text-primary">
            Fulfillment overview
          </h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div>
              <div className="label-meta">Buyer</div>
              <div className="mt-2 text-sm text-primary">{order.buyerName}</div>
            </div>
            <div>
              <div className="label-meta">Seller</div>
              <div className="mt-2 text-sm text-primary">{order.sellerName || 'Unknown seller'}</div>
            </div>
            <div>
              <div className="label-meta">Created</div>
              <div className="mt-2 text-sm text-primary">
                {order.createdAt ? formatFullDateTime(order.createdAt) : 'Unknown'}
              </div>
            </div>
            <div>
              <div className="label-meta">Updated</div>
              <div className="mt-2 text-sm text-primary">
                {order.updatedAt ? formatFullDateTime(order.updatedAt) : 'Unknown'}
              </div>
            </div>
          </div>
          <div className="mt-5 grid gap-4 border-t border-border pt-5 md:grid-cols-2 xl:grid-cols-4">
            <div>
              <div className="label-meta">Subtotal</div>
              <div className="mt-2 text-sm text-primary">{formatCurrency(order.subtotal)}</div>
            </div>
            <div>
              <div className="label-meta">Discount</div>
              <div className="mt-2 text-sm text-primary">{formatCurrency(order.discount)}</div>
            </div>
            <div>
              <div className="label-meta">Shipping</div>
              <div className="mt-2 text-sm text-primary">{formatCurrency(order.shipping)}</div>
            </div>
            <div>
              <div className="label-meta">Tax</div>
              <div className="mt-2 text-sm text-primary">{formatCurrency(order.tax)}</div>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-border pt-5">
            <div className="label-meta mr-1">Invoice</div>
            {invoice?.sellerInvoiceUrl || invoice?.buyerInvoiceUrl ? (
              <>
                {invoice.sellerInvoiceUrl ? (
                  <a href={invoice.sellerInvoiceUrl} target="_blank" rel="noreferrer noopener" className="btn-ghost px-4 text-xs">
                    Download seller invoice
                  </a>
                ) : null}
                {invoice.buyerInvoiceUrl ? (
                  <a href={invoice.buyerInvoiceUrl} target="_blank" rel="noreferrer noopener" className="btn-ghost px-4 text-xs">
                    Download buyer invoice
                  </a>
                ) : null}
              </>
            ) : (
              <a href={`/api/orders/${id}/invoice`} target="_blank" rel="noreferrer noopener" className="btn-ghost px-4 text-xs">
                Download invoice
              </a>
            )}
          </div>
        </section>
      )}

      {activeTab === 'address' && (
        <div className="grid gap-5 md:grid-cols-2">
          <section className="card-shell card-padding">
            <div className="label-meta">Buyer details</div>
            <h2 className="mt-2 text-lg font-semibold tracking-[-0.02em] text-primary">
              Buyer contact
            </h2>
            <p className="mt-2 text-sm leading-6 text-secondary">
              Contact information for the buyer who placed this order.
            </p>
            <div className="mt-5 space-y-4 text-sm">
              <div className="table-secondary-row">
                <div className="label-meta">Name</div>
                <div className="mt-2 text-primary">{order.buyerName || 'Unavailable'}</div>
              </div>
              <div className="table-secondary-row">
                <div className="label-meta">Phone</div>
                <div className="mt-2 text-primary">{order.buyerPhone || 'Unavailable'}</div>
              </div>
              <div className="table-secondary-row">
                <div className="label-meta">Email</div>
                <div className="mt-2 text-primary">{order.buyerEmail || 'Unavailable'}</div>
              </div>
            </div>
          </section>

          <section className="card-shell card-padding">
            <div className="label-meta">Delivery address</div>
            <h2 className="mt-2 text-lg font-semibold tracking-[-0.02em] text-primary">
              Shipping destination
            </h2>
            <p className="mt-2 text-sm leading-6 text-secondary">
              Address the order is being shipped to.
            </p>
            {deliveryLines.length > 0 ? (
              <div className="mt-5 space-y-4 text-sm">
                {order.deliveryAddressLine ? (
                  <div className="table-secondary-row">
                    <div className="label-meta">Address</div>
                    <div className="mt-2 leading-6 text-primary">{order.deliveryAddressLine}</div>
                  </div>
                ) : null}
                {order.deliveryLandmark ? (
                  <div className="table-secondary-row">
                    <div className="label-meta">Landmark</div>
                    <div className="mt-2 text-primary">{order.deliveryLandmark}</div>
                  </div>
                ) : null}
                {order.deliveryCity || order.deliveryState ? (
                  <div className="table-secondary-row">
                    <div className="label-meta">City / State</div>
                    <div className="mt-2 text-primary">
                      {[order.deliveryCity, order.deliveryState].filter(Boolean).join(', ')}
                    </div>
                  </div>
                ) : null}
                {order.deliveryPincode ? (
                  <div className="table-secondary-row">
                    <div className="label-meta">Pincode</div>
                    <div className="mt-2 text-primary">{order.deliveryPincode}</div>
                  </div>
                ) : null}
                {order.deliveryFullAddress ? (
                  <div className="table-secondary-row">
                    <div className="label-meta">Full address</div>
                    <div className="mt-2 leading-6 text-primary">{order.deliveryFullAddress}</div>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="table-secondary-row mt-5 text-sm text-secondary">
                No delivery address was returned for this order.
              </div>
            )}
          </section>
        </div>
      )}

      {activeTab === 'items' && (
        <section className="card-shell card-padding">
          <div className="label-meta">Line items</div>
          <h2 className="mt-2 text-lg font-semibold tracking-[-0.02em] text-primary">
            Order composition
          </h2>
          <p className="mt-2 text-sm leading-6 text-secondary">Items returned in the order payload.</p>
          {rawItems.length === 0 ? (
            <div className="table-secondary-row mt-5 text-sm text-secondary">
              No line items were returned by the order detail route.
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {rawItems.map((item, index) => {
                const record =
                  typeof item === 'object' && item !== null ? (item as Record<string, unknown>) : {};

                return (
                  <article
                    key={`${record.product ?? index}-${index}`}
                    className="table-secondary-row"
                  >
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                      <div>
                        <div className="font-semibold text-primary">
                          {record.name?.toString() ?? 'Unnamed item'}
                        </div>
                        <div className="mt-1 text-xs text-secondary">
                          Qty {record.qty?.toString() ?? '0'} •{' '}
                          {formatCurrency(Number(record.total ?? 0))}
                        </div>
                      </div>
                      <div className="text-sm text-secondary">
                        {record.variant && typeof record.variant === 'object'
                          ? Object.entries(record.variant as Record<string, unknown>)
                              .map(([key, value]) => `${key}: ${String(value)}`)
                              .join(' • ')
                          : 'No variant details'}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {activeTab === 'shipping' && (
        <div className="grid gap-5 md:grid-cols-2">
          <section className="card-shell card-padding">
            <div className="label-meta">Current shipping</div>
            <h2 className="mt-2 text-lg font-semibold tracking-[-0.02em] text-primary">
              Shipping details
            </h2>
            <p className="mt-2 text-sm leading-6 text-secondary">
              Shipping information returned by the API for this order.
            </p>
            {shipping ? (
              <div className="mt-5 space-y-4 text-sm">
                <div className="table-secondary-row">
                  <div className="label-meta">Shipping price</div>
                  <div className="mt-2 text-primary">{formatCurrency(shipping.shippingPrice)}</div>
                </div>
                {shipping.reason ? (
                  <div className="table-secondary-row">
                    <div className="label-meta">Reason</div>
                    <div className="mt-2 text-primary">{shipping.reason}</div>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="table-secondary-row mt-5 text-sm text-secondary">
                No shipping record returned for this order.
              </div>
            )}
          </section>

          <section className="card-shell card-padding">
            <div className="label-meta">Edit shipping</div>
            <h2 className="mt-2 text-lg font-semibold tracking-[-0.02em] text-primary">
              Update shipping price
            </h2>
            <p className="mt-2 text-sm leading-6 text-secondary">
              Change the shipping price for this order. Optionally provide a reason.
            </p>
            <UpdateShippingAction
              orderId={id}
              currentShippingPrice={shipping?.shippingPrice ?? order.shipping}
            />
          </section>
        </div>
      )}

      {activeTab === 'timeline' && (
        <section className="card-shell card-padding">
          <div className="label-meta">History</div>
          <h2 className="mt-2 text-lg font-semibold tracking-[-0.02em] text-primary">
            Status timeline
          </h2>
          {statusHistory.length === 0 ? (
            <div className="table-secondary-row mt-5 text-sm text-secondary">
              No status history was returned.
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {statusHistory.map((entry, index) => {
                const record =
                  typeof entry === 'object' && entry !== null
                    ? (entry as Record<string, unknown>)
                    : {};

                return (
                  <div key={index} className="table-secondary-row">
                    <div className="flex items-center justify-between gap-3">
                      <StatusBadge status={record.status?.toString() ?? 'unknown'} />
                      <span className="text-xs text-secondary">
                        {record.timestamp
                          ? formatFullDateTime(String(record.timestamp))
                          : 'Unknown'}
                      </span>
                    </div>
                    {record.note ? (
                      <div className="mt-3 text-sm text-secondary">{String(record.note)}</div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </section>
  );
};

export default OrderDetailPage;
