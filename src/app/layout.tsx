import { GeistMono } from 'geist/font/mono';
import { GeistSans } from 'geist/font/sans';
import type { Metadata } from 'next';

import '~/styles/globals.css';

export const metadata: Metadata = {
  title: 'NUST E-Support',
  description:
    'NUST E-Support: file, track and resolve complaints with transparent updates for students, faculty and staff.',
};

/** Root layout. The signed-in frame lives in `(app)/layout.tsx`. */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${GeistSans.variable} ${GeistMono.variable} antialiased`}>{children}</body>
    </html>
  );
}
