import { createProxyRoute } from '../../../../lib/proxy-route';

export const { GET, PUT } = createProxyRoute({ upstreamPrefix: 'shipping' });
