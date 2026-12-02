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
  <nav aria-label="Page sections" className="scrollbar-thin flex gap-4 overflow-x-auto border-b border-border">
    {tabs.map((tab) => {
      const active = activeTab === tab.key;

      return (
        <Link
          key={tab.key}
          href={buildHref(tab.key)}
          aria-current={active ? 'page' : undefined}
          className={`whitespace-nowrap border-b-2 px-1 py-2 text-sm font-medium transition-colors ${
            active ? 'border-[color:var(--accent)] text-primary' : 'border-transparent text-secondary hover:text-primary'
          }`}
        >
          {tab.label}
        </Link>
      );
    })}
  </nav>
);
