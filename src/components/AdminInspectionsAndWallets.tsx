'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { formatUGX } from '@/lib/utils';
import FaIcon from './FaIcon';

interface AdminInspection {
  id: string;
  ref: string;
  hostelName: string;
  campus: string;
  area: string;
  studentName: string;
  studentPhone?: string | null;
  brokerId: string;
  brokerName: string;
  brokerEmail?: string | null;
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

interface AdminWithdrawal {
  id: string;
  userId: string;
  userName: string;
  userEmail?: string | null;
  amountUgx: number;
  status: 'pending' | 'completed' | 'rejected';
  momoProvider?: string | null;
  momoPhone?: string | null;
  reference: string;
  createdAt: string;
}

interface AdminBrokerSummary {
  id: string;
  name: string;
  email?: string | null;
  phone: string;
  university?: string | null;
  businessName?: string | null;
  walletBalanceUgx: number;
}

export default function AdminInspectionsAndWallets({
  adminFetch,
}: {
  adminFetch: (input: string, init?: RequestInit) => Promise<Response>;
}) {
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({
    totalInspections: 0,
    paidViaMomoCount: 0,
    totalPaidViaMomoUgx: 0,
    pendingOnTourCount: 0,
    totalCommissionsDistributedUgx: 0,
    pendingWithdrawalsCount: 0,
    pendingWithdrawalsUgx: 0,
  });
  const [inspections, setInspections] = useState<AdminInspection[]>([]);
  const [withdrawals, setWithdrawals] = useState<AdminWithdrawal[]>([]);
  const [brokers, setBrokers] = useState<AdminBrokerSummary[]>([]);

  // Quick Distribute Commission form
  const [selectedBrokerId, setSelectedBrokerId] = useState('');
  const [linkedInspectionId, setLinkedInspectionId] = useState<string>('');
  const [payoutAmount, setPayoutAmount] = useState('');
  const [payoutNote, setPayoutNote] = useState('');
  const [sending, setSending] = useState(false);
  const [processingWdId, setProcessingWdId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch('/api/v1/admin/inspections');
      const data = await res.json();
      if (data.success) {
        setSummary(data.summary);
        setInspections(data.inspections || []);
        setWithdrawals(data.withdrawals || []);
        setBrokers(data.brokers || []);
        if (!selectedBrokerId && data.brokers?.length > 0) {
          setSelectedBrokerId(data.brokers[0].id);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [adminFetch, selectedBrokerId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleDistributeCommission = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    const amt = Math.floor(Number(payoutAmount));
    if (!selectedBrokerId || !amt || amt < 500) {
      setBanner({ type: 'err', text: 'Select a broker and enter an amount of at least UGX 500.' });
      return;
    }

    setSending(true);
    try {
      const res = await adminFetch('/api/v1/admin/wallet/distribute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brokerId: selectedBrokerId,
          amountUgx: amt,
          inspectionId: linkedInspectionId || undefined,
          note: payoutNote.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setBanner({ type: 'ok', text: data.message });
        setPayoutAmount('');
        setPayoutNote('');
        setLinkedInspectionId('');
        loadAll();
      } else {
        setBanner({ type: 'err', text: data.error || 'Could not distribute commission.' });
      }
    } catch {
      setBanner({ type: 'err', text: 'Network error while distributing commission.' });
    } finally {
      setSending(false);
    }
  };

  const handleWithdrawalAction = async (transactionId: string, action: 'complete' | 'reject') => {
    setProcessingWdId(transactionId);
    setBanner(null);
    try {
      const res = await adminFetch('/api/v1/admin/wallet/distribute', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactionId, action }),
      });
      const data = await res.json();
      if (data.success) {
        setBanner({ type: 'ok', text: data.message });
        loadAll();
      } else {
        setBanner({ type: 'err', text: data.error || 'Could not update withdrawal.' });
      }
    } finally {
      setProcessingWdId(null);
    }
  };

  const prefillFromInspection = (insp: AdminInspection) => {
    const matchedBroker = brokers.find(
      b => b.id === insp.brokerId || (insp.brokerEmail && b.email?.toLowerCase() === insp.brokerEmail.toLowerCase())
    );
    if (matchedBroker) {
      setSelectedBrokerId(matchedBroker.id);
    }
    setLinkedInspectionId(insp.id);
    // Default suggested commission = 80% of inspection fee (editable by admin)
    const suggested = insp.feeUgx > 0 ? Math.round((insp.feeUgx * 0.8) / 500) * 500 : 5000;
    setPayoutAmount(String(suggested));
    setPayoutNote(`Commission for ${insp.hostelName} inspection (${insp.ref})`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-xs text-slate-500 font-medium">Total Inspections Requested</div>
          <div className="text-2xl font-semibold text-[#0f3a98] mt-1 tabular-nums">
            {summary.totalInspections}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {summary.paidViaMomoCount} paid via MoMo • {summary.pendingOnTourCount} pay on tour
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-xs text-slate-500 font-medium">Paid via Mobile Money</div>
          <div className="text-2xl font-semibold text-emerald-700 mt-1 tabular-nums">
            {formatUGX(summary.totalPaidViaMomoUgx)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Collected from inspection bookings</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-xs text-slate-500 font-medium">Commissions Sent to Brokers</div>
          <div className="text-2xl font-semibold text-[#0f3a98] mt-1 tabular-nums">
            {formatUGX(summary.totalCommissionsDistributedUgx)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Credited into broker wallets</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-xs text-slate-500 font-medium">Pending Broker Withdrawals</div>
          <div className="text-2xl font-semibold text-amber-600 mt-1 tabular-nums">
            {formatUGX(summary.pendingWithdrawalsUgx)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {summary.pendingWithdrawalsCount} request{summary.pendingWithdrawalsCount === 1 ? '' : 's'} waiting
          </div>
        </div>
      </div>

      {banner && (
        <div
          className={`p-3.5 rounded-xl text-xs font-medium flex items-center gap-2 ${
            banner.type === 'ok'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border border-rose-200 text-rose-700'
          }`}
        >
          <FaIcon icon={banner.type === 'ok' ? 'fa-solid fa-circle-check' : 'fa-solid fa-triangle-exclamation'} />
          <span>{banner.text}</span>
        </div>
      )}

      {/* Distribute Commission to Broker Wallet Form */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h3 className="text-sm sm:text-base font-semibold text-[#0f3a98]">
              Send Commission to Broker Wallet
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Credit a broker&apos;s wallet directly inside Hostel Connect. They can withdraw it anytime to MTN MoMo or Airtel Money.
            </p>
          </div>
          <button
            type="button"
            onClick={loadAll}
            className="px-3 py-1.5 rounded-lg bg-[#e8effc] text-[#0f3a98] text-xs font-medium inline-flex items-center gap-1.5"
          >
            <FaIcon icon="fa-solid fa-rotate" className="text-[11px]" />
            <span>Refresh</span>
          </button>
        </div>

        <form onSubmit={handleDistributeCommission} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-4">
            <label className="block text-xs font-medium text-slate-700 mb-1">Select Broker</label>
            <select
              value={selectedBrokerId}
              onChange={e => setSelectedBrokerId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0f3a98]"
            >
              {brokers.length === 0 ? (
                <option value="">No registered brokers yet</option>
              ) : (
                brokers.map(b => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({formatUGX(b.walletBalanceUgx)} bal)
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">Amount (UGX)</label>
            <input
              type="number"
              required
              min={500}
              placeholder="e.g. 8000"
              value={payoutAmount}
              onChange={e => setPayoutAmount(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0f3a98]"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">Note / Reference</label>
            <input
              type="text"
              placeholder="e.g. Kikoni inspection commission"
              value={payoutNote}
              onChange={e => setPayoutNote(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0f3a98]"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={sending || brokers.length === 0}
              className="w-full py-2 px-3 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] disabled:opacity-50 text-white text-xs font-semibold shadow-sm transition"
            >
              {sending ? 'Sending...' : 'Credit Wallet'}
            </button>
          </div>
        </form>
      </div>

      {/* Requested Inspections Table */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm sm:text-base font-semibold text-[#0f3a98]">
            Inspection Requests ({inspections.length})
          </h3>
        </div>

        {loading ? (
          <div className="py-6 text-center text-xs text-slate-500">Loading inspections...</div>
        ) : inspections.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            No student inspection requests recorded yet. Once students confirm a broker inspection, it will appear here with Mobile Money status.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                  <th className="py-2 pr-3">Hostel &amp; Ref</th>
                  <th className="py-2 pr-3">Student</th>
                  <th className="py-2 pr-3">Broker</th>
                  <th className="py-2 pr-3">Meetup</th>
                  <th className="py-2 pr-3">Payment</th>
                  <th className="py-2 text-right">Commission</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {inspections.map(insp => (
                  <tr key={insp.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-slate-800">{insp.hostelName}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{insp.ref} • {insp.campus}</div>
                    </td>
                    <td className="py-3 pr-3">
                      <div className="font-medium text-slate-800">{insp.studentName}</div>
                      {insp.studentPhone && <div className="text-[10px] text-slate-500 font-mono">{insp.studentPhone}</div>}
                    </td>
                    <td className="py-3 pr-3">
                      <div className="font-medium text-[#0f3a98]">{insp.brokerName}</div>
                      {insp.brokerEmail && <div className="text-[10px] text-slate-500">{insp.brokerEmail}</div>}
                    </td>
                    <td className="py-3 pr-3">
                      <div className="text-slate-700">{insp.meetingDate} {insp.meetingTime}</div>
                      <div className="text-[10px] text-slate-500">{insp.meetingLocation}</div>
                    </td>
                    <td className="py-3 pr-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          insp.paymentStatus === 'paid'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {insp.paymentStatus === 'paid'
                          ? `MoMo Paid • ${formatUGX(insp.feeUgx)}`
                          : `On Tour • ${formatUGX(insp.feeUgx)}`}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      {insp.adminCommissionPaid ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                          <FaIcon icon="fa-solid fa-check" className="text-[10px]" />
                          <span>Sent ({formatUGX(insp.commissionAmountUgx)})</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => prefillFromInspection(insp)}
                          className="px-2.5 py-1 rounded-lg bg-[#0f3a98] hover:bg-[#0a2666] text-white text-[11px] font-medium transition"
                        >
                          Send Commission
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Broker Withdrawal Requests */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-3">
        <h3 className="text-sm sm:text-base font-semibold text-[#0f3a98]">
          Broker Withdrawal Requests ({withdrawals.length})
        </h3>
        {withdrawals.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-500">
            No broker withdrawal requests yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {withdrawals.map(wd => (
              <div key={wd.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-800">{wd.userName}</span>
                    <span className="text-xs font-semibold text-[#0f3a98]">{formatUGX(wd.amountUgx)}</span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize ${
                        wd.status === 'completed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : wd.status === 'rejected'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {wd.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    Send via <strong>{wd.momoProvider === 'airtel' ? 'Airtel Money' : 'MTN MoMo'}</strong> to{' '}
                    <span className="font-mono font-semibold text-[#0f3a98]">{wd.momoPhone}</span>
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono">
                    {wd.reference} • {new Date(wd.createdAt).toLocaleString()}
                  </div>
                </div>

                {wd.status === 'pending' && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={processingWdId === wd.id}
                      onClick={() => handleWithdrawalAction(wd.id, 'complete')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
                    >
                      Mark Sent
                    </button>
                    <button
                      type="button"
                      disabled={processingWdId === wd.id}
                      onClick={() => handleWithdrawalAction(wd.id, 'reject')}
                      className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition"
                    >
                      Reject &amp; Refund
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

