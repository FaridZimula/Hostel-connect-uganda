import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth-server';
import { sendBrokerWalletCreditEmail } from '@/lib/mailer';

/**
 * POST /api/v1/admin/wallet/distribute
 * Admin sends commission money directly to a broker's wallet (optionally linked to an inspection).
 */
export async function POST(request: Request) {
  const adminCheck = await requireAdmin();
  if (adminCheck.errorResponse) return adminCheck.errorResponse;

  try {
    const body = await request.json();
    const brokerId = String(body.brokerId || '').trim();
    const amountUgx = Math.floor(Number(body.amountUgx || 0));
    const inspectionId = body.inspectionId ? String(body.inspectionId).trim() : null;
    const note = String(body.note || '').trim() || 'Inspection commission payout from Admin';

    if (!brokerId) {
      return NextResponse.json({ success: false, error: 'Please select a broker.' }, { status: 400 });
    }
    if (!amountUgx || amountUgx < 500) {
      return NextResponse.json({ success: false, error: 'Commission amount must be at least UGX 500.' }, { status: 400 });
    }

    const reference = `COMM-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    const result = await prisma.$transaction(async (tx) => {
      const broker = await tx.user.findUnique({ where: { id: brokerId } });
      if (!broker) {
        throw new Error('Broker account not found in database.');
      }

      const updatedBroker = await tx.user.update({
        where: { id: broker.id },
        data: { walletBalanceUgx: { increment: amountUgx } },
      });

      const txn = await tx.walletTransaction.create({
        data: {
          id: `wtx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          userId: broker.id,
          userName: broker.name,
          userEmail: broker.email,
          type: 'commission_credit',
          amountUgx,
          status: 'completed',
          reference,
          note,
          inspectionId,
          createdBy: adminCheck.user.email || adminCheck.user.name,
        },
      });

      if (inspectionId) {
        await tx.inspectionBooking.updateMany({
          where: { id: inspectionId },
          data: {
            adminCommissionPaid: true,
            commissionAmountUgx: { increment: amountUgx },
          },
        });
      }

      return { updatedBroker, txn };
    });

    // Notify broker by email
    if (result.updatedBroker.email) {
      await sendBrokerWalletCreditEmail({
        to: result.updatedBroker.email,
        brokerName: result.updatedBroker.name,
        amountUgx,
        newBalanceUgx: result.updatedBroker.walletBalanceUgx,
        reference,
        note,
      });
    }

    return NextResponse.json({
      success: true,
      transaction: result.txn,
      newBalanceUgx: result.updatedBroker.walletBalanceUgx,
      message: `Sent UGX ${amountUgx.toLocaleString()} to ${result.updatedBroker.name}'s wallet.`,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to distribute commission' },
      { status: 400 }
    );
  }
}

/**
 * PATCH /api/v1/admin/wallet/distribute
 * Admin marks a broker's withdrawal request as completed (sent via Mobile Money) or rejected (refunds wallet).
 */
export async function PATCH(request: Request) {
  const adminCheck = await requireAdmin();
  if (adminCheck.errorResponse) return adminCheck.errorResponse;

  try {
    const body = await request.json();
    const transactionId = String(body.transactionId || '').trim();
    const action = body.action === 'reject' ? 'reject' : 'complete';

    if (!transactionId) {
      return NextResponse.json({ success: false, error: 'Missing transactionId.' }, { status: 400 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.walletTransaction.findUnique({ where: { id: transactionId } });
      if (!existing || existing.type !== 'withdrawal') {
        throw new Error('Withdrawal request not found.');
      }
      if (existing.status !== 'pending') {
        throw new Error(`This withdrawal is already ${existing.status}.`);
      }

      const nextStatus = action === 'reject' ? 'rejected' : 'completed';
      const txn = await tx.walletTransaction.update({
        where: { id: transactionId },
        data: { status: nextStatus },
      });

      if (action === 'reject') {
        await tx.user.update({
          where: { id: existing.userId },
          data: { walletBalanceUgx: { increment: existing.amountUgx } },
        });
      }

      return txn;
    });

    return NextResponse.json({
      success: true,
      transaction: updated,
      message:
        action === 'reject'
          ? 'Withdrawal rejected and funds refunded to broker wallet.'
          : 'Withdrawal marked as sent via Mobile Money.',
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to update withdrawal' },
      { status: 400 }
    );
  }
}
