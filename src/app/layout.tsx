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
import { createCallerFactory, createTRPCContext } from '~/server/api/trpc';
import { appRouter } from '~/server/api/root';
import { UserStoreHydrator } from './_components/UserStoreHydrator';
import { cookies } from 'next/headers';

// fix:

// Hard refresh → layout runs → detects no accessToken but has refreshToken → refreshes server-side → uses fresh token to call getUserMetadata → hydrates store correctly before first paint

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

  try {
    const cookieStore = await cookies();
    console.log('[RootLayout] cookies loaded');

    let accessToken = cookieStore.get('accessToken')?.value;
    const refreshToken = cookieStore.get('refreshToken')?.value;

    console.log('[RootLayout] token state', {
      hasAccessToken: !!accessToken,
      hasRefreshToken: !!refreshToken,
    });

    // -------------------------
    // STEP 1: REFRESH FLOW
    // -------------------------
    if (!accessToken && refreshToken) {
      console.log('[RootLayout] attempting refresh');
      console.log('[RootLayout] refresh token present: ', refreshToken);
      try {
        // calling the express backend directly
        const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;
        const refreshRes = await fetch(`${BASE_URL}/api/auth/web/refresh`, {
          method: 'POST',
          headers: {
            Cookie: `refreshToken=${refreshToken}`,
          },
        });

        

        if (refreshRes.ok) {
          const setCookies = (refreshRes.headers as any).getSetCookie?.() ?? [];
          console.log('[RootLayout] set-cookie count:', setCookies.length);

          for (const cookie of setCookies) {
            if (cookie.startsWith('accessToken=')) {
              accessToken = cookie.split('=')[1]?.split(';')[0];
              console.log('[RootLayout] accessToken extracted from refresh');
            }
          }
        } else {
          const text = await refreshRes.text().catch(() => null);
          console.error('[RootLayout] refresh failed body:', text);
        }
      } catch (err) {
        console.error('[RootLayout] refresh exception:', {
          message: err instanceof Error ? err.message : err,
          stack: err instanceof Error ? err.stack : undefined,
        });
      }
    }

    // -------------------------
    // STEP 2: USER FETCH
    // -------------------------
    let user = null;

    if (accessToken) {
      console.log('[RootLayout] fetching user metadata');

      try {
        const ctx = await createTRPCContext();
        console.log('[RootLayout] TRPC context created');

        const caller = appRouter.createCaller({
          ...ctx,
          token: accessToken,
        });

        const result = await caller.users.getUserMetadata();

        console.log('[RootLayout] user metadata fetched');

        user = result?.data ?? null;
      } catch (err) {
        console.error('[RootLayout] metadata fetch failed:', {
          message: err instanceof Error ? err.message : err,
          stack: err instanceof Error ? err.stack : undefined,
        });
      }
    } else {
      console.log('[RootLayout] skipping user fetch (no accessToken)');
    }

    // -------------------------
    // STEP 3: RENDER
    // -------------------------
    console.log('[RootLayout] rendering layout');

    return (
      <html lang="en">
        <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
          <TRPCReactProvider>
            <UserStoreHydrator metadata={user}>
              <ToastProvider>
                <SocketProvider>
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
                  <Footer />
                </SocketProvider>
              </ToastProvider>
            </UserStoreHydrator>
          </TRPCReactProvider>
        </body>
      </html>
    );
  } catch (err) {
    console.error('[RootLayout] FATAL ERROR:', {
      message: err instanceof Error ? err.message : err,
      stack: err instanceof Error ? err.stack : undefined,
    });

    throw err;
  }
}


