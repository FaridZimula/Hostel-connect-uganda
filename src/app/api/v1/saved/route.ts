import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth-server';

export async function GET(request: Request) {
  try {
    const authUser = await getSessionUser();
    const { searchParams } = new URL(request.url);
    const userId = authUser?.id || searchParams.get('userId') || '';

    if (!userId) {
      return NextResponse.json({ success: true, saved: [] });
    }

    const saved = await prisma.savedHostel.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(
      { success: true, saved },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to load saved hostels' },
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
    const roomId = body.roomId ? String(body.roomId).trim() : '';

    if (!userId || !hostelId) {
      return NextResponse.json({ success: false, error: 'Missing userId or hostelId' }, { status: 400 });
    }

    const existing = await prisma.savedHostel.findFirst({
      where: { userId, hostelId, roomId },
    });

    if (existing) {
      if (body.ensureSaved) {
        return NextResponse.json({ success: true, saved: true, item: existing });
      }
      await prisma.savedHostel.delete({ where: { id: existing.id } });
      return NextResponse.json({ success: true, saved: false });
    }

    const item = await prisma.savedHostel.create({
      data: {
        id: `sav_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        userId,
        hostelId,
        roomId,
      },
    });

    return NextResponse.json({ success: true, saved: true, item });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to toggle saved hostel' },
      { status: 500 }
    );
  }
}

