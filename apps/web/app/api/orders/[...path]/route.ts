import { createProxyRoute } from '../../../../lib/proxy-route';

// Only the admin order routes the portal calls from the browser; the rest of /api/v1/orders is buyer/seller API.
const ADMIN_ORDER_PATHS = [
  /^admin\/seller\/[^/]+\/cleared-status$/i,
  /^orders\/[^/]+\/refund\/retry$/i,
];

export const { GET, POST, PUT, PATCH, DELETE } = createProxyRoute({
  upstreamPrefix: 'orders',
  authorize: (_user, upstreamPath) => ADMIN_ORDER_PATHS.some((pattern) => pattern.test(upstreamPath)),
});
