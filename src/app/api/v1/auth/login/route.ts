import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { syncUserToPostgres } from '@/lib/pg-sync';
import { getDatabase } from '@/lib/data-store';
import { attachSessionCookie, signSessionToken } from '@/lib/auth-server';
import { User } from '@/types';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { identifier, password } = body;

    if (!identifier || typeof identifier !== 'string' || !identifier.trim()) {
      return NextResponse.json(
        { success: false, error: 'Please enter your phone number or email address' },
        { status: 400 }
      );
    }

    const cleanInput = identifier.trim().toLowerCase();
    const digitsOnly = cleanInput.replace(/\D/g, '').slice(-9);

    const dbUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: { equals: cleanInput, mode: 'insensitive' } },
          ...(digitsOnly.length >= 7 ? [{ phone: { contains: digitsOnly } }] : []),
        ],
      },
    });

    if (dbUser) {
      if (dbUser.status === 'suspended') {
        return NextResponse.json(
          {
            success: false,
            error:
              'Your account has been suspended. Please contact Hostel Connect Uganda on WhatsApp at 0793919128 for assistance.',
          },
          { status: 403 }
        );
      }

      if (dbUser.passwordHash) {
        if (!password || typeof password !== 'string') {
          return NextResponse.json(
            { success: false, error: 'Please enter your password to sign in.' },
            { status: 401 }
          );
        }
        const valid = await bcrypt.compare(password, dbUser.passwordHash);
        if (!valid) {
          return NextResponse.json(
            { success: false, error: 'Invalid password for this account' },
            { status: 401 }
          );
        }
      }

      const user: User = {
        id: dbUser.id,
        phone: dbUser.phone,
        name: dbUser.name,
        email: dbUser.email ?? undefined,
        role: dbUser.role as User['role'],
        adminRole: (dbUser.adminRole as User['adminRole']) ?? undefined,
        status: dbUser.status as User['status'],
        isVerified: dbUser.isVerified,
        avatarUrl: dbUser.avatarUrl ?? undefined,
        university: dbUser.university ?? undefined,
        course: dbUser.course ?? undefined,
        idNumber: dbUser.idNumber ?? undefined,
        businessName: dbUser.businessName ?? undefined,
        scoutCount: dbUser.scoutCount,
        createdAt: dbUser.createdAt.toISOString(),
      };

      const token = await signSessionToken(user.id, user.role);
      const res = NextResponse.json({ success: true, user, token });
      attachSessionCookie(res, token);
      return res;
    }

    // Auto-create student user if not found (preserving passwordless student onboarding)
    const isEmail = cleanInput.includes('@');
    const newId = `usr_${Date.now()}`;
    const passwordHash = password ? await bcrypt.hash(password, 10) : undefined;
    const newUser: User = {
      id: newId,
      phone: isEmail ? `+256700${Date.now().toString().slice(-6)}` : identifier.trim(),
      email: isEmail ? identifier.trim() : undefined,
      name: isEmail ? identifier.trim().split('@')[0] : 'Campus Student',
      role: 'student',
      status: 'active',
      isVerified: true,
      createdAt: new Date().toISOString(),
    };

    const db = getDatabase();
    db.users.push(newUser);
    await syncUserToPostgres(newUser, passwordHash);

    const token = await signSessionToken(newUser.id, newUser.role);
    const res = NextResponse.json({ success: true, user: newUser });
    attachSessionCookie(res, token);
    return res;
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Login failed' },
      { status: 500 }
    );
  }
}

