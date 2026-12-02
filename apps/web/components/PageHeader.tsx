import type { ReactNode } from 'react';
import Link from 'next/link';

import { ChevronLeftIcon } from './Icons';

type PageHeaderProps = {
  title: string;
  actions?: ReactNode;
  badge?: ReactNode;
  backHref?: string;
};

export const PageHeader = ({ title, actions, badge, backHref }: PageHeaderProps) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
    <div className="min-w-0">
      {backHref ? (
        <Link
          href={backHref}
          className="mb-1 inline-flex items-center gap-1 rounded text-sm text-secondary hover:text-primary"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          Back
        </Link>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="page-heading break-words">{title}</h1>
        {badge}
      </div>
    </div>
    {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
  </div>
);
