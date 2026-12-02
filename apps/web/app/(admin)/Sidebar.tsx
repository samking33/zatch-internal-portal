'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import {
  CategoriesIcon,
  ChartIcon,
  ClockIcon,
  DashboardIcon,
  MegaphoneIcon,
  OrdersIcon,
  ProductsIcon,
  SellersIcon,
  StoreIcon,
  TrendIcon,
  TruckIcon,
  WalletIcon,
  XIcon,
} from '../../components/Icons';
import { getActiveNavItem, navConfig, type NavIcon, type NavItem } from '../../lib/nav-config';

const iconMap: Record<NavIcon, typeof DashboardIcon> = {
  dashboard: DashboardIcon,
  sellers: SellersIcon,
  products: ProductsIcon,
  categories: CategoriesIcon,
  orders: OrdersIcon,
  sellerOrders: StoreIcon,
  insights: ChartIcon,
  shipping: TruckIcon,
  settlements: WalletIcon,
  analytics: TrendIcon,
  ads: MegaphoneIcon,
  zatchHours: ClockIcon,
};

type SidebarProps = {
  id: string;
  open: boolean;
  onClose: () => void;
};

export const Sidebar = ({ id, open, onClose }: SidebarProps) => {
  const pathname = usePathname();
  const currentItem = getActiveNavItem(pathname);
  const sections = navConfig.reduce<Array<{ name: NavItem['section']; items: NavItem[] }>>((groups, item) => {
    const last = groups[groups.length - 1];
    if (last?.name === item.section) last.items.push(item);
    else groups.push({ name: item.section, items: [item] });
    return groups;
  }, []);

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-black/40 transition-opacity lg:hidden ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        id={id}
        className={`fixed inset-y-0 left-0 z-50 flex w-60 flex-col bg-sidebar text-[color:var(--sidebar-text)] transition-transform [--focus:var(--brand-lime)] lg:visible lg:translate-x-0 ${
          open ? 'visible translate-x-0' : 'invisible -translate-x-full'
        }`}
      >
        <div className="flex h-14 items-center justify-between gap-2 px-4">
          <Link href="/dashboard" onClick={onClose} className="flex items-center gap-2.5 rounded">
            <Image src="/zatch-logo.png" alt="" width={28} height={28} className="h-7 w-7 rounded-md" priority />
            <span className="text-sm font-semibold text-white">Zatch Admin</span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-white hover:bg-[var(--sidebar-hover-bg)] lg:hidden"
            aria-label="Close menu"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Main" className="scrollbar-thin flex-1 overflow-y-auto px-2 pb-4">
          {sections.map((section) => (
            <div key={section.name} className="mt-3 first:mt-1">
              {section.items.length > 1 ? (
                <div className="px-2 pb-1 text-xs font-medium text-[color:var(--sidebar-heading)]">{section.name}</div>
              ) : null}
              <ul>
                {section.items.map((item) => {
                  const Icon = iconMap[item.icon];
                  const active = currentItem?.href === item.href;

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onClose}
                        aria-current={active ? 'page' : undefined}
                        className={`relative flex h-9 items-center gap-2.5 rounded-md px-2 text-sm transition-colors ${
                          active
                            ? 'bg-[var(--sidebar-active-bg)] font-medium text-white before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-[var(--brand-lime)]'
                            : 'hover:bg-[var(--sidebar-hover-bg)] hover:text-white'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {item.title}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
};
