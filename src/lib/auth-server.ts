import { NextResponse } from 'next/server';
import { cookies, headers } from 'next/headers';
import { jwtVerify, SignJWT } from 'jose';
import { prisma } from '@/lib/prisma';

const COOKIE_NAME = 'hc_session';
export const PRIMARY_ADMIN_EMAIL = 'hostelconnectuganda@gmail.com';
export const ALLOWED_ADMIN_EMAILS = [
  'hostelconnectuganda@gmail.com',
  'faridzimula602@gmail.com',
  'bongolealvin24@gmail.com',
  'wakhunguben4@gmail.com',
];

export function isAuthorizedAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return ALLOWED_ADMIN_EMAILS.includes(email.trim().toLowerCase());
}

export function getJwtSecret(): Uint8Array {
  return new TextEncoder().encode(
    process.env.JWT_SECRET || 'hc_ug_secret_9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c'
  );
}

export async function signSessionToken(userId: string, role: string): Promise<string> {
  return new SignJWT({ sub: userId, role })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(getJwtSecret());
}

export function attachSessionCookie(res: NextResponse, token: string): void {
  res.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 30 * 24 * 60 * 60,
  });
}

export interface SessionUser {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  role: 'student' | 'broker' | 'custodian' | 'admin';
  adminRole: string | null;
  status: string;
  isVerified: boolean;
}

/**
 * Reads and verifies the hc_session HTTP-only JWT cookie from the current request,
 * then loads the authoritative user record from PostgreSQL.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    let token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) {
      const hdrs = await headers();
      const authHeader = hdrs.get('authorization') || hdrs.get('Authorization');
      if (authHeader?.startsWith('Bearer ')) {
        token = authHeader.slice(7).trim();
      }
    }
    if (!token) return null;

    const { payload } = await jwtVerify(token, getJwtSecret());
    const userId = payload.sub;
    if (!userId || typeof userId !== 'string') return null;

    const dbUser = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        role: true,
        adminRole: true,
        status: true,
        isVerified: true,
      },
    });

    if (!dbUser) return null;

    return {
      id: dbUser.id,
      name: dbUser.name,
      phone: dbUser.phone,
      email: dbUser.email,
      role: dbUser.role as SessionUser['role'],
      adminRole: dbUser.adminRole,
      status: dbUser.status,
      isVerified: dbUser.isVerified,
    };
  } catch {
    return null;
  }
}

export async function requireAuth(): Promise<
  { user: SessionUser; errorResponse?: never } | { user?: never; errorResponse: NextResponse }
> {
  const user = await getSessionUser();
  if (!user) {
    return {
      errorResponse: NextResponse.json(
        { success: false, error: 'Authentication required. Please sign in.' },
        { status: 401 }
      ),
    };
  }
  if (user.status === 'suspended') {
    return {
      errorResponse: NextResponse.json(
        { success: false, error: 'Your account is temporarily suspended.' },
        { status: 403 }
      ),
    };
  }
  return { user };
}

export async function requireAdmin(): Promise<
  { user: SessionUser; errorResponse?: never } | { user?: never; errorResponse: NextResponse }
> {
  const auth = await requireAuth();
  if (auth.errorResponse) return auth;

  if (!isAuthorizedAdminEmail(auth.user.email)) {
    return {
      errorResponse: NextResponse.json(
        {
          success: false,
          error: 'Access denied. Your account is not authorized for Admin Dashboard access.',
        },
        { status: 403 }
      ),
    };
  }
  return { user: auth.user };
}

