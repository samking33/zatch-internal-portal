import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { IBM_Plex_Sans } from 'next/font/google';

import './globals.css';

const plexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
  weight: ['400', '500', '600'],
});

export const metadata: Metadata = {
  title: 'Zatch Admin',
  icons: {
    icon: '/zatch-logo.png',
  },
};

const RootLayout = ({ children }: { children: ReactNode }) => (
  <html lang="en" suppressHydrationWarning>
    <body
      suppressHydrationWarning
      className={`${plexSans.variable} min-h-screen bg-page text-primary antialiased`}
    >
      {children}
    </body>
  </html>
);

export default RootLayout;
