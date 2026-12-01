import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth-server';

const DEFAULT_SEED_FLYERS = [
  {
    id: 'flyer-1',
    businessName: 'Kampala Express Laundromat',
    category: 'Laundry & Dry Cleaning',
    headline: 'Same-Day Student Wash, Dry & Fold',
    tagline: 'Doorstep pickup from Kikoni, Wandegeya, Nakawa & Banda. Special student rates per basket.',
    campusTarget: 'Makerere & MUBS Campuses',
    discountBadge: '20% Off 1st Order',
    imageUrl: 'https://images.unsplash.com/photo-1545173168-9f1947eebb7f?auto=format&fit=crop&w=1400&q=80',
    contactType: 'whatsapp',
    contactValue: 'https://wa.me/256700000000?text=Hello%20Kampala%20Express%20Laundromat,%20I%20need%20student%20laundry%20pickup',
    contactLabel: 'Order Pickup',
    isActive: true,
    order: 1,
  },
  {
    id: 'flyer-2',
    businessName: 'Campus Bite & Coffee Hub',
    category: 'Student Cafe & Meals',
    headline: 'Fresh Meals, Fast WiFi & Study Booths',
    tagline: 'Breakfast wraps, Rolex combos & rich Ugandan coffee. Open 7:00 AM till midnight.',
    campusTarget: 'Near Makerere Western Gate',
    discountBadge: 'UGX 5,000 Lunch Combo',
    imageUrl: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1400&q=80',
    contactType: 'whatsapp',
    contactValue: 'https://wa.me/256700000000?text=Hello%20Campus%20Bite,%20can%20I%20view%20today%20special%20menu',
    contactLabel: 'View Menu',
    isActive: true,
    order: 2,
  },
  {
    id: 'flyer-3',
    businessName: 'NextGen Student Tech Clinic',
    category: 'Laptop & Phone Repair',
    headline: 'Fast Screen, Battery & Software Fixes',
    tagline: 'Certified technicians on site. Free diagnostics for students and 90-day warranty.',
    campusTarget: 'Sir Apollo Kaggwa Rd & Nakawa',
    discountBadge: 'Free PC Diagnostic',
    imageUrl: 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=1400&q=80',
    contactType: 'call',
    contactValue: 'tel:+256700000000',
    contactLabel: 'Call Technician',
    isActive: true,
    order: 3,
  },
  {
    id: 'flyer-4',
    businessName: 'Scholars Stationery & Print Hub',
    category: 'Printing & Binding',
    headline: 'Dissertation Printing, Spiral Binding & Plots',
    tagline: 'High-speed color printing, coursework copying, laminating & graphic design supplies.',
    campusTarget: 'Kyambogo Banda & UCU Mukono',
    discountBadge: 'Coursework Bulk Rates',
    imageUrl: 'https://images.unsplash.com/photo-1568667256549-094345857637?auto=format&fit=crop&w=1400&q=80',
    contactType: 'whatsapp',
    contactValue: 'https://wa.me/256700000000?text=Hello%20Scholars%20Print,%20I%20have%20coursework%20to%20print',
    contactLabel: 'Send Documents',
    isActive: true,
    order: 4,
  },
  {
    id: 'flyer-5',
    businessName: 'SafeRide Student Boda Network',
    category: 'Campus Transit',
    headline: 'Safe, Vetted Riders for Early & Late Classes',
    tagline: 'Fixed student fares between hostels, lecture rooms, and campus libraries. Clean helmets provided.',
    campusTarget: 'All Major Kampala Campuses',
    discountBadge: 'Fixed Campus Fares',
    imageUrl: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=1400&q=80',
    contactType: 'whatsapp',
    contactValue: 'https://wa.me/256700000000?text=Hello%20SafeRide,%20I%20want%20to%20book%20a%20campus%20rider',
    contactLabel: 'Book Ride',
    isActive: true,
    order: 5,
  },
];

async function ensureSeededFlyers() {
  const count = await prisma.uniMarketFlyer.count();
  if (count === 0) {
    await prisma.uniMarketFlyer.createMany({ data: DEFAULT_SEED_FLYERS });
  }
}

// GET /api/v1/admin/flyers?all=true
export async function GET(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.errorResponse) return auth.errorResponse;
    await ensureSeededFlyers();
    const { searchParams } = new URL(request.url);
    const includeInactive = searchParams.get('all') === 'true';

    const flyers = await prisma.uniMarketFlyer.findMany({
      where: includeInactive ? undefined : { isActive: true },
      orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
    });

    return NextResponse.json({ success: true, flyers });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to load flyers' },
      { status: 500 }
    );
  }
}

// POST /api/v1/admin/flyers - Create a new Uni Market flyer
export async function POST(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.errorResponse) return auth.errorResponse;
    const body = await request.json();
    const {
      businessName,
      category,
      headline,
      tagline,
      campusTarget,
      discountBadge,
      imageUrl,
      contactType = 'whatsapp',
      contactValue,
      contactLabel = 'Contact Business',
      isActive = true,
      order = 1,
    } = body;

    if (!businessName || !headline || !imageUrl || !contactValue) {
      return NextResponse.json(
        { success: false, error: 'businessName, headline, imageUrl, and contactValue are required' },
        { status: 400 }
      );
    }

    const flyer = await prisma.uniMarketFlyer.create({
      data: {
        id: `flyer_${Date.now()}`,
        businessName: String(businessName).trim(),
        category: String(category || 'Campus Service').trim(),
        headline: String(headline).trim(),
        tagline: String(tagline || '').trim(),
        campusTarget: String(campusTarget || 'All Campuses').trim(),
        discountBadge: discountBadge ? String(discountBadge).trim() : null,
        imageUrl: String(imageUrl).trim(),
        contactType: ['whatsapp', 'call', 'link'].includes(contactType) ? contactType : 'whatsapp',
        contactValue: String(contactValue).trim(),
        contactLabel: String(contactLabel || 'Contact Business').trim(),
        isActive: Boolean(isActive),
        order: Number(order) || 1,
      },
    });

    return NextResponse.json({ success: true, flyer });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to create flyer' },
      { status: 500 }
    );
  }
}

// PATCH /api/v1/admin/flyers - Edit an existing Uni Market flyer
export async function PATCH(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.errorResponse) return auth.errorResponse;
    const body = await request.json();
    const { id, ...fields } = body;
    if (!id) {
      return NextResponse.json({ success: false, error: 'Flyer id is required' }, { status: 400 });
    }

    const updateData: Record<string, any> = {};
    const stringFields = [
      'businessName',
      'category',
      'headline',
      'tagline',
      'campusTarget',
      'discountBadge',
      'imageUrl',
      'contactType',
      'contactValue',
      'contactLabel',
    ];
    for (const key of stringFields) {
      if (fields[key] !== undefined) {
        updateData[key] = fields[key] === null ? null : String(fields[key]).trim();
      }
    }
    if (typeof fields.isActive === 'boolean') updateData.isActive = fields.isActive;
    if (fields.order !== undefined) updateData.order = Number(fields.order) || 1;

    const flyer = await prisma.uniMarketFlyer.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ success: true, flyer });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to update flyer' },
      { status: 500 }
    );
  }
}

// DELETE /api/v1/admin/flyers?id=...
export async function DELETE(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.errorResponse) return auth.errorResponse;
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, error: 'Flyer id is required' }, { status: 400 });
    }

    await prisma.uniMarketFlyer.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to delete flyer' },
      { status: 500 }
    );
  }
}

