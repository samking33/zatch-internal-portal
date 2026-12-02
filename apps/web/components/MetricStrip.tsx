import type { ReactNode } from 'react';

export type MetricItem = {
  label: string;
  value: ReactNode;
  /** A second number only (e.g. "₹12,400"), never a sentence. */
  helper?: string;
};

export const MetricStrip = ({ items }: { items: MetricItem[] }) => (
  <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
    {items.map((item) => (
      <div key={item.label} className="metric-card">
        <dt className="metric-label">{item.label}</dt>
        <dd className="metric-value">{item.value}</dd>
        {item.helper ? <dd className="metric-helper">{item.helper}</dd> : null}
      </div>
    ))}
  </dl>
);
