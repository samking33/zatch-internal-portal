import type { ReactNode } from 'react';

type MetricTone = 'brand' | 'positive' | 'warning' | 'danger' | 'neutral';

export type MetricItem = {
  label: string;
  value: ReactNode;
  helper?: ReactNode;
  trend?: ReactNode;
  tone?: MetricTone;
};

type MetricStripProps = {
  items: MetricItem[];
  variant?: 'compact' | 'analytics';
};

const toneMap: Record<MetricTone, string> = {
  brand: 'text-[color:var(--metric-brand)]',
  positive: 'text-[color:var(--metric-positive)]',
  warning: 'text-[color:var(--metric-warning)]',
  danger: 'text-[color:var(--metric-danger)]',
  neutral: 'text-primary',
};

export const MetricStrip = ({ items, variant = 'compact' }: MetricStripProps) => (
  <div className={`grid gap-3 ${variant === 'analytics' ? 'xl:grid-cols-4' : 'md:grid-cols-2 xl:grid-cols-4'}`}>
    {items.map((item) => (
      <article
        key={item.label}
        className={`metric-card metric-card-${item.tone ?? 'neutral'} ${
          variant === 'analytics' ? 'metric-card-analytics' : ''
        }`}
      >
        <div className="metric-label">{item.label}</div>
        <div className={`metric-value ${toneMap[item.tone ?? 'neutral']}`}>{item.value}</div>
        {item.helper ? <div className="metric-helper">{item.helper}</div> : null}
        {item.trend ? <div className="metric-trend">{item.trend}</div> : null}
      </article>
    ))}
  </div>
);
