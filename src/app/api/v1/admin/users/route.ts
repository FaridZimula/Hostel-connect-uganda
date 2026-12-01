import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ensurePostgresHydrated, syncUserToPostgres } from '@/lib/pg-sync';
import { getDatabase } from '@/lib/data-store';
import { requireAdmin } from '@/lib/auth-server';

// GET /api/v1/admin/users?role=broker|custodian|student|admin
export async function GET(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.errorResponse) return auth.errorResponse;
    await ensurePostgresHydrated();
    const { searchParams } = new URL(request.url);
    const role = searchParams.get('role');

    const users = await prisma.user.findMany({
      where: role && role !== 'all' ? { role } : undefined,
      include: {
        offers: {
          select: {
            id: true,
            hostelId: true,
            accessFeeUgx: true,
            status: true,
          },
        },
        subscriptions: {
          orderBy: { endDate: 'desc' },
          take: 1,
          include: { plan: true },
        },
        payments: {
          select: {
            id: true,
            amountUgx: true,
            status: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const formatted = users.map(u => ({
      id: u.id,
      phone: u.phone,
      name: u.name,
      email: u.email ?? undefined,
      role: u.role,
      adminRole: u.adminRole ?? undefined,
      status: u.status,
      isVerified: u.isVerified,
      avatarUrl: u.avatarUrl ?? undefined,
      university: u.university ?? undefined,
      course: u.course ?? undefined,
      idNumber: u.idNumber ?? undefined,
      businessName: u.businessName ?? undefined,
      scoutCount: u.scoutCount,
      createdAt: u.createdAt.toISOString(),
      offerCount: u.offers.length,
      activeSubscription: u.subscriptions[0]
        ? {
            planName: u.subscriptions[0].plan.name,
            status: u.subscriptions[0].status,
            endDate: u.subscriptions[0].endDate.toISOString(),
          }
        : null,
      totalPaidUgx: u.payments
        .filter(p => p.status === 'success')
        .reduce((sum, p) => sum + p.amountUgx, 0),
    }));

    return NextResponse.json({ success: true, users: formatted });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to fetch users' },
      { status: 500 }
    );
  }
}

// PATCH /api/v1/admin/users - Suspend, unsuspend, verify, or change role
export async function PATCH(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.errorResponse) return auth.errorResponse;
    await ensurePostgresHydrated();
    const body = await request.json();
    const { userId, status, isVerified, role } = body;

    if (!userId) {
      return NextResponse.json({ success: false, error: 'userId is required' }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { id: userId } });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }

    const updateData: Record<string, any> = {};
    if (status === 'active' || status === 'suspended' || status === 'deleted') {
      updateData.status = status;
    }
    if (typeof isVerified === 'boolean') {
      updateData.isVerified = isVerified;
    }
    if (role === 'student' || role === 'broker' || role === 'custodian' || role === 'admin') {
      updateData.role = role;
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: updateData,
    });

    // If user is suspended, hide their active offers; if reactivated, restore their hidden offers
    if (status === 'suspended') {
      await prisma.offer.updateMany({
        where: { userId, status: 'active' },
        data: { status: 'hidden' },
      });
    } else if (status === 'active') {
      await prisma.offer.updateMany({
        where: { userId, status: 'hidden' },
        data: { status: 'active' },
      });
    }

    // Keep in-memory store in sync
    const db = getDatabase();
    const memUser = db.users.find(u => u.id === userId);
    if (memUser) {
      if (updateData.status) memUser.status = updateData.status;
      if (typeof updateData.isVerified === 'boolean') memUser.isVerified = updateData.isVerified;
      if (updateData.role) memUser.role = updateData.role;
      await syncUserToPostgres(memUser);
    }
    db.offers.forEach(o => {
      if (o.userId === userId) {
        if (status === 'suspended') o.status = 'hidden';
        if (status === 'active') o.status = 'active';
      }
    });

    await prisma.auditLog.create({
      data: {
        id: `aud_usr_${Date.now()}`,
        actorId: auth.user.id,
        actorName: auth.user.name,
        action: status ? `USER_STATUS_${status.toUpperCase()}` : 'USER_UPDATED',
        entity: 'user',
        entityId: userId,
        before: { status: existing.status, isVerified: existing.isVerified, role: existing.role },
        after: updateData,
      },
    });

    return NextResponse.json({
      success: true,
      user: {
        id: updated.id,
        phone: updated.phone,
        name: updated.name,
        email: updated.email ?? undefined,
        role: updated.role,
        status: updated.status,
        isVerified: updated.isVerified,
        avatarUrl: updated.avatarUrl ?? undefined,
        university: updated.university ?? undefined,
        course: updated.course ?? undefined,
        idNumber: updated.idNumber ?? undefined,
        businessName: updated.businessName ?? undefined,
        scoutCount: updated.scoutCount,
        createdAt: updated.createdAt.toISOString(),
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to update user' },
      { status: 500 }
    );
  }
}

