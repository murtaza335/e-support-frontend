import { GeistMono } from 'geist/font/mono';
import { GeistSans } from 'geist/font/sans';
import type { Metadata } from 'next';

import '~/styles/globals.css';

import { ConfirmProvider } from '~/context/ConfirmContext';
import { TRPCReactProvider } from '~/trpc/react';

import { ToastProvider } from './_components/ToastProvider';

export const metadata: Metadata = {
  title: 'NUST E-Support',
  description:
    'NUST E-Support: file, track and resolve complaints with transparent updates for students, faculty and staff.',
};

/**
 * Root layout. The signed-in frame lives in `(app)/layout.tsx`.
 * TODO(8.1): drop the tRPC, toast and confirm providers once the v1 screens are deleted.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${GeistSans.variable} ${GeistMono.variable} antialiased`}>
        <TRPCReactProvider>
          <ToastProvider>
            <ConfirmProvider>{children}</ConfirmProvider>
          </ToastProvider>
        </TRPCReactProvider>
      </body>
    </html>
  );
}
