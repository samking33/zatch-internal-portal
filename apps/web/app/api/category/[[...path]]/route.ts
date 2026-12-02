import { createProxyRoute } from '../../../../lib/proxy-route';

// Optional catch-all: creating a category is POST /api/v1/category itself.
export const { GET, POST, PUT, PATCH, DELETE } = createProxyRoute({ upstreamPrefix: 'category' });
