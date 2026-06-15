// import { NextResponse } from 'next/server';

// export async function POST(req: Request) {
//   console.log('[refresh API] INIT');

//   try {
//     const cookieHeader = req.headers.get('cookie');
//     console.log('[refresh API] cookie header present:', !!cookieHeader);

//     const refreshToken = cookieHeader
//       ?.split(';')
//       .find(c => c.trim().startsWith('refreshToken='))
//       ?.split('=')[1];

//     console.log('[refresh API] refresh token extracted:', !!refreshToken);

//     if (!refreshToken) {
//       console.warn('[refresh API] missing refresh token');
//       return NextResponse.json(
//         { error: 'No refresh token' },
//         { status: 401 }
//       );
//     }

//     const url = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth/web/refresh`;

//     console.log('[refresh API] calling upstream:', {
//       url,
//       hasEnv: !!process.env.NEXT_PUBLIC_API_BASE_URL,
//     });

//     const res = await fetch(url, {
//       method: 'POST',
//       headers: {
//         Cookie: `refreshToken=${refreshToken}`,
//       },
//     });

//     console.log('[refresh API] upstream response:', {
//       status: res.status,
//       ok: res.ok,
//     });

//     if (!res.ok) {
//       const errText = await res.text().catch(() => null);

//       console.error('[refresh API] upstream refresh failed:', {
//         status: res.status,
//         body: errText,
//       });

//       return NextResponse.json(
//         { error: 'Refresh failed' },
//         { status: 401 }
//       );
//     }

//     const data = await res.json().catch(() => ({}));

//     console.log('[refresh API] upstream success');

//     const response = NextResponse.json({ ok: true });

//     const setCookies = (res.headers as any).getSetCookie?.() ?? [];

//     console.log('[refresh API] set-cookie count:', setCookies.length);

//     for (const cookie of setCookies) {
//       response.headers.append('set-cookie', cookie);
//     }

//     console.log('[refresh API] DONE');

//     return response;
//   } catch (err) {
//     console.error('[refresh API] FATAL ERROR:', {
//       message: err instanceof Error ? err.message : err,
//       stack: err instanceof Error ? err.stack : undefined,
//     });

//     return NextResponse.json(
//       { error: 'Internal server error' },
//       { status: 500 }
//     );
//   }
// }