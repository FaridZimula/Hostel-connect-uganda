import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { ensurePostgresHydrated, syncUserToPostgres } from '@/lib/pg-sync';
import { getDatabase } from '@/lib/data-store';
import { attachSessionCookie, signSessionToken } from '@/lib/auth-server';
import { User, UserRole } from '@/types';

export async function POST(request: Request) {
  try {
    await ensurePostgresHydrated();
    const data = await request.json();

    const emailVal =
      data.email ||
      (data.phoneOrEmail && data.phoneOrEmail.includes('@') ? data.phoneOrEmail.trim() : undefined);
    const rawPhone =
      data.phone ||
      (data.phoneOrEmail && !data.phoneOrEmail.includes('@')
        ? data.phoneOrEmail.trim()
        : `+256700${Date.now().toString().slice(-6)}`);

    // Public registration never allows self-assigning 'admin'
    const validRoles: UserRole[] = ['student', 'broker', 'custodian'];
    const role: UserRole = validRoles.includes(data.role) ? data.role : 'student';

    if (emailVal) {
      const existingByEmail = await prisma.user.findFirst({
        where: { email: { equals: emailVal, mode: 'insensitive' } },
      });
      if (existingByEmail) {
        return NextResponse.json(
          { success: false, error: 'An account with this email already exists. Please sign in.' },
          { status: 409 }
        );
      }
    }

    const passwordHash = data.password ? await bcrypt.hash(String(data.password), 10) : undefined;

    const newUser: User = {
      id: `usr_${Date.now()}`,
      phone: rawPhone,
      email: emailVal,
      name: (data.name || 'Campus Member').trim(),
      role,
      status: 'active',
      isVerified: true,
      university: data.university,
      course: data.course,
      businessName: data.businessName,
      idNumber: data.idNumber,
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
      { success: false, error: err?.message || 'Registration failed' },
      { status: 500 }
    );
  }
}

