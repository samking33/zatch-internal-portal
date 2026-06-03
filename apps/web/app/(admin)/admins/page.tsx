import { redirect } from 'next/navigation';

import { MetricStrip } from '../../../components/MetricStrip';
import { PageHeader } from '../../../components/PageHeader';
import { AdminsManager } from '../../../features/admins/AdminsManager';
import { fetchAdminAccounts, getCurrentSession } from '../../../lib/admin-data';
import { canManageAdmins } from '../../../lib/admin-api';

const AdminsPage = async () => {
  const session = await getCurrentSession();

  if (!session) {
    redirect('/login');
  }

  if (!canManageAdmins(session.user)) {
    redirect('/dashboard');
  }

  const admins = await fetchAdminAccounts();
  const activeCount = admins.items.filter((item) => item.active).length;
  const superAdminCount = admins.items.filter((item) => item.role === 'super_admin').length;
  const opsAdminCount = admins.items.filter((item) => item.role === 'operation_admin').length;

  return (
    <section className="space-y-5">
      <PageHeader
        eyebrow="Admins"
        title="Admins"
        description="Create and manage admin accounts."
        tone="administration"
      />

      <MetricStrip
        items={[
          {
            label: 'Admin accounts',
            value: admins.items.length,
            helper: 'Provisioned through the shared shell',
            tone: 'brand',
          },
          {
            label: 'Active accounts',
            value: activeCount,
            helper: `${admins.items.length - activeCount} inactive`,
            tone: 'positive',
          },
          {
            label: 'Operational admins',
            value: opsAdminCount,
            helper: 'Day-to-day portal operators',
            tone: 'neutral',
          },
          {
            label: 'Super admins',
            value: superAdminCount,
            helper: 'Protected system-level accounts',
            tone: 'warning',
          },
        ]}
      />

      <AdminsManager admins={admins.items} />
    </section>
  );
};

export default AdminsPage;
