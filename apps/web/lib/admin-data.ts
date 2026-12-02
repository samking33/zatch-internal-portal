import {
  type AdStats,
  type AdminAd,
  type AdminCategory,
  type AdminListResult,
  type AdminOrder,
  type AdminPayout,
  type AdminProduct,
  type AdminSeller,
  type ContentPerformanceItem,
  type OrderListSummary,
  type OrderSourceBreakdown,
  type PayoutListStats,
  type SellerOrderGroup,
  type ShippingStats,
  type SpecialHourState,
  buildSearchParams,
  formatCurrency,
  normalizeAdList,
  normalizeAdStats,
  normalizeCategoryList,
  normalizeContentPerformanceList,
  normalizeCounts,
  normalizeOrder,
  normalizeOrderList,
  normalizeOrderListSummary,
  normalizeOrderSourceStats,
  normalizePayoutList,
  normalizePayoutListStats,
  normalizeProduct,
  normalizeProductList,
  normalizeSeller,
  normalizeSellerList,
  normalizeSellerOrderGroupPage,
  normalizeShippingStats,
  normalizeSpecialHour,
  normalizeStatsRecord,
  pickFirstValue,
} from './admin-api';
import { UpstreamError, serverFetch } from './server-fetch';

// The seller settlement route sends these as "₹1234.00" strings; toNumberValue parses them.
export type SellerSettlementSummary = {
  totalEarned: number;
  totalPending: number;
  totalHeld: number;
  deductionBreakdown: {
    totalOrderValue: number;
    totalCommission: number;
    totalGstOnCommission: number;
    totalTcs: number;
    totalTds: number;
    totalDeductions: number;
  } | null;
  raw: Record<string, unknown>;
};

export type OrderTopSeller = {
  id: string;
  username: string;
  businessName: string;
  orderCount: number;
  totalRevenue: number;
};

export type OrderStats = {
  timeRange: string;
  totalOrders: number;
  totalRevenue: number;
  totalRevenueFormatted: string;
  paidRevenue: number;
  paidRevenueFormatted: string;
  allTimeTotalRevenue: number;
  allTimeTotalRevenueFormatted: string;
  allTimeOrders: number;
  pendingOrders: number;
  deliveredOrders: number;
  statusBreakdown: Record<string, number>;
  // All-time paid revenue, not limited to timeRange.
  topSellers: OrderTopSeller[];
  raw: Record<string, unknown>;
  periodRaw: Record<string, unknown>;
  allTimeRaw: Record<string, unknown>;
};

type QueryValue = string | number | boolean | undefined | null;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const toNumberValue = (value: unknown): number => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === 'string') {
    const normalized = value.replace(/[^\d.-]/g, '');
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
};

const toStringValue = (value: unknown): string => {
  if (typeof value === 'string') {
    return value;
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }

  return '';
};

const getRecord = (value: unknown): Record<string, unknown> => (isRecord(value) ? value : {});

const normalizeOrderStats = (
  payload: Record<string, unknown>,
): OrderStats & OrderSourceBreakdown => {
  const stats = normalizeStatsRecord(payload);
  const periodRaw = getRecord(pickFirstValue(stats, ['period']) ?? stats);
  const allTimeRaw = getRecord(pickFirstValue(stats, ['allTime']));
  const statusBreakdownSource = getRecord(
    pickFirstValue(stats, ['statusBreakdown', 'statusCounts']),
  );

  const statusBreakdown = Object.fromEntries(
    Object.entries(statusBreakdownSource).map(([status, count]) => [status, toNumberValue(count)]),
  );

  const pendingStatuses = [
    'pending',
    'confirmed',
    'processing',
    'ready_to_ship',
    'packed',
    'shipped',
    'out_for_delivery',
  ];

  const pendingOrders = pendingStatuses.reduce(
    (total, status) => total + (statusBreakdown[status] ?? 0),
    0,
  );
  const totalRevenue = toNumberValue(
    pickFirstValue(periodRaw, ['totalRevenue']) ?? pickFirstValue(stats, ['totalRevenue']),
  );
  const paidRevenue = toNumberValue(
    pickFirstValue(periodRaw, ['paidRevenue']) ?? pickFirstValue(stats, ['paidRevenue']),
  );
  const allTimeTotalRevenue = toNumberValue(
    pickFirstValue(allTimeRaw, ['totalRevenue']) ?? pickFirstValue(stats, ['allTimeTotalRevenue']),
  );
  const topSellerSource = pickFirstValue(stats, ['topSellers']);
  const topSellers = (Array.isArray(topSellerSource) ? topSellerSource : []).map((item) => {
    const record = getRecord(item);

    return {
      id: toStringValue(record._id),
      username: toStringValue(record.username),
      businessName: toStringValue(record.businessName),
      orderCount: toNumberValue(record.orderCount),
      totalRevenue: toNumberValue(record.totalRevenue),
    };
  });

  return {
    timeRange: toStringValue(pickFirstValue(periodRaw, ['timeRange'])) || 'week',
    totalOrders: toNumberValue(
      pickFirstValue(periodRaw, ['totalOrders']) ?? pickFirstValue(stats, ['totalOrders']),
    ),
    totalRevenue,
    totalRevenueFormatted:
      toStringValue(pickFirstValue(periodRaw, ['totalRevenue'])) || formatCurrency(totalRevenue),
    paidRevenue,
    paidRevenueFormatted:
      toStringValue(pickFirstValue(periodRaw, ['paidRevenue'])) || formatCurrency(paidRevenue),
    allTimeTotalRevenue,
    allTimeTotalRevenueFormatted:
      toStringValue(pickFirstValue(allTimeRaw, ['totalRevenue'])) ||
      formatCurrency(allTimeTotalRevenue),
    // statusBreakdown is all-time, unlike the period totals.
    allTimeOrders: Object.values(statusBreakdown).reduce((total, count) => total + count, 0),
    pendingOrders,
    deliveredOrders: statusBreakdown.delivered ?? 0,
    statusBreakdown,
    topSellers,
    ...normalizeOrderSourceStats(stats),
    raw: stats,
    periodRaw,
    allTimeRaw,
  };
};

const normalizeDeductionBreakdown = (
  value: unknown,
): SellerSettlementSummary['deductionBreakdown'] => {
  const record = getRecord(value);
  if (Object.keys(record).length === 0) return null;

  return {
    totalOrderValue: toNumberValue(pickFirstValue(record, ['totalOrderValue'])),
    totalCommission: toNumberValue(pickFirstValue(record, ['totalCommission'])),
    totalGstOnCommission: toNumberValue(pickFirstValue(record, ['totalGstOnCommission'])),
    totalTcs: toNumberValue(pickFirstValue(record, ['totalTcs'])),
    totalTds: toNumberValue(pickFirstValue(record, ['totalTds'])),
    totalDeductions: toNumberValue(pickFirstValue(record, ['totalDeductions'])),
  };
};

const normalizeSellerSettlementSummary = (
  payload: Record<string, unknown>,
): SellerSettlementSummary => {
  const stats = getRecord(pickFirstValue(payload, ['summary', 'data.summary']) ?? payload);
  return {
    totalEarned: toNumberValue(pickFirstValue(stats, ['totalEarned'])),
    totalPending: toNumberValue(pickFirstValue(stats, ['totalPending'])),
    totalHeld: toNumberValue(pickFirstValue(stats, ['totalHeld'])),
    deductionBreakdown: normalizeDeductionBreakdown(pickFirstValue(stats, ['deductionBreakdown'])),
    raw: stats,
  };
};

const getPayload = async (path: string): Promise<Record<string, unknown>> => {
  const response = await serverFetch<Record<string, unknown>>(path);
  return response.data;
};

const buildPath = (path: string, params: Record<string, QueryValue> = {}): string => {
  const query = buildSearchParams(params);
  return query ? `${path}?${query}` : path;
};

const normalizeSingle = <T,>(
  payload: Record<string, unknown>,
  paths: string[],
  normalize: (value: unknown) => T,
): T => normalize(pickFirstValue(payload, paths) ?? payload);

export const fetchSellerPage = async (
  params: Record<string, QueryValue> = {},
): Promise<AdminListResult<AdminSeller> & { counts: Record<string, number> }> => {
  const payload = await getPayload(buildPath('/api/v1/admin/sellers', params));
  return { ...normalizeSellerList(payload), counts: normalizeCounts(pickFirstValue(payload, ['counts'])) };
};

export const fetchSellerDetail = async (sellerId: string): Promise<AdminSeller> => {
  const payload = await getPayload(`/api/v1/admin/sellers/${sellerId}`);
  return normalizeSingle(payload, ['data.seller', 'seller', 'data'], normalizeSeller);
};

export const fetchProductPage = async (
  params: Record<string, QueryValue> = {},
): Promise<AdminListResult<AdminProduct> & { counts: Record<string, number> }> => {
  const payload = await getPayload(buildPath('/api/v1/admin/products', params));
  return { ...normalizeProductList(payload), counts: normalizeCounts(pickFirstValue(payload, ['counts'])) };
};

export const fetchProductDetail = async (productId: string): Promise<AdminProduct> => {
  const payload = await getPayload(`/api/v1/admin/products/${productId}`);
  return normalizeSingle(payload, ['data.product', 'product', 'data'], normalizeProduct);
};

export const fetchOrderPage = async (
  params: Record<string, QueryValue> = {},
): Promise<
  AdminListResult<AdminOrder> & { stats: Record<string, unknown>; summary: OrderListSummary }
> => {
  const sellerId = typeof params.sellerId === 'string' ? params.sellerId : undefined;
  const resolvedParams = { ...params };
  delete resolvedParams.sellerId;

  const path = sellerId
    ? buildPath(`/api/v1/admin/orders/seller/${encodeURIComponent(sellerId)}`, resolvedParams)
    : buildPath('/api/v1/admin/orders', resolvedParams);

  const payload = await getPayload(path);
  const list = normalizeOrderList(payload);

  return {
    ...list,
    stats: normalizeStatsRecord(payload),
    summary: normalizeOrderListSummary(payload),
  };
};

export const fetchOrderDetail = async (orderId: string): Promise<AdminOrder> => {
  const payload = await getPayload(`/api/v1/admin/orders/${orderId}`);
  return normalizeSingle(payload, ['data.order', 'order', 'data'], normalizeOrder);
};

export const fetchOrderStats = async (
  params: Record<string, QueryValue> = {},
): Promise<OrderStats & OrderSourceBreakdown> =>
  normalizeOrderStats(await getPayload(buildPath('/api/v1/admin/orders/stats', params)));

export const fetchPayoutPage = async (
  params: Record<string, QueryValue> = {},
): Promise<
  AdminListResult<AdminPayout> & { stats: Record<string, unknown>; listStats: PayoutListStats }
> => {
  const payload = await getPayload(buildPath('/api/v1/admin/settlements/payouts', params));
  const list = normalizePayoutList(payload);

  return {
    ...list,
    stats: normalizeStatsRecord(payload),
    listStats: normalizePayoutListStats(payload),
  };
};

export const fetchSellerSettlement = async (
  sellerId: string,
  params: Record<string, QueryValue> = {},
): Promise<{
  seller: AdminSeller | null;
  payouts: AdminListResult<AdminPayout>;
  summary: SellerSettlementSummary;
}> => {
  const sellerPayload = await getPayload(
    buildPath(`/api/v1/admin/settlements/seller/${encodeURIComponent(sellerId)}`, params),
  );

  return {
    seller: pickFirstValue(sellerPayload, ['seller', 'data.seller'])
      ? normalizeSingle(sellerPayload, ['seller', 'data.seller'], normalizeSeller)
      : null,
    payouts: normalizePayoutList(sellerPayload),
    summary: normalizeSellerSettlementSummary(sellerPayload),
  };
};

export type ContentPerformanceParams = {
  tab: 'reels' | 'live' | 'bargains' | 'products';
  sortBy?: string;
  timeRange?: string;
  page?: number;
  limit?: number;
};

export const fetchContentPerformance = async (
  params: ContentPerformanceParams,
): Promise<AdminListResult<ContentPerformanceItem> & { available: boolean }> => {
  try {
    const payload = await getPayload(buildPath('/api/v1/admin/content-performance', params));
    return { ...normalizeContentPerformanceList(payload), available: true };
  } catch (error) {
    // The controller exists upstream but its route is not mounted yet, so the API answers 404.
    if (error instanceof UpstreamError && error.status === 404) {
      return { ...normalizeContentPerformanceList({}), available: false };
    }
    throw error;
  }
};

export type SellerOrderGroupParams = {
  page?: number;
  // Upstream caps limit at 50.
  limit?: number;
  // Matches seller username or business name.
  search?: string;
  clearedFilter?: 'cleared' | 'uncleared';
};

export const fetchSellerOrderGroupPage = async (
  params: SellerOrderGroupParams = {},
): Promise<AdminListResult<SellerOrderGroup>> => {
  const payload = await getPayload(buildPath('/api/v1/orders/grouped-by-seller', params));
  return normalizeSellerOrderGroupPage(payload);
};

export const fetchShippingStats = async (
  params: { startDate?: string; endDate?: string } = {},
): Promise<ShippingStats> =>
  normalizeShippingStats(await getPayload(buildPath('/api/v1/admin/shipping/stats', params)));

// Public upstream route; categories embed their subcategories.
export const fetchCategories = async (): Promise<AdminCategory[]> =>
  normalizeCategoryList(await getPayload('/api/v1/category'));

export const fetchAdPage = async (
  params: Record<string, QueryValue> = {},
): Promise<AdminListResult<AdminAd>> =>
  normalizeAdList(await getPayload(buildPath('/api/v1/admin/ads', params)));

export const fetchAdStats = async (): Promise<AdStats> =>
  normalizeAdStats(await getPayload('/api/v1/admin/ads/stats'));

export const fetchSpecialHour = async (): Promise<SpecialHourState> =>
  normalizeSpecialHour(await getPayload('/api/v1/admin/special-hour'));
