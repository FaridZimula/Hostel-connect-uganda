import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { sendPasswordResetEmail } from '@/lib/mailer';

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return email;
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

// POST /api/v1/auth/forgot-password
// Accepts { identifier } (email or Uganda phone number) and emails a 6-digit recovery code
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const rawIdentifier = typeof body.identifier === 'string' ? body.identifier.trim() : '';

    if (!rawIdentifier) {
      return NextResponse.json(
        { success: false, error: 'Please enter your email address or phone number.' },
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
        { success: false, error: 'No account found with that email or phone number.' },
        { status: 404 }
      );
    }

    if (!dbUser.email) {
      return NextResponse.json(
        {
          success: false,
          error: 'This account does not have an email address linked. Please contact support on 0793919128.',
        },
        { status: 400 }
      );
    }

    // Generate 6-digit code & hash with SHA-256 before storing
    const code = String(crypto.randomInt(100000, 999999));
    const codeHash = crypto.createHash('sha256').update(code).digest('hex');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

    // Invalidate older unused tokens for this user
    await prisma.passwordResetToken.updateMany({
      where: { userId: dbUser.id, used: false },
      data: { used: true },
    });

    await prisma.passwordResetToken.create({
      data: {
        id: `prt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        userId: dbUser.id,
        email: dbUser.email.toLowerCase(),
        codeHash,
        expiresAt,
      },
    });

    const mailRes = await sendPasswordResetEmail({
      to: dbUser.email,
      userName: dbUser.name || 'Hostel Connect Member',
      code,
    });

    if (!mailRes.sent) {
      return NextResponse.json(
        { success: false, error: mailRes.error || 'Could not send recovery email right now.' },
        { status: 503 }
      );
    }

    return NextResponse.json({
      success: true,
      maskedEmail: maskEmail(dbUser.email),
      message: `We sent a 6-digit recovery code to ${maskEmail(dbUser.email)}. It expires in 15 minutes.`,
    });
  } catch (err: any) {
    console.error('[forgot-password] error:', err);
    const isDbError =
      err?.code === 'P1001' ||
      err?.code === 'P1002' ||
      /can't reach database server|timed out|prisma/i.test(String(err?.message || ''));
    return NextResponse.json(
      {
        success: false,
        error: isDbError
          ? 'Our database server is temporarily unreachable. Please try again in a moment.'
          : 'Failed to start account recovery. Please try again.',
      },
      { status: isDbError ? 503 : 500 }
    );
  }
}

