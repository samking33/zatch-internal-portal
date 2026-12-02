import type { ReactNode } from 'react';
import Link from 'next/link';

import { ChevronDownIcon } from './Icons';

type FilterToolbarProps = {
  /** GET target; filters submit as query params. */
  action: string;
  search?: ReactNode;
  primaryFilters?: ReactNode;
  /** Status links or chips shown under the inputs. */
  quickFilters?: ReactNode;
  /** Less used filters, folded under "More filters". */
  secondaryFilters?: ReactNode;
  hiddenFields?: ReactNode;
  submitLabel?: string;
  resetHref: string;
};

export const FilterToolbar = ({
  action,
  search,
  primaryFilters,
  quickFilters,
  secondaryFilters,
  hiddenFields,
  submitLabel = 'Apply',
  resetHref,
}: FilterToolbarProps) => (
  <form action={action} role="search" className="toolbar-card flex flex-col gap-3">
    {hiddenFields}
    <div className="flex flex-col gap-2 lg:flex-row lg:items-end">
      {search ? <div className="min-w-0 flex-1">{search}</div> : null}
      {primaryFilters ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap [&_select]:w-full sm:[&_select]:w-auto">{primaryFilters}</div>
      ) : null}
      <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
        {secondaryFilters ? (
          <details className="menu-disclosure group relative">
            <summary className="btn-ghost">
              More filters
              <ChevronDownIcon className="h-4 w-4 transition-transform group-open:rotate-180" />
            </summary>
            <div className="menu-panel left-0 top-[calc(100%+0.25rem)] w-[min(32rem,calc(100vw-2rem))] p-3 lg:left-auto lg:right-0">
              <div className="grid gap-3 md:grid-cols-2">{secondaryFilters}</div>
            </div>
          </details>
        ) : null}
        <Link href={resetHref} className="btn-ghost">
          Reset
        </Link>
        <button type="submit" className="btn-primary">
          {submitLabel}
        </button>
      </div>
    </div>
    {quickFilters ? (
      // One swipeable row on phones instead of several wrapped rows.
      <div className="scrollbar-thin -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 sm:pb-0 [&>*]:shrink-0">
        {quickFilters}
      </div>
    ) : null}
  </form>
);
