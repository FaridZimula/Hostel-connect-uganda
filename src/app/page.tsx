'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import HostelCard from '@/components/HostelCard';
import FilterBar, { FilterState } from '@/components/FilterBar';
import ContactModal from '@/components/ContactModal';
import CompareModal from '@/components/CompareModal';
import AuthModal from '@/components/AuthModal';
import Footer from '@/components/Footer';
import UniMarketCarousel from '@/components/UniMarketCarousel';
import HeroCarousel from '@/components/HeroCarousel';
import { Hostel, Offer, RoomType } from '@/types';
import { INITIAL_HOSTELS } from '@/lib/data-store';
import { useAuth } from '@/lib/auth-context';
import { expandHostelsToRoomCards, formatUGX, matchesIndividualRoomType, matchesRoomTypeFilter } from '@/lib/utils';
import { findNearestCampus, haversineDistanceKm, normalizeCampusName } from '@/lib/campus-gates';
import { getUniversityLabel, matchesUniversity } from '@/lib/universities';
import FaIcon from '@/components/FaIcon';

export default function HomePage() {
  const { currentUser } = useAuth();
  
  // Data states - Initialize with verified dummy dataset for instant paint with zero empty flash
  const [hostels, setHostels] = useState<Hostel[]>(INITIAL_HOSTELS);
  const [loading, setLoading] = useState(false);

  // Shortlist & Compare states
  const [shortlist, setShortlist] = useState<string[]>([]);
  const [compareList, setCompareList] = useState<string[]>([]);
  
  // Modals
  const [activeHostelForContact, setActiveHostelForContact] = useState<Hostel | null>(null);
  const [activeOffers, setActiveOffers] = useState<Offer[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [detectedLocationLabel, setDetectedLocationLabel] = useState<string | null>(null);
  const appliedUserCampusRef = useRef<string>('');

  // Filter state
  const [filters, setFilters] = useState<FilterState>({
    q: '',
    campus: '',
    area: '',
    roomType: '',
    minPrice: 0,
    maxPrice: 3000000,
    gender: '',
    amenities: [],
    sort: 'relevance'
  });

  // When signed in as a student with a university, strictly lock displayed hostels to their university.
  // GPS location detection ("Near Me") only applies before signing into a student account.
  const lockedStudentCampus = useMemo(() => {
    if (currentUser?.role !== 'student') return '';
    return normalizeCampusName(currentUser.university);
  }, [currentUser?.role, currentUser?.university]);

  const effectiveCampus = lockedStudentCampus || filters.campus;

  useEffect(() => {
    const userCampus = normalizeCampusName(currentUser?.university);
    const userKey = `${currentUser?.id || ''}:${currentUser?.role || ''}:${userCampus}`;

    if (appliedUserCampusRef.current === userKey) return;
    appliedUserCampusRef.current = userKey;

    if (currentUser?.role === 'student' && userCampus) {
      setUserCoords(null);
      setDetectedLocationLabel(null);
      setFilters(prev => ({ ...prev, campus: userCampus }));
    } else if (!currentUser) {
      setFilters(prev => ({ ...prev, campus: '' }));
    } else if (userCampus) {
      setFilters(prev => ({ ...prev, campus: userCampus }));
    }
  }, [currentUser?.id, currentUser?.role, currentUser?.university]);

  const handleDetectLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setToastMessage('Location detection is not supported on this browser.');
      setTimeout(() => setToastMessage(null), 4000);
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        const { latitude, longitude } = pos.coords;
        const nearest = findNearestCampus(latitude, longitude);
        setUserCoords({ lat: latitude, lng: longitude });
        setFilters(prev => ({ ...prev, campus: nearest.campus }));
        setDetectedLocationLabel(
          `Nearest university: ${nearest.campus} (${nearest.distanceKm} km from your location)`
        );
        setToastMessage(
          `Showing hostels near ${nearest.campus} (${nearest.distanceKm} km)`
        );
        setTimeout(() => setToastMessage(null), 4500);
        setLocating(false);
      },
      () => {
        setLocating(false);
        setToastMessage('Could not access your location. Please allow location permission in your browser.');
        setTimeout(() => setToastMessage(null), 4500);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const loadHostels = async () => {
    try {
      const res = await fetch('/api/v1/hostels', { cache: 'no-store' });
      const data = await res.json();
      if (data.success && Array.isArray(data.hostels)) {
        setHostels(data.hostels);
      }
    } catch (e) {
      console.error('Failed to load hostels from database', e);
    } finally {
      setLoading(false);
    }
  };

  const shortlistStorageKey = currentUser?.id
    ? `hostel_connect_shortlist_${currentUser.id}`
    : 'hostel_connect_shortlist_guest';

  useEffect(() => {
    const syncShortlist = async () => {
      if (currentUser?.id) {
        try {
          const res = await fetch(`/api/v1/saved?userId=${encodeURIComponent(currentUser.id)}`, {
            cache: 'no-store',
          });
          const data = await res.json();
          if (data?.success && Array.isArray(data.saved)) {
            const keys = data.saved.map((s: any) =>
              s.roomId ? `${s.hostelId}:${s.roomId}` : s.hostelId
            );
            setShortlist(keys);
            try {
              localStorage.setItem(shortlistStorageKey, JSON.stringify(keys));
            } catch {}
            return;
          }
        } catch {}
      }
      const saved = localStorage.getItem(shortlistStorageKey);
      if (saved) {
        try {
          setShortlist(JSON.parse(saved));
        } catch {}
      } else {
        setShortlist([]);
      }
    };

    syncShortlist();
    window.addEventListener('hc_saved_updated', syncShortlist);
    return () => window.removeEventListener('hc_saved_updated', syncShortlist);
  }, [currentUser?.id, shortlistStorageKey]);

  useEffect(() => {
    loadHostels();

    const params = new URLSearchParams(window.location.search);
    const authOk = params.get('auth');
    const authErr = params.get('auth_error');
    if (authOk === 'google_success') {
      setToastMessage('Signed in with Google! Welcome to Hostel Connect Uganda.');
      setTimeout(() => setToastMessage(null), 4000);
      window.history.replaceState({}, '', window.location.pathname);
    } else if (authErr) {
      const errMap: Record<string, string> = {
        account_suspended: 'Your account has been suspended. Please contact us on WhatsApp at 0793919128.',
        google_not_configured: 'Google Sign-In is not configured yet in environment variables.',
        google_cancelled: 'Google Sign-In was cancelled.',
        token_exchange_failed: 'Google token exchange failed (check GOOGLE_CLIENT_SECRET & GOOGLE_REDIRECT_URI in Vercel).',
        invalid_state: 'Google Sign-In session expired. Please try again.',
        oauth_failed: 'Database or OAuth error during sign-in. Check DATABASE_URL in Vercel.',
      };
      setToastMessage(errMap[authErr] || `Google Sign-In failed (${authErr}). Please try again.`);
      setTimeout(() => setToastMessage(null), 7000);
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  const handleToggleShortlist = (hostel: Hostel, room?: RoomType) => {
    const saveKey = room ? `${hostel.id}:${room.id}` : hostel.id;
    setShortlist(prev => {
      const exists = prev.includes(saveKey);
      const next = exists ? prev.filter(id => id !== saveKey) : [...prev, saveKey];
      try {
        localStorage.setItem(shortlistStorageKey, JSON.stringify(next));
        window.dispatchEvent(new Event('hc_saved_updated'));
      } catch {}

      setToastMessage(exists ? 'Removed from Cart' : 'Added to Cart — view anytime at the top');
      setTimeout(() => setToastMessage(null), 3500);

      if (currentUser?.id) {
        fetch('/api/v1/saved', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: currentUser.id,
            hostelId: hostel.id,
            roomId: room?.id || '',
          }),
        }).catch(() => {});

        if (!exists) {
          fetch('/api/v1/leads', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              studentId: currentUser.id,
              studentName: currentUser.name,
              hostelId: hostel.id,
              type: 'save'
            })
          }).catch(() => {});
        }
      }
      return next;
    });
  };

  const handleToggleCompare = (hostel: Hostel) => {
    setCompareList(prev => {
      if (prev.includes(hostel.id)) {
        return prev.filter(id => id !== hostel.id);
      }
      if (prev.length >= 3) {
        alert('You can compare a maximum of 3 hostels at once (FR-2.7).');
        return prev;
      }
      return [...prev, hostel.id];
    });
  };

  const handleContactClick = async (hostel: Hostel) => {
    setActiveOffers([]);
    setActiveHostelForContact(hostel);
    try {
      const res = await fetch(`/api/v1/hostels/${hostel.id}`);
      const data = await res.json();
      if (data.success) {
        setActiveOffers(data.offers);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const filteredHostels = useMemo(() => {
    return hostels.filter(h => {
      if (filters.q) {
        const query = filters.q.toLowerCase();
        const matches =
          h.name.toLowerCase().includes(query) ||
          h.area.toLowerCase().includes(query) ||
          h.campus.toLowerCase().includes(query) ||
          h.description.toLowerCase().includes(query);
        if (!matches) return false;
      }

      if (effectiveCampus && !matchesUniversity(h.campus, effectiveCampus)) {
        return false;
      }

      if (filters.gender && h.genderPolicy !== filters.gender) {
        return false;
      }

      if (filters.amenities.length > 0) {
        const hasAll = filters.amenities.every(a => h.amenities.includes(a));
        if (!hasAll) return false;
      }

      if (h.rooms && h.rooms.length > 0) {
        if (filters.roomType && !matchesRoomTypeFilter(h.rooms, filters.roomType)) {
          return false;
        }
        const matchingRooms = h.rooms.filter(r => {
          const matchesType = matchesIndividualRoomType(r, filters.roomType);
          const matchesPrice = r.rentUgx <= filters.maxPrice;
          return matchesType && matchesPrice;
        });
        if (matchingRooms.length === 0) return false;
      } else if (filters.roomType) {
        return false;
      }

      return true;
    }).sort((a, b) => {
      if (filters.sort === 'price_asc') {
        const minA = Math.min(...a.rooms.map(r => r.rentUgx), Infinity);
        const minB = Math.min(...b.rooms.map(r => r.rentUgx), Infinity);
        return minA - minB;
      }
      if (filters.sort === 'price_desc') {
        const minA = Math.min(...a.rooms.map(r => r.rentUgx), 0);
        const minB = Math.min(...b.rooms.map(r => r.rentUgx), 0);
        return minB - minA;
      }
      if (filters.sort === 'rating') {
        return b.ratingAvg - a.ratingAvg;
      }
      if (!lockedStudentCampus && userCoords) {
        const distA = haversineDistanceKm(userCoords.lat, userCoords.lng, a.lat, a.lng);
        const distB = haversineDistanceKm(userCoords.lat, userCoords.lng, b.lat, b.lng);
        return distA - distB;
      }
      return 0;
    });
  }, [hostels, filters, effectiveCampus, lockedStudentCampus, userCoords]);

  // Split into broker-guided & custodian-added room cards (Single and Double get separate cards per hostel)
  const campusBrokerHostels = useMemo(() => {
    return filteredHostels.filter(h => h.status !== 'claimed');
  }, [filteredHostels]);

  const custodianAddedHostels = useMemo(() => {
    return filteredHostels.filter(h => h.status === 'claimed');
  }, [filteredHostels]);

  const campusBrokerRoomCards = useMemo(() => {
    const cards = expandHostelsToRoomCards(campusBrokerHostels, {
      roomType: filters.roomType,
      maxPrice: filters.maxPrice,
    });
    if (filters.sort === 'price_asc') {
      cards.sort((a, b) => (a.room?.rentUgx ?? Infinity) - (b.room?.rentUgx ?? Infinity));
    } else if (filters.sort === 'price_desc') {
      cards.sort((a, b) => (b.room?.rentUgx ?? 0) - (a.room?.rentUgx ?? 0));
    }
    return cards;
  }, [campusBrokerHostels, filters.roomType, filters.maxPrice, filters.sort]);

  const custodianAddedRoomCards = useMemo(() => {
    const cards = expandHostelsToRoomCards(custodianAddedHostels, {
      roomType: filters.roomType,
      maxPrice: filters.maxPrice,
    });
    if (filters.sort === 'price_asc') {
      cards.sort((a, b) => (a.room?.rentUgx ?? Infinity) - (b.room?.rentUgx ?? Infinity));
    } else if (filters.sort === 'price_desc') {
      cards.sort((a, b) => (b.room?.rentUgx ?? 0) - (a.room?.rentUgx ?? 0));
    }
    return cards;
  }, [custodianAddedHostels, filters.roomType, filters.maxPrice, filters.sort]);

  const compareHostels = useMemo(() => {
    return hostels.filter(h => compareList.includes(h.id));
  }, [hostels, compareList]);

  // Featured Rooms Selection
  const featuredRooms = useMemo(() => {
    const list: Array<{
      roomId: string;
      roomName: string;
      roomType: RoomType['type'];
      rentUgx: number;
      roomsAvailable: number;
      hostel: Hostel;
      photoUrl: string;
    }> = [];

    const sourceHostels = (effectiveCampus
      ? hostels.filter(h => matchesUniversity(h.campus, effectiveCampus))
      : hostels
    ).filter(h => h.ratingAvg >= 4.5 && (h.approvalStatus || 'approved') === 'approved');

    sourceHostels.forEach(h => {
      if (h.rooms && h.rooms.length > 0) {
        if (filters.roomType && !matchesRoomTypeFilter(h.rooms, filters.roomType)) {
          return;
        }
        const room =
          (filters.roomType
            ? h.rooms.find(r => r.roomsAvailable > 0 && matchesIndividualRoomType(r, filters.roomType)) ||
              h.rooms.find(r => matchesIndividualRoomType(r, filters.roomType))
            : h.rooms.find(r => r.roomsAvailable > 0 && r.type.includes('single')) || h.rooms[0]);
        if (room) {
          const photo = h.photos.find(p => !p.isCover)?.url || h.photos[0]?.url;
          list.push({
            roomId: room.id,
            roomName: room.name,
            roomType: room.type,
            rentUgx: room.rentUgx,
            roomsAvailable: room.roomsAvailable,
            hostel: h,
            photoUrl: photo
          });
        }
      }
    });

    if (filters.sort === 'price_asc') {
      list.sort((a, b) => a.rentUgx - b.rentUgx);
    } else if (filters.sort === 'price_desc') {
      list.sort((a, b) => b.rentUgx - a.rentUgx);
    } else if (filters.sort === 'rating') {
      list.sort((a, b) => (b.hostel.ratingAvg || 0) - (a.hostel.ratingAvg || 0));
    }

    return list.slice(0, 12);
  }, [hostels, filters.roomType, filters.sort, effectiveCampus]);

  // Flash Bookings Selection (Low-budget hostels UGX 300,000 - 600,000; section auto-hides if empty!)
  const flashBookingCards = useMemo(() => {
    const budgetHostels = filteredHostels.filter(
      h =>
        (h.approvalStatus || 'approved') === 'approved' &&
        h.rooms?.some(r => r.rentUgx >= 300000 && r.rentUgx <= 600000)
    );
    const cards = expandHostelsToRoomCards(budgetHostels, {
      roomType: filters.roomType,
      maxPrice: Math.min(filters.maxPrice, 600000),
    }).filter(entry => entry.room && entry.room.rentUgx >= 300000 && entry.room.rentUgx <= 600000);

    if (filters.sort === 'price_asc') {
      cards.sort((a, b) => (a.room?.rentUgx ?? Infinity) - (b.room?.rentUgx ?? Infinity));
    } else if (filters.sort === 'price_desc') {
      cards.sort((a, b) => (b.room?.rentUgx ?? 0) - (a.room?.rentUgx ?? 0));
    }
    return cards;
  }, [filteredHostels, filters.roomType, filters.maxPrice, filters.sort]);

  return (
    <div className="min-h-screen flex flex-col font-sans">
      <Navbar
        onOpenAuth={(mode) => {
          setAuthMode(mode || 'login');
          setIsAuthOpen(true);
        }}
        shortlistCount={compareList.length}
        onOpenCompare={() => setIsCompareOpen(true)}
      />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        
        {/* Hero Section (3-Slider Carousel with identical landscape aspect ratio, ready for custom flyers) */}
        <HeroCarousel />

        {/* Filter & Search Bar */}
        <FilterBar
          filters={{ ...filters, campus: effectiveCampus }}
          onChange={next => {
            const safeCampus = lockedStudentCampus || next.campus;
            if (safeCampus !== filters.campus) {
              setDetectedLocationLabel(null);
            }
            setFilters({ ...next, campus: safeCampus });
          }}
          onReset={() => {
            setDetectedLocationLabel(null);
            setUserCoords(null);
            setFilters({
              q: '',
              campus: lockedStudentCampus || '',
              area: '',
              roomType: '',
              minPrice: 0,
              maxPrice: 3000000,
              gender: '',
              amenities: [],
              sort: 'relevance'
            });
          }}
          totalResults={filteredHostels.length}
          lockedCampus={lockedStudentCampus || undefined}
          onDetectLocation={lockedStudentCampus ? undefined : handleDetectLocation}
          locating={locating}
          detectedLocationLabel={lockedStudentCampus ? null : detectedLocationLabel}
        />

        {/* Featured Rooms Section */}
        {featuredRooms.length > 0 && !filters.q && (
          <div id="featured-rooms" className="space-y-3 pt-2">
            {/* Modern Section Header */}
            <div className="flex flex-col items-center text-center sm:flex-row sm:items-center sm:justify-between sm:text-left gap-2.5 sm:gap-3">
              <div className="min-w-0 flex flex-col items-center sm:items-start">
                <h2 className="text-[19px] sm:text-[21px] font-semibold text-[#0f3a98] tracking-tight text-center sm:text-left leading-tight">
                  Featured Hostels & Rooms
                </h2>
                <p className="text-[13px] sm:text-[14px] text-slate-500 font-normal mt-1 max-w-md text-center sm:text-left leading-snug">
                  Top-rated student rooms close to campus
                </p>
              </div>

              {/* Action Buttons: View All blue button */}
              <div className="flex items-center justify-center sm:justify-end gap-2 shrink-0">
                <Link
                  href={effectiveCampus ? `/hostels?category=featured&campus=${encodeURIComponent(effectiveCampus)}` : '/hostels?category=featured'}
                  className="inline-flex items-center justify-center gap-1.5 text-xs text-white font-medium bg-[#0f3a98] hover:bg-[#0a2666] px-4 py-1.5 rounded-full shrink-0 border border-[#0a2666] shadow-xs transition active:scale-95 whitespace-nowrap"
                >
                  <span>View All</span>
                  <FaIcon icon="fa-solid fa-arrow-right" className="text-[10px] text-[#ffbe00]" />
                </Link>
              </div>
            </div>

            {/* Featured Rooms Horizontal Line */}
            <div className="flex overflow-x-auto gap-4 pb-4 pt-1 px-1 sm:px-0 scroll-smooth snap-x snap-mandatory">
              {featuredRooms.map(item => {
                const roomObj = item.hostel.rooms.find(r => r.id === item.roomId) || {
                  id: item.roomId,
                  hostelId: item.hostel.id,
                  name: item.roomName,
                  type: item.roomType as RoomType['type'],
                  rentUgx: item.rentUgx,
                  roomsTotal: 10,
                  roomsAvailable: item.roomsAvailable,
                  updatedAt: '',
                  updatedBy: ''
                };
                return (
                  <HostelCard
                    key={`featured_${item.roomId}`}
                    hostel={item.hostel}
                    room={roomObj}
                    isShortlisted={shortlist.includes(`${item.hostel.id}:${roomObj.id}`)}
                    onToggleShortlist={handleToggleShortlist}
                  />
                );
              })}
            </div>
          </div>
        )}

        {/* Flash Bookings Section (UGX 300k - 600k; completely hidden if no hostels qualify) */}
        {flashBookingCards.length > 0 && !filters.q && (
          <div id="flash-bookings" className="space-y-3 pt-2">
            <div className="flex flex-col items-center text-center sm:flex-row sm:items-center sm:justify-between sm:text-left gap-2.5 sm:gap-3">
              <div className="min-w-0 flex flex-col items-center sm:items-start">
                <h2 className="text-[19px] sm:text-[21px] font-semibold text-[#0f3a98] tracking-tight text-center sm:text-left leading-tight">
                  {effectiveCampus ? `Flash Bookings • ${getUniversityLabel(effectiveCampus)}` : 'Flash Bookings'}
                </h2>
                <p className="text-[13px] sm:text-[14px] text-slate-500 font-normal mt-1 max-w-md text-center sm:text-left leading-snug">
                  Limited-time affordable rooms — book before they fill up
                </p>
              </div>

              <div className="flex items-center justify-center sm:justify-end gap-2 shrink-0">
                <Link
                  href={effectiveCampus ? `/hostels?category=flash-bookings&campus=${encodeURIComponent(effectiveCampus)}` : '/hostels?category=flash-bookings'}
                  className="inline-flex items-center justify-center gap-1.5 text-xs text-white font-medium bg-[#0f3a98] hover:bg-[#0a2666] px-4 py-1.5 rounded-full shrink-0 border border-[#0a2666] shadow-xs transition active:scale-95 whitespace-nowrap"
                >
                  <span>View All</span>
                  <FaIcon icon="fa-solid fa-arrow-right" className="text-[10px] text-[#ffbe00]" />
                </Link>
              </div>
            </div>

            <div className="flex overflow-x-auto gap-4 pb-4 pt-1 px-1 sm:px-0 scroll-smooth snap-x snap-mandatory">
              {flashBookingCards.map(entry => (
                <HostelCard
                  key={`flash_${entry.cardKey}`}
                  hostel={entry.hostel}
                  room={entry.room}
                  roomIndex={entry.roomIndex}
                  isShortlisted={shortlist.includes(entry.room ? `${entry.hostel.id}:${entry.room.id}` : entry.hostel.id)}
                  onToggleShortlist={handleToggleShortlist}
                />
              ))}
            </div>
          </div>
        )}

        {/* Uni Market Business Flyers Showcase (Slow Automated Landscape Flyers) */}
        {!filters.q && (
          <UniMarketCarousel />
        )}

        {/* Hostel List: All Ugandan Campuses (Broker-Guided Hostels) */}
        {(loading || campusBrokerRoomCards.length > 0 || filteredHostels.length === 0) && (
          <div id="explore">
            <div className="flex flex-col items-center text-center sm:flex-row sm:items-center sm:justify-between sm:text-left gap-2.5 sm:gap-3 mb-4">
              <div className="min-w-0 flex flex-col items-center sm:items-start">
                <h2 className="text-[19px] sm:text-[21px] font-semibold text-[#0f3a98] tracking-tight text-center sm:text-left leading-tight">
                  {effectiveCampus ? `Just For You • ${getUniversityLabel(effectiveCampus)}` : 'Just For You'}
                </h2>
                <p className="text-[13px] sm:text-[14px] text-slate-500 font-normal mt-1 max-w-md text-center sm:text-left leading-snug">
                  Hostels picked for your campus &amp; budget
                </p>
              </div>

              <div className="flex items-center justify-center sm:justify-end gap-2 shrink-0 flex-wrap">
                <Link
                  href={effectiveCampus ? `/hostels?category=just-for-you&campus=${encodeURIComponent(effectiveCampus)}` : '/hostels?category=just-for-you'}
                  className="inline-flex items-center justify-center gap-1.5 text-xs text-white font-medium bg-[#0f3a98] hover:bg-[#0a2666] px-4 py-1.5 rounded-full shrink-0 border border-[#0a2666] shadow-xs transition active:scale-95 whitespace-nowrap"
                >
                  <span>View All</span>
                  <FaIcon icon="fa-solid fa-arrow-right" className="text-[10px] text-[#ffbe00]" />
                </Link>

                {compareList.length > 0 && (
                  <button
                    onClick={() => setIsCompareOpen(true)}
                    className="px-3.5 py-1.5 rounded-xl bg-[#e8effc] text-[#0f3a98] text-xs font-medium flex items-center gap-2 border border-[#0f3a98] transition shadow-2xs hover:bg-blue-100"
                  >
                    <FaIcon icon="fa-solid fa-layer-group" className="text-xs text-[#ffbe00]" />
                    Compare ({compareList.length}/3)
                  </button>
                )}
              </div>
            </div>

            {loading ? (
              <div className="flex overflow-x-auto gap-4 pb-4 pt-1 px-1 sm:px-0 scroll-smooth snap-x snap-mandatory">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="h-[290px] w-[250px] sm:w-[270px] shrink-0 rounded-2xl bg-slate-200 animate-pulse" />
                ))}
              </div>
            ) : filteredHostels.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
                <FaIcon icon="fa-solid fa-hotel" className="text-4xl text-slate-300 mx-auto" />
                <h3 className="font-medium text-slate-800 text-base">No hostels found</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto font-medium">
                  Try widening your price range or clearing some amenity filters to see more results.
                </p>
                <button
                  onClick={() => setFilters({
                    q: '',
                    campus: lockedStudentCampus || '',
                    area: '',
                    roomType: '',
                    minPrice: 0,
                    maxPrice: 3000000,
                    gender: '',
                    amenities: [],
                    sort: 'relevance'
                  })}
                  className="px-4 py-2 rounded-lg bg-[#0f3a98] text-white text-xs font-medium flex items-center gap-1.5 mx-auto"
                >
                  <FaIcon icon="fa-solid fa-rotate-left" className="text-xs" />
                  Clear all filters
                </button>
              </div>
            ) : (
              <div className="flex overflow-x-auto gap-4 pb-4 pt-1 px-1 sm:px-0 scroll-smooth snap-x snap-mandatory">
                {campusBrokerRoomCards.map(entry => (
                  <HostelCard
                    key={entry.cardKey}
                    hostel={entry.hostel}
                    room={entry.room}
                    roomIndex={entry.roomIndex}
                    isShortlisted={shortlist.includes(entry.room ? `${entry.hostel.id}:${entry.room.id}` : entry.hostel.id)}
                    onToggleShortlist={handleToggleShortlist}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Hostels Added by Custodians (Below All Ugandan Campuses) */}
        {(loading || custodianAddedRoomCards.length > 0) && (
          <div id="custodian-hostels" className="pt-2">
            <div className="flex flex-col items-center text-center sm:flex-row sm:items-center sm:justify-between sm:text-left gap-2.5 sm:gap-3 mb-4">
              <div className="min-w-0 flex flex-col items-center sm:items-start">
                <h2 className="text-[19px] sm:text-[21px] font-semibold text-[#0f3a98] tracking-tight text-center sm:text-left leading-tight">
                  Hostels Added by Custodians
                </h2>
                <p className="text-[13px] sm:text-[14px] text-slate-500 font-normal mt-1 max-w-md text-center sm:text-left leading-snug">
                  Direct listings from verified custodians — no broker
                </p>
              </div>

              {/* Action Buttons: View All blue button */}
              <div className="flex items-center justify-center sm:justify-end gap-2 shrink-0">
                <Link
                  href={effectiveCampus ? `/hostels?category=custodians&campus=${encodeURIComponent(effectiveCampus)}` : '/hostels?category=custodians'}
                  className="inline-flex items-center justify-center gap-1.5 text-xs text-white font-medium bg-[#0f3a98] hover:bg-[#0a2666] px-4 py-1.5 rounded-full shrink-0 border border-[#0a2666] shadow-xs transition active:scale-95 whitespace-nowrap"
                >
                  <span>View All</span>
                  <FaIcon icon="fa-solid fa-arrow-right" className="text-[10px] text-[#ffbe00]" />
                </Link>
              </div>
            </div>

            {loading ? (
              <div className="flex overflow-x-auto gap-4 pb-4 pt-1 px-1 sm:px-0 scroll-smooth snap-x snap-mandatory">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="h-[290px] w-[250px] sm:w-[270px] shrink-0 rounded-2xl bg-slate-200 animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="flex overflow-x-auto gap-4 pb-4 pt-1 px-1 sm:px-0 scroll-smooth snap-x snap-mandatory">
                {custodianAddedRoomCards.map(entry => (
                  <HostelCard
                    key={entry.cardKey}
                    hostel={entry.hostel}
                    room={entry.room}
                    roomIndex={entry.roomIndex}
                    isShortlisted={shortlist.includes(entry.room ? `${entry.hostel.id}:${entry.room.id}` : entry.hostel.id)}
                    onToggleShortlist={handleToggleShortlist}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Floating Compare Pill */}
      {compareList.length > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 bg-[#0f3a98] text-white px-5 py-3 rounded-full shadow-2xl flex items-center gap-4 border border-blue-900">
          <div className="flex items-center gap-2 text-xs font-medium text-white">
            <span className="w-2.5 h-2.5 rounded-full bg-[#ffbe00]"></span>
            <span>{compareList.length} of 3 hostels selected</span>
          </div>
          <button
            onClick={() => setIsCompareOpen(true)}
            className="px-4 py-1.5 rounded-full bg-[#ffbe00] hover:bg-[#e0a700] text-[#0f3a98] text-xs font-medium transition shadow-sm"
          >
            Compare Now
          </button>
          <button
            onClick={() => setCompareList([])}
            className="text-xs text-blue-200 hover:text-white font-medium"
          >
            Clear
          </button>
        </div>
      )}

      {/* Contact Drawer Modal */}
      {activeHostelForContact && (
        <ContactModal
          hostel={activeHostelForContact}
          offers={activeOffers}
          isOpen={!!activeHostelForContact}
          onClose={() => setActiveHostelForContact(null)}
          onRequireAuth={() => setIsAuthOpen(true)}
        />
      )}

      {/* Compare Modal */}
      <CompareModal
        hostels={compareHostels}
        isOpen={isCompareOpen}
        onClose={() => setIsCompareOpen(false)}
        onRemoveHostel={(id) => setCompareList(prev => prev.filter(x => x !== id))}
        onContactClick={(h) => {
          setIsCompareOpen(false);
          handleContactClick(h);
        }}
      />

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        initialMode={authMode}
        onClose={() => setIsAuthOpen(false)}
      />

      {/* Footer */}
      <Footer />

      {/* Toast Notification (Rectangular with slightly rounded corners) */}
      {toastMessage && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-[#0f3a98] text-white px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-2 text-xs font-medium border border-white/15 max-w-[90vw] animate-in fade-in slide-in-from-bottom-4 duration-200">
          <FaIcon icon="fa-solid fa-cart-shopping" className="text-[#ffbe00] text-xs shrink-0" />
          <span className="truncate">{toastMessage}</span>
        </div>
      )}
    </div>
  );
}