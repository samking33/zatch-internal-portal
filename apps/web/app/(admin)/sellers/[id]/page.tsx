import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';

import { EmptyState } from '../../../../components/EmptyState';
import { PageHeader } from '../../../../components/PageHeader';
import { StatusBadge } from '../../../../components/StatusBadge';
import { Tabs } from '../../../../components/Tabs';
import { ORDER_STATUSES } from '../../../../features/orders/filters';
import { SellerOrders } from '../../../../features/sellers/SellerOrders';
import { SellerPayouts } from '../../../../features/sellers/SellerPayouts';
import { SellerStatusActions } from '../../../../features/sellers/SellerStatusActions';
import { TaxIdTypeForm } from '../../../../features/sellers/TaxIdTypeForm';
import { ORDER_SOURCES, PAYOUT_STATUSES, type AdminSeller } from '../../../../lib/admin-api';
import { fetchSellerDetail } from '../../../../lib/admin-data';
import { EMPTY_VALUE, clampPage, formatShortDate, isValidObjectId } from '../../../../lib/format';
import { UpstreamError } from '../../../../lib/server-fetch';

const SELLER_TABS = [
  { key: 'profile', label: 'Profile' },
  { key: 'documents', label: 'Documents' },
  { key: 'orders', label: 'Orders' },
  { key: 'payouts', label: 'Payouts' },
] as const;

const SHIPPING_LABELS: Record<string, string> = {
  zatch_pickup: 'Zatch pickup',
  self_ship: 'Self ship',
};

const DOCUMENT_LABELS: Record<string, string> = {
  pan: 'PAN',
  aadhar: 'Aadhaar',
  gst_certificate: 'GST certificate',
};

const IMAGE_URL = /\.(png|jpe?g|webp|gif)$/i;

const pickOption = <T extends string>(value: unknown, options: readonly T[]): T | '' =>
  options.find((option) => option === value) ?? '';

type SellerDetailPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <div>
    <dt className="label-meta">{label}</dt>
    <dd className="mt-0.5 break-words text-sm">{children === '' || children == null ? EMPTY_VALUE : children}</dd>
  </div>
);

const Card = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="card-shell card-padding">
    <h2 className="section-title">{title}</h2>
    <div className="mt-3">{children}</div>
  </section>
);

const ProfileTab = ({ seller }: { seller: AdminSeller }) => {
  const { address } = seller;
  // The normalizer falls back to an address line when city is missing; don't repeat it.
  const city = address.city === address.pickupAddress || address.city === address.billingAddress ? '' : address.city;
  const reasonLabel =
    seller.active === false ? 'Suspension reason' : seller.rejectionMessage ? 'Rejection reason' : 'Approval message';

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <Card title="Business">
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            <Field label="Business name">{seller.businessName}</Field>
            <Field label="Username">{seller.username}</Field>
            <Field label="Phone">{[seller.countryCode, seller.phone].filter(Boolean).join(' ')}</Field>
            <Field label="Email">{seller.email}</Field>
            <Field label="Shipping">{SHIPPING_LABELS[seller.shippingMethod] ?? seller.shippingMethod}</Field>
            <Field label="Joined">{formatShortDate(seller.createdAt)}</Field>
          </dl>
        </Card>

        <Card title="Tax">
          <div className="space-y-3">
            <TaxIdTypeForm sellerId={seller.id} value={seller.taxIdType} />
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              <Field label="GSTIN">{seller.gstin}</Field>
              <Field label="Enrollment ID">{seller.enrollmentId}</Field>
            </dl>
          </div>
        </Card>

        <Card title="Address">
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            <Field label="Pickup address">{address.pickupAddress}</Field>
            <Field label="Billing address">{address.billingAddress}</Field>
            <Field label="City">{city}</Field>
            <Field label="State">{address.state}</Field>
            <Field label="Pincode">{address.pincode}</Field>
          </dl>
        </Card>
      </div>

      <div className="space-y-4">
        {seller.rejectionMessage || seller.approvalMessage ? (
          <Card title="Review">
            <dl>
              <Field label={reasonLabel}>{seller.rejectionMessage || seller.approvalMessage}</Field>
            </dl>
          </Card>
        ) : null}

        <Card title="Products">
          {seller.productStats ? (
            <dl className="grid grid-cols-3 gap-3">
              <Field label="Total">{seller.productStats.totalProducts}</Field>
              <Field label="Active">{seller.productStats.activeProducts}</Field>
              <Field label="Sold">{seller.productStats.soldProducts}</Field>
            </dl>
          ) : (
            <p className="text-sm text-secondary">{EMPTY_VALUE}</p>
          )}
        </Card>
      </div>
    </div>
  );
};

const DocumentsTab = ({ seller }: { seller: AdminSeller }) => {
  if (seller.documents.length === 0) {
    return (
      <div className="card-shell">
        <EmptyState title="No documents" />
      </div>
    );
  }

  return (
    <ul className="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {seller.documents.map((document, index) => {
        const label = DOCUMENT_LABELS[document.type] ?? document.type;
        // URLs are already limited to http(s) by the normalizer; only https images load under the CSP.
        const preview = document.url.startsWith('https://') && IMAGE_URL.test(new URL(document.url).pathname);

        return (
          <li key={`${document.publicId}-${index}`} className="card-shell overflow-hidden">
            {preview ? (
              <img src={document.url} alt={label} className="h-40 w-full bg-subtle object-contain" />
            ) : null}
            <div className="flex items-center justify-between gap-2 p-3">
              <span className="text-sm font-medium">{label}</span>
              {document.url ? (
                <a href={document.url} target="_blank" rel="noopener noreferrer" className="link text-sm">
                  Open
                </a>
              ) : (
                <span className="text-sm text-secondary">Not available</span>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
};

const SellerDetailPage = async ({ params, searchParams }: SellerDetailPageProps) => {
  const { id } = await params;
  // Upstream casts this to an ObjectId; anything else is a 500 there.
  if (!isValidObjectId(id)) notFound();

  const query = await searchParams;
  const activeTab = pickOption(query.tab, SELLER_TABS.map((tab) => tab.key)) || 'profile';
  const page = clampPage(typeof query.page === 'string' ? query.page : undefined);

  let seller: AdminSeller;
  try {
    seller = await fetchSellerDetail(id);
  } catch (error) {
    if (error instanceof UpstreamError && error.status === 404) notFound();
    return (
      <>
        <PageHeader title="Seller" backHref="/sellers" />
        <p role="alert" className="card-shell card-padding text-sm text-secondary">
          Couldn&apos;t load this seller.
        </p>
      </>
    );
  }

  const name = seller.businessName || seller.username || 'Seller';

  return (
    <>
      <PageHeader
        title={name}
        backHref="/sellers"
        badge={
          <StatusBadge
            status={seller.active === false ? 'suspended' : seller.sellerStatus === 'active' ? 'approved' : seller.sellerStatus}
          />
        }
        actions={<SellerStatusActions seller={seller} />}
      />

      <Tabs tabs={[...SELLER_TABS]} activeTab={activeTab} buildHref={(key) => `/sellers/${id}?tab=${key}`} />

      {activeTab === 'profile' ? <ProfileTab seller={seller} /> : null}
      {activeTab === 'documents' ? <DocumentsTab seller={seller} /> : null}
      {activeTab === 'orders' ? (
        <SellerOrders
          sellerId={id}
          status={pickOption(query.status, ORDER_STATUSES)}
          source={pickOption(query.source, ORDER_SOURCES)}
          page={page}
        />
      ) : null}
      {activeTab === 'payouts' ? (
        <SellerPayouts sellerId={id} status={pickOption(query.status, PAYOUT_STATUSES)} page={page} />
      ) : null}
    </>
  );
};

export default SellerDetailPage;
