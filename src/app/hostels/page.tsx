'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import HostelCard from '@/components/HostelCard';
import AuthModal from '@/components/AuthModal';
import Footer from '@/components/Footer';
import FaIcon from '@/components/FaIcon';
import { Hostel } from '@/types';
import { INITIAL_HOSTELS } from '@/lib/data-store';
import { useAuth } from '@/lib/auth-context';
import { normalizeCampusName } from '@/lib/campus-gates';
import { getUniversityLabel, matchesUniversity } from '@/lib/universities';
import { expandHostelsToRoomCards } from '@/lib/utils';

type CategoryKey = 'all' | 'featured' | 'flash-bookings' | 'just-for-you' | 'custodians';

const CATEGORY_META: Record<CategoryKey, { title: string; subtitle: string; badge: string }> = {
  all: {
    title: 'All Hostels & Rooms',
    subtitle: 'Verified student hostels and rooms near your campus.',
    badge: 'All Listings',
  },
  featured: {
    title: 'Featured Hostels & Rooms',
    subtitle: 'Top-rated student rooms close to campus.',
    badge: 'Direct Custodian Verified',
  },
  'flash-bookings': {
    title: 'Flash Bookings',
    subtitle: 'Limited-time affordable rooms — book before they fill up.',
    badge: 'Flash Deals',
  },
  'just-for-you': {
    title: 'Just For You',
    subtitle: 'Hostels picked for your campus & budget.',
    badge: 'Campus Curated',
  },
  custodians: {
    title: 'Hostels Added by Custodians',
    subtitle: 'Direct listings from verified custodians — no broker.',
    badge: 'Self-Approach • Zero Brokers',
  },
};

function CategoryHostelsContent() {
  const { currentUser } = useAuth();
  const searchParams = useSearchParams();
  const router = useRouter();

  const rawCategory = (searchParams.get('category') || 'all').toLowerCase();
  const activeCategory: CategoryKey =
    rawCategory === 'featured' ||
    rawCategory === 'flash-bookings' ||
    rawCategory === 'just-for-you' ||
    rawCategory === 'custodians'
      ? rawCategory
      : 'all';
  const campusParam = searchParams.get('campus') || '';
  const lockedStudentCampus =
    currentUser?.role === 'student' ? normalizeCampusName(currentUser.university) : '';
  const effectiveCampus = lockedStudentCampus || campusParam;

  const [hostels, setHostels] = useState<Hostel[]>(INITIAL_HOSTELS);
  const [shortlist, setShortlist] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'recommended' | 'price_asc' | 'price_desc' | 'rating'>('recommended');
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  const shortlistStorageKey = currentUser?.id
    ? `hostel_connect_shortlist_${currentUser.id}`
    : 'hostel_connect_shortlist_guest';

  useEffect(() => {
    fetch('/api/v1/hostels', { cache: 'no-store' })
      .then(r => r.json())
      .then(data => {
        if (data.success && Array.isArray(data.hostels) && data.hostels.length > 0) {
          setHostels(data.hostels);
        }
      })
      .catch(() => {});

    const syncSaved = async () => {
      if (currentUser?.id) {
        try {
          const res = await fetch(`/api/v1/saved?userId=${encodeURIComponent(currentUser.id)}`, { cache: 'no-store' });
          const data = await res.json();
          if (data?.success && Array.isArray(data.saved)) {
            const keys = data.saved.map((s: any) => (s.roomId ? `${s.hostelId}:${s.roomId}` : s.hostelId));
            setShortlist(keys);
            return;
          }
        } catch {}
      }
      try {
        const saved = localStorage.getItem(shortlistStorageKey);
        if (saved) setShortlist(JSON.parse(saved));
      } catch {}
    };
    syncSaved();
  }, [currentUser?.id, shortlistStorageKey]);

  const handleToggleShortlist = (hostel: Hostel, room?: any) => {
    const saveKey = room ? `${hostel.id}:${room.id}` : hostel.id;
    setShortlist(prev => {
      const next = prev.includes(saveKey)
        ? prev.filter(id => id !== saveKey)
        : [...prev, saveKey];
      try {
        localStorage.setItem(shortlistStorageKey, JSON.stringify(next));
        window.dispatchEvent(new Event('hc_saved_updated'));
      } catch {}
      if (currentUser?.id) {
        fetch('/api/v1/saved', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: currentUser.id, hostelId: hostel.id, roomId: room?.id || '' }),
        }).catch(() => {});
      }
      return next;
    });
  };

  const hasFlashBookings = useMemo(() => {
    return hostels.some(h => {
      if (h.approvalStatus === 'pending' || h.approvalStatus === 'rejected') return false;
      if (effectiveCampus && !matchesUniversity(h.campus, effectiveCampus)) {
        return false;
      }
      return h.rooms?.some(r => r.rentUgx >= 300000 && r.rentUgx <= 600000);
    });
  }, [hostels, effectiveCampus]);

  const categoryHostels = useMemo(() => {
    return hostels.filter(h => {
      if (h.approvalStatus === 'pending' || h.approvalStatus === 'rejected') return false;

      if (effectiveCampus && !matchesUniversity(h.campus, effectiveCampus)) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          h.name.toLowerCase().includes(q) ||
          h.area.toLowerCase().includes(q) ||
          h.campus.toLowerCase().includes(q);
        if (!match) return false;
      }

      if (activeCategory === 'featured') return h.ratingAvg >= 4.5;
      if (activeCategory === 'flash-bookings') {
        return h.rooms?.some(r => r.rentUgx >= 300000 && r.rentUgx <= 600000);
      }
      if (activeCategory === 'just-for-you') return h.status !== 'claimed';
      if (activeCategory === 'custodians') return h.status === 'claimed';
      return true;
    });
  }, [hostels, activeCategory, effectiveCampus, searchQuery]);

  const roomCards = useMemo(() => {
    let cards = expandHostelsToRoomCards(categoryHostels);
    if (activeCategory === 'flash-bookings') {
      cards = cards.filter(c => c.room && c.room.rentUgx >= 300000 && c.room.rentUgx <= 600000);
    }

    if (sortBy === 'price_asc') {
      cards.sort((a, b) => (a.room?.rentUgx ?? Infinity) - (b.room?.rentUgx ?? Infinity));
    } else if (sortBy === 'price_desc') {
      cards.sort((a, b) => (b.room?.rentUgx ?? 0) - (a.room?.rentUgx ?? 0));
    } else if (sortBy === 'rating' || activeCategory === 'featured') {
      cards.sort((a, b) => (b.hostel.ratingAvg || 0) - (a.hostel.ratingAvg || 0));
    } else if (activeCategory === 'flash-bookings') {
      cards.sort((a, b) => (a.room?.rentUgx ?? Infinity) - (b.room?.rentUgx ?? Infinity));
    }
    return cards;
  }, [categoryHostels, activeCategory, sortBy]);

  const meta = CATEGORY_META[activeCategory];

  const handleCategorySwitch = (key: CategoryKey) => {
    const params = new URLSearchParams();
    if (key !== 'all') params.set('category', key);
    if (effectiveCampus) params.set('campus', effectiveCampus);
    const qs = params.toString();
    router.push(qs ? `/hostels?${qs}` : '/hostels');
  };

  return (
    <div className="min-h-screen bg-[#f7f8fc] flex flex-col font-sans">
      <Navbar
        onOpenAuth={(mode) => {
          setAuthMode(mode || 'login');
          setIsAuthOpen(true);
        }}
      />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 space-y-5">
        {/* Back button + Category Header */}
        <div className="space-y-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 hover:text-[#0f3a98] bg-white border border-slate-200 px-3.5 py-1.5 rounded-lg transition shadow-2xs"
          >
            <FaIcon icon="fa-solid fa-arrow-left" className="text-xs text-[#0f3a98]" />
            <span>Back to Home</span>
          </Link>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="text-center md:text-left flex flex-col items-center md:items-start">
              <h1 className="text-[24px] sm:text-[28px] font-semibold text-[#0f3a98] tracking-tight leading-tight">
                {effectiveCampus ? `${meta.title} • ${getUniversityLabel(effectiveCampus)}` : meta.title}
              </h1>
              <p className="text-[13px] sm:text-[14px] text-slate-500 font-normal mt-1.5 max-w-md text-center md:text-left leading-snug">
                {meta.subtitle}
              </p>
            </div>

            {/* Quick Search + Price Sort */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto shrink-0">
              <div className="relative w-full sm:w-64">
                <FaIcon icon="fa-solid fa-magnifying-glass" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by hostel, area..."
                  className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0f3a98]"
                />
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'recommended' | 'price_asc' | 'price_desc' | 'rating')}
                aria-label="Sort hostels by price"
                className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-[#0f3a98] focus:outline-none focus:ring-2 focus:ring-[#0f3a98] cursor-pointer"
              >
                <option value="recommended">Sort: Recommended</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Top Rated</option>
              </select>
            </div>
          </div>

          {/* Category Switcher Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {(
              [
                { key: 'all', label: 'All Hostels' },
                { key: 'featured', label: 'Featured' },
                ...(hasFlashBookings ? [{ key: 'flash-bookings' as CategoryKey, label: 'Flash Bookings' }] : []),
                { key: 'just-for-you', label: 'Just For You' },
                { key: 'custodians', label: 'Added by Custodians' },
              ] as { key: CategoryKey; label: string }[]
            ).map(tab => {
              const active = activeCategory === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => handleCategorySwitch(tab.key)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition shrink-0 ${
                    active
                      ? 'bg-[#0f3a98] text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:border-[#0f3a98] hover:text-[#0f3a98]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Grid of Hostels */}
        {roomCards.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
            <FaIcon icon="fa-solid fa-hotel" className="text-4xl text-slate-300 mx-auto" />
            <h3 className="font-medium text-slate-800 text-base">No hostels found in this category</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Try clearing your search or switching to another category above.
            </p>
            <button
              onClick={() => {
                setSearchQuery('');
                handleCategorySwitch('all');
              }}
              className="px-4 py-2 rounded-xl bg-[#0f3a98] text-white text-xs font-medium inline-flex items-center gap-1.5"
            >
              <FaIcon icon="fa-solid fa-rotate-left" className="text-xs" />
              <span>View All Hostels</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {roomCards.map(entry => (
              <HostelCard
                key={entry.cardKey}
                hostel={entry.hostel}
                room={entry.room}
                roomIndex={entry.roomIndex}
                fullWidth
                isShortlisted={shortlist.includes(entry.room ? `${entry.hostel.id}:${entry.room.id}` : entry.hostel.id)}
                onToggleShortlist={handleToggleShortlist}
              />
            ))}
          </div>
        )}
      </main>

      <AuthModal
        isOpen={isAuthOpen}
        initialMode={authMode}
        onClose={() => setIsAuthOpen(false)}
      />

      <Footer />
    </div>
  );
}

export default function CategoryHostelsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f7f8fc] flex items-center justify-center text-sm text-slate-500">
          Loading hostels...
        </div>
      }
    >
      <CategoryHostelsContent />
    </Suspense>
  );
}

