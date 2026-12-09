'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { formatUGX } from '@/lib/utils';
import FaIcon from './FaIcon';

interface PendingInspectionAlert {
  id: string;
  ref: string;
  hostelName: string;
  campus: string;
  area: string;
  studentName: string;
  studentPhone?: string | null;
  feeUgx: number;
  paymentStatus: string;
  status: string;
  meetingDate: string;
  meetingTime: string;
  meetingLocation: string;
  createdAt: string;
}

export default function BrokerAlertsBell() {
  const { currentUser } = useAuth();
  const [pendingAlerts, setPendingAlerts] = useState<PendingInspectionAlert[]>([]);
  const [open, setOpen] = useState(false);
  const [actingId, setActingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const isBroker = currentUser?.role === 'broker';

  const fetchAlerts = useCallback(async () => {
    if (!isBroker || (!currentUser?.id && !currentUser?.email)) {
      setPendingAlerts([]);
      return;
    }
    try {
      const qs = new URLSearchParams();
      if (currentUser.id) qs.set('userId', currentUser.id);
      if (currentUser.email) qs.set('email', currentUser.email);
      const res = await fetch(`/api/v1/inspections?${qs.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      if (data?.success && Array.isArray(data.inspections)) {
        setPendingAlerts(data.inspections.filter((i: PendingInspectionAlert) => i.status === 'pending'));
      }
    } catch {
      // ignore polling errors
    }
  }, [isBroker, currentUser?.id, currentUser?.email]);

  useEffect(() => {
    if (!isBroker) return;
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 12000);
    const onFocus = () => fetchAlerts();
    const onCustom = () => fetchAlerts();
    window.addEventListener('focus', onFocus);
    window.addEventListener('hc_broker_alerts_updated', onCustom);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('hc_broker_alerts_updated', onCustom);
    };
  }, [isBroker, fetchAlerts]);

  if (!isBroker) return null;

  const handleDecision = async (alert: PendingInspectionAlert, status: 'accepted' | 'cancelled') => {
    setActingId(alert.id);
    setToast(null);
    try {
      const res = await fetch('/api/v1/inspections', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: alert.id, status }),
      });
      const data = await res.json();
      if (data?.success) {
        setPendingAlerts(prev => prev.filter(item => item.id !== alert.id));
        window.dispatchEvent(new Event('hc_broker_alerts_updated'));
        setToast(
          status === 'accepted'
            ? `Approved ${alert.studentName}'s appointment for ${alert.hostelName}!`
            : `Declined ${alert.studentName}'s appointment.`
        );
        setTimeout(() => setToast(null), 3500);
      }
    } finally {
      setActingId(null);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          fetchAlerts();
          setOpen(true);
        }}
        title="Broker Appointment Alerts"
        className={`relative inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold transition active:scale-95 shrink-0 ${
          pendingAlerts.length > 0
            ? 'bg-[#0f3a98] hover:bg-[#0a2666] text-white shadow-sm'
            : 'bg-[#e8effc] hover:bg-blue-100 text-[#0f3a98] border border-blue-200'
        }`}
      >
        <FaIcon
          icon="fa-solid fa-bell"
          className={`text-xs ${pendingAlerts.length > 0 ? 'text-[#ffbe00] animate-bounce' : 'text-[#0f3a98]'}`}
        />
        <span className="hidden sm:inline">Alerts</span>
        {pendingAlerts.length > 0 && (
          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#ffbe00] text-[#0f3a98] text-[10px] font-bold flex items-center justify-center">
            {pendingAlerts.length}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 max-h-[85vh] flex flex-col overflow-hidden font-sans">
            {/* Header */}
            <div className="px-5 py-4 bg-[#0f3a98] text-white flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center text-[#0f3a98] shadow-xs">
                  <FaIcon icon="fa-solid fa-bell" className="text-sm text-[#0f3a98]" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-semibold leading-tight">
                    Appointment Alerts
                  </h3>
                  <p className="text-[11px] text-blue-200">
                    {pendingAlerts.length > 0
                      ? `${pendingAlerts.length} pending student request${pendingAlerts.length === 1 ? '' : 's'} to approve`
                      : 'All caught up — no pending requests'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-8 h-8 rounded-full bg-white hover:bg-blue-50 text-[#0f3a98] flex items-center justify-center shadow-xs transition"
                aria-label="Close alerts"
              >
                <FaIcon icon="fa-solid fa-xmark" className="text-xs text-[#0f3a98]" />
              </button>
            </div>

            {/* Body */}
            <div className="p-4 overflow-y-auto space-y-3 flex-1 bg-[#f8fafc]">
              {toast && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
                  <FaIcon icon="fa-solid fa-circle-check" className="text-emerald-600 shrink-0" />
                  <span>{toast}</span>
                </div>
              )}

              {pendingAlerts.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
                  <div className="w-11 h-11 rounded-full bg-[#0f3a98] text-white mx-auto flex items-center justify-center">
                    <FaIcon icon="fa-solid fa-check" className="text-sm text-white" />
                  </div>
                  <div className="text-sm font-semibold text-slate-800">No pending appointments</div>
                  <p className="text-xs text-slate-500">
                    New student booking requests will alert you here immediately.
                  </p>
                </div>
              ) : (
                pendingAlerts.map(alert => (
                  <div
                    key={alert.id}
                    className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#0f3a98] truncate">
                          {alert.hostelName}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {alert.area} • {alert.campus}
                        </div>
                      </div>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#0f3a98] text-white shrink-0">
                        {alert.paymentStatus === 'paid'
                          ? `MoMo Paid • ${formatUGX(alert.feeUgx)}`
                          : `On Tour • ${formatUGX(alert.feeUgx)}`}
                      </span>
                    </div>

                    <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-100 space-y-1 text-[11px] text-slate-600">
                      <div className="flex justify-between gap-2">
                        <span>Student:</span>
                        <strong className="text-slate-800">
                          {alert.studentName}{alert.studentPhone ? ` (${alert.studentPhone})` : ''}
                        </strong>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span>Date &amp; Time:</span>
                        <strong className="text-[#0f3a98]">
                          {alert.meetingDate} at {alert.meetingTime}
                        </strong>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span>Meetup Spot:</span>
                        <strong className="text-slate-800 text-right">{alert.meetingLocation}</strong>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={actingId === alert.id}
                        onClick={() => handleDecision(alert, 'accepted')}
                        className="flex-1 py-2.5 px-3 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm transition"
                      >
                        <FaIcon icon="fa-solid fa-circle-check" className="text-xs text-[#ffbe00]" />
                        <span>{actingId === alert.id ? 'Approving...' : 'Approve Appointment'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={actingId === alert.id}
                        onClick={() => handleDecision(alert, 'cancelled')}
                        className="py-2.5 px-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))
              )}

              <Link
                href="/seller?tab=requests"
                onClick={() => setOpen(false)}
                className="block w-full py-2.5 text-center rounded-xl border border-[#0f3a98]/25 bg-white hover:bg-[#e8effc] text-[#0f3a98] text-xs font-semibold transition"
              >
                Open All Client Requests in Broker Portal →
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

