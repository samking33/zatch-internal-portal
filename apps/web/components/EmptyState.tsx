import type { ReactNode } from 'react';

type EmptyStateProps = {
  title: string;
  action?: ReactNode;
};

export const EmptyState = ({ title, action }: EmptyStateProps) => (
  <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
    <p className="text-sm text-secondary">{title}</p>
    {action}
  </div>
);
