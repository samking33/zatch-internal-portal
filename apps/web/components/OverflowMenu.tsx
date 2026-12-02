import type { ReactNode } from 'react';

import { MoreHorizontalIcon } from './Icons';

type OverflowMenuProps = {
  align?: 'left' | 'right';
  /** Accessible name for the trigger. */
  label?: string;
  children: ReactNode;
};

export const OverflowMenu = ({ align = 'right', label = 'More actions', children }: OverflowMenuProps) => (
  <details className="menu-disclosure relative inline-block text-left">
    <summary className="btn-icon h-10 w-10 border-transparent bg-transparent sm:h-8 sm:w-8" aria-label={label} title={label}>
      <MoreHorizontalIcon className="h-4 w-4" />
    </summary>
    <div className={`menu-panel top-[calc(100%+0.25rem)] ${align === 'right' ? 'right-0' : 'left-0'} w-52`}>
      <div className="flex flex-col">{children}</div>
    </div>
  </details>
);
