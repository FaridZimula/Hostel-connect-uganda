import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ensurePostgresHydrated, syncOfferToPostgres } from '@/lib/pg-sync';
import { getDatabase } from '@/lib/data-store';
import { requireAdmin } from '@/lib/auth-server';
import { Offer } from '@/types';

// GET /api/v1/admin/offers - List all offers with hostel and broker/custodian info
export async function GET(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.errorResponse) return auth.errorResponse;
    await ensurePostgresHydrated();
    const { searchParams } = new URL(request.url);
    const hostelId = searchParams.get('hostelId');

    const offers = await prisma.offer.findMany({
      where: hostelId ? { hostelId } : undefined,
      include: {
        hostel: { select: { id: true, name: true, campus: true, area: true } },
        user: { select: { id: true, name: true, phone: true, email: true, role: true, status: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ success: true, offers });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to fetch offers' },
      { status: 500 }
    );
  }
}

// POST /api/v1/admin/offers - Attach any hostel to any broker/custodian at any fee
export async function POST(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.errorResponse) return auth.errorResponse;
    await ensurePostgresHydrated();
    const body = await request.json();
    const {
      hostelId,
      userId,
      accessFeeUgx = 0,
      isAuthorised = true,
      notes,
      residentType = 'student',
    } = body;

    if (!hostelId || !userId) {
      return NextResponse.json(
        { success: false, error: 'hostelId and userId are required' },
        { status: 400 }
      );
    }

    const [hostel, targetUser] = await Promise.all([
      prisma.hostel.findUnique({ where: { id: hostelId } }),
      prisma.user.findUnique({ where: { id: userId } }),
    ]);

    if (!hostel) {
      return NextResponse.json({ success: false, error: 'Hostel not found' }, { status: 404 });
    }
    if (!targetUser) {
      return NextResponse.json({ success: false, error: 'Broker/Custodian not found' }, { status: 404 });
    }

    const parsedFee = Math.max(0, parseInt(String(accessFeeUgx), 10) || 0);
    const existingOffer = await prisma.offer.findFirst({
      where: { hostelId, userId },
    });

    const db = getDatabase();
    let offerObj: Offer;

    if (existingOffer) {
      const updated = await prisma.offer.update({
        where: { id: existingOffer.id },
        data: {
          accessFeeUgx: parsedFee,
          isAuthorised: Boolean(isAuthorised),
          status: targetUser.status === 'suspended' ? 'hidden' : 'active',
          notes: notes !== undefined ? notes : existingOffer.notes,
        },
      });
      offerObj = {
        id: updated.id,
        hostelId: updated.hostelId,
        userId: updated.userId,
        userName: updated.userName,
        userRole: updated.userRole as Offer['userRole'],
        isVerified: updated.isVerified,
        isAuthorised: updated.isAuthorised,
        accessFeeUgx: updated.accessFeeUgx,
        contactPhone: updated.contactPhone,
        whatsapp: updated.whatsapp,
        status: updated.status as Offer['status'],
        notes: updated.notes ?? undefined,
        avatarUrl: updated.avatarUrl ?? undefined,
        residentType: (updated.residentType as Offer['residentType']) ?? undefined,
        createdAt: updated.createdAt.toISOString(),
        responseRatePct: updated.responseRatePct,
      };
      const idx = db.offers.findIndex(o => o.id === updated.id);
      if (idx >= 0) db.offers[idx] = offerObj;
      else db.offers.push(offerObj);
    } else {
      const newId = `off_adm_${Date.now()}`;
      const role = targetUser.role === 'custodian' ? 'custodian' : 'broker';
      offerObj = {
        id: newId,
        hostelId,
        userId: targetUser.id,
        userName: targetUser.name,
        userRole: role,
        isVerified: targetUser.isVerified,
        isAuthorised: Boolean(isAuthorised),
        accessFeeUgx: parsedFee,
        contactPhone: targetUser.phone,
        whatsapp: targetUser.phone,
        status: targetUser.status === 'suspended' ? 'hidden' : 'active',
        notes: notes || 'Assigned by Hostel Connect Admin',
        avatarUrl: targetUser.avatarUrl ?? undefined,
        residentType: residentType === 'communal' ? 'communal' : 'student',
        createdAt: new Date().toISOString(),
        responseRatePct: 100,
      };
      await syncOfferToPostgres(offerObj);
      db.offers.push(offerObj);
    }

    await prisma.auditLog.create({
      data: {
        id: `aud_off_${Date.now()}`,
        actorId: auth.user.id,
        actorName: auth.user.name,
        action: 'ADMIN_ATTACH_BROKER_OFFER',
        entity: 'offer',
        entityId: offerObj.id,
        after: { hostelId, userId, accessFeeUgx: parsedFee, isAuthorised },
      },
    });

    return NextResponse.json({
      success: true,
      message: `${targetUser.name} attached to ${hostel.name} at UGX ${parsedFee.toLocaleString()}`,
      offer: offerObj,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to attach broker to hostel' },
      { status: 500 }
    );
  }
}

// PATCH /api/v1/admin/offers - Update offer fee, status, or authorisation
export async function PATCH(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.errorResponse) return auth.errorResponse;
    await ensurePostgresHydrated();
    const body = await request.json();
    const { offerId, accessFeeUgx, status, isAuthorised } = body;

    if (!offerId) {
      return NextResponse.json({ success: false, error: 'offerId is required' }, { status: 400 });
    }

    const updateData: Record<string, any> = {};
    if (accessFeeUgx !== undefined) {
      updateData.accessFeeUgx = Math.max(0, parseInt(String(accessFeeUgx), 10) || 0);
    }
    if (status === 'active' || status === 'hidden') {
      updateData.status = status;
    }
    if (typeof isAuthorised === 'boolean') {
      updateData.isAuthorised = isAuthorised;
    }

    const updated = await prisma.offer.update({
      where: { id: offerId },
      data: updateData,
    });

    const db = getDatabase();
    const memOffer = db.offers.find(o => o.id === offerId);
    if (memOffer) {
      if (updateData.accessFeeUgx !== undefined) memOffer.accessFeeUgx = updateData.accessFeeUgx;
      if (updateData.status) memOffer.status = updateData.status;
      if (typeof updateData.isAuthorised === 'boolean') memOffer.isAuthorised = updateData.isAuthorised;
    }

    return NextResponse.json({ success: true, offer: updated });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to update offer' },
      { status: 500 }
    );
  }
}

// DELETE /api/v1/admin/offers?id=...
export async function DELETE(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.errorResponse) return auth.errorResponse;
    await ensurePostgresHydrated();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, error: 'Offer id is required' }, { status: 400 });
    }

    await prisma.offer.delete({ where: { id } });
    const db = getDatabase();
    db.offers = db.offers.filter(o => o.id !== id);

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to delete offer' },
      { status: 500 }
    );
  }
}

