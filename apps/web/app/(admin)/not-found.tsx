import Link from 'next/link';

import { PageHeader } from '../../components/PageHeader';

const AdminNotFound = () => (
  <>
    <PageHeader title="Not found" />
    <div>
      <Link href="/dashboard" className="btn-ghost">
        Back to dashboard
      </Link>
    </div>
  </>
);

export default AdminNotFound;
