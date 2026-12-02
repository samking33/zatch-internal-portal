import type { ReactNode } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { PageHeader } from '../../../../components/PageHeader';
import { StatusBadge } from '../../../../components/StatusBadge';
import { getCategoryLabel } from '../../../../features/categories/utils';
import { ProductStatusActions } from '../../../../features/products/ProductStatusActions';
import { TopPickToggle } from '../../../../features/products/TopPickActions';
import { fetchCategories, fetchProductDetail } from '../../../../lib/admin-data';
import { formatCurrency, type AdminCategory, type AdminProduct } from '../../../../lib/admin-api';
import { EMPTY_VALUE, formatFullDateTime, formatShortDate, isValidObjectId } from '../../../../lib/format';
import { UpstreamError } from '../../../../lib/server-fetch';

const Detail = ({ label, children }: { label: string; children: ReactNode }) => (
  <div>
    <dt className="label-meta">{label}</dt>
    <dd className="mt-0.5 text-sm text-primary">{children}</dd>
  </div>
);

const ProductDetailPage = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();

  const [productResult, categoriesResult] = await Promise.allSettled([fetchProductDetail(id), fetchCategories()]);

  if (productResult.status === 'rejected') {
    if (productResult.reason instanceof UpstreamError && productResult.reason.status === 404) notFound();
    return (
      <>
        <PageHeader title="Product" backHref="/products" />
        <p role="alert" className="card-shell card-padding text-sm text-secondary">
          Couldn&apos;t load this product.{' '}
          <a href={`/products/${id}`} className="link">
            Retry
          </a>
        </p>
      </>
    );
  }

  const product: AdminProduct = productResult.value;
  const categories: AdminCategory[] = categoriesResult.status === 'fulfilled' ? categoriesResult.value : [];
  const hasDiscount = product.discountedPrice !== null && product.discountedPrice < product.price;
  const topPickExpired =
    product.isTopPick && Boolean(product.topPickExpiresAt) && new Date(product.topPickExpiresAt) < new Date();
  const images = product.images.filter((image) => image.url);

  return (
    <>
      <PageHeader
        title={product.name}
        backHref="/products"
        badge={<StatusBadge status={product.status} />}
        actions={<ProductStatusActions productId={product.id} productName={product.name} status={product.status} />}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <section className="card-shell card-padding">
            <h2 className="section-title">Details</h2>
            <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
              <Detail label="Price">
                {hasDiscount && product.discountedPrice !== null ? (
                  <>
                    {formatCurrency(product.discountedPrice)}{' '}
                    <span className="text-muted line-through">{formatCurrency(product.price)}</span>
                  </>
                ) : (
                  formatCurrency(product.price)
                )}
              </Detail>
              <Detail label="Stock">{product.totalStock}</Detail>
              <Detail label="SKU">{product.sku || EMPTY_VALUE}</Detail>
              <Detail label="Category">{getCategoryLabel(categories, product.category, product.subCategory)}</Detail>
              <Detail label="Seller">
                {product.sellerId ? (
                  <Link href={`/sellers/${product.sellerId}`} className="link">
                    {product.sellerBusinessName || product.sellerName}
                  </Link>
                ) : (
                  EMPTY_VALUE
                )}
              </Detail>
              <Detail label="Seller phone">{product.sellerPhone || EMPTY_VALUE}</Detail>
              <Detail label="Created">{formatFullDateTime(product.createdAt)}</Detail>
              <Detail label="Updated">{formatFullDateTime(product.updatedAt)}</Detail>
            </dl>
          </section>

          <section className="card-shell card-padding">
            <h2 className="section-title">Images</h2>
            {images.length === 0 ? (
              <p className="mt-3 text-sm text-secondary">No images</p>
            ) : (
              <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {images.map((image, index) => (
                  <li key={`${image.publicId}-${index}`}>
                    <a href={image.url} target="_blank" rel="noopener noreferrer" className="block">
                      <img
                        src={image.url}
                        alt={`${product.name}, image ${index + 1}`}
                        loading="lazy"
                        className="aspect-square w-full rounded-card border border-border object-cover"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {product.description ? (
            <section className="card-shell card-padding">
              <h2 className="section-title">Description</h2>
              <p className="mt-3 whitespace-pre-line text-sm text-secondary">{product.description}</p>
            </section>
          ) : null}

          {product.variants.length > 0 ? (
            <section className="table-card">
              <h2 className="section-title border-b border-border px-4 py-3">Variants</h2>
              <div className="table-wrap">
                <table className="min-w-full text-sm">
                  <thead className="bg-subtle text-left text-xs text-muted">
                    <tr>
                      <th scope="col" className="px-4 py-2.5 font-medium">Color</th>
                      <th scope="col" className="px-4 py-2.5 font-medium">Size</th>
                      <th scope="col" className="px-4 py-2.5 text-right font-medium">Price</th>
                      <th scope="col" className="px-4 py-2.5 text-right font-medium">Stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    {product.variants.map((variant, index) => (
                      <tr key={`${variant.color}-${variant.size}-${index}`} className="border-t border-border">
                        <td className="px-4 py-2.5">{variant.color || EMPTY_VALUE}</td>
                        <td className="px-4 py-2.5">{variant.size || EMPTY_VALUE}</td>
                        <td className="px-4 py-2.5 text-right">
                          {variant.discountedPrice !== null
                            ? formatCurrency(variant.discountedPrice)
                            : variant.price !== null
                              ? formatCurrency(variant.price)
                              : EMPTY_VALUE}
                        </td>
                        <td className="px-4 py-2.5 text-right">{variant.stock}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}
        </div>

        <aside className="space-y-4">
          <section className="card-shell card-padding">
            <h2 className="section-title">Top pick</h2>
            <p className="mt-2 text-sm text-secondary">
              {!product.isTopPick
                ? 'Not a top pick'
                : !product.topPickExpiresAt
                  ? 'Yes'
                  : topPickExpired
                  ? `Expired ${formatShortDate(product.topPickExpiresAt)}`
                  : `Until ${formatShortDate(product.topPickExpiresAt)}`}
            </p>
            {/* Promoting a product buyers can't see does nothing; removing is always allowed. */}
            {product.isTopPick || product.status === 'active' ? (
              <div className="mt-3">
                <TopPickToggle productId={product.id} isTopPick={product.isTopPick} />
              </div>
            ) : null}
          </section>

          <section className="card-shell card-padding">
            <h2 className="section-title">Stats</h2>
            <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3">
              <Detail label="Sold">{product.totalSales}</Detail>
              <Detail label="Views">{product.viewCount}</Detail>
              <Detail label="Likes">{product.likeCount}</Detail>
              <Detail label="Saves">{product.saveCount}</Detail>
            </dl>
          </section>
        </aside>
      </div>
    </>
  );
};

export default ProductDetailPage;
