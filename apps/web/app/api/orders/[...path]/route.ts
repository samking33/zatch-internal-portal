import { createProxyRoute } from '../../../../lib/proxy-route';

export const { GET, POST, PUT, PATCH, DELETE } = createProxyRoute({ upstreamPrefix: 'orders' });
