import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { ensurePostgresHydrated, syncUserToPostgres } from '@/lib/pg-sync';
import { getDatabase } from '@/lib/data-store';
import {
  PRIMARY_ADMIN_EMAIL,
  isAuthorizedAdminEmail,
  attachSessionCookie,
  signSessionToken,
} from '@/lib/auth-server';
import { User } from '@/types';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const errorParam = url.searchParams.get('error');

  if (errorParam || !code) {
    return NextResponse.redirect(new URL('/?auth_error=google_cancelled', url.origin));
  }

  const cookieStore = await cookies();
  const expectedState = cookieStore.get('hc_oauth_state')?.value;
  if (!expectedState || !state || expectedState !== state) {
    return NextResponse.redirect(new URL('/?auth_error=invalid_state', url.origin));
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim().replace(/^["']|["']$/g, '');
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim().replace(/^["']|["']$/g, '');
  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI?.trim().replace(/^["']|["']$/g, '') ||
    `${url.origin}/api/v1/auth/google/callback`;

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(new URL('/?auth_error=google_not_configured', url.origin));
  }

  try {
    // 1. Exchange authorization code for tokens
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(new URL('/?auth_error=token_exchange_failed', url.origin));
    }

    const tokenData = await tokenRes.json();
    const accessToken = tokenData.access_token;
    if (!accessToken) {
      return NextResponse.redirect(new URL('/?auth_error=missing_access_token', url.origin));
    }

    // 2. Fetch Google user profile
    const profileRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!profileRes.ok) {
      return NextResponse.redirect(new URL('/?auth_error=profile_fetch_failed', url.origin));
    }

    const profile = (await profileRes.json()) as {
      id: string;
      email: string;
      name?: string;
      picture?: string;
    };

    if (!profile.email) {
      return NextResponse.redirect(new URL('/?auth_error=no_email', url.origin));
    }

    await ensurePostgresHydrated();

    const normalizedEmail = profile.email.trim().toLowerCase();
    const isPrimaryAdmin = normalizedEmail === PRIMARY_ADMIN_EMAIL;
    const isAllowedAdmin = isAuthorizedAdminEmail(normalizedEmail);

    // 3. Match existing user in PostgreSQL by googleId or email so DB determines their role
    let dbUser = await prisma.user.findFirst({
      where: {
        OR: [
          { googleId: profile.id },
          { email: { equals: profile.email, mode: 'insensitive' } },
        ],
      },
    });

    if (dbUser) {
      if (dbUser.status === 'suspended' && !isAllowedAdmin) {
        const suspendedRes = NextResponse.redirect(
          new URL('/?auth_error=account_suspended', url.origin)
        );
        suspendedRes.cookies.delete('hc_oauth_state');
        return suspendedRes;
      }

      // Attach googleId / avatar; preserve broker/student role for co-admins so they can use both simultaneously
      const needsUpdate =
        !dbUser.googleId ||
        (!dbUser.avatarUrl && Boolean(profile.picture)) ||
        (isPrimaryAdmin && dbUser.role !== 'admin');

      if (needsUpdate) {
        dbUser = await prisma.user.update({
          where: { id: dbUser.id },
          data: {
            googleId: dbUser.googleId || profile.id,
            avatarUrl: dbUser.avatarUrl || profile.picture || undefined,
            isVerified: true,
            ...(isPrimaryAdmin ? { role: 'admin', adminRole: 'superadmin', status: 'active' } : {}),
          },
        });
      }
    } else {
      // Create new account in PostgreSQL (primary company email defaults to admin; co-admins & others default to student)
      const newId = `usr_g_${Date.now()}`;
      const placeholderPhone = `g_${Date.now()}`;
      dbUser = await prisma.user.create({
        data: {
          id: newId,
          phone: placeholderPhone,
          name: profile.name || profile.email.split('@')[0],
          email: normalizedEmail,
          googleId: profile.id,
          role: isPrimaryAdmin ? 'admin' : 'student',
          adminRole: isAllowedAdmin ? 'superadmin' : null,
          status: 'active',
          isVerified: true,
          avatarUrl: profile.picture || undefined,
        },
      });

      const db = getDatabase();
      const mapped: User = {
        id: dbUser.id,
        phone: dbUser.phone,
        name: dbUser.name,
        email: dbUser.email ?? undefined,
        role: dbUser.role as User['role'],
        status: dbUser.status as User['status'],
        isVerified: dbUser.isVerified,
        avatarUrl: dbUser.avatarUrl ?? undefined,
        createdAt: dbUser.createdAt.toISOString(),
      };
      db.users.push(mapped);
      await syncUserToPostgres(mapped);
    }

    // 4. Issue hc_session JWT cookie
    const token = await signSessionToken(dbUser.id, dbUser.role);

    let destination = '/?auth=google_success';
    if (dbUser.role === 'admin') destination = '/admin';
    else if (dbUser.role === 'broker' || dbUser.role === 'custodian') destination = '/seller';

    const res = NextResponse.redirect(new URL(destination, url.origin));
    res.cookies.delete('hc_oauth_state');
    attachSessionCookie(res, token);
    return res;
  } catch (err) {
    console.error('Google OAuth callback error:', err);
    return NextResponse.redirect(new URL('/?auth_error=oauth_failed', url.origin));
  }
}

