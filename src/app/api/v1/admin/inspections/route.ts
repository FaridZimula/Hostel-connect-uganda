import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth-server';

export async function GET() {
  const adminCheck = await requireAdmin();
  if (adminCheck.errorResponse) return adminCheck.errorResponse;

  try {
    const [inspections, withdrawals, commissions, brokers] = await Promise.all([
      prisma.inspectionBooking.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.walletTransaction.findMany({
        where: { type: 'withdrawal' },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.walletTransaction.findMany({
        where: { type: 'commission_credit' },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.findMany({
        where: { role: 'broker' },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          university: true,
          businessName: true,
          walletBalanceUgx: true,
        },
        orderBy: { name: 'asc' },
      }),
    ]);

    const paidInspections = inspections.filter(i => i.paymentStatus === 'paid');
    const totalPaidViaMomoUgx = paidInspections.reduce((sum, i) => sum + i.feeUgx, 0);
    const totalCommissionsDistributedUgx = commissions.reduce((sum, c) => sum + c.amountUgx, 0);
    const pendingWithdrawals = withdrawals.filter(w => w.status === 'pending');
    const pendingWithdrawalsUgx = pendingWithdrawals.reduce((sum, w) => sum + w.amountUgx, 0);

    return NextResponse.json({
      success: true,
      summary: {
        totalInspections: inspections.length,
        paidViaMomoCount: paidInspections.length,
        totalPaidViaMomoUgx,
        pendingOnTourCount: inspections.length - paidInspections.length,
        totalCommissionsDistributedUgx,
        pendingWithdrawalsCount: pendingWithdrawals.length,
        pendingWithdrawalsUgx,
      },
      inspections,
      withdrawals,
      commissions,
      brokers,
    });
  } catch (err: any) {
    console.error('GET /api/v1/admin/inspections error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to load inspections & wallets' },
      { status: 500 }
    );
  }
}
