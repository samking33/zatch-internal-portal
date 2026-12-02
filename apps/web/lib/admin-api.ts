export const DEFAULT_ADMIN_API_URL = 'https://zatch-i8ln.onrender.com';
export const ADMIN_SESSION_TOKEN_COOKIE = 'zatch_admin_token';
export const ADMIN_SESSION_USER_COOKIE = 'zatch_admin_user';
export const ADMIN_SESSION_MAX_AGE = 7 * 24 * 60 * 60;

// The portal is super admin only.
export type AdminRole = 'super_admin' | 'unknown';

export type AdminSessionUser = {
  id: string;
  username: string;
  email: string;
  phone: string;
  countryCode: string;
  role: AdminRole;
  active: boolean;
  profilePicUrl: string | null;
};

export type AdminDocument = {
  type: string;
  url: string;
  publicId: string;
};

export type AdminSeller = {
  id: string;
  username: string;
  businessName: string;
  email: string;
  phone: string;
  countryCode: string;
  sellerStatus: string;
  active: boolean | null;
  profilePicUrl: string | null;
  approvalMessage: string;
  rejectionMessage: string;
  gstin: string;
  shippingMethod: string;
  taxIdType: string;
  enrollmentId: string;
  // Seller list only.
  productCount: number | null;
  // Seller detail only.
  productStats: SellerProductStats | null;
  createdAt: string;
  updatedAt: string;
  documents: AdminDocument[];
  address: {
    pickupAddress: string;
    billingAddress: string;
    city: string;
    state: string;
    pincode: string;
    latitude: number | null;
    longitude: number | null;
  };
  raw: Record<string, unknown>;
};

export type SellerProductStats = {
  totalProducts: number;
  activeProducts: number;
  soldProducts: number;
};

export type ProductVariant = {
  color: string;
  size: string;
  stock: number;
  price: number | null;
  discountedPrice: number | null;
};

export type AdminProduct = {
  id: string;
  name: string;
  description: string;
  status: string;
  category: string;
  subCategory: string;
  sellerId: string;
  sellerName: string;
  sellerBusinessName: string;
  sellerPhone: string;
  sku: string;
  price: number;
  discountedPrice: number | null;
  totalStock: number;
  totalSales: number;
  isSold: boolean;
  isTopPick: boolean;
  topPickExpiresAt: string;
  likeCount: number;
  viewCount: number;
  saveCount: number;
  // Product detail only; the admin product list does not select variants.
  variants: ProductVariant[];
  images: Array<{ url: string; publicId: string }>;
  createdAt: string;
  updatedAt: string;
  raw: Record<string, unknown>;
};

export type AdminOrder = {
  id: string;
  orderId: string;
  status: string;
  orderType: string;
  paymentStatus: string;
  paymentMethod: string;
  total: number;
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  buyerId: string;
  buyerName: string;
  buyerPhone: string;
  sellerId: string;
  sellerName: string;
  sellerBusinessName: string;
  sellerPhone: string;
  itemCount: number;
  items: OrderItem[];
  liveSessionId: string;
  liveSessionTitle: string;
  adminNote: string;
  statusHistory: OrderStatusEvent[];
  cancellation: OrderCancellation | null;
  paymentTransactionId: string;
  paidAt: string;
  fulfilmentMode: string;
  createdAt: string;
  updatedAt: string;
  deliveryCity: string;
  deliveryState: string;
  deliveryPincode: string;
  deliveryAddressLine: string;
  deliveryPhone: string;
  deliveryLandmark: string;
  deliveryFullAddress: string;
  buyerEmail: string;
  orderSource: string;
  expectedDelivery: string;
  pickupAddress: string;
  shipments: OrderShipment[];
  refund: OrderRefund | null;
  buyerInvoiceUrl: string;
  sellerInvoiceUrl: string;
  raw: Record<string, unknown>;
};

export type OrderShipment = {
  awb: string;
  courier: string;
  status: string;
  statusAt: string;
  trackingUrl: string;
};

export type OrderRefund = {
  status: string;
  amount: number;
  reason: string;
  processedAt: string;
};

export const ORDER_SOURCES = ['live', 'reel', 'bargain', 'search', 'share', 'direct'] as const;
export type OrderSource = (typeof ORDER_SOURCES)[number];

export type OrderItemBargain = {
  offeredPrice: number;
  originalPrice: number;
  discountPercentage: number;
  status: string;
};

export type OrderItem = {
  productId: string;
  name: string;
  imageUrl: string;
  sku: string;
  qty: number;
  price: number;
  total: number;
  color: string;
  size: string;
  bitTitle: string;
  bargain: OrderItemBargain | null;
  sharedByName: string;
  searchKeyword: string;
};

export type OrderStatusEvent = {
  status: string;
  timestamp: string;
  note: string;
};

export type OrderCancellation = {
  reason: string;
  cancelledBy: string;
  cancelledAt: string;
};

export type PayoutBreakdown = {
  productAmount: number;
  shippingCharges: number;
  orderTotal: number;
  commission: number;
  commissionNote: string;
  gstOnCommission: number;
  tcs: number;
  tds: number;
  tdsApplicable: boolean;
  totalDeductions: number;
  sellerPayoutAmount: number;
  netSellerEarnings: number;
  payoutStatus: string;
};

export type AdminPayout = {
  id: string;
  orderId: string;
  orderRef: string;
  sellerId: string;
  sellerName: string;
  sellerBusinessName: string;
  status: string;
  sellerAmount: number;
  commission: number;
  orderTotal: number;
  payoutMode: string;
  adminNote: string;
  holdReason: string;
  failureReason: string;
  createdAt: string;
  approvedAt: string;
  paidAt: string;
  deliveredAt: string;
  paymentId: string;
  utrNumber: string;
  settlementDate: string;
  // Seller settlement history only.
  sellerInvoiceUrl: string;
  buyerInvoiceUrl: string;
  breakdown: PayoutBreakdown | null;
  raw: Record<string, unknown>;
};

export type AdminPagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type AdminListResult<T> = {
  items: T[];
  pagination: AdminPagination;
};

export type AdminLoginPayload = {
  accessToken: string;
  user: AdminSessionUser;
};

export type SessionLoginData = {
  user: AdminSessionUser;
};

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const getRecord = (value: unknown): Record<string, unknown> => (isRecord(value) ? value : {});

const getArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

const getValueAtPath = (value: unknown, path: string): unknown =>
  path.split('.').reduce<unknown>((current, segment) => {
    if (!isRecord(current)) {
      return undefined;
    }

    return current[segment];
  }, value);

const firstDefined = (value: unknown, paths: string[]): unknown => {
  for (const path of paths) {
    const result = getValueAtPath(value, path);
    if (result !== undefined && result !== null) {
      return result;
    }
  }

  return undefined;
};

export const pickFirstValue = (value: unknown, paths: string[]): unknown => firstDefined(value, paths);

export const getAdminApiUrl = (): string => {
  const envValue = process.env.ADMIN_API_URL ?? DEFAULT_ADMIN_API_URL;

  return envValue.replace(/\/+$/, '');
};

export const parseJsonResponse = async (response: Response): Promise<Record<string, unknown>> => {
  const text = await response.text();

  if (!text) {
    return {};
  }

  try {
    const parsed = JSON.parse(text) as unknown;
    return getRecord(parsed);
  } catch {
    return {
      message: text,
    };
  }
};

export const getApiErrorMessage = (
  payload: Record<string, unknown>,
  fallback = 'Request failed',
): string => {
  // Backend 500s put raw Mongo or gateway text in `error`, so prefer `message`.
  // A unique-index clash is the one raw error worth telling the user about.
  const rawError = firstDefined(payload, ['error']);
  if (typeof rawError === 'string' && /E11000|duplicate key/i.test(rawError)) {
    return 'Already exists.';
  }

  const messageCandidate = firstDefined(payload, [
    'message',
    'error',
    'details.message',
    'data.message',
  ]);

  if (typeof messageCandidate === 'string' && messageCandidate.trim().length > 0) {
    return messageCandidate;
  }

  return fallback;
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

const toNumberValue = (value: unknown): number => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
};

const toBooleanValue = (value: unknown, fallback = false): boolean => {
  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'string') {
    if (value === 'true') return true;
    if (value === 'false') return false;
  }

  return fallback;
};

const toNullableNumber = (value: unknown): number | null => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
};

// Upstream sends some amounts pre-formatted, e.g. "₹1234.50".
const toAmountValue = (value: unknown): number =>
  toNumberValue(typeof value === 'string' ? value.replace(/[₹,\s]/g, '') : value);

const toNullableRecord = (value: unknown): Record<string, unknown> | null => {
  const record = getRecord(value);
  return Object.keys(record).length > 0 ? record : null;
};

export const normalizeCounts = (value: unknown): Record<string, number> =>
  Object.fromEntries(Object.entries(getRecord(value)).map(([key, count]) => [key, toNumberValue(count)]));

const normalizePopulatedName =(value: unknown, fallbackPaths: string[] = []): string => {
  if (typeof value === 'string') {
    return value;
  }

  const record = getRecord(value);
  return toStringValue(
    firstDefined(record, ['username', 'name', 'sellerProfile.businessName', ...fallbackPaths]),
  );
};

// Mirrors the backend isSuperAdmin check; login already requires isAdmin.
export const normalizeAdminRole = (value: unknown): AdminRole =>
  toStringValue(value) === 'super_admin' ? 'super_admin' : 'unknown';

export const normalizeSessionUser = (value: unknown): AdminSessionUser => {
  const record = getRecord(value);
  const profilePic = getRecord(firstDefined(record, ['profilePic']) ?? {});

  return {
    id: toStringValue(firstDefined(record, ['_id', 'id'])),
    username: toStringValue(firstDefined(record, ['username', 'name'])) || 'Admin',
    email: toStringValue(firstDefined(record, ['email'])),
    phone: toStringValue(firstDefined(record, ['phone', 'mobileNumber'])),
    countryCode: toStringValue(firstDefined(record, ['countryCode'])),
    role: normalizeAdminRole(firstDefined(record, ['role'])),
    active: toBooleanValue(firstDefined(record, ['active', 'isActive']), true),
    profilePicUrl: toStringValue(firstDefined(profilePic, ['url'])) || null,
  };
};

export const canAccessPortal = (user: AdminSessionUser): boolean =>
  user.active && user.role === 'super_admin';

export const sanitizeDocumentUrl = (value: string): string => {
  if (!value) return '';
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return value;
    }
  } catch {
    // not a valid absolute URL
  }
  return '';
};

const normalizeDocument = (value: unknown): AdminDocument => {
  const record = getRecord(value);

  return {
    type: toStringValue(firstDefined(record, ['type'])) || 'document',
    url: sanitizeDocumentUrl(toStringValue(firstDefined(record, ['url']))),
    publicId: toStringValue(firstDefined(record, ['public_id', 'publicId'])),
  };
};

const normalizeSellerProductStats = (value: unknown): SellerProductStats | null => {
  const record = toNullableRecord(value);
  if (!record) return null;

  return {
    totalProducts: toNumberValue(firstDefined(record, ['totalProducts'])),
    activeProducts: toNumberValue(firstDefined(record, ['activeProducts'])),
    soldProducts: toNumberValue(firstDefined(record, ['soldProducts'])),
  };
};

export const normalizeSeller = (value: unknown): AdminSeller => {
  const record = getRecord(value);
  const sellerProfile = getRecord(firstDefined(record, ['sellerProfile']));
  const address = getRecord(firstDefined(sellerProfile, ['address']));
  const profilePic = getRecord(firstDefined(record, ['profilePic']));
  const documents = getArray(firstDefined(sellerProfile, ['documents']));
  const billingAddress = toStringValue(firstDefined(address, ['billingAddress']));
  const pickupAddress = toStringValue(firstDefined(address, ['pickupAddress']));
  const city =
    toStringValue(firstDefined(address, ['city'])) ||
    billingAddress ||
    pickupAddress;

  return {
    id: toStringValue(firstDefined(record, ['_id', 'id'])),
    username: toStringValue(firstDefined(record, ['username', 'name'])),
    businessName:
      toStringValue(firstDefined(sellerProfile, ['businessName'])) ||
      toStringValue(firstDefined(record, ['businessName'])),
    email: toStringValue(firstDefined(record, ['email'])),
    phone: toStringValue(firstDefined(record, ['phone'])),
    countryCode: toStringValue(firstDefined(record, ['countryCode'])),
    sellerStatus: toStringValue(firstDefined(record, ['sellerStatus', 'status'])) || 'unknown',
    // Upstream suspends a seller via accountStatus: 'disabled' (seller list omits the field).
    active:
      firstDefined(record, ['accountStatus']) !== undefined
        ? firstDefined(record, ['accountStatus']) !== 'disabled'
        : firstDefined(record, ['active', 'isActive']) === undefined
          ? null
          : toBooleanValue(firstDefined(record, ['active', 'isActive'])),
    profilePicUrl: toStringValue(firstDefined(profilePic, ['url'])) || null,
    approvalMessage: toStringValue(firstDefined(sellerProfile, ['approvalMessage'])),
    rejectionMessage: toStringValue(firstDefined(sellerProfile, ['rejectionMessage'])),
    gstin: toStringValue(firstDefined(sellerProfile, ['gstin'])),
    shippingMethod: toStringValue(firstDefined(sellerProfile, ['shippingMethod'])),
    taxIdType: toStringValue(firstDefined(sellerProfile, ['taxIdType'])),
    enrollmentId: toStringValue(firstDefined(sellerProfile, ['enrollmentId'])),
    productCount: toNullableNumber(firstDefined(record, ['productCount'])),
    productStats: normalizeSellerProductStats(firstDefined(record, ['stats'])),
    createdAt: toStringValue(firstDefined(record, ['createdAt'])),
    updatedAt: toStringValue(firstDefined(record, ['updatedAt'])),
    documents: documents.map(normalizeDocument),
    address: {
      pickupAddress,
      billingAddress,
      city,
      state: toStringValue(firstDefined(address, ['state'])),
      pincode: toStringValue(firstDefined(address, ['pinCode', 'pincode'])),
      latitude: toNullableNumber(firstDefined(address, ['latitude', 'lat'])),
      longitude: toNullableNumber(firstDefined(address, ['longitude', 'lng'])),
    },
    raw: record,
  };
};

const normalizeImage = (value: unknown): { url: string; publicId: string } => {
  const record = getRecord(value);

  return {
    url: sanitizeDocumentUrl(toStringValue(firstDefined(record, ['url']))),
    publicId: toStringValue(firstDefined(record, ['public_id', 'publicId'])),
  };
};

const normalizeProductVariant = (value: unknown): ProductVariant => {
  const record = getRecord(value);

  return {
    color: toStringValue(firstDefined(record, ['color'])),
    size: toStringValue(firstDefined(record, ['size'])),
    stock: toNumberValue(firstDefined(record, ['stock'])),
    price: toNullableNumber(firstDefined(record, ['price'])),
    discountedPrice: toNullableNumber(firstDefined(record, ['discountedPrice'])),
  };
};

export const normalizeProduct = (value: unknown): AdminProduct => {
  const record = getRecord(value);
  const seller = firstDefined(record, ['sellerId']);
  const images = getArray(firstDefined(record, ['images']));

  return {
    id: toStringValue(firstDefined(record, ['_id', 'id'])),
    name: toStringValue(firstDefined(record, ['name'])) || 'Untitled product',
    description: toStringValue(firstDefined(record, ['description'])),
    status: toStringValue(firstDefined(record, ['status'])) || 'unknown',
    category: toStringValue(firstDefined(record, ['category'])) || 'uncategorized',
    subCategory: toStringValue(firstDefined(record, ['subCategory'])),
    sellerId: toStringValue(firstDefined(getRecord(seller), ['_id', 'id'])) || toStringValue(seller),
    sellerName: normalizePopulatedName(seller),
    sellerBusinessName: toStringValue(firstDefined(seller, ['sellerProfile.businessName'])),
    sellerPhone: toStringValue(firstDefined(seller, ['phone'])),
    sku: toStringValue(firstDefined(record, ['SKU'])),
    price: toNumberValue(firstDefined(record, ['price'])),
    discountedPrice:
      firstDefined(record, ['discountedPrice']) === undefined
        ? null
        : toNumberValue(firstDefined(record, ['discountedPrice'])),
    totalStock: toNumberValue(firstDefined(record, ['totalStock'])),
    totalSales: toNumberValue(firstDefined(record, ['analytics.totalSales'])),
    isSold: toBooleanValue(firstDefined(record, ['isSold'])),
    isTopPick: toBooleanValue(firstDefined(record, ['isTopPick'])),
    topPickExpiresAt: toStringValue(firstDefined(record, ['topPickExpiresAt'])),
    likeCount: toNumberValue(firstDefined(record, ['likeCount'])),
    viewCount: toNumberValue(firstDefined(record, ['viewCount'])),
    saveCount: toNumberValue(firstDefined(record, ['saveCount'])),
    variants: getArray(firstDefined(record, ['variants'])).map(normalizeProductVariant),
    images: images.map(normalizeImage),
    createdAt: toStringValue(firstDefined(record, ['createdAt'])),
    updatedAt: toStringValue(firstDefined(record, ['updatedAt'])),
    raw: record,
  };
};

const normalizeShipments = (record: Record<string, unknown>): OrderShipment[] => {
  const tracking = getRecord(firstDefined(record, ['tracking']));
  const trackingUrl = sanitizeDocumentUrl(toStringValue(firstDefined(tracking, ['trackingUrl'])));
  const shipments = getArray(firstDefined(record, ['shiprocketShipments']))
    .map((entry) => {
      const shipment = getRecord(entry);
      return {
        awb: toStringValue(firstDefined(shipment, ['awb'])),
        courier: toStringValue(firstDefined(shipment, ['courierName'])),
        status: toStringValue(firstDefined(shipment, ['status'])),
        statusAt: toStringValue(firstDefined(shipment, ['statusAt'])),
        trackingUrl,
      };
    })
    .filter((shipment) => shipment.awb || shipment.courier);

  if (shipments.length > 0) return shipments;

  const awb = toStringValue(firstDefined(tracking, ['awb']));
  const courier = toStringValue(firstDefined(tracking, ['courier']));
  return awb || courier ? [{ awb, courier, status: '', statusAt: '', trackingUrl }] : [];
};

const normalizeRefund = (value: unknown): OrderRefund | null => {
  const record = getRecord(value);
  const status = toStringValue(firstDefined(record, ['status']));
  if (!status) return null;

  return {
    status,
    // Upstream stores refund amounts in paise.
    amount: toNumberValue(firstDefined(record, ['amountPaise'])) / 100,
    reason: toStringValue(firstDefined(record, ['reason'])),
    processedAt: toStringValue(firstDefined(record, ['processedAt'])),
  };
};

const normalizeOrderItemBargain = (value: unknown): OrderItemBargain | null => {
  // Unpopulated bargainId is a plain id string, which has nothing to show.
  const record = toNullableRecord(value);
  if (!record) return null;

  return {
    offeredPrice: toNumberValue(firstDefined(record, ['offeredPrice'])),
    originalPrice: toNumberValue(firstDefined(record, ['originalPrice'])),
    discountPercentage: toNumberValue(firstDefined(record, ['discountPercentage'])),
    status: toStringValue(firstDefined(record, ['status'])),
  };
};

const normalizeOrderItem = (value: unknown): OrderItem => {
  const record = getRecord(value);
  const product = firstDefined(record, ['product']);

  return {
    productId: toStringValue(firstDefined(product, ['_id', 'id'])) || toStringValue(product),
    name:
      toStringValue(firstDefined(record, ['name'])) ||
      toStringValue(firstDefined(product, ['name'])) ||
      'Item',
    imageUrl: sanitizeDocumentUrl(toStringValue(firstDefined(record, ['image']))),
    sku: toStringValue(firstDefined(product, ['SKU'])),
    qty: toNumberValue(firstDefined(record, ['qty'])),
    price: toNumberValue(firstDefined(record, ['price'])),
    total: toNumberValue(firstDefined(record, ['total'])),
    color: toStringValue(firstDefined(record, ['variant.color'])),
    size: toStringValue(firstDefined(record, ['variant.size'])),
    bitTitle: toStringValue(firstDefined(record, ['bitId.title'])),
    bargain: normalizeOrderItemBargain(firstDefined(record, ['bargainId'])),
    sharedByName: toStringValue(firstDefined(record, ['sharedBy.username'])),
    searchKeyword: toStringValue(firstDefined(record, ['searchKeyword'])),
  };
};

const normalizeOrderCancellation = (value: unknown): OrderCancellation | null => {
  const record = getRecord(value);
  const reason = toStringValue(firstDefined(record, ['reason']));
  const cancelledBy = toStringValue(firstDefined(record, ['cancelledBy']));
  if (!reason && !cancelledBy) return null;

  return {
    reason,
    cancelledBy,
    cancelledAt: toStringValue(firstDefined(record, ['cancelledAt'])),
  };
};

export const normalizeOrder = (value: unknown): AdminOrder => {
  const record = getRecord(value);
  // Admin routes populate buyerId/sellerId; /api/v1/orders routes return buyer/seller instead.
  const buyer = getRecord(firstDefined(record, ['buyerId', 'buyer']));
  const seller = firstDefined(record, ['sellerId', 'seller']);
  const pricing = getRecord(firstDefined(record, ['pricing']));
  const payment = getRecord(firstDefined(record, ['payment']));
  const deliveryAddress = getRecord(firstDefined(record, ['deliveryAddress']));
  const items = getArray(firstDefined(record, ['items']));
  const invoice = getRecord(firstDefined(record, ['invoice']));

  return {
    id: toStringValue(firstDefined(record, ['_id', 'id'])),
    orderId: toStringValue(firstDefined(record, ['orderId'])) || 'Unknown order',
    status: toStringValue(firstDefined(record, ['status'])) || 'unknown',
    orderType: toStringValue(firstDefined(record, ['orderType'])),
    paymentStatus: toStringValue(firstDefined(payment, ['status'])),
    paymentMethod: toStringValue(firstDefined(payment, ['method'])),
    total: toNumberValue(firstDefined(pricing, ['total'])),
    subtotal: toNumberValue(firstDefined(pricing, ['subtotal'])),
    discount: toNumberValue(firstDefined(pricing, ['discount'])),
    shipping: toNumberValue(firstDefined(pricing, ['shipping'])),
    tax: toNumberValue(firstDefined(pricing, ['tax'])),
    buyerId:
      toStringValue(firstDefined(buyer, ['_id', 'id'])) ||
      toStringValue(firstDefined(record, ['buyerId', 'buyer'])),
    buyerName: toStringValue(firstDefined(buyer, ['username', 'name'])) || 'Buyer',
    buyerPhone: toStringValue(firstDefined(buyer, ['phone'])),
    buyerEmail: toStringValue(firstDefined(buyer, ['email'])),
    sellerId: toStringValue(firstDefined(getRecord(seller), ['_id', 'id'])) || toStringValue(seller),
    sellerName: normalizePopulatedName(seller),
    sellerBusinessName: toStringValue(
      firstDefined(seller, ['sellerProfile.businessName', 'businessName']),
    ),
    sellerPhone: toStringValue(firstDefined(seller, ['phone'])),
    itemCount: items.length,
    items: items.map(normalizeOrderItem),
    liveSessionId:
      toStringValue(firstDefined(record, ['liveSessionId._id'])) ||
      toStringValue(firstDefined(record, ['liveSessionId'])),
    liveSessionTitle: toStringValue(firstDefined(record, ['liveSessionId.title'])),
    adminNote: toStringValue(firstDefined(record, ['adminNote'])),
    statusHistory: getArray(firstDefined(record, ['statusHistory'])).map((entry) => ({
      status: toStringValue(firstDefined(entry, ['status'])),
      timestamp: toStringValue(firstDefined(entry, ['timestamp'])),
      note: toStringValue(firstDefined(entry, ['note'])),
    })),
    cancellation: normalizeOrderCancellation(firstDefined(record, ['cancellation'])),
    paymentTransactionId: toStringValue(firstDefined(payment, ['transactionId'])),
    paidAt: toStringValue(firstDefined(payment, ['paidAt'])),
    fulfilmentMode: toStringValue(firstDefined(record, ['fulfilmentMode'])),
    createdAt: toStringValue(firstDefined(record, ['createdAt'])),
    updatedAt: toStringValue(firstDefined(record, ['updatedAt'])),
    deliveryCity: toStringValue(firstDefined(deliveryAddress, ['city'])),
    deliveryState: toStringValue(firstDefined(deliveryAddress, ['state'])),
    deliveryPincode: toStringValue(firstDefined(deliveryAddress, ['pinCode', 'pincode'])),
    deliveryAddressLine: [
      toStringValue(
        firstDefined(deliveryAddress, ['addressLine1', 'addressLine', 'address', 'street', 'houseNo', 'line1']),
      ),
      toStringValue(firstDefined(deliveryAddress, ['line2'])),
    ]
      .filter(Boolean)
      .join(', '),
    deliveryPhone: toStringValue(firstDefined(deliveryAddress, ['phone'])),
    deliveryLandmark: toStringValue(firstDefined(deliveryAddress, ['landmark', 'nearBy', 'nearby'])),
    deliveryFullAddress: toStringValue(
      firstDefined(deliveryAddress, ['fullAddress', 'formattedAddress', 'completeAddress']),
    ),
    orderSource: toStringValue(firstDefined(record, ['orderSource'])),
    expectedDelivery: toStringValue(
      firstDefined(record, ['dates.expectedDelivery', 'tracking.estimatedDelivery']),
    ),
    pickupAddress: toStringValue(firstDefined(seller, ['sellerProfile.address.pickupAddress'])),
    shipments: normalizeShipments(record),
    refund: normalizeRefund(firstDefined(record, ['refund'])),
    buyerInvoiceUrl: sanitizeDocumentUrl(toStringValue(firstDefined(invoice, ['buyerUrl', 'url']))),
    sellerInvoiceUrl: sanitizeDocumentUrl(toStringValue(firstDefined(invoice, ['sellerUrl']))),
    raw: record,
  };
};

// Mirrors refundCancelledOrder upstream: cancelled, paid, non-COD orders with no refund yet or a failed one.
export const canRetryRefund = (order: AdminOrder): boolean =>
  order.status === 'cancelled' &&
  order.paymentStatus === 'paid' &&
  order.paymentMethod !== 'cod' &&
  order.paymentTransactionId !== '' &&
  (order.refund === null || order.refund.status === 'failed');

const mapOrderSources = <T>(read: (source: OrderSource) => T): Record<OrderSource, T> => ({
  live: read('live'),
  reel: read('reel'),
  bargain: read('bargain'),
  search: read('search'),
  share: read('share'),
  direct: read('direct'),
});

export type OrderListSummary = {
  // All-time order counts by status (ignores list filters).
  counts: Record<string, number>;
  // All-time paid revenue.
  revenue: number;
  paidOrders: number;
  bySource: Record<OrderSource, { revenue: number; orders: number }>;
};

// Extra fields of GET /api/v1/admin/orders: { counts, revenue: { total, paidOrders, bySource } }
export const normalizeOrderListSummary = (payload: Record<string, unknown>): OrderListSummary => {
  const revenue = getRecord(firstDefined(payload, ['revenue']));

  return {
    counts: normalizeCounts(firstDefined(payload, ['counts', 'statusCounts'])),
    revenue: toAmountValue(firstDefined(revenue, ['total'])),
    paidOrders: toNumberValue(firstDefined(revenue, ['paidOrders'])),
    bySource: mapOrderSources((source) => {
      const entry = getRecord(firstDefined(revenue, [`bySource.${source}`]));
      return {
        revenue: toAmountValue(firstDefined(entry, ['revenue'])),
        orders: toNumberValue(firstDefined(entry, ['orders'])),
      };
    }),
  };
};

export type OrderSourceStats = {
  orders: number;
  revenue: number;
  paidRevenue: number;
};

export type OrderConversion = {
  live: { orders: number; sessions: number; views: number; viewers: number; rate: number | null };
  reel: { orders: number; reels: number; views: number; rate: number | null };
  bargain: { orders: number; initiated: number; rate: number | null };
};

export type OrderSourceBreakdown = {
  // Orders and revenue per source within the requested timeRange.
  bySource: Record<OrderSource, OrderSourceStats>;
  conversion: OrderConversion;
};

// Source fields of GET /api/v1/admin/orders/stats: stats.period.bySource + stats.conversionRate
export const normalizeOrderSourceStats = (stats: unknown): OrderSourceBreakdown => {
  const conversion = getRecord(firstDefined(stats, ['conversionRate']));
  const live = getRecord(firstDefined(conversion, ['live']));
  const reel = getRecord(firstDefined(conversion, ['reel']));
  const bargain = getRecord(firstDefined(conversion, ['bargain']));

  return {
    bySource: mapOrderSources((source) => {
      const entry = getRecord(firstDefined(stats, [`period.bySource.${source}`]));
      return {
        orders: toNumberValue(firstDefined(entry, ['totalOrders'])),
        revenue: toAmountValue(firstDefined(entry, ['totalRevenue'])),
        paidRevenue: toAmountValue(firstDefined(entry, ['paidRevenue'])),
      };
    }),
    conversion: {
      live: {
        orders: toNumberValue(firstDefined(live, ['orders'])),
        sessions: toNumberValue(firstDefined(live, ['sessions'])),
        views: toNumberValue(firstDefined(live, ['totalViews'])),
        viewers: toNumberValue(firstDefined(live, ['uniqueViewers'])),
        rate: toNullableNumber(firstDefined(live, ['rateVsViewers'])),
      },
      reel: {
        orders: toNumberValue(firstDefined(reel, ['orders'])),
        reels: toNumberValue(firstDefined(reel, ['totalReels'])),
        views: toNumberValue(firstDefined(reel, ['totalViews'])),
        rate: toNullableNumber(firstDefined(reel, ['rate'])),
      },
      bargain: {
        orders: toNumberValue(firstDefined(bargain, ['orders'])),
        initiated: toNumberValue(firstDefined(bargain, ['initiated'])),
        rate: toNullableNumber(firstDefined(bargain, ['rate'])),
      },
    },
  };
};

const normalizePayoutBreakdown = (value: unknown): PayoutBreakdown | null => {
  const record = getRecord(value);
  if (Object.keys(record).length === 0) return null;

  return {
    productAmount: toNumberValue(firstDefined(record, ['productAmount'])),
    shippingCharges: toNumberValue(firstDefined(record, ['shippingCharges'])),
    orderTotal: toNumberValue(firstDefined(record, ['orderTotal'])),
    commission: toNumberValue(firstDefined(record, ['commission'])),
    commissionNote: toStringValue(firstDefined(record, ['commissionNote'])),
    gstOnCommission: toNumberValue(firstDefined(record, ['gstOnCommission'])),
    tcs: toNumberValue(firstDefined(record, ['tcs'])),
    tds: toNumberValue(firstDefined(record, ['tds'])),
    tdsApplicable: Boolean(firstDefined(record, ['tdsApplicable'])),
    totalDeductions: toNumberValue(firstDefined(record, ['totalDeductions'])),
    sellerPayoutAmount: toNumberValue(firstDefined(record, ['sellerPayoutAmount'])),
    netSellerEarnings: toNumberValue(firstDefined(record, ['netSellerEarnings'])),
    payoutStatus: toStringValue(firstDefined(record, ['payoutStatus'])),
  };
};

export const normalizePayout = (value: unknown): AdminPayout => {
  const record = getRecord(value);
  const seller = firstDefined(record, ['sellerId']);
  // Seller-history payouts nest amounts under `breakdown`; list payouts keep them top-level.
  const breakdownSource =
    firstDefined(record, ['breakdown']) ??
    (firstDefined(record, ['totalDeductions']) === undefined
      ? undefined
      : {
          ...record,
          shippingCharges: firstDefined(record, ['orderId.pricing.shipping']),
          sellerPayoutAmount: firstDefined(record, ['sellerAmount']),
          netSellerEarnings: firstDefined(record, ['sellerAmount']),
          payoutStatus: firstDefined(record, ['status']),
        });

  return {
    id: toStringValue(firstDefined(record, ['_id', 'id'])),
    orderId:
      toStringValue(firstDefined(getRecord(firstDefined(record, ['orderId'])), ['_id', 'id'])) ||
      toStringValue(firstDefined(record, ['orderId'])),
    orderRef: toStringValue(firstDefined(record, ['orderRef'])),
    sellerId: toStringValue(firstDefined(getRecord(seller), ['_id', 'id'])) || toStringValue(seller),
    sellerName: normalizePopulatedName(seller, ['sellerProfile.businessName']) || 'Seller',
    sellerBusinessName: toStringValue(firstDefined(seller, ['sellerProfile.businessName'])),
    status: toStringValue(firstDefined(record, ['status'])) || 'unknown',
    sellerAmount: toNumberValue(firstDefined(record, ['sellerAmount', 'breakdown.sellerPayoutAmount'])),
    commission: toNumberValue(firstDefined(record, ['commission', 'breakdown.commission'])),
    orderTotal: toNumberValue(firstDefined(record, ['orderTotal', 'breakdown.orderTotal'])),
    payoutMode: toStringValue(firstDefined(record, ['payoutMode'])) || 'UPI',
    adminNote: toStringValue(firstDefined(record, ['adminNote'])),
    holdReason: toStringValue(firstDefined(record, ['holdReason'])),
    failureReason: toStringValue(firstDefined(record, ['failureReason'])),
    createdAt: toStringValue(firstDefined(record, ['createdAt'])),
    approvedAt: toStringValue(firstDefined(record, ['approvedAt'])),
    paidAt: toStringValue(firstDefined(record, ['paidAt'])),
    deliveredAt: toStringValue(firstDefined(record, ['deliveredAt'])),
    paymentId: toStringValue(firstDefined(record, ['paymentId'])),
    utrNumber: toStringValue(firstDefined(record, ['utrNumber'])),
    settlementDate: toStringValue(
      firstDefined(record, ['settlementDate', 'breakdown.settlementDate', 'paidAt']),
    ),
    sellerInvoiceUrl: sanitizeDocumentUrl(toStringValue(firstDefined(record, ['invoice.sellerUrl']))),
    buyerInvoiceUrl: sanitizeDocumentUrl(toStringValue(firstDefined(record, ['invoice.buyerUrl']))),
    breakdown: normalizePayoutBreakdown(breakdownSource),
    raw: record,
  };
};

export const PAYOUT_STATUSES = ['pending', 'approved', 'processing', 'paid', 'failed', 'hold'] as const;
export const PAYOUT_MODES = ['UPI', 'NEFT', 'IMPS', 'RTGS'] as const;

// The backend keeps old hold/failure reasons after a re-approve, so only show the one matching the status.
export const payoutStatusReason = (payout: Pick<AdminPayout, 'status' | 'holdReason' | 'failureReason'>): string =>
  payout.status === 'hold' ? payout.holdReason : payout.status === 'failed' ? payout.failureReason : '';

export type PayoutListStats = {
  // All-time payout counts by status (ignores list filters).
  counts: Record<(typeof PAYOUT_STATUSES)[number], number>;
  pendingAmount: number;
  paidAmount: number;
  commission: number;
};

// `stats` of GET /api/v1/admin/settlements/payouts; amounts arrive as "₹1234.50".
export const normalizePayoutListStats = (payload: Record<string, unknown>): PayoutListStats => {
  const stats = getRecord(firstDefined(payload, ['stats']));
  const count = (status: string): number => toNumberValue(firstDefined(stats, [status]));

  return {
    counts: {
      pending: count('pending'),
      approved: count('approved'),
      processing: count('processing'),
      paid: count('paid'),
      failed: count('failed'),
      hold: count('hold'),
    },
    pendingAmount: toAmountValue(firstDefined(stats, ['totalPendingAmount'])),
    paidAmount: toAmountValue(firstDefined(stats, ['totalPaidAmount'])),
    commission: toAmountValue(firstDefined(stats, ['totalCommission'])),
  };
};

export type SellerOrderGroup = {
  sellerId: string;
  sellerName: string;
  businessName: string;
  phone: string;
  email: string;
  orderCount: number;
  totalAmount: number;
  amountPayable: number;
  pendingOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  isCleared: boolean;
  clearedAt: string;
  orders: AdminOrder[];
  raw: Record<string, unknown>;
};

// Shape of GET /api/v1/orders/grouped-by-seller: { groupedOrders: [{ seller, summary, orders }] }
export const normalizeSellerOrderGroup = (value: unknown): SellerOrderGroup => {
  const record = getRecord(value);
  const seller = getRecord(firstDefined(record, ['seller']));
  const summary = getRecord(firstDefined(record, ['summary']));
  const orders = getArray(firstDefined(record, ['orders']));

  return {
    sellerId: toStringValue(firstDefined(seller, ['_id'])),
    sellerName: toStringValue(firstDefined(seller, ['username'])),
    businessName: toStringValue(firstDefined(seller, ['businessName'])),
    phone: toStringValue(firstDefined(seller, ['phone'])),
    email: toStringValue(firstDefined(seller, ['email'])),
    orderCount: toNumberValue(firstDefined(summary, ['totalOrders'])) || orders.length,
    // Upstream totalRevenue only counts paid orders.
    totalAmount: toNumberValue(firstDefined(summary, ['totalRevenue'])),
    amountPayable: toNumberValue(firstDefined(summary, ['amountPayable'])),
    pendingOrders: toNumberValue(firstDefined(summary, ['pendingOrders'])),
    deliveredOrders: toNumberValue(firstDefined(summary, ['deliveredOrders'])),
    cancelledOrders: toNumberValue(firstDefined(summary, ['cancelledOrders'])),
    isCleared: toBooleanValue(firstDefined(summary, ['isCleared'])),
    clearedAt: toStringValue(firstDefined(summary, ['lastClearedAt'])),
    orders: orders.map(normalizeOrder),
    raw: record,
  };
};

// Paged shape: pagination { currentPage, totalPages, totalSellers, limit }.
export const normalizeSellerOrderGroupPage = (
  payload: Record<string, unknown>,
): AdminListResult<SellerOrderGroup> =>
  normalizeListResult(payload, ['groupedOrders'], ['pagination'], normalizeSellerOrderGroup);

export const normalizePagination = (
  value: unknown,
  itemCount: number,
  fallbackLimit = itemCount || 20,
): AdminPagination => {
  const record = getRecord(value);
  const page = toNumberValue(firstDefined(record, ['currentPage', 'page'])) || 1;
  const limit = toNumberValue(firstDefined(record, ['limit'])) || fallbackLimit || 20;
  const total = toNumberValue(firstDefined(record, ['total', 'totalOrders', 'totalSellers'])) || itemCount;
  const totalPages =
    toNumberValue(firstDefined(record, ['totalPages'])) ||
    Math.max(1, Math.ceil((total || itemCount || 1) / Math.max(limit, 1)));

  return {
    page,
    limit,
    total,
    totalPages,
  };
};

export const normalizeListResult = <T>(
  payload: Record<string, unknown>,
  itemPaths: string[],
  paginationPaths: string[],
  normalizeItem: (value: unknown) => T,
): AdminListResult<T> => {
  const items = getArray(firstDefined(payload, itemPaths)).map(normalizeItem);
  const pagination = normalizePagination(firstDefined(payload, paginationPaths), items.length);

  return {
    items,
    pagination,
  };
};

export const normalizeLoginPayload = (payload: Record<string, unknown>): AdminLoginPayload => {
  const accessToken = toStringValue(firstDefined(payload, ['token', 'data.token', 'accessToken']));
  const user =
    firstDefined(payload, ['user', 'data.user', 'admin', 'data.admin']) ??
    {};

  return {
    accessToken,
    user: normalizeSessionUser(user),
  };
};

export const normalizeStatsRecord = (payload: Record<string, unknown>): Record<string, unknown> => {
  const record = getRecord(firstDefined(payload, ['stats', 'summary', 'data.stats', 'data.summary']));
  return Object.keys(record).length > 0 ? record : payload;
};

export const normalizeSellerList = (payload: Record<string, unknown>): AdminListResult<AdminSeller> =>
  normalizeListResult(
    payload,
    ['data.sellers', 'sellers', 'data.items', 'items'],
    ['data.pagination', 'pagination'],
    normalizeSeller,
  );

export const normalizeProductList = (
  payload: Record<string, unknown>,
): AdminListResult<AdminProduct> =>
  normalizeListResult(
    payload,
    ['data.products', 'products', 'data.items', 'items'],
    ['data.pagination', 'pagination'],
    normalizeProduct,
  );

export const normalizeOrderList = (payload: Record<string, unknown>): AdminListResult<AdminOrder> =>
  normalizeListResult(
    payload,
    ['data.orders', 'orders', 'data.items', 'items'],
    ['data.pagination', 'pagination'],
    normalizeOrder,
  );

export const normalizePayoutList = (
  payload: Record<string, unknown>,
): AdminListResult<AdminPayout> =>
  normalizeListResult(
    payload,
    ['data.payouts', 'payouts', 'data.items', 'items'],
    ['data.pagination', 'pagination'],
    normalizePayout,
  );

export type ContentPerformanceItem = {
  id: string;
  label: string;
  orders: number;
  revenue: number;
  views: number;
  uniqueBuyers: number;
  conversionRate: number;
  imageUrl: string;
  sellerName: string;
  raw: Record<string, unknown>;
};

// Shape of GET /api/v1/admin/content-performance: { data: [{ title|name, analytics: {...} }], pagination }
export const normalizeContentPerformanceItem = (value: unknown): ContentPerformanceItem => {
  const record = getRecord(value);
  const analytics = getRecord(firstDefined(record, ['analytics']));
  // conversionRate arrives as a label such as "2.5%".
  const conversionRate = Number.parseFloat(toStringValue(firstDefined(analytics, ['conversionRate'])));

  return {
    id: toStringValue(firstDefined(record, ['_id', 'id'])),
    label: toStringValue(firstDefined(record, ['title', 'name'])) || 'Untitled',
    orders: toNumberValue(firstDefined(analytics, ['totalOrders'])),
    revenue: toNumberValue(firstDefined(analytics, ['totalRevenue'])),
    views: toNumberValue(firstDefined(analytics, ['views', 'totalViews'])),
    uniqueBuyers: toNumberValue(firstDefined(analytics, ['uniqueBuyers'])),
    conversionRate: Number.isFinite(conversionRate) ? conversionRate : 0,
    // Reels and live send `thumbnail`; products and bargains send `image` (both URL strings).
    imageUrl: sanitizeDocumentUrl(toStringValue(firstDefined(record, ['thumbnail', 'image']))),
    sellerName: toStringValue(
      firstDefined(record, ['seller.businessName', 'seller.username', 'host.businessName', 'host.username']),
    ),
    raw: record,
  };
};

export const normalizeContentPerformanceList = (
  payload: Record<string, unknown>,
): AdminListResult<ContentPerformanceItem> =>
  normalizeListResult(payload, ['data'], ['pagination'], normalizeContentPerformanceItem);

export type AdminSubCategory = {
  id: string;
  name: string;
  slug: string;
  imageUrl: string;
};

export type AdminCategory = AdminSubCategory & {
  subCategories: AdminSubCategory[];
  createdAt: string;
};

const normalizeSubCategory = (value: unknown): AdminSubCategory => {
  const record = getRecord(value);

  return {
    id: toStringValue(firstDefined(record, ['_id', 'id'])),
    name: toStringValue(firstDefined(record, ['name'])) || 'Untitled',
    slug: toStringValue(firstDefined(record, ['slug'])),
    imageUrl: sanitizeDocumentUrl(toStringValue(firstDefined(record, ['image.url']))),
  };
};

export const normalizeCategory = (value: unknown): AdminCategory => ({
  ...normalizeSubCategory(value),
  subCategories: getArray(firstDefined(value, ['subCategories'])).map(normalizeSubCategory),
  createdAt: toStringValue(firstDefined(value, ['createdAt'])),
});

// Shape of GET /api/v1/category: { categories: [{ _id, name, slug, image, subCategories }] }
export const normalizeCategoryList = (payload: Record<string, unknown>): AdminCategory[] =>
  getArray(firstDefined(payload, ['categories'])).map(normalizeCategory);

// Enums from model/adModel.js.
export const AD_PLACEMENTS = ['home_banner', 'home_popup', 'product_listing', 'search', 'cart'] as const;
export const AD_REDIRECT_TYPES = ['none', 'product', 'category', 'bit', 'external'] as const;
export const AD_STATUSES = ['live', 'scheduled', 'expired', 'disabled'] as const;

export type AdminAd = {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  placement: string;
  redirectType: string;
  // Product/category/bit id, or an https URL when redirectType is 'external'.
  redirectValue: string;
  priority: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
  // Computed upstream: live | scheduled | expired | disabled.
  status: string;
  impressions: number;
  clicks: number;
  ctr: number;
  deactivatedReason: string;
  createdAt: string;
  updatedAt: string;
  raw: Record<string, unknown>;
};

export const normalizeAd = (value: unknown): AdminAd => {
  const record = getRecord(value);

  return {
    id: toStringValue(firstDefined(record, ['_id', 'id'])),
    title: toStringValue(firstDefined(record, ['title'])) || 'Untitled ad',
    description: toStringValue(firstDefined(record, ['description'])),
    imageUrl: sanitizeDocumentUrl(toStringValue(firstDefined(record, ['imageUrl']))),
    placement: toStringValue(firstDefined(record, ['placement'])),
    redirectType: toStringValue(firstDefined(record, ['redirectType'])) || 'none',
    redirectValue: toStringValue(firstDefined(record, ['redirectValue'])),
    priority: toNumberValue(firstDefined(record, ['priority'])),
    startDate: toStringValue(firstDefined(record, ['startDate'])),
    endDate: toStringValue(firstDefined(record, ['endDate'])),
    isActive: toBooleanValue(firstDefined(record, ['isActive'])),
    status: toStringValue(firstDefined(record, ['status'])) || 'unknown',
    impressions: toNumberValue(firstDefined(record, ['impressions'])),
    clicks: toNumberValue(firstDefined(record, ['clicks'])),
    ctr: toNumberValue(firstDefined(record, ['ctr'])),
    deactivatedReason: toStringValue(firstDefined(record, ['deactivatedReason'])),
    createdAt: toStringValue(firstDefined(record, ['createdAt'])),
    updatedAt: toStringValue(firstDefined(record, ['updatedAt'])),
    raw: record,
  };
};

// Shape of GET /api/v1/admin/ads: { data: [...], pagination: { page, limit, total, pages } }
export const normalizeAdList = (payload: Record<string, unknown>): AdminListResult<AdminAd> =>
  normalizeListResult(payload, ['data'], ['pagination'], normalizeAd);

export type AdStats = {
  total: number;
  live: number;
  scheduled: number;
  expired: number;
  disabled: number;
  impressions: number;
  clicks: number;
  // Percent, e.g. 2.5 means 2.5%.
  ctr: number;
};

export const normalizeAdStats = (payload: Record<string, unknown>): AdStats => {
  const data = getRecord(firstDefined(payload, ['data']));
  const read = (key: string): number => toNumberValue(firstDefined(data, [key]));

  return {
    total: read('total'),
    live: read('live'),
    scheduled: read('scheduled'),
    expired: read('expired'),
    disabled: read('disabled'),
    impressions: read('impressions'),
    clicks: read('clicks'),
    ctr: read('ctr'),
  };
};

export type SpecialHourSeller = {
  sellerId: string;
  label: string;
  // 'flat' uses percent; 'tiered' uses tiers (discount applied at checkout).
  mode: string;
  percent: number | null;
  tiers: Array<{ minAmount: number; percent: number }>;
  activeProducts: number;
};

export type SpecialHourState = {
  enabled: boolean;
  // Enabled and not past endAt.
  liveNow: boolean;
  endAt: string;
  enabledAt: string;
  disabledAt: string;
  sellers: SpecialHourSeller[];
};

// Shape of GET /api/v1/admin/special-hour (top-level fields, no wrapper).
export const normalizeSpecialHour = (payload: Record<string, unknown>): SpecialHourState => ({
  enabled: toBooleanValue(firstDefined(payload, ['enabled'])),
  liveNow: toBooleanValue(firstDefined(payload, ['liveNow'])),
  endAt: toStringValue(firstDefined(payload, ['endAt'])),
  enabledAt: toStringValue(firstDefined(payload, ['enabledAt'])),
  disabledAt: toStringValue(firstDefined(payload, ['disabledAt'])),
  sellers: getArray(firstDefined(payload, ['sellers'])).map((entry) => ({
    sellerId: toStringValue(firstDefined(entry, ['sellerId'])),
    label: toStringValue(firstDefined(entry, ['label'])),
    mode: toStringValue(firstDefined(entry, ['mode'])),
    percent: toNullableNumber(firstDefined(entry, ['percent'])),
    tiers: getArray(firstDefined(entry, ['tiers'])).map((tier) => ({
      minAmount: toNumberValue(firstDefined(tier, ['minAmount'])),
      percent: toNumberValue(firstDefined(tier, ['percent'])),
    })),
    activeProducts: toNumberValue(firstDefined(entry, ['activeProducts'])),
  })),
});

export type ShippingStats = {
  totalShippingCollected: number;
  averageShipping: number;
  maxShipping: number;
  minShipping: number;
  totalOrders: number;
  freeShippingOrders: number;
  paidShippingOrders: number;
  byStatus: Array<{ status: string; totalShipping: number; orderCount: number }>;
};

// Shape of GET /api/v1/admin/shipping/stats; amounts arrive as "₹1234.50".
export const normalizeShippingStats = (payload: Record<string, unknown>): ShippingStats => {
  const stats = getRecord(firstDefined(payload, ['shippingStats']));

  return {
    totalShippingCollected: toAmountValue(firstDefined(stats, ['totalShippingCollected'])),
    averageShipping: toAmountValue(firstDefined(stats, ['averageShipping'])),
    maxShipping: toAmountValue(firstDefined(stats, ['maxShipping'])),
    minShipping: toAmountValue(firstDefined(stats, ['minShipping'])),
    totalOrders: toNumberValue(firstDefined(stats, ['totalOrders'])),
    freeShippingOrders: toNumberValue(firstDefined(stats, ['freeShippingOrders'])),
    paidShippingOrders: toNumberValue(firstDefined(stats, ['paidShippingOrders'])),
    byStatus: getArray(firstDefined(payload, ['shippingByStatus'])).map((entry) => ({
      status: toStringValue(firstDefined(entry, ['_id'])) || 'unknown',
      totalShipping: toNumberValue(firstDefined(entry, ['totalShipping'])),
      orderCount: toNumberValue(firstDefined(entry, ['orderCount'])),
    })),
  };
};

export const formatCurrency = (value: number): string =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(value || 0);

export const getStatusLabel = (value: string): string =>
  value
    .replace(/_/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

export const buildSearchParams = (
  params: Record<string, string | number | boolean | undefined | null>,
): string => {
  const search = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') {
      return;
    }

    search.set(key, String(value));
  });

  return search.toString();
};
