import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth-server';

// GET /api/v1/admin/payments - Track all payment transactions, revenue & status breakdown
export async function GET() {
  try {
    const auth = await requireAdmin();
    if (auth.errorResponse) return auth.errorResponse;

    const payments = await prisma.paymentTransaction.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            phone: true,
            email: true,
            role: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const summary = {
      totalCount: payments.length,
      totalSuccessfulUgx: payments
        .filter(p => p.status === 'success')
        .reduce((sum, p) => sum + p.amountUgx, 0),
      totalFailedUgx: payments
        .filter(p => p.status === 'failed')
        .reduce((sum, p) => sum + p.amountUgx, 0),
      totalPendingUgx: payments
        .filter(p => p.status === 'pending')
        .reduce((sum, p) => sum + p.amountUgx, 0),
      successCount: payments.filter(p => p.status === 'success').length,
      failedCount: payments.filter(p => p.status === 'failed').length,
      pendingCount: payments.filter(p => p.status === 'pending').length,
    };

    return NextResponse.json({
      success: true,
      summary,
      payments: payments.map(p => ({
        id: p.id,
        userId: p.userId,
        userName: p.user?.name || 'Unknown User',
        userEmail: p.user?.email || undefined,
        userPhone: p.user?.phone || p.phone,
        userRole: p.user?.role || 'student',
        subscriptionId: p.subscriptionId,
        amountUgx: p.amountUgx,
        provider: p.provider,
        phone: p.phone,
        reference: p.reference,
        status: p.status,
        createdAt: p.createdAt.toISOString(),
      })),
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to load payment transactions' },
      { status: 500 }
    );
  }
}

