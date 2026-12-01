import bcrypt from 'bcryptjs';
import { prisma } from './prisma';
import {
  getDatabase,
  INITIAL_HOSTELS,
  INITIAL_LEADS,
  INITIAL_OFFERS,
  INITIAL_PLANS,
  INITIAL_REPORTS,
  INITIAL_REVIEWS,
  INITIAL_SUBSCRIPTIONS,
  INITIAL_USERS,
} from './data-store';
import {
  AuditLog,
  Hostel,
  Lead,
  Offer,
  PaymentTransaction,
  Report,
  Review,
  SubscriptionPlan,
  User,
  UserSubscription,
} from '@/types';

const globalForSync = globalThis as unknown as {
  __hcPgHydrated?: boolean;
  __hcPgHydratedAt?: number;
  __hcPgHydratingPromise?: Promise<void> | null;
};

const HYDRATE_TTL_MS = 15_000;

/**
 * Seeds PostgreSQL if empty, then hydrates the runtime store from PostgreSQL
 * so all restarts and deployments load real persisted data from Coolify Postgres.
 */
export async function ensurePostgresHydrated(forceRefresh = false): Promise<void> {
  const isStale =
    !globalForSync.__hcPgHydratedAt ||
    Date.now() - globalForSync.__hcPgHydratedAt > HYDRATE_TTL_MS;

  if (forceRefresh || isStale) {
    globalForSync.__hcPgHydrated = false;
  } else {
    if (globalForSync.__hcPgHydrated) return;
    if (globalForSync.__hcPgHydratingPromise) {
      return globalForSync.__hcPgHydratingPromise;
    }
  }

  globalForSync.__hcPgHydratingPromise = (async () => {
    try {
      const existingHostelCount = await prisma.hostel.count();
      if (existingHostelCount === 0) {
        await seedInitialDatasetToPostgres();
      }

      const [
        pgUsers,
        pgHostels,
        pgOffers,
        pgLeads,
        pgPlans,
        pgSubs,
        pgPayments,
        pgReviews,
        pgReports,
        pgAuditLogs,
      ] = await Promise.all([
        prisma.user.findMany({ orderBy: { createdAt: 'asc' } }),
        prisma.hostel.findMany({
          include: {
            photos: { orderBy: { order: 'asc' } },
            rooms: { orderBy: { rentUgx: 'desc' } },
          },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.offer.findMany({ orderBy: { createdAt: 'asc' } }),
        prisma.lead.findMany({ orderBy: { timestamp: 'asc' } }),
        prisma.subscriptionPlan.findMany(),
        prisma.userSubscription.findMany(),
        prisma.paymentTransaction.findMany({ orderBy: { createdAt: 'desc' } }),
        prisma.review.findMany({ orderBy: { createdAt: 'desc' } }),
        prisma.report.findMany({ orderBy: { createdAt: 'desc' } }),
        prisma.auditLog.findMany({ orderBy: { timestamp: 'desc' } }),
      ]);

      const db = getDatabase();

      db.users = pgUsers.map((u): User => ({
        id: u.id,
        phone: u.phone,
        name: u.name,
        email: u.email ?? undefined,
        role: u.role as User['role'],
        adminRole: (u.adminRole as User['adminRole']) ?? undefined,
        status: u.status as User['status'],
        isVerified: u.isVerified,
        avatarUrl: u.avatarUrl ?? undefined,
        university: u.university ?? undefined,
        course: u.course ?? undefined,
        idNumber: u.idNumber ?? undefined,
        businessName: u.businessName ?? undefined,
        scoutCount: u.scoutCount,
        createdAt: u.createdAt.toISOString(),
      }));

      db.hostels = pgHostels.map((h): Hostel => ({
        id: h.id,
        name: h.name,
        normalizedName: h.normalizedName,
        description: h.description,
        lat: h.lat,
        lng: h.lng,
        address: h.address,
        landmark: h.landmark,
        area: h.area,
        campus: h.campus,
        distanceCampusApprox: h.distanceCampusApprox,
        status: h.status as Hostel['status'],
        approvalStatus: (h.approvalStatus as Hostel['approvalStatus']) || 'approved',
        verifiedOwnerId: h.verifiedOwnerId ?? undefined,
        scoutUserId: h.scoutUserId ?? undefined,
        ratingAvg: h.ratingAvg,
        ratingCount: h.ratingCount,
        genderPolicy: h.genderPolicy as Hostel['genderPolicy'],
        amenities: h.amenities,
        photos: h.photos.map((p) => ({
          id: p.id,
          url: p.url,
          caption: p.caption ?? undefined,
          isCover: p.isCover,
          order: p.order,
          mediaType: (p.mediaType as 'image' | 'video') || 'image',
        })),
        rooms: h.rooms.map((r) => ({
          id: r.id,
          hostelId: r.hostelId,
          name: r.name,
          type: r.type as Hostel['rooms'][number]['type'],
          rentUgx: r.rentUgx,
          roomsTotal: r.roomsTotal,
          roomsAvailable: r.roomsAvailable,
          updatedAt: r.updatedAt.toISOString(),
          updatedBy: r.updatedBy,
        })),
        lastAvailabilityConfirmedAt: h.lastAvailabilityConfirmedAt.toISOString(),
        createdAt: h.createdAt.toISOString(),
        viewCount: h.viewCount,
        saveCount: h.saveCount,
      }));

      db.offers = pgOffers.map((o): Offer => ({
        id: o.id,
        hostelId: o.hostelId,
        userId: o.userId,
        userName: o.userName,
        userRole: o.userRole as Offer['userRole'],
        isVerified: o.isVerified,
        isAuthorised: o.isAuthorised,
        accessFeeUgx: o.accessFeeUgx,
        contactPhone: o.contactPhone,
        whatsapp: o.whatsapp,
        status: o.status as Offer['status'],
        notes: o.notes ?? undefined,
        avatarUrl: o.avatarUrl ?? undefined,
        residentType: (o.residentType as Offer['residentType']) ?? undefined,
        createdAt: o.createdAt.toISOString(),
        responseRatePct: o.responseRatePct,
      }));

      db.leads = pgLeads.map((l): Lead => ({
        id: l.id,
        studentId: l.studentId,
        studentName: l.studentName ?? undefined,
        studentPhone: l.studentPhone ?? undefined,
        hostelId: l.hostelId,
        offerId: l.offerId ?? undefined,
        type: l.type as Lead['type'],
        timestamp: l.timestamp.toISOString(),
      }));

      db.plans = pgPlans.map((p): SubscriptionPlan => ({
        id: p.id,
        role: p.role as SubscriptionPlan['role'],
        name: p.name,
        priceUgx: p.priceUgx,
        hostelCap: p.hostelCap,
        durationDays: p.durationDays,
        features: p.features,
      }));

      db.subscriptions = pgSubs.map((s): UserSubscription => ({
        id: s.id,
        userId: s.userId,
        planId: s.planId,
        status: s.status as UserSubscription['status'],
        isTrial: s.isTrial,
        startDate: s.startDate.toISOString(),
        endDate: s.endDate.toISOString(),
        activeHostelIds: s.activeHostelIds,
      }));

      db.payments = pgPayments.map((p): PaymentTransaction => ({
        id: p.id,
        userId: p.userId,
        subscriptionId: p.subscriptionId,
        amountUgx: p.amountUgx,
        provider: p.provider as PaymentTransaction['provider'],
        phone: p.phone,
        reference: p.reference,
        status: p.status as PaymentTransaction['status'],
        createdAt: p.createdAt.toISOString(),
      }));

      db.reviews = pgReviews.map((r): Review => ({
        id: r.id,
        hostelId: r.hostelId,
        studentId: r.studentId,
        studentName: r.studentName,
        studentAvatar: r.studentAvatar ?? undefined,
        rating: r.rating,
        text: r.text,
        status: r.status as Review['status'],
        sellerReply: r.sellerReply ?? undefined,
        createdAt: r.createdAt.toISOString(),
      }));

      db.reports = pgReports.map((r): Report => ({
        id: r.id,
        reporterId: r.reporterId,
        reporterPhone: r.reporterPhone ?? undefined,
        targetType: r.targetType as Report['targetType'],
        targetId: r.targetId,
        targetName: r.targetName,
        reason: r.reason as Report['reason'],
        details: r.details ?? undefined,
        status: r.status as Report['status'],
        resolvedBy: r.resolvedBy ?? undefined,
        actionTaken: r.actionTaken ?? undefined,
        createdAt: r.createdAt.toISOString(),
      }));

      db.auditLogs = pgAuditLogs.map((a): AuditLog => ({
        id: a.id,
        actorId: a.actorId,
        actorName: a.actorName,
        action: a.action,
        entity: a.entity,
        entityId: a.entityId,
        before: a.before ?? undefined,
        after: a.after ?? undefined,
        timestamp: a.timestamp.toISOString(),
      }));

      globalForSync.__hcPgHydrated = true;
      globalForSync.__hcPgHydratedAt = Date.now();
    } catch (err) {
      console.error('[pg-sync] PostgreSQL hydration warning:', err);
    } finally {
      globalForSync.__hcPgHydratingPromise = null;
    }
  })();

  return globalForSync.__hcPgHydratingPromise;
}

export async function seedInitialDatasetToPostgres(): Promise<void> {
  const defaultPasswordHash = await bcrypt.hash('password123', 10);

  for (const plan of INITIAL_PLANS) {
    await prisma.subscriptionPlan.upsert({
      where: { id: plan.id },
      update: {
        role: plan.role,
        name: plan.name,
        priceUgx: plan.priceUgx,
        hostelCap: plan.hostelCap,
        durationDays: plan.durationDays,
        features: plan.features,
      },
      create: {
        id: plan.id,
        role: plan.role,
        name: plan.name,
        priceUgx: plan.priceUgx,
        hostelCap: plan.hostelCap,
        durationDays: plan.durationDays,
        features: plan.features,
      },
    });
  }

  for (const u of INITIAL_USERS) {
    await prisma.user.upsert({
      where: { id: u.id },
      update: {
        phone: u.phone,
        name: u.name,
        email: u.email,
        role: u.role,
        adminRole: u.adminRole,
        status: u.status,
        isVerified: u.isVerified,
        avatarUrl: u.avatarUrl,
        university: u.university,
        course: u.course,
        idNumber: u.idNumber,
        businessName: u.businessName,
        scoutCount: u.scoutCount ?? 0,
      },
      create: {
        id: u.id,
        phone: u.phone,
        name: u.name,
        email: u.email,
        passwordHash: defaultPasswordHash,
        role: u.role,
        adminRole: u.adminRole,
        status: u.status,
        isVerified: u.isVerified,
        avatarUrl: u.avatarUrl,
        university: u.university,
        course: u.course,
        idNumber: u.idNumber,
        businessName: u.businessName,
        scoutCount: u.scoutCount ?? 0,
        createdAt: new Date(u.createdAt),
      },
    });
  }

  for (const h of INITIAL_HOSTELS) {
    await syncHostelToPostgres(h);
  }

  for (const o of INITIAL_OFFERS) {
    await syncOfferToPostgres(o);
  }

  for (const l of INITIAL_LEADS) {
    await syncLeadToPostgres(l);
  }

  for (const s of INITIAL_SUBSCRIPTIONS) {
    await syncSubscriptionToPostgres(s);
  }

  for (const rev of INITIAL_REVIEWS) {
    await prisma.review.upsert({
      where: { id: rev.id },
      update: {},
      create: {
        id: rev.id,
        hostelId: rev.hostelId,
        studentId: rev.studentId,
        studentName: rev.studentName,
        rating: rev.rating,
        text: rev.text,
        status: rev.status,
        sellerReply: rev.sellerReply,
        createdAt: new Date(rev.createdAt),
      },
    });
  }

  for (const rep of INITIAL_REPORTS) {
    await prisma.report.upsert({
      where: { id: rep.id },
      update: {},
      create: {
        id: rep.id,
        reporterId: rep.reporterId,
        reporterPhone: rep.reporterPhone,
        targetType: rep.targetType,
        targetId: rep.targetId,
        targetName: rep.targetName,
        reason: rep.reason,
        details: rep.details,
        status: rep.status,
        createdAt: new Date(rep.createdAt),
      },
    });
  }
}

export async function syncHostelToPostgres(h: Hostel): Promise<void> {
  await prisma.hostel.upsert({
    where: { id: h.id },
    update: {
      name: h.name,
      normalizedName: h.normalizedName,
      description: h.description,
      lat: h.lat,
      lng: h.lng,
      address: h.address,
      landmark: h.landmark || '',
      area: h.area,
      campus: h.campus,
      distanceCampusApprox: h.distanceCampusApprox || 'Walking distance',
      status: h.status,
      approvalStatus: h.approvalStatus || 'approved',
      verifiedOwnerId: h.verifiedOwnerId ?? null,
      scoutUserId: h.scoutUserId ?? null,
      ratingAvg: h.ratingAvg,
      ratingCount: h.ratingCount,
      genderPolicy: h.genderPolicy,
      amenities: h.amenities,
      lastAvailabilityConfirmedAt: new Date(h.lastAvailabilityConfirmedAt),
      viewCount: h.viewCount || 0,
      saveCount: h.saveCount || 0,
    },
    create: {
      id: h.id,
      name: h.name,
      normalizedName: h.normalizedName,
      description: h.description,
      lat: h.lat,
      lng: h.lng,
      address: h.address,
      landmark: h.landmark || '',
      area: h.area,
      campus: h.campus,
      distanceCampusApprox: h.distanceCampusApprox || 'Walking distance',
      status: h.status,
      approvalStatus: h.approvalStatus || 'approved',
      verifiedOwnerId: h.verifiedOwnerId ?? null,
      scoutUserId: h.scoutUserId ?? null,
      ratingAvg: h.ratingAvg,
      ratingCount: h.ratingCount,
      genderPolicy: h.genderPolicy,
      amenities: h.amenities,
      lastAvailabilityConfirmedAt: new Date(h.lastAvailabilityConfirmedAt),
      createdAt: new Date(h.createdAt),
      viewCount: h.viewCount || 0,
      saveCount: h.saveCount || 0,
    },
  });

  await prisma.hostelPhoto.deleteMany({ where: { hostelId: h.id } });
  if (h.photos && h.photos.length > 0) {
    await prisma.hostelPhoto.createMany({
      data: h.photos.map((p, idx) => ({
        id: p.id.startsWith(`${h.id}_`) ? p.id : `${h.id}_${p.id}_${idx}`,
        hostelId: h.id,
        url: p.url,
        caption: p.caption ?? null,
        isCover: Boolean(p.isCover),
        order: p.order || idx + 1,
        mediaType: p.mediaType || 'image',
      })),
    });
  }

  await prisma.roomType.deleteMany({ where: { hostelId: h.id } });
  if (h.rooms && h.rooms.length > 0) {
    await prisma.roomType.createMany({
      data: h.rooms.map((r, idx) => ({
        id: r.id || `rm_${h.id}_${idx}`,
        hostelId: h.id,
        name: r.name,
        type: r.type,
        rentUgx: r.rentUgx,
        roomsTotal: r.roomsTotal,
        roomsAvailable: r.roomsAvailable,
        updatedAt: new Date(r.updatedAt || new Date().toISOString()),
        updatedBy: r.updatedBy || 'system',
      })),
    });
  }
}

export async function deleteHostelFromPostgres(hostelId: string): Promise<void> {
  await prisma.hostel.deleteMany({ where: { id: hostelId } });
}

export async function syncUserToPostgres(u: User, passwordHash?: string): Promise<void> {
  await prisma.user.upsert({
    where: { id: u.id },
    update: {
      phone: u.phone,
      name: u.name,
      email: u.email ?? null,
      ...(passwordHash ? { passwordHash } : {}),
      role: u.role,
      adminRole: u.adminRole ?? null,
      status: u.status,
      isVerified: u.isVerified,
      avatarUrl: u.avatarUrl ?? null,
      university: u.university ?? null,
      course: u.course ?? null,
      idNumber: u.idNumber ?? null,
      businessName: u.businessName ?? null,
      scoutCount: u.scoutCount ?? 0,
    },
    create: {
      id: u.id,
      phone: u.phone,
      name: u.name,
      email: u.email ?? null,
      passwordHash: passwordHash ?? null,
      role: u.role,
      adminRole: u.adminRole ?? null,
      status: u.status,
      isVerified: u.isVerified,
      avatarUrl: u.avatarUrl ?? null,
      university: u.university ?? null,
      course: u.course ?? null,
      idNumber: u.idNumber ?? null,
      businessName: u.businessName ?? null,
      scoutCount: u.scoutCount ?? 0,
      createdAt: new Date(u.createdAt || new Date().toISOString()),
    },
  });
}

export async function syncOfferToPostgres(o: Offer): Promise<void> {
  // Ensure user exists before FK insert
  const db = getDatabase();
  const owner = db.users.find((u) => u.id === o.userId);
  if (owner) {
    await syncUserToPostgres(owner);
  } else {
    const existing = await prisma.user.findUnique({ where: { id: o.userId } });
    if (!existing) {
      await prisma.user.create({
        data: {
          id: o.userId,
          phone: `${o.contactPhone}_${o.userId}`,
          name: o.userName,
          role: o.userRole,
          status: 'active',
          isVerified: o.isVerified,
          avatarUrl: o.avatarUrl ?? null,
        },
      });
    }
  }

  await prisma.offer.upsert({
    where: { id: o.id },
    update: {
      hostelId: o.hostelId,
      userName: o.userName,
      userRole: o.userRole,
      isVerified: o.isVerified,
      isAuthorised: o.isAuthorised,
      accessFeeUgx: o.accessFeeUgx,
      contactPhone: o.contactPhone,
      whatsapp: o.whatsapp,
      status: o.status,
      notes: o.notes ?? null,
      avatarUrl: o.avatarUrl ?? null,
      residentType: o.residentType ?? null,
      responseRatePct: o.responseRatePct,
    },
    create: {
      id: o.id,
      hostelId: o.hostelId,
      userId: o.userId,
      userName: o.userName,
      userRole: o.userRole,
      isVerified: o.isVerified,
      isAuthorised: o.isAuthorised,
      accessFeeUgx: o.accessFeeUgx,
      contactPhone: o.contactPhone,
      whatsapp: o.whatsapp,
      status: o.status,
      notes: o.notes ?? null,
      avatarUrl: o.avatarUrl ?? null,
      residentType: o.residentType ?? null,
      createdAt: new Date(o.createdAt || new Date().toISOString()),
      responseRatePct: o.responseRatePct,
    },
  });
}

export async function syncLeadToPostgres(l: Lead): Promise<void> {
  await prisma.lead.upsert({
    where: { id: l.id },
    update: {},
    create: {
      id: l.id,
      studentId: l.studentId,
      studentName: l.studentName ?? null,
      studentPhone: l.studentPhone ?? null,
      hostelId: l.hostelId,
      offerId: l.offerId ?? null,
      type: l.type,
      timestamp: new Date(l.timestamp),
    },
  });
}

export async function syncSubscriptionToPostgres(
  s: UserSubscription,
  payment?: PaymentTransaction
): Promise<void> {
  await prisma.userSubscription.upsert({
    where: { id: s.id },
    update: {
      planId: s.planId,
      status: s.status,
      isTrial: s.isTrial,
      startDate: new Date(s.startDate),
      endDate: new Date(s.endDate),
      activeHostelIds: s.activeHostelIds,
    },
    create: {
      id: s.id,
      userId: s.userId,
      planId: s.planId,
      status: s.status,
      isTrial: s.isTrial,
      startDate: new Date(s.startDate),
      endDate: new Date(s.endDate),
      activeHostelIds: s.activeHostelIds,
    },
  });

  if (payment) {
    await prisma.paymentTransaction.upsert({
      where: { id: payment.id },
      update: { status: payment.status },
      create: {
        id: payment.id,
        userId: payment.userId,
        subscriptionId: payment.subscriptionId,
        amountUgx: payment.amountUgx,
        provider: payment.provider,
        phone: payment.phone,
        reference: payment.reference,
        status: payment.status,
        createdAt: new Date(payment.createdAt),
      },
    });
  }
}

export async function syncAuditLogToPostgres(log: AuditLog): Promise<void> {
  await prisma.auditLog.upsert({
    where: { id: log.id },
    update: {},
    create: {
      id: log.id,
      actorId: log.actorId,
      actorName: log.actorName,
      action: log.action,
      entity: log.entity,
      entityId: log.entityId,
      before: log.before ?? undefined,
      after: log.after ?? undefined,
      timestamp: new Date(log.timestamp),
    },
  });
}

