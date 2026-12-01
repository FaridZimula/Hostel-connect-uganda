import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim().replace(/^["']|["']$/g, '');
  const checkOnly = url.searchParams.get('check') === '1';

  if (!clientId) {
    if (checkOnly) {
      return NextResponse.json(
        {
          success: false,
          configured: false,
          error: 'Google OAuth is not configured yet. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.',
        },
        { status: 503 }
      );
    }
    return NextResponse.redirect(new URL('/?auth_error=google_not_configured', url.origin));
  }

  if (checkOnly) {
    return NextResponse.json({ success: true, configured: true });
  }

  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI?.trim().replace(/^["']|["']$/g, '') ||
    `${url.origin}/api/v1/auth/google/callback`;

  const state = crypto.randomUUID();
  const googleAuthUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  googleAuthUrl.searchParams.set('client_id', clientId);
  googleAuthUrl.searchParams.set('redirect_uri', redirectUri);
  googleAuthUrl.searchParams.set('response_type', 'code');
  googleAuthUrl.searchParams.set('scope', 'openid email profile');
  googleAuthUrl.searchParams.set('access_type', 'offline');
  googleAuthUrl.searchParams.set('prompt', 'select_account');
  googleAuthUrl.searchParams.set('state', state);

  const res = NextResponse.redirect(googleAuthUrl.toString());
  res.cookies.set('hc_oauth_state', state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 600,
  });
  return res;
}

