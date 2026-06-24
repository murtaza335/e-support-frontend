// app/api/auth/logout/route.ts
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function POST() {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get('refreshToken')?.value;
  const accessToken = cookieStore.get('accessToken')?.value;

  // Tell Express to invalidate the token
  await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth/web/logout`, {
    method: 'POST',
    headers: { 
      Cookie: `refreshToken=${refreshToken}; accessToken=${accessToken}` 
    },
  }).catch(() => {
    console.warn('Logout request to backend failed, but proceeding to clear cookies anyway');
  }); // don't fail logout if Express is down

  const res = NextResponse.json({ success: true });
  const expired = { httpOnly: true, sameSite: 'lax' as const, path: '/', maxAge: 0, expires: new Date(0) };
  
  res.cookies.set('accessToken', '', expired);
  res.cookies.set('refreshToken', '', expired);
  
  return res;
}