import { createProxyRoute } from '../../../../lib/proxy-route';

// Only the admin top-pick routes; the rest of /api/v1/product is buyer/seller API.
const TOP_PICK_PATHS = [/^[^/]+\/set-top-pick$/i, /^clear-expired-top-picks$/i];

export const { GET, POST, PUT, PATCH, DELETE } = createProxyRoute({
  upstreamPrefix: 'product',
  authorize: (_user, upstreamPath, method) =>
    method === 'POST' && TOP_PICK_PATHS.some((pattern) => pattern.test(upstreamPath)),
});
