import type { ReactNode } from 'react';

type IconProps = {
  className?: string;
};

const createIcon = (path: ReactNode) =>
  function Icon({ className = 'h-5 w-5' }: IconProps) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        {path}
      </svg>
    );
  };

export const MenuIcon = createIcon(
  <>
    <path d="M4 7h16" />
    <path d="M4 12h16" />
    <path d="M4 17h16" />
  </>,
);

export const DashboardIcon = createIcon(
  <>
    <path d="M4 13.5 12 5l8 8.5" />
    <path d="M6 11.5V20h12v-8.5" />
  </>,
);

export const SellersIcon = createIcon(
  <>
    <path d="M4 19h16" />
    <path d="M6 16V8l6-3 6 3v8" />
    <path d="M10 19v-5h4v5" />
  </>,
);

export const ProductsIcon = createIcon(
  <>
    <path d="M4 7.5 12 3l8 4.5" />
    <path d="M4 7.5V16.5L12 21l8-4.5V7.5" />
    <path d="M12 21v-9" />
    <path d="M20 7.5 12 12 4 7.5" />
  </>,
);

export const OrdersIcon = createIcon(
  <>
    <path d="M4 6h13l3 3v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6Z" />
    <path d="M14 6v4h6" />
    <path d="M8 13h8" />
    <path d="M8 17h5" />
  </>,
);

export const WalletIcon = createIcon(
  <>
    <path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8Z" />
    <path d="M4 10h16" />
    <path d="M16 14h2" />
  </>,
);

export const LogoutIcon = createIcon(
  <>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <path d="M16 17l5-5-5-5" />
    <path d="M21 12H9" />
  </>,
);

export const ChevronLeftIcon = createIcon(<path d="m15 18-6-6 6-6" />);

export const ChevronRightIcon = createIcon(<path d="m9 18 6-6-6-6" />);

export const ChevronDownIcon = createIcon(<path d="m6 9 6 6 6-6" />);

export const MoreHorizontalIcon = createIcon(
  <>
    <circle cx="5" cy="12" r="1.5" />
    <circle cx="12" cy="12" r="1.5" />
    <circle cx="19" cy="12" r="1.5" />
  </>,
);

export const XIcon = createIcon(
  <>
    <path d="M6 6l12 12" />
    <path d="M18 6 6 18" />
  </>,
);

export const CategoriesIcon = createIcon(
  <>
    <rect x="4" y="4" width="7" height="7" rx="1.5" />
    <rect x="13" y="4" width="7" height="7" rx="1.5" />
    <rect x="4" y="13" width="7" height="7" rx="1.5" />
    <rect x="13" y="13" width="7" height="7" rx="1.5" />
  </>,
);

export const StoreIcon = createIcon(
  <>
    <path d="M4 9h16l-1.5-4h-13L4 9Z" />
    <path d="M5 9v10h14V9" />
    <path d="M10 19v-5h4v5" />
  </>,
);

export const ChartIcon = createIcon(
  <>
    <path d="M4 20h16" />
    <path d="M7 16v-5" />
    <path d="M12 16V7" />
    <path d="M17 16v-8" />
  </>,
);

export const TrendIcon = createIcon(
  <>
    <path d="M4 17l5-5 4 4 7-7" />
    <path d="M15 9h5v5" />
  </>,
);

export const TruckIcon = createIcon(
  <>
    <path d="M3 6h11v10H3z" />
    <path d="M14 10h4l3 3v3h-7" />
    <circle cx="7" cy="18" r="1.8" />
    <circle cx="17" cy="18" r="1.8" />
  </>,
);

export const MegaphoneIcon = createIcon(
  <>
    <path d="M4 10v4h3l7 4V6L7 10H4Z" />
    <path d="M18 9a4 4 0 0 1 0 6" />
  </>,
);

export const ClockIcon = createIcon(
  <>
    <circle cx="12" cy="12" r="8" />
    <path d="M12 8v4l3 2" />
  </>,
);
