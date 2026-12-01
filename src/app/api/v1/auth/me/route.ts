import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth-server';

export async function GET() {
  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser || sessionUser.status === 'suspended') {
      return NextResponse.json({ success: false, user: null });
    }

    const dbUser = await prisma.user.findUnique({ where: { id: sessionUser.id } });
    if (!dbUser || dbUser.status === 'suspended') {
      return NextResponse.json({ success: false, user: null });
    }

    return NextResponse.json({
      success: true,
      user: {
        id: dbUser.id,
        phone: dbUser.phone,
        name: dbUser.name,
        email: dbUser.email ?? undefined,
        role: dbUser.role,
        adminRole: dbUser.adminRole ?? undefined,
        status: dbUser.status,
        isVerified: dbUser.isVerified,
        avatarUrl: dbUser.avatarUrl ?? undefined,
        university: dbUser.university ?? undefined,
        course: dbUser.course ?? undefined,
        idNumber: dbUser.idNumber ?? undefined,
        businessName: dbUser.businessName ?? undefined,
        scoutCount: dbUser.scoutCount,
        createdAt: dbUser.createdAt.toISOString(),
      },
    });
  } catch {
    return NextResponse.json({ success: false, user: null });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ success: true });
  res.cookies.delete('hc_session');
  return res;
}

