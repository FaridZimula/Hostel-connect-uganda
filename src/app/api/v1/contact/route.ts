import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth-server';

// GET /api/v1/contact - List contact messages (for Admin Panel)
export async function GET() {
  try {
    const auth = await requireAdmin();
    if (auth.errorResponse) return auth.errorResponse;

    const messages = await prisma.contactMessage.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ success: true, messages });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to load contact messages' },
      { status: 500 }
    );
  }
}

// POST /api/v1/contact - Submit contact form message
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, email, phone, subject, message, userId } = body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return NextResponse.json({ success: false, error: 'Your name is required' }, { status: 400 });
    }
    if (!subject || typeof subject !== 'string' || !subject.trim()) {
      return NextResponse.json({ success: false, error: 'Subject is required' }, { status: 400 });
    }
    if (!message || typeof message !== 'string' || !message.trim()) {
      return NextResponse.json({ success: false, error: 'Message is required' }, { status: 400 });
    }

    const created = await prisma.contactMessage.create({
      data: {
        id: `msg_${Date.now()}`,
        name: name.trim(),
        email: typeof email === 'string' && email.trim() ? email.trim() : null,
        phone: typeof phone === 'string' && phone.trim() ? phone.trim() : null,
        subject: subject.trim(),
        message: message.trim(),
        userId: typeof userId === 'string' && userId.trim() ? userId.trim() : null,
        status: 'new',
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Message sent successfully! Our team will get back to you shortly.',
      contactMessage: created,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to send message' },
      { status: 500 }
    );
  }
}

// PATCH /api/v1/contact - Update contact message status (admin)
export async function PATCH(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const { id, status } = body;
    if (!id || !['new', 'read', 'resolved'].includes(status)) {
      return NextResponse.json({ success: false, error: 'Valid id and status are required' }, { status: 400 });
    }

    const updated = await prisma.contactMessage.update({
      where: { id },
      data: { status },
    });

    return NextResponse.json({ success: true, contactMessage: updated });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to update message status' },
      { status: 500 }
    );
  }
}

