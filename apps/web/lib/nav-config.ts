export type NavIcon =
  | 'dashboard'
  | 'sellers'
  | 'products'
  | 'categories'
  | 'orders'
  | 'sellerOrders'
  | 'insights'
  | 'shipping'
  | 'settlements'
  | 'analytics'
  | 'ads'
  | 'zatchHours';

export type NavItem = {
  section: 'Dashboard' | 'Sellers' | 'Catalog' | 'Orders' | 'Finance' | 'Growth';
  title: string;
  href: string;
  icon: NavIcon;
};

export const navConfig: NavItem[] = [
  { section: 'Dashboard', title: 'Dashboard', href: '/dashboard', icon: 'dashboard' },
  { section: 'Sellers', title: 'Sellers', href: '/sellers', icon: 'sellers' },
  { section: 'Catalog', title: 'Products', href: '/products', icon: 'products' },
  { section: 'Catalog', title: 'Categories', href: '/categories', icon: 'categories' },
  { section: 'Orders', title: 'Orders', href: '/orders', icon: 'orders' },
  { section: 'Orders', title: 'By seller', href: '/orders/by-seller', icon: 'sellerOrders' },
  { section: 'Orders', title: 'Insights', href: '/orders/insights', icon: 'insights' },
  { section: 'Orders', title: 'Shipping', href: '/shipping', icon: 'shipping' },
  { section: 'Finance', title: 'Settlements', href: '/settlements', icon: 'settlements' },
  { section: 'Growth', title: 'Analytics', href: '/analytics', icon: 'analytics' },
  { section: 'Growth', title: 'Ads', href: '/ads', icon: 'ads' },
  { section: 'Growth', title: 'Zatch Hours', href: '/zatch-hours', icon: 'zatchHours' },
];

export const matchesNavPath = (pathname: string, href: string): boolean =>
  pathname === href || (href !== '/dashboard' && pathname.startsWith(`${href}/`));

export const getActiveNavItem = (
  pathname: string,
  items: NavItem[] = navConfig,
): NavItem | undefined =>
  [...items]
    .filter((item) => matchesNavPath(pathname, item.href))
    .sort((left, right) => right.href.length - left.href.length)[0];
