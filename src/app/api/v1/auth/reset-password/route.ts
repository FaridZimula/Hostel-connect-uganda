import { NextResponse } from 'next/server';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';

// POST /api/v1/auth/reset-password
// Verifies { identifier, code, newPassword } and updates User.passwordHash in PostgreSQL
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const rawIdentifier = typeof body.identifier === 'string' ? body.identifier.trim() : '';
    const rawCode = typeof body.code === 'string' ? body.code.trim().replace(/\s+/g, '') : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

    if (!rawIdentifier || !rawCode || !newPassword) {
      return NextResponse.json(
        { success: false, error: 'Email/phone, 6-digit code, and new password are all required.' },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { success: false, error: 'New password must be at least 6 characters long.' },
        { status: 400 }
      );
    }

    const cleanInput = rawIdentifier.toLowerCase();
    const digitsOnly = cleanInput.replace(/\D/g, '').slice(-9);

    const dbUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: { equals: cleanInput, mode: 'insensitive' } },
          ...(digitsOnly.length >= 7 ? [{ phone: { contains: digitsOnly } }] : []),
        ],
      },
    });

    if (!dbUser) {
      return NextResponse.json(
        { success: false, error: 'Account not found.' },
        { status: 404 }
      );
    }

    const codeHash = crypto.createHash('sha256').update(rawCode).digest('hex');

    const tokenRecord = await prisma.passwordResetToken.findFirst({
      where: {
        userId: dbUser.id,
        codeHash,
        used: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!tokenRecord) {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired recovery code. Please request a new code.' },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: dbUser.id },
        data: { passwordHash },
      }),
      prisma.passwordResetToken.update({
        where: { id: tokenRecord.id },
        data: { used: true },
      }),
    ]);

    return NextResponse.json({
      success: true,
      message: 'Password reset successfully! You can now sign in with your new password.',
    });
  } catch (err: any) {
    console.error('[reset-password] error:', err);
    const isDbError =
      err?.code === 'P1001' ||
      err?.code === 'P1002' ||
      /can't reach database server|timed out|prisma/i.test(String(err?.message || ''));
    return NextResponse.json(
      {
        success: false,
        error: isDbError
          ? 'Our database server is temporarily unreachable. Please try again in a moment.'
          : 'Failed to reset password. Please try again.',
      },
      { status: isDbError ? 503 : 500 }
    );
  }
}

