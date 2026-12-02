import { Fragment, type ReactNode } from 'react';

type DataTableColumn<T> = {
  key: string;
  header: string;
  className?: string;
  headerClassName?: string;
  priority?: 'primary' | 'secondary' | 'tertiary' | 'action';
  render: (item: T) => ReactNode;
};

type RowTone = 'brand' | 'warning' | 'success' | 'danger' | 'system' | 'neutral';

type DataTableProps<T> = {
  columns: DataTableColumn<T>[];
  data: T[];
  getRowKey: (item: T) => string;
  /** Only when the page has more than one table or section. */
  title?: string;
  /** A plain count, e.g. "24 orders". */
  resultCount?: ReactNode;
  actions?: ReactNode;
  emptyState?: ReactNode;
  footer?: ReactNode;
  density?: 'comfortable' | 'compact';
  stickyLastColumn?: boolean;
  rowTone?: (item: T) => RowTone | null;
  secondaryContent?: (item: T) => ReactNode;
};

const priorityClassMap = {
  primary: '',
  secondary: 'hidden md:table-cell',
  tertiary: 'hidden xl:table-cell',
  action: 'text-right',
} as const;

// A thin left edge marks rows that need attention; it never replaces the status badge.
const rowToneClass: Record<RowTone, string> = {
  brand: '',
  neutral: '',
  system: '',
  success: '',
  warning: 'shadow-[inset_3px_0_0_var(--warning-border)]',
  danger: 'shadow-[inset_3px_0_0_var(--danger-border)]',
};

export const DataTable = <T,>({
  columns,
  data,
  getRowKey,
  title,
  resultCount,
  actions,
  emptyState,
  footer,
  density = 'compact',
  stickyLastColumn = false,
  rowTone,
  secondaryContent,
}: DataTableProps<T>) => {
  const stickyClass = (index: number) =>
    stickyLastColumn && index === columns.length - 1 ? 'sticky right-0 bg-card' : '';

  return (
    <section className="table-card" aria-label={title}>
      {title || resultCount || actions ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
          <div className="flex min-w-0 items-baseline gap-3">
            {title ? <h2 className="section-title">{title}</h2> : null}
            {resultCount ? <span className="text-sm text-secondary">{resultCount}</span> : null}
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}

      {data.length === 0 ? (
        (emptyState ?? null)
      ) : (
        <>
          <div className="table-wrap scrollbar-thin">
            <table className="min-w-full text-sm">
              <thead className="bg-subtle">
                <tr className="border-b border-border">
                  {columns.map((column, columnIndex) => (
                    <th
                      key={column.key}
                      scope="col"
                      className={`whitespace-nowrap px-4 py-2 text-left text-xs font-medium text-secondary ${
                        column.className ?? ''
                      } ${column.headerClassName ?? ''} ${priorityClassMap[column.priority ?? 'primary']} ${
                        stickyLastColumn && columnIndex === columns.length - 1 ? 'sticky right-0 bg-subtle' : ''
                      }`}
                    >
                      {column.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((item) => {
                  const rowKey = getRowKey(item);
                  const tone = rowTone?.(item);

                  return (
                    <Fragment key={rowKey}>
                      <tr
                        className={`border-b border-border ${tone ? rowToneClass[tone] : ''} ${
                          secondaryContent ? 'border-b-0' : 'last:border-b-0'
                        }`}
                      >
                        {columns.map((column, columnIndex) => (
                          <td
                            key={column.key}
                            className={`align-top text-primary ${density === 'compact' ? 'px-4 py-2.5' : 'px-4 py-3.5'} ${
                              column.className ?? ''
                            } ${priorityClassMap[column.priority ?? 'primary']} ${stickyClass(columnIndex)}`}
                          >
                            {column.render(item)}
                          </td>
                        ))}
                      </tr>
                      {secondaryContent ? (
                        <tr className="border-b border-border last:border-b-0">
                          <td colSpan={columns.length} className="px-4 pb-3 pt-0">
                            {secondaryContent(item)}
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          {footer}
        </>
      )}
    </section>
  );
};
