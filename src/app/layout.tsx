import type { Metadata } from 'next';
import Navbar from './_components/navbar';
import { Geist, Geist_Mono } from 'next/font/google';
import { TRPCReactProvider } from '~/trpc/react';
import '~/styles/globals.css';
import { ToastProvider } from './_components/ToastProvider';
import Footer from './_components/footer/footer';
import Sidebar from './_components/Sidebar';
import { SocketProvider } from './_components/NotificationProvider';
import { Analytics } from '@vercel/analytics/react';
import { createTRPCContext } from '~/server/api/trpc';
import { appRouter } from '~/server/api/root';
import { UserStoreHydrator } from './_components/UserStoreHydrator';
import { cookies } from 'next/headers';
import { ConfirmProvider } from '~/context/ConfirmContext';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'NUST ICT SUPPORT SYSTEM',
  description: 'NUST ICT Support Complaint System – A streamlined platform for students, faculty, and staff to submit, track, and resolve ICT-related issues efficiently. Fast complaint submission, real-time updates, and role-based access ensure transparent communication and quicker resolutions.',
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  console.log('[RootLayout] INIT');

  const cookieStore = await cookies();
  const accessToken = cookieStore.get('accessToken')?.value;

  console.log('[RootLayout] token state', {
    hasAccessToken: !!accessToken,
  });

  let user = null;

  if (accessToken) {
    console.log('[RootLayout] fetching user metadata');
    try {
      const ctx = await createTRPCContext();
      const caller = appRouter.createCaller({
        ...ctx,
        token: accessToken,
      });
      const result = await caller.users.getUserMetadata();
      user = result?.data ?? null;
      console.log('[RootLayout] user metadata fetched');
    } catch (err) {
      console.error('[RootLayout] metadata fetch failed:', {
        message: err instanceof Error ? err.message : err,
        stack: err instanceof Error ? err.stack : undefined,
      });
    }
  } else {
    console.log('[RootLayout] skipping user fetch (no accessToken)');
  }

  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <TRPCReactProvider>
          <UserStoreHydrator metadata={user}>
            <ToastProvider>
              <SocketProvider>
                <ConfirmProvider>
                  <div className="flex min-h-screen flex-col">
                    <Navbar />
                    <div className="flex min-h-screen">
                      <Sidebar />
                      <main className="mt-16 flex-1 overflow-x-hidden">
                        <div className="md:ml-16">{children}</div>
                        <Analytics />
                      </main>
                    </div>
                  </div>
                </ConfirmProvider>
                <Footer />
              </SocketProvider>
            </ToastProvider>
          </UserStoreHydrator>
        </TRPCReactProvider>
      </body>
    </html>
  );
}