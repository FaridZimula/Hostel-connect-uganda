'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { formatUGX, getPhoneDialerLink, getWhatsAppDeepLink } from '@/lib/utils';
import FaIcon from './FaIcon';

interface InspectionBookingItem {
  id: string;
  ref: string;
  hostelId: string;
  hostelName: string;
  campus: string;
  area: string;
  studentName: string;
  studentPhone?: string | null;
  studentEmail?: string | null;
  feeUgx: number;
  paymentTiming: string;
  paymentMethod: string;
  payerPhone?: string | null;
  paymentStatus: string;
  status: string;
  meetingDate: string;
  meetingTime: string;
  meetingLocation: string;
  adminCommissionPaid: boolean;
  commissionAmountUgx: number;
  createdAt: string;
}

interface WalletTxnItem {
  id: string;
  type: 'commission_credit' | 'withdrawal';
  amountUgx: number;
  status: 'completed' | 'pending' | 'rejected';
  momoProvider?: string | null;
  momoPhone?: string | null;
  reference: string;
  note?: string | null;
  createdAt: string;
}

export function BrokerRequestsPanel({
  userId,
  userEmail,
}: {
  userId?: string;
  userEmail?: string;
}) {
  const [inspections, setInspections] = useState<InspectionBookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);

  const loadInspections = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (userId) qs.set('userId', userId);
      if (userEmail) qs.set('email', userEmail);
      const res = await fetch(`/api/v1/inspections?${qs.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success && Array.isArray(data.inspections)) {
        setInspections(data.inspections);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [userId, userEmail]);

  useEffect(() => {
    loadInspections();
  }, [loadInspections]);

  const handleUpdateStatus = async (id: string, status: 'accepted' | 'completed' | 'cancelled') => {
    setUpdatingId(id);
    try {
      const res = await fetch('/api/v1/inspections', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      });
      const data = await res.json();
      if (data.success) {
        setInspections(prev => prev.map(item => (item.id === id ? { ...item, status } : item)));
        window.dispatchEvent(new Event('hc_broker_alerts_updated'));
        setActionToast(
          status === 'accepted'
            ? 'Appointment approved! The student has been notified in their My Bookings cart.'
            : status === 'completed'
              ? 'Inspection marked as completed.'
              : 'Appointment declined.'
        );
        setTimeout(() => setActionToast(null), 4000);
      }
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <h2 className="text-base sm:text-lg font-semibold text-[#0f3a98]">Client Inspection Requests</h2>
          <p className="text-xs text-slate-500">
            Student bookings sent to your account{userEmail ? ` & emailed to ${userEmail}` : ''}.
          </p>
        </div>
        <button
          type="button"
          onClick={loadInspections}
          className="px-3.5 py-2 rounded-xl bg-[#e8effc] hover:bg-blue-100 text-[#0f3a98] text-xs font-medium inline-flex items-center gap-1.5 self-start sm:self-auto transition"
        >
          <FaIcon icon="fa-solid fa-rotate" className="text-xs" />
          <span>Refresh</span>
        </button>
      </div>

      {actionToast && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
          <FaIcon icon="fa-solid fa-circle-check" className="text-emerald-600 shrink-0" />
          <span>{actionToast}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
          Loading client inspection requests...
        </div>
      ) : inspections.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#e8effc] text-[#0f3a98] mx-auto flex items-center justify-center">
            <FaIcon icon="fa-solid fa-calendar-check" className="text-lg" />
          </div>
          <h3 className="text-sm font-semibold text-slate-800">No inspection requests yet</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            When a student confirms an inspection with you, it will appear right here and also be sent to your email.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {inspections.map(item => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-[#0f3a98]">{item.hostelName}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                      {item.ref}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {item.area} • {item.campus}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-semibold ${
                      item.paymentStatus === 'paid'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {item.paymentStatus === 'paid'
                      ? `Paid via MoMo (${formatUGX(item.feeUgx)})`
                      : `Pay on Tour (${formatUGX(item.feeUgx)})`}
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-semibold capitalize ${
                      item.status === 'completed'
                        ? 'bg-[#0f3a98] text-white'
                        : item.status === 'accepted'
                          ? 'bg-blue-100 text-[#0f3a98]'
                          : item.status === 'cancelled'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs">
                <div>
                  <div className="text-[10px] text-slate-400 uppercase font-medium">Student</div>
                  <div className="font-semibold text-slate-800">{item.studentName}</div>
                  {item.studentPhone && <div className="text-[11px] text-slate-500 font-mono">{item.studentPhone}</div>}
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 uppercase font-medium">Date &amp; Time</div>
                  <div className="font-semibold text-[#0f3a98]">{item.meetingDate} at {item.meetingTime}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 uppercase font-medium">Meetup Location</div>
                  <div className="font-semibold text-slate-800">{item.meetingLocation}</div>
                </div>
              </div>

              {item.adminCommissionPaid && (
                <div className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-800 font-medium flex items-center gap-1.5">
                  <FaIcon icon="fa-solid fa-wallet" className="text-emerald-600" />
                  <span>Commission credited to your wallet: {formatUGX(item.commissionAmountUgx)}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  {item.studentPhone && (
                    <>
                      <a
                        href={getPhoneDialerLink(item.studentPhone)}
                        className="px-3 py-1.5 rounded-lg bg-[#0f3a98] hover:bg-[#0a2666] text-white text-xs font-medium inline-flex items-center gap-1.5 transition"
                      >
                        <FaIcon icon="fa-solid fa-phone" className="text-[11px] text-[#ffbe00]" />
                        <span>Call Student</span>
                      </a>
                      <a
                        href={getWhatsAppDeepLink(
                          item.studentPhone,
                          `Hello ${item.studentName}, I received your Hostel Connect inspection request (${item.ref}) for ${item.hostelName} on ${item.meetingDate} at ${item.meetingTime}.`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-[#25D366] hover:bg-[#20bd5a] text-white text-xs font-medium inline-flex items-center gap-1.5 transition"
                      >
                        <FaIcon icon="fa-brands fa-whatsapp" className="text-xs" />
                        <span>WhatsApp</span>
                      </a>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {item.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        disabled={updatingId === item.id}
                        onClick={() => handleUpdateStatus(item.id, 'accepted')}
                        className="px-3.5 py-2 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition"
                      >
                        <FaIcon icon="fa-solid fa-circle-check" className="text-xs text-[#ffbe00]" />
                        <span>Approve Appointment</span>
                      </button>
                      <button
                        type="button"
                        disabled={updatingId === item.id}
                        onClick={() => handleUpdateStatus(item.id, 'cancelled')}
                        className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition"
                      >
                        Decline
                      </button>
                    </>
                  )}
                  {item.status === 'accepted' && (
                    <button
                      type="button"
                      disabled={updatingId === item.id}
                      onClick={() => handleUpdateStatus(item.id, 'completed')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
                    >
                      Mark Completed
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function BrokerWalletPanel({
  userId,
  defaultPhone,
}: {
  userId?: string;
  defaultPhone?: string;
}) {
  const [balance, setBalance] = useState(0);
  const [totalEarned, setTotalEarned] = useState(0);
  const [totalWithdrawn, setTotalWithdrawn] = useState(0);
  const [transactions, setTransactions] = useState<WalletTxnItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Withdraw form
  const [amount, setAmount] = useState('');
  const [provider, setProvider] = useState<'mtn' | 'airtel'>('mtn');
  const [momoPhone, setMomoPhone] = useState(defaultPhone || '');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadWallet = useCallback(async () => {
    setLoading(true);
    try {
      const qs = userId ? `?userId=${encodeURIComponent(userId)}` : '';
      const res = await fetch(`/api/v1/wallet${qs}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setBalance(data.walletBalanceUgx || 0);
        setTotalEarned(data.totalEarnedUgx || 0);
        setTotalWithdrawn(data.totalWithdrawnUgx || 0);
        setTransactions(data.transactions || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadWallet();
  }, [loadWallet]);

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const numericAmount = Math.floor(Number(amount));
    if (!numericAmount || numericAmount < 1000) {
      setFeedback({ type: 'err', text: 'Enter at least UGX 1,000 to withdraw.' });
      return;
    }
    if (!momoPhone.trim() || momoPhone.replace(/\D/g, '').length < 9) {
      setFeedback({ type: 'err', text: 'Enter the Ugandan Mobile Money number where you want to receive the money.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/wallet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          amountUgx: numericAmount,
          momoProvider: provider,
          momoPhone: momoPhone.trim(),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setBalance(data.walletBalanceUgx);
        setAmount('');
        setFeedback({ type: 'ok', text: data.message || 'Withdrawal requested!' });
        loadWallet();
      } else {
        setFeedback({ type: 'err', text: data.error || 'Could not process withdrawal.' });
      }
    } catch {
      setFeedback({ type: 'err', text: 'Network error while requesting withdrawal.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Balance Hero Card */}
      <div className="rounded-2xl bg-[#0f3a98] text-white p-5 sm:p-6 shadow-md space-y-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <div className="text-xs text-blue-200 font-medium">Available Broker Wallet Balance</div>
            <div className="text-3xl sm:text-4xl font-semibold tracking-tight mt-1 tabular-nums">
              {loading ? '...' : formatUGX(balance)}
            </div>
            <div className="text-[11px] text-blue-200 mt-1">
              Commissions distributed by Admin land here — withdraw anytime via Mobile Money.
            </div>
          </div>
          <button
            type="button"
            onClick={loadWallet}
            className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-medium inline-flex items-center gap-1.5 transition"
          >
            <FaIcon icon="fa-solid fa-rotate" className="text-xs text-[#ffbe00]" />
            <span>Refresh</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/15">
          <div className="bg-white/10 rounded-xl p-3">
            <div className="text-[11px] text-blue-200">Total Commissions Earned</div>
            <div className="text-base font-semibold text-[#ffbe00] mt-0.5 tabular-nums">
              {formatUGX(totalEarned)}
            </div>
          </div>
          <div className="bg-white/10 rounded-xl p-3">
            <div className="text-[11px] text-blue-200">Total Withdrawn</div>
            <div className="text-base font-semibold text-white mt-0.5 tabular-nums">
              {formatUGX(totalWithdrawn)}
            </div>
          </div>
        </div>
      </div>

      {/* Withdraw to Mobile Money Form */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
        <div>
          <h3 className="text-sm sm:text-base font-semibold text-[#0f3a98]">Withdraw to Mobile Money</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Choose MTN MoMo or Airtel Money and enter the phone number where you want to receive your money.
          </p>
        </div>

        {feedback && (
          <div
            className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 ${
              feedback.type === 'ok'
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border border-rose-200 text-rose-700'
            }`}
          >
            <FaIcon
              icon={feedback.type === 'ok' ? 'fa-solid fa-circle-check' : 'fa-solid fa-triangle-exclamation'}
              className="shrink-0"
            />
            <span>{feedback.text}</span>
          </div>
        )}

        <form onSubmit={handleWithdraw} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setProvider('mtn')}
              className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition ${
                provider === 'mtn'
                  ? 'border-[#ffbe00] bg-[#ffbe00]/15 text-[#0f3a98]'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              <img src="/MTN%20mobile%20money.png" alt="MTN MoMo" className="h-5 w-auto rounded-sm" />
              <span>MTN MoMo</span>
            </button>
            <button
              type="button"
              onClick={() => setProvider('airtel')}
              className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition ${
                provider === 'airtel'
                  ? 'border-[#0f3a98] bg-[#e8effc] text-[#0f3a98]'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              <img src="/Airtel%20mobile%20money.jpg" alt="Airtel Money" className="w-5 h-5 object-cover rounded-sm" />
              <span>Airtel Money</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Receiving Mobile Money Number
              </label>
              <input
                type="tel"
                required
                placeholder="e.g. 0770 123 456"
                value={momoPhone}
                onChange={e => setMomoPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0f3a98]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-slate-700">Amount (UGX)</label>
                {balance > 0 && (
                  <button
                    type="button"
                    onClick={() => setAmount(String(balance))}
                    className="text-[11px] font-semibold text-[#0f3a98] hover:underline"
                  >
                    Withdraw All
                  </button>
                )}
              </div>
              <input
                type="number"
                required
                min={1000}
                max={balance > 0 ? balance : undefined}
                placeholder="e.g. 10000"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0f3a98]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || balance < 1000}
            className="w-full py-3 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition"
          >
            <FaIcon icon="fa-solid fa-money-bill-transfer" className="text-xs text-[#ffbe00]" />
            <span>
              {submitting
                ? 'Submitting Withdrawal...'
                : balance < 1000
                  ? 'Available Balance Below UGX 1,000'
                  : `Withdraw to ${provider === 'airtel' ? 'Airtel Money' : 'MTN MoMo'}`}
            </span>
          </button>
        </form>
      </div>

      {/* Wallet Transaction History */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-3">
        <h3 className="text-sm font-semibold text-[#0f3a98]">Wallet Activity</h3>
        {transactions.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">
            No wallet transactions yet. Commissions sent by Admin and your withdrawals will appear here.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {transactions.map(tx => {
              const isCredit = tx.type === 'commission_credit';
              return (
                <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-slate-800">
                        {isCredit ? 'Commission Credited' : 'Mobile Money Withdrawal'}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize ${
                          tx.status === 'completed'
                            ? 'bg-emerald-50 text-emerald-700'
                            : tx.status === 'rejected'
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {tx.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      {tx.note || tx.reference}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                      {tx.reference} • {new Date(tx.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div
                    className={`text-sm font-semibold whitespace-nowrap tabular-nums ${
                      isCredit ? 'text-emerald-700' : 'text-[#0f3a98]'
                    }`}
                  >
                    {isCredit ? '+' : '-'}{formatUGX(tx.amountUgx)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

