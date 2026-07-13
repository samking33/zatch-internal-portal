import { canManageAdmins } from '../../../../lib/admin-api';
import { createProxyRoute } from '../../../../lib/proxy-route';

export const { GET, POST, PUT, PATCH, DELETE } = createProxyRoute({
  upstreamPrefix: 'admin',
  // Admin-management routes are super_admin only
  authorize: (user, upstreamPath) => !/^admins(\/|$)/i.test(upstreamPath) || canManageAdmins(user),
});
