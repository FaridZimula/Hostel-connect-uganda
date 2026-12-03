import { NextResponse } from 'next/server';
import { getDatabase } from '@/lib/data-store';
import { normalizeHostelName } from '@/lib/duplicate-detector';
import { prisma } from '@/lib/prisma';
import { getSessionUser, isAuthorizedAdminEmail, requireAuth } from '@/lib/auth-server';
import {
  ensurePostgresHydrated,
  syncHostelToPostgres,
  syncOfferToPostgres,
} from '@/lib/pg-sync';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await ensurePostgresHydrated();
  const { id } = await params;
  const db = getDatabase();

  const hostel = db.hostels.find(h => h.id === id);
  if (!hostel) {
    return NextResponse.json({ success: false, error: 'Hostel not found' }, { status: 404 });
  }

  // Block public access to pending/rejected listings (only Admin or uploader/owner can preview)
  if ((hostel.approvalStatus || 'approved') !== 'approved') {
    const viewer = await getSessionUser();
    const isAdminViewer = viewer ? isAuthorizedAdminEmail(viewer.email) : false;
    const isOwnerViewer = Boolean(
      viewer && (hostel.scoutUserId === viewer.id || hostel.verifiedOwnerId === viewer.id)
    );
    if (!isAdminViewer && !isOwnerViewer) {
      return NextResponse.json(
        { success: false, error: 'This hostel listing is pending Admin approval and is not publicly accessible yet.' },
        { status: 403 }
      );
    }
  }

  // Increment view count
  hostel.viewCount = (hostel.viewCount || 0) + 1;
  prisma.hostel.update({ where: { id }, data: { viewCount: hostel.viewCount } }).catch(() => {});

  // Find active offers (ordered by: verified Custodian first, authorised Brokers, other Brokers - FR-3.1)
  const offers = db.offers
    .filter(o => o.hostelId === id && o.status === 'active')
    .map(o => {
      const ownerProfile = db.users.find(u => u.id === o.userId);
      const latestAvatar = ownerProfile?.avatarUrl !== undefined ? ownerProfile.avatarUrl : o.avatarUrl;
      return latestAvatar !== o.avatarUrl ? { ...o, avatarUrl: latestAvatar } : o;
    })
    .sort((a, b) => {
      // 1. Custodian comes first
      if (a.userRole === 'custodian' && b.userRole !== 'custodian') return -1;
      if (b.userRole === 'custodian' && a.userRole !== 'custodian') return 1;

      // 2. Authorised brokers come before independent brokers
      if (a.isAuthorised && !b.isAuthorised) return -1;
      if (b.isAuthorised && !a.isAuthorised) return 1;

      // 3. Then by response rate
      return b.responseRatePct - a.responseRatePct;
    });

  // Find approved reviews
  const reviews = db.reviews.filter(r => r.hostelId === id && r.status === 'approved');

  return NextResponse.json({
    success: true,
    hostel,
    offers,
    reviews
  });
}

// PUT /api/v1/hostels/[id]
// Update hostel details, photos/videos, and rooms (BR-1: Custodian owns claimed rent/availability; broker uploader can edit their hostel details & media)
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.errorResponse) return auth.errorResponse;
  const sessionUser = auth.user;
  const isAdmin = isAuthorizedAdminEmail(sessionUser.email);

  await ensurePostgresHydrated();
  const { id } = await params;
  const body = await request.json();
  const {
    name,
    description,
    lat,
    lng,
    campus,
    area,
    address,
    landmark,
    distanceCampusApprox,
    genderPolicy,
    amenities,
    photos,
    rooms,
    approvalStatus,
    status,
    accessFeeUgx,
    userName,
    userPhone,
    userAvatarUrl
  } = body;

  if ((approvalStatus !== undefined || status !== undefined) && !isAdmin) {
    return NextResponse.json(
      { success: false, error: 'Only admins can moderate hostel approval or status.' },
      { status: 403 }
    );
  }

  const userId = sessionUser.id;
  const userRole = sessionUser.role;

  const db = getDatabase();
  const hostel = db.hostels.find(h => h.id === id);
  if (!hostel) {
    return NextResponse.json({ success: false, error: 'Hostel not found' }, { status: 404 });
  }

  // Block public access to pending/rejected listings (only Admin or uploader/owner can preview)
  if ((hostel.approvalStatus || 'approved') !== 'approved') {
    const viewer = await getSessionUser();
    const isAdminViewer = viewer ? isAuthorizedAdminEmail(viewer.email) : false;
    const isOwnerViewer = Boolean(
      viewer && (hostel.scoutUserId === viewer.id || hostel.verifiedOwnerId === viewer.id)
    );
    if (!isAdminViewer && !isOwnerViewer) {
      return NextResponse.json(
        { success: false, error: 'This hostel listing is pending Admin approval and is not publicly accessible yet.' },
        { status: 403 }
      );
    }
  }

  const isClaimed = hostel.status === 'claimed';

  // Detail & media updates
  if (typeof name === 'string' && name.trim()) {
    hostel.name = name.trim();
    hostel.normalizedName = normalizeHostelName(name.trim());
  }
  if (typeof description === 'string') hostel.description = description.trim();
  if (typeof lat === 'number' && Number.isFinite(lat)) hostel.lat = lat;
  if (typeof lng === 'number' && Number.isFinite(lng)) hostel.lng = lng;
  if (typeof campus === 'string' && campus.trim()) hostel.campus = campus.trim();
  if (typeof area === 'string' && area.trim()) hostel.area = area.trim();
  if (typeof address === 'string' && address.trim()) hostel.address = address.trim();
  if (typeof landmark === 'string') hostel.landmark = landmark.trim();
  if (typeof distanceCampusApprox === 'string' && distanceCampusApprox.trim()) {
    hostel.distanceCampusApprox = distanceCampusApprox.trim();
  }
  if (genderPolicy === 'mixed' || genderPolicy === 'girls_only' || genderPolicy === 'boys_only') {
    hostel.genderPolicy = genderPolicy;
  }
  if (Array.isArray(amenities)) {
    hostel.amenities = amenities;
  }

  // Admin-only approval & listing status moderation
  if (isAdmin) {
    if (approvalStatus === 'approved' || approvalStatus === 'rejected' || approvalStatus === 'pending') {
      const previousApproval = hostel.approvalStatus || 'approved';
      hostel.approvalStatus = approvalStatus;
      db.auditLogs.push({
        id: `aud_approval_${Date.now()}`,
        actorId: sessionUser.id,
        actorName: sessionUser.name,
        action: `HOSTEL_APPROVAL_${approvalStatus.toUpperCase()}`,
        entity: 'hostel',
        entityId: id,
        before: { approvalStatus: previousApproval },
        after: { approvalStatus },
        timestamp: new Date().toISOString(),
      });
    }
    if (status === 'claimed' || status === 'unclaimed' || status === 'suspended') {
      const previousStatus = hostel.status;
      hostel.status = status;
      db.auditLogs.push({
        id: `aud_status_${Date.now()}`,
        actorId: sessionUser.id,
        actorName: sessionUser.name,
        action: `HOSTEL_STATUS_${status.toUpperCase()}`,
        entity: 'hostel',
        entityId: id,
        before: { status: previousStatus },
        after: { status },
        timestamp: new Date().toISOString(),
      });
    }
  }

  if (Array.isArray(photos)) {
    const cleaned = photos
      .filter((p: any) => p && typeof p.url === 'string' && p.url.trim().length > 0)
      .map((p: any, idx: number) => ({
        id: p.id || `media_${id}_${idx}_${Date.now()}`,
        url: p.url.trim(),
        caption: typeof p.caption === 'string' ? p.caption : '',
        isCover: Boolean(p.isCover),
        order: idx + 1,
        mediaType: (p.mediaType === 'video' ? 'video' : 'image') as 'image' | 'video',
      }));

    if (cleaned.length > 0 && !cleaned.some(p => p.mediaType !== 'video' && p.isCover)) {
      const firstImg = cleaned.find(p => p.mediaType !== 'video') || cleaned[0];
      firstImg.isCover = true;
    }
    hostel.photos = cleaned;
  }

  // Room rent / vacancy updates (BR-1: blocked only when a broker attempts to overwrite a custodian-claimed hostel's rooms)
  if (rooms && Array.isArray(rooms)) {
    if (isClaimed && userRole === 'broker') {
      if (!name && !description && !photos && accessFeeUgx === undefined) {
        return NextResponse.json(
          { success: false, error: 'Brokers cannot modify rent or availability for a claimed hostel. Custodian owns these values.' },
          { status: 403 }
        );
      }
    } else {
      hostel.rooms = rooms.map((r: any, idx: number) => ({
        id: r.id || `rm_${id}_${idx}`,
        hostelId: id,
        name: r.name,
        type: r.type,
        rentUgx: parseInt(r.rentUgx),
        roomsTotal: parseInt(r.roomsTotal),
        roomsAvailable: parseInt(r.roomsAvailable),
        updatedAt: new Date().toISOString(),
        updatedBy: userId
      }));

      hostel.lastAvailabilityConfirmedAt = new Date().toISOString();
    }
  }

  // Update or create the broker's inspection price (accessFeeUgx) on this hostel
  const actorProfile = userId ? db.users.find(u => u.id === userId) : undefined;
  let updatedOffer = db.offers.find(o => o.hostelId === id && o.userId === userId) || null;
  if (userRole === 'broker' && accessFeeUgx !== undefined && accessFeeUgx !== null && accessFeeUgx !== '') {
    const parsedFee = Math.max(0, parseInt(String(accessFeeUgx), 10) || 0);
    const resolvedOfferAvatar =
      actorProfile?.avatarUrl !== undefined
        ? actorProfile.avatarUrl
        : userAvatarUrl !== undefined
          ? userAvatarUrl
          : 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80';
    if (updatedOffer) {
      updatedOffer.accessFeeUgx = parsedFee;
      if (actorProfile?.avatarUrl !== undefined) {
        updatedOffer.avatarUrl = actorProfile.avatarUrl;
      } else if (userAvatarUrl !== undefined) {
        updatedOffer.avatarUrl = userAvatarUrl;
      }
    } else if (userId) {
      updatedOffer = {
        id: `off_${id}_${Date.now()}`,
        hostelId: id,
        userId,
        userName: userName || actorProfile?.name || 'Campus Broker',
        userRole: 'broker',
        isVerified: true,
        isAuthorised: false,
        accessFeeUgx: parsedFee,
        contactPhone: userPhone || '+256755888999',
        whatsapp: userPhone || '+256755888999',
        status: 'active',
        notes: 'Can guide you to available rooms and introduce to caretaker.',
        avatarUrl: resolvedOfferAvatar,
        residentType: 'communal',
        createdAt: new Date().toISOString(),
        responseRatePct: 90,
      };
      db.offers.push(updatedOffer);
    }
  }

  await syncHostelToPostgres(hostel);
  if (updatedOffer) {
    await syncOfferToPostgres(updatedOffer);
  }

  return NextResponse.json({
    success: true,
    message: 'Hostel updated successfully',
    hostel,
    offer: updatedOffer
  });
}
