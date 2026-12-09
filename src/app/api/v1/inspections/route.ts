import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth-server';
import { sendBrokerInspectionEmail } from '@/lib/mailer';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const queryUserId = searchParams.get('userId') || '';
    const queryEmail = searchParams.get('email') || '';
    const queryRole = searchParams.get('role') || '';

    const authUser = await getSessionUser();
    const effectiveUserId = authUser?.id || queryUserId;
    const effectiveEmail = authUser?.email || queryEmail;
    const effectiveRole = authUser?.role || queryRole;

    if (!effectiveUserId && !effectiveEmail) {
      return NextResponse.json({ success: true, inspections: [] });
    }

    if (effectiveRole === 'student') {
      const inspections = await prisma.inspectionBooking.findMany({
        where: {
          OR: [
            ...(effectiveUserId ? [{ studentId: effectiveUserId }] : []),
            ...(effectiveEmail ? [{ studentEmail: { equals: effectiveEmail, mode: 'insensitive' as const } }] : []),
          ],
        },
        orderBy: { createdAt: 'desc' },
      });
      return NextResponse.json({ success: true, inspections });
    }

    // Broker / Custodian: find all inspections assigned to their userId, offerId, or email
    const userOffers = effectiveUserId
      ? await prisma.offer.findMany({ where: { userId: effectiveUserId }, select: { id: true } })
      : [];
    const offerIds = userOffers.map(o => o.id);

    const orClauses: any[] = [];
    if (effectiveUserId) orClauses.push({ brokerId: effectiveUserId });
    if (offerIds.length > 0) orClauses.push({ brokerId: { in: offerIds } });
    if (effectiveEmail) {
      orClauses.push({ brokerEmail: { equals: effectiveEmail, mode: 'insensitive' } });
    }

    const inspections =
      orClauses.length > 0
        ? await prisma.inspectionBooking.findMany({
            where: { OR: orClauses },
            orderBy: { createdAt: 'desc' },
          })
        : [];

    return NextResponse.json({ success: true, inspections });
  } catch (err: any) {
    console.error('GET /api/v1/inspections error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to load inspection requests' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const authUser = await getSessionUser();
    const body = await request.json();

    const candidateStudentId = authUser?.id || (body.studentId ? String(body.studentId).trim() : '');
    if (!candidateStudentId) {
      return NextResponse.json(
        { success: false, error: 'Please create an account or sign in before booking a hostel.' },
        { status: 401 }
      );
    }

    const hostelId = String(body.hostelId || '').trim();
    const hostelName = String(body.hostelName || 'Student Hostel').trim();
    const campus = String(body.campus || '').trim();
    const area = String(body.area || '').trim();
    const rawBrokerId = String(body.brokerId || '').trim();
    const brokerName = String(body.brokerName || 'Campus Broker').trim();
    const feeUgx = Math.max(0, Number(body.feeUgx || 0));
    const paymentTiming = body.paymentTiming === 'after_inspection' ? 'after_inspection' : 'now_momo';
    const paymentMethod =
      body.paymentMethod === 'airtel'
        ? 'airtel'
        : body.paymentMethod === 'cash'
          ? 'cash'
          : 'mtn';
    const payerPhone = body.payerPhone ? String(body.payerPhone).trim() : null;
    const meetingDate = String(body.meetingDate || '').trim();
    const meetingTime = String(body.meetingTime || '').trim();
    const meetingLocation = String(body.meetingLocation || '').trim();

    if (!hostelId || !meetingDate || !meetingTime || !meetingLocation) {
      return NextResponse.json(
        { success: false, error: 'Hostel, meeting date, time, and meetup location are required.' },
        { status: 400 }
      );
    }

    // Never allow booking a hostel that has not been approved by Admin
    const targetHostel = await prisma.hostel.findUnique({
      where: { id: hostelId },
      select: { id: true, approvalStatus: true },
    });
    if (targetHostel && targetHostel.approvalStatus !== 'approved') {
      return NextResponse.json(
        { success: false, error: 'This hostel is still pending Admin approval and cannot be booked yet.' },
        { status: 403 }
      );
    }

    // Resolve actual broker User record (via Offer -> User or direct User lookup)
    let resolvedBrokerId = rawBrokerId || 'usr_broker_brian';
    let resolvedBrokerEmail: string | null = body.brokerEmail ? String(body.brokerEmail).trim() : null;
    let resolvedBrokerName = brokerName;

    if (rawBrokerId) {
      const offer = await prisma.offer.findUnique({
        where: { id: rawBrokerId },
        include: { user: true },
      });
      if (offer?.user) {
        resolvedBrokerId = offer.user.id;
        resolvedBrokerEmail = offer.user.email || resolvedBrokerEmail;
        resolvedBrokerName = offer.user.name || resolvedBrokerName;
      } else {
        const directUser = await prisma.user.findUnique({ where: { id: rawBrokerId } });
        if (directUser) {
          resolvedBrokerId = directUser.id;
          resolvedBrokerEmail = directUser.email || resolvedBrokerEmail;
          resolvedBrokerName = directUser.name || resolvedBrokerName;
        }
      }
    }

    // Fallback: match broker by name or campus if still no email
    if (!resolvedBrokerEmail) {
      const cleanName = brokerName.replace(/\s*\(.*?\)\s*/g, '').trim();
      const matchedBroker = await prisma.user.findFirst({
        where: {
          role: 'broker',
          ...(cleanName ? { name: { contains: cleanName, mode: 'insensitive' } } : {}),
        },
      });
      if (matchedBroker) {
        resolvedBrokerId = matchedBroker.id;
        resolvedBrokerEmail = matchedBroker.email;
      }
    }

    const ref =
      String(body.ref || '').trim() ||
      (paymentTiming === 'now_momo'
        ? `MOMO-INSP-${Math.floor(100000 + Math.random() * 900000)}`
        : `INSP-PASS-${Math.floor(100000 + Math.random() * 900000)}`);

    const studentName = String(body.studentName || authUser?.name || 'Student Guest').trim();
    const studentPhone = String(body.studentPhone || payerPhone || authUser?.phone || '').trim() || null;
    const studentEmail = String(body.studentEmail || authUser?.email || '').trim() || null;
    const studentId = authUser?.id || (body.studentId ? String(body.studentId) : null);
    const paymentStatus = paymentTiming === 'now_momo' ? 'paid' : 'pending_on_tour';

    const booking = await prisma.inspectionBooking.create({
      data: {
        id: `insp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        ref,
        hostelId,
        hostelName,
        campus,
        area,
        studentId,
        studentName,
        studentPhone,
        studentEmail,
        brokerId: resolvedBrokerId,
        brokerName: resolvedBrokerName,
        brokerEmail: resolvedBrokerEmail,
        feeUgx,
        paymentTiming,
        paymentMethod,
        payerPhone,
        paymentStatus,
        status: 'pending',
        meetingDate,
        meetingTime,
        meetingLocation,
      },
    });

    // Notify broker by email (non-blocking if SMTP fails)
    let emailSent = false;
    if (resolvedBrokerEmail) {
      const emailRes = await sendBrokerInspectionEmail({
        to: resolvedBrokerEmail,
        brokerName: resolvedBrokerName,
        studentName,
        studentPhone: studentPhone || undefined,
        hostelName,
        campus,
        area,
        meetingDate,
        meetingTime,
        meetingLocation,
        feeUgx,
        paymentStatus,
        ref,
      });
      emailSent = emailRes.sent;
    }

    return NextResponse.json({ success: true, booking, emailSent });
  } catch (err: any) {
    console.error('POST /api/v1/inspections error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to save inspection booking' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const id = String(body.id || '').trim();
    const status = String(body.status || '').trim();
    const validStatuses = ['pending', 'accepted', 'completed', 'cancelled'];

    if (!id || !validStatuses.includes(status)) {
      return NextResponse.json({ success: false, error: 'Invalid inspection ID or status' }, { status: 400 });
    }

    const existing = await prisma.inspectionBooking.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Inspection booking not found' }, { status: 404 });
    }

    const updated = await prisma.inspectionBooking.update({
      where: { id },
      data: { status },
    });

    // When a booking transitions to 'completed' (student entered room), decrement 1 available room on that hostel
    if (status === 'completed' && existing.status !== 'completed') {
      const availableRoom = await prisma.roomType.findFirst({
        where: { hostelId: existing.hostelId, roomsAvailable: { gt: 0 } },
        orderBy: { roomsAvailable: 'desc' },
      });
      if (availableRoom) {
        await prisma.roomType.update({
          where: { id: availableRoom.id },
          data: { roomsAvailable: { decrement: 1 }, updatedAt: new Date() },
        });
      }
    }

    return NextResponse.json({ success: true, booking: updated });
  } catch (err: any) {
    console.error('PATCH /api/v1/inspections error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to update inspection status' },
      { status: 500 }
    );
  }
}
