'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/lib/auth-context';
import { formatUGX } from '@/lib/utils';
import FaIcon from './FaIcon';

export interface StudentBookingItem {
  id: string;
  ref: string;
  studentId?: string | null;
  hostelId: string;
  hostelName: string;
  campus: string;
  area: string;
  brokerName: string;
  feeUgx: number;
  paymentTiming: string;
  paymentStatus: string;
  status: 'pending' | 'accepted' | 'completed' | 'cancelled' | string;
  meetingDate: string;
  meetingTime: string;
  meetingLocation: string;
  createdAt?: string;
}

const LOCAL_BOOKINGS_KEY = 'hc_student_bookings_list';

export function saveLocalStudentBooking(item: StudentBookingItem) {
  try {
    const raw = localStorage.getItem(LOCAL_BOOKINGS_KEY);
    const list: StudentBookingItem[] = raw ? JSON.parse(raw) : [];
    const filtered = list.filter(b => b.ref !== item.ref && b.id !== item.id);
    const next = [item, ...filtered];
    localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event('hc_bookings_updated'));
  } catch {
    // ignore storage errors
  }
}

export default function StudentBookingsCart() {
  const { currentUser } = useAuth();
  const [bookings, setBookings] = useState<StudentBookingItem[]>([]);
  const [open, setOpen] = useState(false);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    // Only show student bookings cart for signed-in students (never on broker/custodian/admin portals)
    if (!currentUser || currentUser.role !== 'student') {
      setBookings([]);
      return;
    }

    let localList: StudentBookingItem[] = [];
    try {
      const raw = localStorage.getItem(LOCAL_BOOKINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          // Strictly filter local cache to ONLY this student's own bookings
          localList = parsed.filter(
            (b: StudentBookingItem) => b.studentId && b.studentId === currentUser.id
          );
        }
      }
    } catch {
      // ignore
    }

    let serverList: StudentBookingItem[] = [];
    if (currentUser.id || currentUser.email) {
      try {
        const qs = new URLSearchParams({ role: 'student' });
        if (currentUser.id) qs.set('userId', currentUser.id);
        if (currentUser.email) qs.set('email', currentUser.email);
        const res = await fetch(`/api/v1/inspections?${qs.toString()}`, { cache: 'no-store' });
        const data = await res.json();
        if (data.success && Array.isArray(data.inspections)) {
          serverList = data.inspections;
        }
      } catch {
        // fallback to local list
      }
    }

    // Deduplicate cleanly by ref (server is authoritative)
    const byRef = new Map<string, StudentBookingItem>();
    for (const item of localList) {
      byRef.set(item.ref, item);
    }
    for (const item of serverList) {
      byRef.set(item.ref, item);
    }

    const merged = Array.from(byRef.values()).filter(b => b.status !== 'cancelled');
    setBookings(merged);
  }, [currentUser]);

  useEffect(() => {
    loadBookings();
    const handler = () => loadBookings();
    const interval = setInterval(loadBookings, 15000);
    window.addEventListener('hc_bookings_updated', handler);
    window.addEventListener('focus', handler);
    return () => {
      clearInterval(interval);
      window.removeEventListener('hc_bookings_updated', handler);
      window.removeEventListener('focus', handler);
    };
  }, [loadBookings]);

  // Refresh live broker approval status whenever the drawer is opened
  useEffect(() => {
    if (open) {
      loadBookings();
    }
  }, [open, loadBookings]);

  // Do NOT show the cart button at all if the student has not booked any room yet
  if (bookings.length === 0) return null;

  const handleConfirmRoomEntered = async (item: StudentBookingItem) => {
    setConfirmingId(item.id);
    setToast(null);
    try {
      if (item.id && !item.id.startsWith('local_')) {
        await fetch('/api/v1/inspections', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: item.id, status: 'completed' }),
        });
      }

      // Update local cache & UI immediately
      const updated = bookings.map(b =>
        b.ref === item.ref ? { ...b, status: 'completed' } : b
      );
      setBookings(updated);
      try {
        localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(updated));
      } catch {}

      setToast(`Booking confirmed for ${item.hostelName}! Welcome to your new hostel.`);
      setTimeout(() => setToast(null), 4000);
    } catch {
      setToast('Could not update booking status. Please try again.');
      setTimeout(() => setToast(null), 3500);
    } finally {
      setConfirmingId(null);
    }
  };

  const pendingCount = bookings.filter(b => b.status !== 'completed').length;

  return (
    <>
      {/* Cart Pill Button in Navbar (Only appears once student has booked a room) */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="My Booked Hostels"
        className="relative inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] text-white text-xs font-semibold shadow-sm transition active:scale-95 shrink-0"
      >
        <FaIcon icon="fa-solid fa-bag-shopping" className="text-xs text-[#ffbe00]" />
        <span className="hidden sm:inline">My Bookings</span>
        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#ffbe00] text-[#0f3a98] text-[10px] font-bold flex items-center justify-center">
          {pendingCount > 0 ? pendingCount : bookings.length}
        </span>
      </button>

      {/* Slide-Over / Modal Bookings Cart */}
      {open && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 max-h-[88vh] flex flex-col overflow-hidden font-sans">
            {/* Header */}
            <div className="px-5 py-4 bg-[#0f3a98] text-white flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center text-[#0f3a98] shadow-xs">
                  <FaIcon icon="fa-solid fa-bag-shopping" className="text-sm text-[#0f3a98]" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-semibold leading-tight">My Hostel Bookings</h3>
                  <p className="text-[11px] text-blue-200">Track broker approval &amp; confirm your room</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-8 h-8 rounded-full bg-white hover:bg-blue-50 text-[#0f3a98] flex items-center justify-center shadow-xs transition"
                aria-label="Close bookings cart"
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

              {bookings.map(item => {
                const isPending = item.status === 'pending';
                const isAccepted = item.status === 'accepted';
                const isCompleted = item.status === 'completed';

                return (
                  <div
                    key={item.ref}
                    className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="text-sm font-semibold text-[#0f3a98] truncate">
                          {item.hostelName}
                        </h4>
                        <div className="text-[11px] text-slate-500">
                          {item.area} • {item.campus}
                        </div>
                      </div>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                        {item.ref}
                      </span>
                    </div>

                    {/* Live Status Pill */}
                    <div
                      className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                        isCompleted
                          ? 'bg-emerald-600 text-white border border-emerald-600'
                          : isAccepted
                            ? 'bg-[#e8effc] text-[#0f3a98] border border-blue-200'
                            : 'bg-[#0f3a98] text-white border border-[#0f3a98]'
                      }`}
                    >
                      <FaIcon
                        icon={
                          isCompleted
                            ? 'fa-solid fa-circle-check'
                            : isAccepted
                              ? 'fa-solid fa-user-check'
                              : 'fa-solid fa-clock'
                        }
                        className={
                          isCompleted
                            ? 'text-white'
                            : isAccepted
                              ? 'text-[#0f3a98]'
                              : 'text-white'
                        }
                      />
                      <span>
                        {isCompleted
                          ? 'Room Confirmed & Entered'
                          : isAccepted
                            ? 'Broker Approved • Ready for Inspection'
                            : "Waiting for Broker's Approval"}
                      </span>
                    </div>

                    {/* Meetup & Broker Details */}
                    <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-100 space-y-1 text-[11px] text-slate-600">
                      <div className="flex justify-between gap-2">
                        <span>Broker:</span>
                        <strong className="text-slate-800">{item.brokerName}</strong>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span>Meetup:</span>
                        <strong className="text-slate-800 text-right">
                          {item.meetingDate} at {item.meetingTime}
                        </strong>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span>Spot:</span>
                        <strong className="text-slate-800 text-right">{item.meetingLocation}</strong>
                      </div>
                      {item.feeUgx > 0 && (
                        <div className="flex justify-between gap-2">
                          <span>Inspection Fee:</span>
                          <strong className="text-[#0f3a98]">
                            {formatUGX(item.feeUgx)} ({item.paymentStatus === 'paid' ? 'Paid' : 'On Tour'})
                          </strong>
                        </div>
                      )}
                    </div>

                    {/* Student Confirm Booking Button (after broker approval & entering the room) */}
                    {!isCompleted && (
                      <div className="space-y-1.5">
                        <button
                          type="button"
                          disabled={isPending || confirmingId === item.id}
                          onClick={() => handleConfirmRoomEntered(item)}
                          className={`w-full py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                            isAccepted
                              ? 'bg-[#0f3a98] hover:bg-[#0a2666] text-white shadow-sm'
                              : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          <FaIcon
                            icon="fa-solid fa-house-circle-check"
                            className={`text-xs ${isAccepted ? 'text-[#ffbe00]' : 'text-slate-400'}`}
                          />
                          <span>
                            {confirmingId === item.id
                              ? 'Confirming...'
                              : isAccepted
                                ? 'Confirm Hostel Room Entered'
                                : 'Waiting for Broker Confirmation'}
                          </span>
                        </button>
                        {isPending && (
                          <p className="text-[10px] text-slate-400 text-center">
                            Once your broker approves the request, tap above after you inspect and enter your room.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

