import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth-server';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const queryUserId = searchParams.get('userId') || '';
    const authUser = await getSessionUser();
    const userId = authUser?.id || queryUserId;

    if (!userId) {
      return NextResponse.json({
        success: true,
        walletBalanceUgx: 0,
        totalEarnedUgx: 0,
        totalWithdrawnUgx: 0,
        transactions: [],
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, phone: true, walletBalanceUgx: true },
    });

    const transactions = await prisma.walletTransaction.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    const totalEarnedUgx = transactions
      .filter(t => t.type === 'commission_credit' && t.status === 'completed')
      .reduce((sum, t) => sum + t.amountUgx, 0);

    const totalWithdrawnUgx = transactions
      .filter(t => t.type === 'withdrawal' && t.status !== 'rejected')
      .reduce((sum, t) => sum + t.amountUgx, 0);

    return NextResponse.json({
      success: true,
      walletBalanceUgx: user?.walletBalanceUgx ?? 0,
      totalEarnedUgx,
      totalWithdrawnUgx,
      transactions,
    });
  } catch (err: any) {
    console.error('GET /api/v1/wallet error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to load wallet' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const authUser = await getSessionUser();
    const body = await request.json();

    const userId = authUser?.id || String(body.userId || '').trim();
    const amountUgx = Math.floor(Number(body.amountUgx || 0));
    const momoProvider = body.momoProvider === 'airtel' ? 'airtel' : 'mtn';
    const momoPhone = String(body.momoPhone || '').trim();

    if (!userId) {
      return NextResponse.json({ success: false, error: 'Please sign in to withdraw from your wallet.' }, { status: 401 });
    }
    if (!amountUgx || amountUgx < 1000) {
      return NextResponse.json({ success: false, error: 'Minimum withdrawal amount is UGX 1,000.' }, { status: 400 });
    }
    if (!momoPhone || momoPhone.replace(/\D/g, '').length < 9) {
      return NextResponse.json({ success: false, error: 'Please enter a valid Ugandan Mobile Money number.' }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: userId } });
      if (!user) {
        throw new Error('Account not found.');
      }
      if (user.walletBalanceUgx < amountUgx) {
        throw new Error(`Insufficient wallet balance. Available: UGX ${user.walletBalanceUgx.toLocaleString()}.`);
      }

      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: { walletBalanceUgx: { decrement: amountUgx } },
      });

      const txn = await tx.walletTransaction.create({
        data: {
          id: `wtx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          userId: user.id,
          userName: user.name,
          userEmail: user.email,
          type: 'withdrawal',
          amountUgx,
          status: 'pending',
          momoProvider,
          momoPhone,
          reference: `WD-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`,
          note: `Mobile Money withdrawal to ${momoProvider === 'airtel' ? 'Airtel Money' : 'MTN MoMo'} (${momoPhone})`,
        },
      });

      return { updatedUser, txn };
    });

    return NextResponse.json({
      success: true,
      walletBalanceUgx: result.updatedUser.walletBalanceUgx,
      transaction: result.txn,
      message: `Withdrawal of UGX ${amountUgx.toLocaleString()} requested to ${momoPhone}.`,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Withdrawal request failed' },
      { status: 400 }
    );
  }
}
