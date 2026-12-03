import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth-server';

export async function GET(request: Request) {
  try {
    const authUser = await getSessionUser();
    const { searchParams } = new URL(request.url);
    const userId = authUser?.id || searchParams.get('userId') || '';

    if (!userId) {
      return NextResponse.json({ success: true, unlocks: [] });
    }

    const unlocks = await prisma.hostelUnlock.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(
      { success: true, unlocks },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to load unlocked hostels' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const authUser = await getSessionUser();
    const body = await request.json();
    const userId = authUser?.id || String(body.userId || '').trim();
    const hostelId = String(body.hostelId || '').trim();
    const paymentRef = String(body.paymentRef || `MOMO-CONN-${Date.now().toString().slice(-6)}`).trim();
    const amountUgx = Math.max(0, Number(body.amountUgx || 5000));
    const momoProvider = body.momoProvider ? String(body.momoProvider) : null;
    const momoPhone = body.momoPhone ? String(body.momoPhone) : null;

    if (!userId || !hostelId) {
      return NextResponse.json({ success: false, error: 'Sign in required to save unlock across devices' }, { status: 400 });
    }

    const unlock = await prisma.hostelUnlock.upsert({
      where: { userId_hostelId: { userId, hostelId } },
      update: { paymentRef, amountUgx, momoProvider, momoPhone },
      create: {
        id: `unl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        userId,
        hostelId,
        paymentRef,
        amountUgx,
        momoProvider,
        momoPhone,
      },
    });

    return NextResponse.json({ success: true, unlock });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to persist hostel unlock' },
      { status: 500 }
    );
  }
}

