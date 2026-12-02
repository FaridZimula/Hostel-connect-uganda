import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET /api/v1/uni-market - Public endpoint returning active Uni Market flyers
export async function GET() {
  try {
    const flyers = await prisma.uniMarketFlyer.findMany({
      where: { isActive: true },
      orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
    });

    return NextResponse.json(
      { success: true, flyers },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to load Uni Market flyers' },
      { status: 500 }
    );
  }
}

