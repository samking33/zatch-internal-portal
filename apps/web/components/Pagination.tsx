'use client';

import { ChevronLeftIcon, ChevronRightIcon } from './Icons';

type PaginationProps = {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
};

const getPageRange = (page: number, totalPages: number): Array<number | 'ellipsis'> => {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  if (page <= 3) {
    return [1, 2, 3, 4, 'ellipsis', totalPages];
  }

  if (page >= totalPages - 2) {
    return [1, 'ellipsis', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  }

  return [1, 'ellipsis', page - 1, page, page + 1, 'ellipsis', totalPages];
};

export const Pagination = ({ page, totalPages, totalItems, pageSize, onPageChange }: PaginationProps) => {
  if (totalPages <= 1) {
    return null;
  }

  const start = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);
  const items = getPageRange(page, totalPages);

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-col gap-2 border-t border-border px-4 py-3 text-sm text-secondary sm:flex-row sm:items-center sm:justify-between"
    >
      <span>
        {start}–{end} of {totalItems}
      </span>
      <div className="flex flex-wrap items-center gap-1">
        <button
          type="button"
          className="btn-icon sm:h-8 sm:w-8"
          onClick={() => onPageChange(page - 1)}
          disabled={page === 1}
          aria-label="Previous page"
        >
          <ChevronLeftIcon className="h-4 w-4" />
        </button>
        {items.map((item, index) =>
          item === 'ellipsis' ? (
            <span key={`ellipsis-${index}`} className="px-1" aria-hidden="true">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              aria-current={item === page ? 'page' : undefined}
              aria-label={`Page ${item}`}
              className={`inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-sm font-medium ${
                item === page ? 'bg-brand text-white' : 'text-primary hover:bg-subtle'
              }`}
            >
              {item}
            </button>
          ),
        )}
        <button
          type="button"
          className="btn-icon sm:h-8 sm:w-8"
          onClick={() => onPageChange(page + 1)}
          disabled={page === totalPages}
          aria-label="Next page"
        >
          <ChevronRightIcon className="h-4 w-4" />
        </button>
      </div>
    </nav>
  );
};
