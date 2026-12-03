'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { Hostel } from '@/types';
import { formatPropertyCardTitle, formatUGX, pickRoomCardPhoto } from '@/lib/utils';
import FaIcon from './FaIcon';

export default function SavedHostelsCart() {
  const { currentUser } = useAuth();
  const [savedKeys, setSavedKeys] = useState<string[]>([]);
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [open, setOpen] = useState(false);

  const storageKey = currentUser?.id
    ? `hostel_connect_shortlist_${currentUser.id}`
    : 'hostel_connect_shortlist_guest';

  const loadSaved = useCallback(async () => {
    let localKeys: string[] = [];
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) localKeys = parsed;
      }
    } catch {}

    if (currentUser?.id) {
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
            localStorage.setItem(storageKey, JSON.stringify(serverKeys));
          } catch {}
          return;
        }
      } catch {}
    }

    setSavedKeys(localKeys);
  }, [currentUser?.id, storageKey]);

  useEffect(() => {
    loadSaved();
    const onUpdate = () => loadSaved();
    window.addEventListener('hc_saved_updated', onUpdate);
    return () => window.removeEventListener('hc_saved_updated', onUpdate);
  }, [loadSaved]);

  useEffect(() => {
    if (open && hostels.length === 0) {
      fetch('/api/v1/hostels', { cache: 'no-store' })
        .then(r => r.json())
        .then(data => {
          if (data?.success && Array.isArray(data.hostels)) {
            setHostels(data.hostels);
          }
        })
        .catch(() => {});
    }
  }, [open, hostels.length]);

  const handleRemove = async (key: string) => {
    const [hostelId, roomId] = key.split(':');
    const next = savedKeys.filter(k => k !== key);
    setSavedKeys(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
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

  if (savedKeys.length === 0) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="My Liked Hostels"
        className="relative inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-semibold transition active:scale-95 shrink-0"
      >
        <FaIcon icon="fa-solid fa-heart" className="text-xs text-rose-600" />
        <span className="hidden sm:inline">Saved</span>
        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
          {savedKeys.length}
        </span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 max-h-[85vh] flex flex-col overflow-hidden font-sans">
            <div className="px-5 py-4 bg-[#0f3a98] text-white flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center text-rose-600 shadow-xs">
                  <FaIcon icon="fa-solid fa-heart" className="text-sm text-rose-600" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-semibold leading-tight">Saved Hostels &amp; Rooms</h3>
                  <p className="text-[11px] text-blue-200">Synced to your account across devices</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-8 h-8 rounded-full bg-white hover:bg-blue-50 text-[#0f3a98] flex items-center justify-center shadow-xs transition"
                aria-label="Close saved hostels"
              >
                <FaIcon icon="fa-solid fa-xmark" className="text-xs text-[#0f3a98]" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-2.5 flex-1 bg-[#f8fafc]">
              {savedKeys.map(key => {
                const [hostelId, roomId] = key.split(':');
                const hostel = hostels.find(h => h.id === hostelId);
                if (!hostel) {
                  return (
                    <div key={key} className="bg-white rounded-xl border border-slate-200 p-3 flex items-center justify-between text-xs text-slate-500">
                      <span>Loading saved room...</span>
                      <button onClick={() => handleRemove(key)} className="text-rose-600 font-medium">
                        Remove
                      </button>
                    </div>
                  );
                }
                const room = roomId ? hostel.rooms.find(r => r.id === roomId) : hostel.rooms[0];
                const cover = pickRoomCardPhoto(hostel.photos, room, 0);
                const title = formatPropertyCardTitle(hostel, room);
                const rent = room ? room.rentUgx : Math.min(...hostel.rooms.map(r => r.rentUgx), 0);
                const href = room ? `/hostels/${hostel.id}?room=${encodeURIComponent(room.id)}` : `/hostels/${hostel.id}`;

                return (
                  <div
                    key={key}
                    className="bg-white rounded-2xl border border-slate-200 p-2.5 flex items-center gap-3 shadow-2xs"
                  >
                    <Link
                      href={href}
                      onClick={() => setOpen(false)}
                      className="w-16 h-16 rounded-xl overflow-hidden bg-slate-100 shrink-0"
                    >
                      {cover && <img src={cover.url} alt={title} className="w-full h-full object-cover" />}
                    </Link>

                    <Link
                      href={href}
                      onClick={() => setOpen(false)}
                      className="min-w-0 flex-1"
                    >
                      <div className="text-xs font-semibold text-slate-800 hover:text-[#0f3a98] line-clamp-2 leading-snug">
                        {title}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{hostel.campus}</div>
                      <div className="text-xs font-bold text-[#0f3a98] mt-0.5">
                        {formatUGX(rent)} <span className="font-normal text-slate-400">/ Sem</span>
                      </div>
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleRemove(key)}
                      title="Remove from saved"
                      className="w-8 h-8 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center shrink-0 transition"
                    >
                      <FaIcon icon="fa-solid fa-trash-can" className="text-xs" />
                    </button>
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

