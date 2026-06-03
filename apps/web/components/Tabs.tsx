import Link from 'next/link';

type Tab = {
  key: string;
  label: string;
};

type TabsProps = {
  tabs: Tab[];
  activeTab: string;
  buildHref: (key: string) => string;
};

export const Tabs = ({ tabs, activeTab, buildHref }: TabsProps) => (
  <div className="flex gap-1 rounded-xl border border-border bg-[color:var(--surface-secondary)] p-1">
    {tabs.map((tab) => (
      <Link
        key={tab.key}
        href={buildHref(tab.key)}
        className={
          activeTab === tab.key
            ? 'rounded-lg bg-[color:var(--surface-primary)] px-4 py-2 text-sm font-semibold text-primary shadow-sm transition-all'
            : 'rounded-lg px-4 py-2 text-sm font-medium text-secondary transition-all hover:text-primary'
        }
      >
        {tab.label}
      </Link>
    ))}
  </div>
);
