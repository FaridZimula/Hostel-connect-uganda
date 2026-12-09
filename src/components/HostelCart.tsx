'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { Hostel } from '@/types';
import { formatPropertyCardTitle, formatUGX, pickRoomCardPhoto } from '@/lib/utils';
import FaIcon from './FaIcon';
import { StudentBookingItem } from './StudentBookingsCart';

const LOCAL_BOOKINGS_KEY = 'hc_student_bookings_list';

export default function HostelCart() {
  const { currentUser } = useAuth();
  const [bookings, setBookings] = useState<StudentBookingItem[]>([]);
  const [savedKeys, setSavedKeys] = useState<string[]>([]);
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'bookings' | 'liked'>('bookings');
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const shortlistStorageKey = currentUser?.id
    ? `hostel_connect_shortlist_${currentUser.id}`
    : 'hostel_connect_shortlist_guest';

  const loadBookings = useCallback(async () => {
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
          localList = parsed.filter(
            (b: StudentBookingItem) => b.studentId && b.studentId === currentUser.id
          );
        }
      }
    } catch {}

    let serverList: StudentBookingItem[] = [];
    if (currentUser.id || currentUser.email) {
      try {
        const qs = new URLSearchParams({ role: 'student' });
        if (currentUser.id) qs.set('userId', currentUser.id);
        if (currentUser.email) qs.set('email', currentUser.email);
        const res = await fetch(`/api/v1/inspections?${qs.toString()}`, { cache: 'no-store' });
        const data = await res.json();
        if (data?.success && Array.isArray(data.inspections)) {
          serverList = data.inspections;
        }
      } catch {}
    }

    const byRef = new Map<string, StudentBookingItem>();
    for (const item of localList) byRef.set(item.ref, item);
    for (const item of serverList) byRef.set(item.ref, item);

    setBookings(Array.from(byRef.values()).filter(b => b.status !== 'cancelled'));
  }, [currentUser]);

  const loadSaved = useCallback(async () => {
    let localKeys: string[] = [];
    try {
      const raw = localStorage.getItem(shortlistStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) localKeys = parsed;
      }
    } catch {}

    if (currentUser?.id) {
      // Automatically migrate any rooms liked while browsing as a guest into this account!
      try {
        const guestRaw = localStorage.getItem('hostel_connect_shortlist_guest');
        if (guestRaw) {
          const guestKeys: string[] = JSON.parse(guestRaw);
          if (Array.isArray(guestKeys) && guestKeys.length > 0) {
            await Promise.all(
              guestKeys.map(k => {
                const [hostelId, roomId] = k.split(':');
                return fetch('/api/v1/saved', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    userId: currentUser.id,
                    hostelId,
                    roomId: roomId || '',
                    ensureSaved: true,
                  }),
                }).catch(() => {});
              })
            );
            localStorage.removeItem('hostel_connect_shortlist_guest');
          }
        }
      } catch {}

      try {
        const res = await fetch(`/api/v1/saved?userId=${encodeURIComponent(currentUser.id)}`, {
          cache: 'no-store',
        });
        const data = await res.json();
        if (data?.success && Array.isArray(data.saved)) {
          const serverKeys = data.saved.map((s: any) =>
            s.roomId ? `${s.hostelId}:${s.roomId}` : s.hostelId
          );
          setSavedKeys(serverKeys);
          try {
            localStorage.setItem(shortlistStorageKey, JSON.stringify(serverKeys));
          } catch {}
          return;
        }
      } catch {}
    }

    setSavedKeys(localKeys);
  }, [currentUser?.id, shortlistStorageKey]);

  useEffect(() => {
    loadBookings();
    loadSaved();
    const interval = setInterval(loadBookings, 15000);
    const onBookings = () => loadBookings();
    const onSaved = () => loadSaved();
    window.addEventListener('hc_bookings_updated', onBookings);
    window.addEventListener('hc_saved_updated', onSaved);
    window.addEventListener('focus', onBookings);
    return () => {
      clearInterval(interval);
      window.removeEventListener('hc_bookings_updated', onBookings);
      window.removeEventListener('hc_saved_updated', onSaved);
      window.removeEventListener('focus', onBookings);
    };
  }, [loadBookings, loadSaved]);

  useEffect(() => {
    if (open) {
      loadBookings();
      loadSaved();
      if (hostels.length === 0) {
        fetch('/api/v1/hostels', { cache: 'no-store' })
          .then(r => r.json())
          .then(data => {
            if (data?.success && Array.isArray(data.hostels)) {
              setHostels(data.hostels);
            }
          })
          .catch(() => {});
      }
    }
  }, [open, hostels.length, loadBookings, loadSaved]);

  const totalCount = bookings.length + savedKeys.length;
  // Only show the cart button once the user has at least 1 liked hostel or booked hostel
  if (totalCount === 0) return null;

  const handleOpenCart = () => {
    if (bookings.length > 0) {
      setActiveTab('bookings');
    } else {
      setActiveTab('liked');
    }
    setOpen(true);
  };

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
      const updated = bookings.map(b =>
        b.ref === item.ref ? { ...b, status: 'completed' } : b
      );
      setBookings(updated);
      try {
        localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(updated));
      } catch {}
      setToast(`Confirmed! Welcome to ${item.hostelName}.`);
      setTimeout(() => setToast(null), 4000);
    } catch {
      setToast('Could not confirm booking right now. Please try again.');
      setTimeout(() => setToast(null), 3500);
    } finally {
      setConfirmingId(null);
    }
  };

  const handleCancelBooking = async (item: StudentBookingItem) => {
    setCancellingId(item.id);
    setToast(null);
    try {
      if (item.id && !item.id.startsWith('local_')) {
        await fetch('/api/v1/inspections', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: item.id, status: 'cancelled' }),
        });
      }
      const remaining = bookings.filter(b => b.ref !== item.ref && b.id !== item.id);
      setBookings(remaining);
      try {
        localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(remaining));
        // Clear any per-hostel booking lock so the student can book again later
        for (let i = localStorage.length - 1; i >= 0; i--) {
          const k = localStorage.key(i);
          if (k && k.startsWith(`hc_broker_booking_${item.hostelId}_`)) {
            localStorage.removeItem(k);
          }
        }
      } catch {}
      window.dispatchEvent(new Event('hc_bookings_updated'));
      window.dispatchEvent(new Event('hc_broker_alerts_updated'));
      setToast(`Booking cancelled for ${item.hostelName}.`);
      setTimeout(() => setToast(null), 3500);
    } catch {
      setToast('Could not cancel booking right now. Please try again.');
      setTimeout(() => setToast(null), 3500);
    } finally {
      setCancellingId(null);
    }
  };

  const handleRemoveSaved = async (key: string) => {
    const [hostelId, roomId] = key.split(':');
    const next = savedKeys.filter(k => k !== key);
    setSavedKeys(next);
    try {
      localStorage.setItem(shortlistStorageKey, JSON.stringify(next));
      window.dispatchEvent(new Event('hc_saved_updated'));
    } catch {}

    if (currentUser?.id) {
      fetch('/api/v1/saved', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id, hostelId, roomId: roomId || '' }),
      }).catch(() => {});
    }
  };

  return (
    <>
      {/* Unified E-Commerce Cart Button */}
      <button
        type="button"
        onClick={handleOpenCart}
        title="Hostel Cart (Liked & Booked Hostels)"
        className="relative inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] text-white text-xs font-semibold shadow-sm transition active:scale-95 shrink-0"
      >
        <FaIcon icon="fa-solid fa-cart-shopping" className="text-xs text-[#ffbe00]" />
        <span className="hidden sm:inline">Cart</span>
        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#ffbe00] text-[#0f3a98] text-[10px] font-bold flex items-center justify-center">
          {totalCount}
        </span>
      </button>

      {/* Unified E-Commerce Cart Drawer */}
      {open && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 max-h-[88vh] flex flex-col overflow-hidden font-sans">
            {/* Cart Header */}
            <div className="px-5 py-4 bg-[#0f3a98] text-white flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center text-[#0f3a98] shadow-xs">
                  <FaIcon icon="fa-solid fa-cart-shopping" className="text-sm text-[#0f3a98]" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-semibold leading-tight">My Hostel Cart</h3>
                  <p className="text-[11px] text-blue-200">
                    Liked rooms &amp; bookings awaiting broker approval
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-8 h-8 rounded-full bg-white hover:bg-blue-50 text-[#0f3a98] flex items-center justify-center shadow-xs transition"
                aria-label="Close cart"
              >
                <FaIcon icon="fa-solid fa-xmark" className="text-xs text-[#0f3a98]" />
              </button>
            </div>

            {/* 2 Clean E-Commerce Tabs: Bookings | Liked Hostels */}
            <div className="px-4 pt-3 pb-2 bg-white border-b border-slate-100 shrink-0">
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setActiveTab('bookings')}
                  className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition ${
                    activeTab === 'bookings'
                      ? 'bg-[#0f3a98] text-white shadow-xs'
                      : 'text-slate-600 hover:text-[#0f3a98]'
                  }`}
                >
                  <FaIcon icon="fa-solid fa-calendar-check" className="text-[11px]" />
                  <span>Bookings ({bookings.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('liked')}
                  className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition ${
                    activeTab === 'liked'
                      ? 'bg-[#0f3a98] text-white shadow-xs'
                      : 'text-slate-600 hover:text-[#0f3a98]'
                  }`}
                >
                  <FaIcon icon="fa-solid fa-heart" className="text-[11px]" />
                  <span>Liked ({savedKeys.length})</span>
                </button>
              </div>
            </div>

            {/* Tab Content */}
            <div className="p-4 overflow-y-auto space-y-3 flex-1 bg-[#f8fafc]">
              {toast && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
                  <FaIcon icon="fa-solid fa-circle-check" className="text-emerald-600 shrink-0" />
                  <span>{toast}</span>
                </div>
              )}

              {activeTab === 'bookings' ? (
                bookings.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
                    <div className="w-11 h-11 rounded-full bg-[#0f3a98] text-white mx-auto flex items-center justify-center">
                      <FaIcon icon="fa-solid fa-calendar-check" className="text-sm text-white" />
                    </div>
                    <div className="text-sm font-semibold text-slate-800">No active bookings yet</div>
                    <p className="text-xs text-slate-500">
                      Hostels you book will appear here while waiting for broker approval.
                    </p>
                  </div>
                ) : (
                  bookings.map(item => {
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

                        {/* Status Pill */}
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
                            className={isAccepted ? 'text-[#0f3a98]' : 'text-white'}
                          />
                          <span>
                            {isCompleted
                              ? 'Room Confirmed & Entered'
                              : isAccepted
                                ? 'Broker Approved • Ready for Inspection'
                                : "Waiting for Broker's Approval"}
                          </span>
                        </div>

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

                        {!isCompleted && (
                          <div className="space-y-2">
                            <button
                              type="button"
                              disabled={isPending || confirmingId === item.id || cancellingId === item.id}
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
                                    : 'Waiting for Broker Approval'}
                              </span>
                            </button>

                            <button
                              type="button"
                              disabled={cancellingId === item.id || confirmingId === item.id}
                              onClick={() => handleCancelBooking(item)}
                              className="w-full py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-xs transition"
                            >
                              <FaIcon icon="fa-solid fa-xmark" className="text-xs text-white" />
                              <span>{cancellingId === item.id ? 'Cancelling...' : 'Cancel Booking'}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )
              ) : savedKeys.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
                  <div className="w-11 h-11 rounded-full bg-[#0f3a98] text-white mx-auto flex items-center justify-center">
                    <FaIcon icon="fa-solid fa-heart" className="text-sm text-white" />
                  </div>
                  <div className="text-sm font-semibold text-slate-800">No liked hostels yet</div>
                  <p className="text-xs text-slate-500">
                    Tap the heart icon on any hostel room to save it here for quick booking.
                  </p>
                </div>
              ) : (
                savedKeys.map(key => {
                  const [hostelId, roomId] = key.split(':');
                  const hostel = hostels.find(h => h.id === hostelId);
                  if (!hostel) {
                    return (
                      <div
                        key={key}
                        className="bg-white rounded-xl border border-slate-200 p-3 flex items-center justify-between text-xs text-slate-500"
                      >
                        <span>Loading liked room...</span>
                        <button onClick={() => handleRemoveSaved(key)} className="text-rose-600 font-medium">
                          Remove
                        </button>
                      </div>
                    );
                  }
                  const room = roomId ? hostel.rooms.find(r => r.id === roomId) : hostel.rooms[0];
                  const cover = pickRoomCardPhoto(hostel.photos, room, 0);
                  const title = formatPropertyCardTitle(hostel, room);
                  const rent = room ? room.rentUgx : Math.min(...hostel.rooms.map(r => r.rentUgx), 0);
                  const href = room
                    ? `/hostels/${hostel.id}?room=${encodeURIComponent(room.id)}`
                    : `/hostels/${hostel.id}`;

                  return (
                    <div
                      key={key}
                      className="bg-white rounded-2xl border border-slate-200 p-3 flex items-center gap-3 shadow-2xs"
                    >
                      <Link
                        href={href}
                        onClick={() => setOpen(false)}
                        className="w-16 h-16 rounded-xl overflow-hidden bg-slate-100 shrink-0"
                      >
                        {cover && <img src={cover.url} alt={title} className="w-full h-full object-cover" />}
                      </Link>

                      <div className="min-w-0 flex-1 space-y-1">
                        <Link
                          href={href}
                          onClick={() => setOpen(false)}
                          className="text-xs font-semibold text-slate-800 hover:text-[#0f3a98] line-clamp-2 leading-snug block"
                        >
                          {title}
                        </Link>
                        <div className="text-[11px] text-slate-500">{hostel.campus}</div>
                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <span className="text-xs font-bold text-[#0f3a98]">
                            {formatUGX(rent)} <span className="font-normal text-slate-400">/ Sem</span>
                          </span>
                          <Link
                            href={href}
                            onClick={() => setOpen(false)}
                            className="px-2.5 py-1 rounded-lg bg-[#0f3a98] hover:bg-[#0a2666] text-white text-[10px] font-semibold transition"
                          >
                            Book →
                          </Link>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveSaved(key)}
                        title="Remove from cart"
                        className="w-8 h-8 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center shrink-0 transition"
                      >
                        <FaIcon icon="fa-solid fa-trash-can" className="text-xs" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

