import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getDatabase } from '@/lib/data-store';
import { ensurePostgresHydrated } from '@/lib/pg-sync';
import { Report } from '@/types';

export async function GET() {
  await ensurePostgresHydrated();
  const db = getDatabase();
  return NextResponse.json({
    success: true,
    reports: db.reports,
  });
}

export async function POST(request: Request) {
  try {
    await ensurePostgresHydrated();
    const body = await request.json();
    const {
      reporterId,
      reporterPhone,
      targetType = 'hostel',
      targetId,
      targetName,
      reason,
      details,
    } = body;

    if (!targetId || !reason) {
      return NextResponse.json(
        { success: false, error: 'targetId and reason are required' },
        { status: 400 }
      );
    }

    const newReport: Report = {
      id: `rep_${Date.now()}`,
      reporterId: reporterId || 'anonymous_student',
      reporterPhone: reporterPhone || undefined,
      targetType,
      targetId,
      targetName: targetName || 'Hostel Listing',
      reason,
      details: details ? String(details).trim() : undefined,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    const db = getDatabase();
    db.reports.unshift(newReport);

    await prisma.report.create({
      data: {
        id: newReport.id,
        reporterId: newReport.reporterId,
        reporterPhone: newReport.reporterPhone ?? null,
        targetType: newReport.targetType,
        targetId: newReport.targetId,
        targetName: newReport.targetName,
        reason: newReport.reason,
        details: newReport.details ?? null,
        status: newReport.status,
        createdAt: new Date(newReport.createdAt),
      },
    });

    return NextResponse.json({
      success: true,
      report: newReport,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to submit report' },
      { status: 500 }
    );
  }
}

