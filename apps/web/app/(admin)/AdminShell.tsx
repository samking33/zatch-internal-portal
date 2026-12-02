'use client';

import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';

import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

const SIDEBAR_ID = 'admin-sidebar';
const MENU_BUTTON_ID = 'admin-menu-button';

export const AdminShell = ({ children }: { children: ReactNode }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    // While the drawer is open the page behind it can't be reached by Tab or a screen reader.
    if (contentRef.current) contentRef.current.inert = sidebarOpen;

    if (sidebarOpen) {
      document.getElementById(SIDEBAR_ID)?.querySelector<HTMLElement>('button, a')?.focus();
    } else if (wasOpen.current) {
      document.getElementById(MENU_BUTTON_ID)?.focus();
    }
    wasOpen.current = sidebarOpen;

    if (!sidebarOpen) return;
    const close = () => setSidebarOpen(false);
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    // The drawer only exists below lg; widening the window must not leave the page inert.
    const desktop = window.matchMedia('(min-width: 1024px)');
    window.addEventListener('keydown', closeOnEscape);
    desktop.addEventListener('change', close);
    return () => {
      window.removeEventListener('keydown', closeOnEscape);
      desktop.removeEventListener('change', close);
    };
  }, [sidebarOpen]);

  return (
    <div className="min-h-screen bg-page">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[60] focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:text-primary"
      >
        Skip to content
      </a>
      <Sidebar id={SIDEBAR_ID} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div ref={contentRef} className="lg:pl-60">
        <Topbar
          menuButtonId={MENU_BUTTON_ID}
          menuOpen={sidebarOpen}
          sidebarId={SIDEBAR_ID}
          onMenuToggle={() => setSidebarOpen((current) => !current)}
        />
        <main id="content" tabIndex={-1} className="px-4 py-5 outline-none sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[1440px] space-y-4">{children}</div>
        </main>
      </div>
    </div>
  );
};
