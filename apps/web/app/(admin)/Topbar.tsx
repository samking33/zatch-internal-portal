'use client';

import { LogoutIcon, MenuIcon } from '../../components/Icons';
import { useSession } from '../../lib/hooks/useSession';

type TopbarProps = {
  menuButtonId: string;
  menuOpen: boolean;
  sidebarId: string;
  onMenuToggle: () => void;
};

// No page title here: every page renders its own H1 right below.
export const Topbar = ({ menuButtonId, menuOpen, sidebarId, onMenuToggle }: TopbarProps) => {
  const { user, logout } = useSession();

  return (
    <header className="sticky top-0 z-30 border-b border-[color:var(--topbar-border)] bg-[var(--topbar-bg)]">
      <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2">
          <button
            id={menuButtonId}
            type="button"
            className="btn-icon lg:hidden"
            onClick={onMenuToggle}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            aria-controls={sidebarId}
          >
            <MenuIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden text-sm font-medium text-primary sm:block">{user.username}</div>
          <button type="button" className="btn-ghost" onClick={() => void logout()}>
            <LogoutIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Log out</span>
            <span className="sr-only sm:hidden">Log out</span>
          </button>
        </div>
      </div>
    </header>
  );
};
