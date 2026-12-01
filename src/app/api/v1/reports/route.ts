import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getDatabase } from '@/lib/data-store';
import { ensurePostgresHydrated } from '@/lib/pg-sync';
import { requireAdmin } from '@/lib/auth-server';
import { Report } from '@/types';

export async function GET() {
  const auth = await requireAdmin();
  if (auth.errorResponse) return auth.errorResponse;

  const reports = await prisma.report.findMany({
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json({
    success: true,
    reports: reports.map(r => ({
      id: r.id,
      reporterId: r.reporterId,
      reporterPhone: r.reporterPhone ?? undefined,
      targetType: r.targetType,
      targetId: r.targetId,
      targetName: r.targetName,
      reason: r.reason,
      details: r.details ?? undefined,
      status: r.status,
      resolvedBy: r.resolvedBy ?? undefined,
      actionTaken: r.actionTaken ?? undefined,
      createdAt: r.createdAt.toISOString(),
    })),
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

export async function PATCH(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const { id, status, actionTaken } = body;
    if (!id || !['pending', 'resolved', 'dismissed'].includes(status)) {
      return NextResponse.json(
        { success: false, error: 'Valid report id and status are required' },
        { status: 400 }
      );
    }

    const updated = await prisma.report.update({
      where: { id },
      data: {
        status,
        resolvedBy: auth.user.name,
        actionTaken: typeof actionTaken === 'string' && actionTaken.trim() ? actionTaken.trim() : null,
      },
    });

    const db = getDatabase();
    const mem = db.reports.find(r => r.id === id);
    if (mem) {
      mem.status = status;
      mem.resolvedBy = auth.user.name;
      if (updated.actionTaken) mem.actionTaken = updated.actionTaken;
    }

    return NextResponse.json({ success: true, report: updated });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to update report' },
      { status: 500 }
    );
  }
}

