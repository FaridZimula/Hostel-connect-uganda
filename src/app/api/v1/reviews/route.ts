import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getDatabase } from '@/lib/data-store';
import { ensurePostgresHydrated } from '@/lib/pg-sync';
import { Review } from '@/types';

export async function POST(request: Request) {
  try {
    await ensurePostgresHydrated();
    const body = await request.json();
    const { hostelId, studentId, studentName, studentAvatar, rating, text } = body;

    if (!hostelId || !studentId || !text || !String(text).trim()) {
      return NextResponse.json(
        { success: false, error: 'hostelId, studentId, and review text are required' },
        { status: 400 }
      );
    }

    const numericRating = Math.min(5, Math.max(1, Number(rating) || 5));
    const newRev: Review = {
      id: `rev_${Date.now()}`,
      hostelId,
      studentId,
      studentName: studentName || 'Campus Student',
      studentAvatar: studentAvatar || undefined,
      rating: numericRating,
      text: String(text).trim(),
      status: 'approved',
      createdAt: new Date().toISOString(),
    };

    const db = getDatabase();
    db.reviews.unshift(newRev);

    await prisma.review.create({
      data: {
        id: newRev.id,
        hostelId: newRev.hostelId,
        studentId: newRev.studentId,
        studentName: newRev.studentName,
        studentAvatar: newRev.studentAvatar ?? null,
        rating: newRev.rating,
        text: newRev.text,
        status: newRev.status,
        createdAt: new Date(newRev.createdAt),
      },
    });

    // Recompute hostel rating average
    const hostelReviews = db.reviews.filter(
      (r) => r.hostelId === hostelId && r.status === 'approved'
    );
    const hostel = db.hostels.find((h) => h.id === hostelId);
    if (hostel && hostelReviews.length > 0) {
      const avg =
        hostelReviews.reduce((sum, r) => sum + r.rating, 0) / hostelReviews.length;
      hostel.ratingAvg = Number(avg.toFixed(1));
      hostel.ratingCount = hostelReviews.length;
      await prisma.hostel
        .update({
          where: { id: hostelId },
          data: { ratingAvg: hostel.ratingAvg, ratingCount: hostel.ratingCount },
        })
        .catch(() => {});
    }

    return NextResponse.json({
      success: true,
      review: newRev,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to save review' },
      { status: 500 }
    );
  }
}

