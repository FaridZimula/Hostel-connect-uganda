import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { SignJWT } from 'jose';
import { ensurePostgresHydrated, syncUserToPostgres } from '@/lib/pg-sync';
import { getDatabase } from '@/lib/data-store';
import { User, UserRole } from '@/types';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'hc_ug_secret_9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c'
);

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

    const validRoles: UserRole[] = ['student', 'broker', 'custodian', 'admin'];
    const role: UserRole = validRoles.includes(data.role) ? data.role : 'student';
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

    const token = await new SignJWT({ sub: newUser.id, role: newUser.role })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('30d')
      .sign(JWT_SECRET);

    const res = NextResponse.json({ success: true, user: newUser });
    res.cookies.set('hc_session', token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60,
    });
    return res;
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Registration failed' },
      { status: 500 }
    );
  }
}

