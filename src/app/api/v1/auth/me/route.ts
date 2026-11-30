import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { jwtVerify } from 'jose';
import { prisma } from '@/lib/prisma';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'hc_ug_secret_9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c'
);

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('hc_session')?.value;
    if (!token) {
      return NextResponse.json({ success: false, user: null });
    }

    const { payload } = await jwtVerify(token, JWT_SECRET);
    const userId = payload.sub;
    if (!userId) {
      return NextResponse.json({ success: false, user: null });
    }

    const dbUser = await prisma.user.findUnique({ where: { id: userId } });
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

