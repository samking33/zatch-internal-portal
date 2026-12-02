// Fixtures mirror the response shapes of the upstream admin, order, category and product controllers.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  type AdminOrder,
  canAccessPortal,
  canRetryRefund,
  getApiErrorMessage,
  normalizeAdList,
  normalizeAdStats,
  normalizeCategoryList,
  normalizeContentPerformanceList,
  normalizeOrder,
  normalizeOrderListSummary,
  normalizeOrderSourceStats,
  normalizePayoutList,
  normalizePayoutListStats,
  normalizeProduct,
  normalizeSessionUser,
  normalizeSeller,
  normalizeSellerOrderGroupPage,
  normalizeShippingStats,
  normalizeSpecialHour,
  payoutStatusReason,
} from './admin-api.ts';

test('order detail (adminGetOrderDetailController)', () => {
  const order = normalizeOrder({
    _id: 'o1',
    orderId: 'ORD1',
    status: 'cancelled',
    orderType: 'Prepaid',
    orderSource: 'reel',
    fulfilmentMode: 'zatch_pickup',
    buyerId: { _id: 'b1', username: 'Siripriya', phone: '99', email: 'b@x.in' },
    sellerId: {
      _id: 's1',
      username: 'fancy',
      phone: '88',
      sellerProfile: { businessName: 'FancyEra', address: { pickupAddress: 'Hyd' } },
    },
    liveSessionId: { _id: 'l1', title: 'Diwali live', channelName: 'c1' },
    items: [
      {
        product: { _id: 'p1', name: 'Saree', SKU: 'GEN-ABC123' },
        name: 'Saree',
        image: 'https://cdn/x.jpg',
        variant: { color: 'Red', size: 'M' },
        qty: 2,
        price: 42,
        total: 84,
        bitId: { _id: 'r1', title: 'Reel A' },
        bargainId: { offeredPrice: 40, originalPrice: 50, discountPercentage: 20, status: 'accepted' },
        sharedBy: { username: 'friend', phone: '77' },
        searchKeyword: 'saree',
      },
      { product: 'p2', name: 'Bag', image: 'javascript:alert(1)', qty: 1, price: 10, total: 10, bargainId: 'bg2', bitId: null },
    ],
    pricing: { subtotal: 84, shipping: 0, tax: 15.1, total: 99 },
    payment: { status: 'paid', method: 'upi', transactionId: 'pay_1', paidAt: '2026-11-01' },
    deliveryAddress: { line1: '12 Street', city: 'Hyd', state: 'TS', pincode: '500001', phone: '99' },
    shiprocketShipments: [{ itemIndex: 0, awb: 'AWB1', courierName: 'Delhivery', status: 'shipped', statusAt: '2026-11-01' }],
    tracking: { trackingUrl: 'https://track.example/AWB1', estimatedDelivery: '2026-11-05' },
    dates: { expectedDelivery: '2026-11-04' },
    refund: { status: 'failed', amountPaise: 9900, reason: 'cancelled' },
    invoice: { buyerUrl: 'https://cdn/b.pdf', sellerUrl: 'https://cdn/s.pdf' },
    statusHistory: [{ status: 'cancelled', timestamp: '2026-11-02', note: 'buyer asked' }],
    cancellation: { reason: 'Changed mind', cancelledBy: 'buyer', cancelledAt: '2026-11-02' },
    adminNote: '[Shipping Updated] Old: ₹0 → New: ₹50',
  });

  assert.equal(order.buyerId, 'b1');
  assert.equal(order.sellerName, 'fancy');
  assert.equal(order.sellerBusinessName, 'FancyEra');
  assert.equal(order.sellerPhone, '88');
  assert.equal(order.deliveryAddressLine, '12 Street');
  assert.equal(order.orderSource, 'reel');
  assert.equal(order.fulfilmentMode, 'zatch_pickup');
  assert.equal(order.expectedDelivery, '2026-11-04');
  assert.equal(order.pickupAddress, 'Hyd');
  assert.deepEqual([order.liveSessionId, order.liveSessionTitle], ['l1', 'Diwali live']);
  assert.deepEqual([order.paymentTransactionId, order.paidAt], ['pay_1', '2026-11-01']);
  assert.deepEqual(order.items[0], {
    productId: 'p1',
    name: 'Saree',
    imageUrl: 'https://cdn/x.jpg',
    sku: 'GEN-ABC123',
    qty: 2,
    price: 42,
    total: 84,
    color: 'Red',
    size: 'M',
    bitTitle: 'Reel A',
    bargain: { offeredPrice: 40, originalPrice: 50, discountPercentage: 20, status: 'accepted' },
    sharedByName: 'friend',
    searchKeyword: 'saree',
  });
  assert.deepEqual(
    [order.items[1]?.productId, order.items[1]?.imageUrl, order.items[1]?.bargain, order.items[1]?.bitTitle],
    ['p2', '', null, ''],
  );
  assert.deepEqual(order.statusHistory, [{ status: 'cancelled', timestamp: '2026-11-02', note: 'buyer asked' }]);
  assert.deepEqual(order.cancellation, { reason: 'Changed mind', cancelledBy: 'buyer', cancelledAt: '2026-11-02' });
  assert.match(order.adminNote, /Shipping Updated/);
  assert.deepEqual(order.shipments, [
    { awb: 'AWB1', courier: 'Delhivery', status: 'shipped', statusAt: '2026-11-01', trackingUrl: 'https://track.example/AWB1' },
  ]);
  assert.deepEqual(order.refund, { status: 'failed', amount: 99, reason: 'cancelled', processedAt: '' });
  assert.equal(order.sellerInvoiceUrl, 'https://cdn/s.pdf');
  assert.equal(canRetryRefund(order), true);
});

test('order edge cases', () => {
  const empty = normalizeOrder({});
  assert.equal(empty.refund, null);
  assert.equal(empty.cancellation, null);
  assert.deepEqual([empty.items, empty.statusHistory, empty.liveSessionId], [[], [], '']);
  assert.equal(normalizeOrder({ liveSessionId: 'l9' }).liveSessionId, 'l9');
  assert.equal(normalizeOrder({ tracking: { awb: 'T9', courier: 'BlueDart' } }).shipments[0]?.awb, 'T9');
  assert.equal(normalizeOrder({ invoice: { sellerUrl: 'javascript:alert(1)' } }).sellerInvoiceUrl, '');
  // /api/v1/orders and grouped-by-seller send buyer/seller instead of buyerId/sellerId.
  const v1 = normalizeOrder({ buyer: { _id: 'b2', username: 'B' }, seller: { _id: 's', username: 'S', businessName: 'Biz' } });
  assert.deepEqual([v1.buyerId, v1.buyerName, v1.sellerBusinessName], ['b2', 'B', 'Biz']);
  // DeliveryAddressSchema: line2 and the recipient phone are shown too.
  const addressed = normalizeOrder({ deliveryAddress: { line1: '4 Lake View', line2: 'Apt 2', phone: '98' } });
  assert.deepEqual([addressed.deliveryAddressLine, addressed.deliveryPhone], ['4 Lake View, Apt 2', '98']);
  // lastError is shown on its own; it must not stand in for the refund reason.
  assert.equal(normalizeOrder({ refund: { status: 'failed', lastError: 'Gateway timeout' } }).refund?.reason, '');
});

test('API error messages hide raw backend errors', () => {
  assert.equal(getApiErrorMessage({ message: 'Server error', error: 'Cast to ObjectId failed' }), 'Server error');
  assert.equal(getApiErrorMessage({ message: 'Server error', error: 'E11000 duplicate key error' }), 'Already exists.');
  assert.equal(getApiErrorMessage({ success: false, error: 'Unauthorized' }), 'Unauthorized');
  assert.equal(getApiErrorMessage({}), 'Request failed');
});

test('payout reason only matches the current status', () => {
  const payout = { holdReason: 'Check KYC', failureReason: 'Invalid IFSC' };
  assert.equal(payoutStatusReason({ ...payout, status: 'processing' }), '');
  assert.equal(payoutStatusReason({ ...payout, status: 'hold' }), 'Check KYC');
  assert.equal(payoutStatusReason({ ...payout, status: 'failed' }), 'Invalid IFSC');
});

test('canRetryRefund mirrors refundCancelledOrder', () => {
  const base: AdminOrder = normalizeOrder({
    status: 'cancelled',
    payment: { status: 'paid', method: 'upi', transactionId: 'pay_1' },
  });
  assert.equal(canRetryRefund(base), true);
  assert.equal(canRetryRefund({ ...base, status: 'delivered' }), false);
  assert.equal(canRetryRefund({ ...base, paymentMethod: 'cod' }), false);
  assert.equal(canRetryRefund({ ...base, paymentStatus: 'pending' }), false);
  assert.equal(canRetryRefund({ ...base, paymentTransactionId: '' }), false);
  for (const status of ['pending', 'processed', 'needs_review']) {
    assert.equal(canRetryRefund({ ...base, refund: { status, amount: 1, reason: '', processedAt: '' } }), false);
  }
});

test('order list summary (adminGetAllOrdersController)', () => {
  const summary = normalizeOrderListSummary({
    orders: [],
    counts: { pending: 3, delivered: 5 },
    revenue: {
      total: 1234.5,
      formatted: '₹1234.50',
      paidOrders: 7,
      bySource: {
        live: { revenue: 100, orders: 1 },
        reel: { revenue: 200, orders: 2 },
        bargain: { revenue: 0, orders: 0 },
        search: { revenue: 34.5, orders: 1 },
        share: { revenue: 0, orders: 0 },
        direct: { revenue: 900, orders: 3 },
      },
    },
  });
  assert.deepEqual(summary.counts, { pending: 3, delivered: 5 });
  assert.deepEqual([summary.revenue, summary.paidOrders], [1234.5, 7]);
  assert.deepEqual(summary.bySource.reel, { revenue: 200, orders: 2 });
  assert.deepEqual(summary.bySource.search, { revenue: 34.5, orders: 1 });
  // Seller order route has no summary fields.
  assert.deepEqual(normalizeOrderListSummary({}).bySource.live, { revenue: 0, orders: 0 });
});

test('order stats sources (adminOrderStatsController)', () => {
  const { bySource, conversion } = normalizeOrderSourceStats({
    period: {
      timeRange: 'week',
      totalOrders: 4,
      totalRevenue: '₹500.00',
      bySource: {
        live: { totalOrders: 2, totalRevenue: 300, totalRevenueFormatted: '₹300.00', paidRevenue: 250, paidRevenueFormatted: '₹250.00' },
        reel: {},
        bargain: {},
        search: {},
        share: {},
        direct: { totalOrders: 2, totalRevenue: 200, paidRevenue: 200 },
      },
    },
    conversionRate: {
      live: { orders: 2, sessions: 1, totalViews: 40, uniqueViewers: 20, rateVsViewers: 10, rateVsViews: 5, rateLabel: '10%' },
      reel: { orders: 0, totalReels: 3, totalViews: 0, rate: null, rateLabel: 'N/A' },
      bargain: { orders: 0, initiated: 4, convertedViaBargainModel: 1, rate: 0, rateLabel: '0%' },
      search: { orders: 0, rate: null, rateLabel: 'N/A' },
    },
  });
  assert.deepEqual(bySource.live, { orders: 2, revenue: 300, paidRevenue: 250 });
  assert.deepEqual(bySource.reel, { orders: 0, revenue: 0, paidRevenue: 0 });
  assert.deepEqual(conversion.live, { orders: 2, sessions: 1, views: 40, viewers: 20, rate: 10 });
  assert.deepEqual(conversion.reel, { orders: 0, reels: 3, views: 0, rate: null });
  assert.deepEqual(conversion.bargain, { orders: 0, initiated: 4, rate: 0 });
});

test('grouped-by-seller page (adminGetOrdersGroupedBySellerController)', () => {
  const page = normalizeSellerOrderGroupPage({
    success: true,
    groupedOrders: [
      {
        seller: { _id: 's1', username: 'fancy', businessName: 'FancyEra', phone: '1', email: 'e', profilePic: '' },
        summary: {
          totalOrders: 3,
          totalRevenue: 297,
          totalRevenueFormatted: '₹297',
          amountPayable: 250.5,
          pendingOrders: 1,
          deliveredOrders: 2,
          cancelledOrders: 0,
          isCleared: true,
          lastClearedAt: '2026-11-02',
          lastClearedBy: 'a1',
        },
        orders: [{ _id: 'o1', orderId: 'ORD1', buyer: { _id: 'b1', username: 'B' }, payment: { status: 'paid', isPaid: true } }],
      },
    ],
    pagination: { currentPage: 2, totalPages: 3, totalSellers: 41, limit: 20 },
    appliedFilters: { search: '', clearedFilter: 'all' },
  });
  const [group] = page.items;
  assert.ok(group);
  assert.deepEqual(
    [group.sellerId, group.businessName, group.orderCount, group.totalAmount, group.amountPayable, group.isCleared, group.clearedAt],
    ['s1', 'FancyEra', 3, 297, 250.5, true, '2026-11-02'],
  );
  assert.deepEqual([group.pendingOrders, group.deliveredOrders, group.cancelledOrders], [1, 2, 0]);
  assert.equal(group.orders[0]?.buyerName, 'B');
  assert.deepEqual(page.pagination, { page: 2, limit: 20, total: 41, totalPages: 3 });
});

test('payouts: list vs seller history', () => {
  // listPayoutsController keeps amounts top-level and populates orderId/sellerId.
  const [listPayout] = normalizePayoutList({
    payouts: [
      {
        _id: 'p1',
        orderId: { _id: 'o1', orderId: 'ORD1', pricing: { shipping: 70 } },
        sellerId: { _id: 's1', username: 'fancy', sellerProfile: { businessName: 'FancyEra' } },
        orderRef: 'ORD1',
        status: 'paid',
        orderTotal: 1419,
        commission: 141.9,
        sellerAmount: 1243,
        gstOnCommission: 25.54,
        tcs: 7.1,
        tds: 1.42,
        tdsApplicable: true,
        totalDeductions: 176,
        deliveredAt: '2026-05-27',
        paidAt: '2026-06-01',
      },
    ],
  }).items;
  assert.ok(listPayout);
  assert.deepEqual([listPayout.orderId, listPayout.sellerBusinessName, listPayout.deliveredAt], ['o1', 'FancyEra', '2026-05-27']);
  assert.equal(listPayout.settlementDate, '2026-06-01');
  assert.equal(listPayout.breakdown?.gstOnCommission, 25.54);
  assert.equal(listPayout.breakdown?.shippingCharges, 70);
  assert.equal(listPayout.breakdown?.netSellerEarnings, 1243);
  assert.equal(listPayout.sellerInvoiceUrl, '');
  assert.equal(normalizePayoutList({ payouts: [{ _id: 'p0', sellerAmount: 5 }] }).items[0]?.breakdown, null);

  // adminGetSellerSettlementHistoryController nests amounts in `breakdown` and adds invoice links.
  const history = normalizePayoutList({
    payouts: [
      {
        _id: 'p2',
        paymentId: 'PAY-ABC123',
        orderRef: 'ORD2',
        orderId: 'ORD2',
        status: 'pending',
        breakdown: { orderTotal: 500, commission: 40, sellerPayoutAmount: 420, netSellerEarnings: 420, settlementDate: '2026-07-01' },
        invoice: { available: true, sellerUrl: 'https://cdn/s2.pdf', buyerUrl: 'https://cdn/b2.pdf' },
      },
      { _id: 'p3', orderRef: 'ORD3', status: 'hold', breakdown: { orderTotal: 1 }, invoice: { available: false } },
    ],
    pagination: { total: 2, page: 1, totalPages: 1 },
  });
  const [historyPayout, noInvoice] = history.items;
  assert.ok(historyPayout && noInvoice);
  assert.deepEqual(
    [historyPayout.sellerAmount, historyPayout.commission, historyPayout.orderTotal, historyPayout.settlementDate, historyPayout.paymentId],
    [420, 40, 500, '2026-07-01', 'PAY-ABC123'],
  );
  assert.deepEqual([historyPayout.sellerInvoiceUrl, historyPayout.buyerInvoiceUrl], ['https://cdn/s2.pdf', 'https://cdn/b2.pdf']);
  assert.equal(noInvoice.sellerInvoiceUrl, '');
  assert.equal(history.pagination.total, 2);
});

test('payout list stats (listPayoutsController)', () => {
  const stats = normalizePayoutListStats({
    stats: { pending: 2, approved: 0, paid: 5, failed: 1, hold: 1, totalPendingAmount: '₹1200.50', totalPaidAmount: '₹9000.00', totalCommission: '₹800.25' },
  });
  assert.deepEqual(stats.counts, { pending: 2, approved: 0, processing: 0, paid: 5, failed: 1, hold: 1 });
  assert.deepEqual([stats.pendingAmount, stats.paidAmount, stats.commission], [1200.5, 9000, 800.25]);
});

test('sellers: list, detail and suspension', () => {
  // adminGetAllSellersController adds productCount and omits accountStatus.
  const listed = normalizeSeller({
    _id: 's1',
    username: 'fancy',
    sellerStatus: 'active',
    productCount: 12,
    sellerProfile: { businessName: 'FancyEra', taxIdType: 'enrollment', enrollmentId: 'ENR1' },
  });
  assert.deepEqual([listed.active, listed.productCount, listed.productStats], [null, 12, null]);
  assert.deepEqual([listed.taxIdType, listed.enrollmentId], ['enrollment', 'ENR1']);

  // adminGetSellerDetailController adds stats.
  const detail = normalizeSeller({
    _id: 's1',
    sellerStatus: 'rejected',
    accountStatus: 'disabled',
    stats: { totalProducts: 10, activeProducts: 7, soldProducts: 2 },
  });
  assert.equal(detail.active, false);
  assert.equal(detail.productCount, null);
  assert.deepEqual(detail.productStats, { totalProducts: 10, activeProducts: 7, soldProducts: 2 });
  assert.equal(normalizeSeller({ sellerStatus: 'active', accountStatus: 'enabled' }).active, true);
});

test('product detail (adminGetProductDetailController)', () => {
  const product = normalizeProduct({
    _id: 'p1',
    name: 'Saree',
    SKU: 'GEN-ABC123',
    status: 'active',
    sellerId: { _id: 's1', username: 'fancy', phone: '88', sellerProfile: { businessName: 'FancyEra' } },
    isSold: true,
    isTopPick: true,
    topPickExpiresAt: '2026-12-09T00:00:00.000Z',
    analytics: { totalSales: 4 },
    variants: [{ color: 'Red', size: 'M', stock: 3, price: 500 }],
  });
  assert.deepEqual(
    [product.sku, product.sellerBusinessName, product.sellerPhone, product.isSold, product.isTopPick, product.topPickExpiresAt, product.totalSales],
    ['GEN-ABC123', 'FancyEra', '88', true, true, '2026-12-09T00:00:00.000Z', 4],
  );
  assert.deepEqual(product.variants, [{ color: 'Red', size: 'M', stock: 3, price: 500, discountedPrice: null }]);
  assert.deepEqual([normalizeProduct({}).isTopPick, normalizeProduct({}).variants], [false, []]);
});

test('content performance (adminContentPerformanceController)', () => {
  const perf = normalizeContentPerformanceList({
    tab: 'reels',
    data: [
      {
        _id: 'r1',
        title: 'Reel A',
        thumbnail: 'https://cdn/t.jpg',
        seller: { _id: 's1', username: 'fancy', businessName: null },
        analytics: { views: 1000, totalOrders: 25, totalRevenue: 4999.5, uniqueBuyers: 20, conversionRate: '2.5%' },
      },
      { _id: 'l1', title: 'Live A', host: { username: 'host1', businessName: 'HostBiz' }, analytics: {} },
    ],
    pagination: { total: 2, page: 1, limit: 20, totalPages: 1, hasMore: false },
  });
  const [reel, live] = perf.items;
  assert.ok(reel && live);
  assert.deepEqual(
    [reel.label, reel.views, reel.orders, reel.revenue, reel.uniqueBuyers, reel.conversionRate, reel.imageUrl, reel.sellerName],
    ['Reel A', 1000, 25, 4999.5, 20, 2.5, 'https://cdn/t.jpg', 'fancy'],
  );
  assert.equal(live.sellerName, 'HostBiz');
  assert.equal(perf.pagination.total, 2);
});

test('categories (listCategoriesController)', () => {
  const [category] = normalizeCategoryList({
    success: true,
    categories: [
      {
        _id: 'c1',
        name: 'Fashion',
        slug: 'fashion',
        image: { public_id: 'x', url: 'https://cdn/c.png' },
        subCategories: [{ _id: 'sc1', name: 'Sarees', slug: 'sarees', image: { public_id: '', url: '' } }],
        createdAt: '2026-01-01',
      },
    ],
  });
  assert.deepEqual(category, {
    id: 'c1',
    name: 'Fashion',
    slug: 'fashion',
    imageUrl: 'https://cdn/c.png',
    subCategories: [{ id: 'sc1', name: 'Sarees', slug: 'sarees', imageUrl: '' }],
    createdAt: '2026-01-01',
  });
  assert.deepEqual(normalizeCategoryList({}), []);
});

test('ads list and stats (adminAdController)', () => {
  const ads = normalizeAdList({
    success: true,
    data: [
      {
        _id: 'ad1',
        id: 'ad1',
        title: 'Diwali sale',
        description: '',
        imageUrl: 'https://cdn/ad.webp',
        imagePublicId: 'zatch/Ads/ad',
        placement: 'home_banner',
        redirectType: 'external',
        redirectValue: 'https://zatch.in/sale',
        priority: 5,
        startDate: '2026-11-01T00:00:00.000Z',
        endDate: '2026-12-31T00:00:00.000Z',
        isActive: true,
        deactivatedReason: null,
        impressions: 200,
        clicks: 5,
        status: 'live',
        ctr: 2.5,
      },
    ],
    pagination: { page: 1, limit: 20, total: 21, pages: 2 },
  });
  const [ad] = ads.items;
  assert.ok(ad);
  assert.deepEqual(
    [ad.id, ad.placement, ad.redirectType, ad.redirectValue, ad.priority, ad.isActive, ad.status, ad.ctr, ad.deactivatedReason],
    ['ad1', 'home_banner', 'external', 'https://zatch.in/sale', 5, true, 'live', 2.5, ''],
  );
  assert.deepEqual(ads.pagination, { page: 1, limit: 20, total: 21, totalPages: 2 });

  const stats = normalizeAdStats({
    success: true,
    data: { total: 4, live: 1, scheduled: 1, expired: 1, disabled: 1, impressions: 200, clicks: 5, ctr: 2.5 },
  });
  assert.deepEqual(stats, { total: 4, live: 1, scheduled: 1, expired: 1, disabled: 1, impressions: 200, clicks: 5, ctr: 2.5 });
});

test('special hour (adminGetSpecialHourController)', () => {
  const state = normalizeSpecialHour({
    success: true,
    enabled: true,
    liveNow: false,
    endAt: '2026-12-01T00:00:00.000Z',
    enabledAt: '2026-11-30T00:00:00.000Z',
    disabledAt: null,
    sellers: [
      { label: 'Le Chatelard 1802', sellerId: 's1', mode: 'tiered', percent: null, tiers: [{ minAmount: 2500, percent: 10 }], activeProducts: 3 },
      { label: 'FancyEra', sellerId: 's2', mode: 'flat', percent: 20, tiers: null, activeProducts: 9 },
    ],
  });
  assert.deepEqual([state.enabled, state.liveNow, state.endAt, state.disabledAt], [true, false, '2026-12-01T00:00:00.000Z', '']);
  assert.deepEqual(state.sellers[0], {
    sellerId: 's1',
    label: 'Le Chatelard 1802',
    mode: 'tiered',
    percent: null,
    tiers: [{ minAmount: 2500, percent: 10 }],
    activeProducts: 3,
  });
  assert.deepEqual([state.sellers[1]?.percent, state.sellers[1]?.tiers], [20, []]);
});

test('shipping stats (adminShippingStatsController)', () => {
  const stats = normalizeShippingStats({
    success: true,
    shippingStats: {
      totalShippingCollected: '₹1250.00',
      averageShipping: '₹41.67',
      maxShipping: '₹120.00',
      minShipping: '₹0.00',
      totalOrders: 30,
      freeShippingOrders: 10,
      paidShippingOrders: 20,
    },
    shippingByStatus: [{ _id: 'delivered', totalShipping: 900, orderCount: 18 }],
  });
  assert.deepEqual(
    [stats.totalShippingCollected, stats.averageShipping, stats.maxShipping, stats.minShipping],
    [1250, 41.67, 120, 0],
  );
  assert.deepEqual([stats.totalOrders, stats.freeShippingOrders, stats.paidShippingOrders], [30, 10, 20]);
  assert.deepEqual(stats.byStatus, [{ status: 'delivered', totalShipping: 900, orderCount: 18 }]);
});

test('portal access is super admin only (adminLoginController user)', () => {
  const access = (user: Record<string, unknown>) => canAccessPortal(normalizeSessionUser(user));
  assert.equal(access({ _id: 'a1', role: 'super_admin', isAdmin: true }), true);
  assert.equal(access({ _id: 'a2', role: 'operational_admin', isAdmin: true }), false);
  assert.equal(access({ _id: 'a3', role: 'user' }), false);
});
