import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { getDatabase } from '@/lib/data-store';
import { attachSessionCookie, signSessionToken } from '@/lib/auth-server';
import { User, UserRole } from '@/types';

export async function POST(request: Request) {
  try {
    const data = await request.json();

    const emailVal =
      data.email ||
      (data.phoneOrEmail && data.phoneOrEmail.includes('@') ? data.phoneOrEmail.trim() : undefined);
    const rawPhone =
      (data.phone && String(data.phone).trim()) ||
      (data.phoneOrEmail && !data.phoneOrEmail.includes('@')
        ? data.phoneOrEmail.trim()
        : `+256700${Date.now().toString().slice(-6)}`);

    // Public registration never allows self-assigning 'admin'
    const validRoles: UserRole[] = ['student', 'broker', 'custodian'];
    const role: UserRole = validRoles.includes(data.role) ? data.role : 'student';

    // Enforce strong password (min 8 chars + at least 1 letter and 1 number)
    const rawPassword = String(data.password || '');
    if (rawPassword.length < 8 || !/[A-Za-z]/.test(rawPassword) || !/\d/.test(rawPassword)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Password must be at least 8 characters and include both letters and numbers.',
        },
        { status: 400 }
      );
    }

    const phoneDigits = rawPhone.replace(/\D/g, '').slice(-9);

    // Run duplicate email + duplicate phone checks & password hash in parallel
    const [existingByEmail, existingByPhone, passwordHash] = await Promise.all([
      emailVal
        ? prisma.user.findFirst({
            where: { email: { equals: emailVal, mode: 'insensitive' } },
            select: { id: true, status: true },
          })
        : Promise.resolve(null),
      phoneDigits.length >= 9
        ? prisma.user.findFirst({
            where: {
              OR: [
                { phone: rawPhone },
                { phone: { endsWith: phoneDigits } },
              ],
            },
            select: { id: true, status: true },
          })
        : Promise.resolve(null),
      bcrypt.hash(rawPassword, 8),
    ]);

    if (existingByEmail?.status === 'suspended' || existingByPhone?.status === 'suspended') {
      return NextResponse.json(
        {
          success: false,
          error:
            'Your account has been suspended. You cannot create a new account with this email or phone number. Please contact us on WhatsApp at 0793919128.',
        },
        { status: 403 }
      );
    }

    if (existingByEmail) {
      return NextResponse.json(
        { success: false, error: 'An account with this email already exists. Please sign in.' },
        { status: 409 }
      );
    }

    if (existingByPhone) {
      return NextResponse.json(
        { success: false, error: 'An account with this phone number already exists. Please sign in.' },
        { status: 409 }
      );
    }

    const finalPhone = rawPhone;
    const now = new Date();

    const created = await prisma.user.create({
      data: {
        id: `usr_${Date.now()}`,
        phone: finalPhone,
        email: emailVal || null,
        passwordHash: passwordHash || null,
        name: (data.name || 'Campus Member').trim(),
        role,
        status: 'active',
        isVerified: true,
        university: data.university || null,
        course: data.course || null,
        businessName: data.businessName || null,
        idNumber: data.idNumber || null,
        createdAt: now,
      },
    });

    const newUser: User = {
      id: created.id,
      phone: created.phone,
      email: created.email ?? undefined,
      name: created.name,
      role: created.role as UserRole,
      status: 'active',
      isVerified: created.isVerified,
      university: created.university ?? undefined,
      course: created.course ?? undefined,
      businessName: created.businessName ?? undefined,
      idNumber: created.idNumber ?? undefined,
      createdAt: created.createdAt.toISOString(),
    };

    // Keep local in-memory cache warm without blocking on full DB hydration
    const db = getDatabase();
    db.users.push(newUser);

    const token = await signSessionToken(newUser.id, newUser.role);
    const res = NextResponse.json({ success: true, user: newUser, token });
    attachSessionCookie(res, token);
    return res;
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Registration failed' },
      { status: 500 }
    );
  }
}

