'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import ContactModal from '@/components/ContactModal';
import AuthModal from '@/components/AuthModal';
import Footer from '@/components/Footer';
import { Hostel, Offer, Review } from '@/types';
import { formatUGX, formatDateEAT } from '@/lib/utils';
import { useAuth } from '@/lib/auth-context';
import FaIcon from '@/components/FaIcon';
import BoundedSelect from '@/components/BoundedSelect';

export default function HostelDetailPage() {
  const params = useParams();
  const router = useRouter();
  const hostelId = params?.id as string;
  const { currentUser, isAuthenticated } = useAuth();

  const [hostel, setHostel] = useState<Hostel | null>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [moreProperties, setMoreProperties] = useState<Hostel[]>([]);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  // Modals
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('wrong_price');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSuccess, setReportSuccess] = useState(false);

  // Unlocked hostels & pre-selected room state
  const [unlockedHostels, setUnlockedHostels] = useState<string[]>([]);
  const [highlightedRoomId, setHighlightedRoomId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('hostel_connect_unlocked');
      if (saved) setUnlockedHostels(JSON.parse(saved));
      const roomParam = new URLSearchParams(window.location.search).get('room');
      if (roomParam) setHighlightedRoomId(roomParam);
    } catch (e) {}

    // Hydrate cross-device custodian unlocks from PostgreSQL for signed-in users
    if (currentUser?.id) {
      fetch(`/api/v1/unlocks?userId=${encodeURIComponent(currentUser.id)}`, { cache: 'no-store' })
        .then(r => r.json())
        .then(data => {
          if (data?.success && Array.isArray(data.unlocks)) {
            const serverIds = data.unlocks.map((u: any) => u.hostelId);
            setUnlockedHostels(prev => Array.from(new Set([...prev, ...serverIds])));
          }
        })
        .catch(() => {});
    }
  }, [isContactOpen, currentUser?.id]);

  const isUnlocked = hostel ? unlockedHostels.includes(hostel.id) : false;
  const hasCustodian = hostel ? hostel.status === 'claimed' : false;

  // Review submission
  const [newRating, setNewRating] = useState(5);
  const [newReviewText, setNewReviewText] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewMsg, setReviewMsg] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/hostels/${hostelId}`);
      const data = await res.json();
      if (data.success) {
        const h: Hostel = data.hostel;
        setHostel(h);
        setOffers(data.offers);
        setReviews(data.reviews);

        // Load more properties from same scout/custodian
        try {
          const allRes = await fetch('/api/v1/hostels');
          const allData = await allRes.json();
          if (allData.success && Array.isArray(allData.hostels)) {
            const others = (allData.hostels as Hostel[]).filter(x =>
              x.id !== h.id && (
                (h.scoutUserId && x.scoutUserId === h.scoutUserId) ||
                (h.verifiedOwnerId && x.verifiedOwnerId === h.verifiedOwnerId) ||
                x.area === h.area
              )
            ).slice(0, 6);
            setMoreProperties(others);
          }
        } catch {}
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (hostelId) {
      loadData();
    }
  }, [hostelId]);

  const handleOpenContact = () => {
    if (hostel && (hostel.approvalStatus || 'approved') !== 'approved') {
      return;
    }
    if (!isAuthenticated || !currentUser) {
      setAuthMode('register');
      setIsAuthOpen(true);
      return;
    }
    setIsContactOpen(true);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      setAuthMode('login');
      setIsAuthOpen(true);
      return;
    }
    if (currentUser.role !== 'student') {
      setReviewMsg('Only registered students can post hostel reviews.');
      return;
    }

    setReviewSubmitting(true);
    setReviewMsg('');

    try {
      const res = await fetch('/api/v1/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hostelId,
          studentId: currentUser.id,
          studentName: currentUser.name,
          studentAvatar: currentUser.avatarUrl,
          rating: newRating,
          text: newReviewText,
        }),
      });
      const data = await res.json();
      if (data.success && data.review) {
        setReviews(prev => [data.review, ...prev]);
        setNewReviewText('');
        setReviewMsg('Thank you! Your review has been published.');
      } else {
        setReviewMsg(data.error || 'Could not publish review.');
      }
    } catch {
      setReviewMsg('Network error while publishing review.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetch('/api/v1/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reporterId: currentUser?.id || 'anonymous_student',
          reporterPhone: currentUser?.phone,
          targetType: 'hostel',
          targetId: hostelId,
          targetName: hostel?.name || 'Hostel Listing',
          reason: reportReason,
          details: reportDetails,
        }),
      });
    } catch {
      // Non-blocking
    }
    setReportSuccess(true);
    setTimeout(() => {
      setIsReportOpen(false);
      setReportSuccess(false);
      setReportDetails('');
    }, 1500);
  };

  // ── Loading skeleton ─────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col font-sans">
        <div className="fixed top-0 left-0 right-0 z-30 bg-white/80 backdrop-blur-sm border-b border-slate-100 px-4 py-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-slate-200 animate-pulse" />
          <div className="h-4 w-40 bg-slate-200 rounded animate-pulse" />
        </div>
        <div className="pt-14 animate-pulse">
          <div className="w-full h-72 bg-slate-200" />
          <div className="p-5 space-y-3">
            <div className="h-5 w-3/4 bg-slate-200 rounded" />
            <div className="h-4 w-1/2 bg-slate-200 rounded" />
            <div className="h-8 w-32 bg-slate-200 rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  // ── Not found ─────────────────────────────────────────────────────────────────
  if (!hostel) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
        <Navbar onOpenAuth={(mode) => {
          setAuthMode(mode || 'login');
          setIsAuthOpen(true);
        }} />
        <div className="max-w-xl mx-auto my-16 p-8 bg-white rounded-2xl border text-center space-y-4">
          <FaIcon icon="fa-solid fa-hotel" className="text-4xl text-slate-300 mx-auto" />
          <h2 className="text-xl font-medium text-slate-800">Hostel not found</h2>
          <p className="text-sm text-slate-500">This listing may have been removed or the link is incorrect.</p>
          <button
            onClick={() => router.push('/')}
            className="px-5 py-2.5 bg-[#0f3a98] text-white rounded-xl text-sm font-medium"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  const photos = hostel.photos.length > 0 ? hostel.photos : [
    { id: '1', url: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1000&q=80', caption: 'Hostel View', isCover: true, order: 1 }
  ];

  const lowestRent = hostel.rooms.length > 0 ? Math.min(...hostel.rooms.map(r => r.rentUgx)) : 0;
  const totalRooms = hostel.rooms.reduce((s, r) => s + r.roomsAvailable, 0);

  const activeMedia = photos[selectedPhotoIndex] || photos[0];
  const isVideo = activeMedia?.mediaType === 'video';

  // ── Page ──────────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#f7f8fc] flex flex-col font-sans">

      {/* ── Sticky top bar (back + home + title + report) ───────────────────── */}
      <div className="fixed top-0 left-0 right-0 z-30 flex items-center justify-between px-4 py-3 bg-white/95 backdrop-blur-md border-b border-slate-100 shadow-xs">
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              if (typeof window !== 'undefined' && window.history.length > 1) {
                router.back();
              } else {
                router.push('/');
              }
            }}
            className="w-9 h-9 rounded-full bg-white border border-slate-200 shadow-xs flex items-center justify-center hover:bg-slate-50 transition"
            aria-label="Go back"
          >
            <FaIcon icon="fa-solid fa-arrow-left" className="text-sm text-[#0f3a98]" />
          </button>

          <Link
            href="/"
            className="h-9 px-3 rounded-full bg-[#e8effc] hover:bg-blue-100 text-[#0f3a98] text-xs font-semibold flex items-center gap-1.5 transition"
            aria-label="Go to homepage"
          >
            <FaIcon icon="fa-solid fa-house" className="text-xs" />
            <span className="hidden sm:inline">Home</span>
          </Link>
        </div>

        <span className="text-sm font-semibold text-slate-800 truncate max-w-[170px] sm:max-w-[260px]">
          {isUnlocked ? hostel.name : `${hostel.area} Hostel`}
        </span>

        <button
          onClick={() => setIsReportOpen(true)}
          className="w-9 h-9 rounded-full bg-white border border-slate-200 shadow-xs flex items-center justify-center hover:bg-slate-50 transition"
          aria-label="Report listing"
          title="Report listing"
        >
          <FaIcon icon="fa-solid fa-ellipsis-vertical" className="text-sm text-slate-500" />
        </button>
      </div>

      {/* ── Approval status banners ──────────────────────────────────────────── */}
      {(hostel.approvalStatus === 'pending' || hostel.approvalStatus === 'rejected') && (
        <div className={`mt-14 mx-4 mt-16 p-3 rounded-xl border text-xs font-medium flex items-center gap-2 ${
          hostel.approvalStatus === 'pending'
            ? 'bg-amber-50 border-amber-300 text-amber-950'
            : 'bg-rose-50 border-rose-200 text-rose-900'
        }`}>
          <FaIcon
            icon={hostel.approvalStatus === 'pending' ? 'fa-solid fa-clock' : 'fa-solid fa-ban'}
            className={hostel.approvalStatus === 'pending' ? 'text-amber-700' : 'text-rose-600'}
          />
          <span>
            {hostel.approvalStatus === 'pending'
              ? 'Pending Admin Approval — hidden from public search until approved.'
              : 'Rejected by Admin — not shown in public search.'}
          </span>
        </div>
      )}

      <main className="flex-1 pb-28 pt-14">

        {/* ── Hero Photo / Video Gallery ───────────────────────────────────── */}
        <div className="relative w-full" style={{ height: '280px' }}>
          {isVideo ? (
            <video
              key={activeMedia.url}
              src={activeMedia.url}
              controls
              playsInline
              className="w-full h-full object-cover"
              style={{ height: '280px' }}
            />
          ) : (
            <img
              src={activeMedia?.url || photos[0].url}
              alt={hostel.name}
              className="w-full h-full object-cover"
              style={{ height: '280px' }}
            />
          )}

          {/* Gradient overlay at bottom of hero */}
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/55 to-transparent pointer-events-none" />

          {/* Status badge top-left */}
          <div className="absolute top-4 left-4 flex flex-wrap gap-2 pointer-events-none">
            {hostel.status === 'claimed' ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold bg-[#0f3a98] text-white shadow-md">
                <FaIcon icon="fa-solid fa-shield-halved" className="text-xs text-[#ffbe00]" />
                Custodian Verified
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold bg-[#ffbe00] text-[#0f3a98] shadow-md">
                <FaIcon icon="fa-solid fa-tag" className="text-xs" />
                Agent Listed
              </span>
            )}
          </div>

          {/* Photo counter bottom-right */}
          <div className="absolute bottom-4 right-4 px-2.5 py-1 bg-black/70 text-white text-[11px] rounded-lg font-medium pointer-events-none">
            {isVideo ? 'Video' : 'Photo'} {selectedPhotoIndex + 1}/{photos.length}
          </div>
        </div>

        {/* ── Thumbnail strip ──────────────────────────────────────────────── */}
        {photos.length > 1 && (
          <div className="flex gap-2 overflow-x-auto px-4 py-2.5 bg-white border-b border-slate-100">
            {photos.map((p, idx) => (
              <button
                key={p.id}
                onClick={() => setSelectedPhotoIndex(idx)}
                className={`relative w-16 h-11 rounded-lg overflow-hidden border-2 shrink-0 transition ${
                  selectedPhotoIndex === idx
                    ? 'border-[#0f3a98] ring-2 ring-[#ffbe00]/60'
                    : 'border-transparent opacity-60 hover:opacity-100'
                }`}
              >
                {p.mediaType === 'video' ? (
                  <div className="w-full h-full flex items-center justify-center bg-[#0f3a98]">
                    <FaIcon icon="fa-solid fa-circle-play" className="text-[#ffbe00] text-sm" />
                  </div>
                ) : (
                  <img src={p.url} alt="thumb" className="w-full h-full object-cover" />
                )}
              </button>
            ))}
          </div>
        )}

        {/* ── Main content card ─────────────────────────────────────────────── */}
        <div className="max-w-2xl mx-auto px-4 pt-5 space-y-4">

          {/* Title + rating */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
            {reviews.length > 0 ? (
              <div className="flex items-center gap-1 text-xs font-medium text-slate-700">
                <FaIcon icon="fa-solid fa-star" className="text-[#ffbe00] text-[10px]" />
                <span>{hostel.ratingAvg.toFixed(1)}</span>
                <span className="text-slate-400">({reviews.length} review{reviews.length === 1 ? '' : 's'})</span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                <FaIcon icon="fa-regular fa-star" className="text-slate-400 text-[10px]" />
                <span>New listing • No student reviews yet</span>
              </div>
            )}

            {/* Hostel name / anonymous title */}
            <h1 className="text-xl font-semibold text-slate-900 leading-snug">
              {isUnlocked
                ? hostel.name
                : `Verified ${hostel.genderPolicy === 'girls_only' ? "Girls' " : hostel.genderPolicy === 'boys_only' ? "Boys' " : ''}Student Hostel • ${hostel.area}`}
            </h1>

            {/* Distance */}
            <p className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
              <FaIcon icon="fa-solid fa-route" className="text-[10px] text-[#0f3a98]" />
              {hostel.distanceCampusApprox}
              {isUnlocked && (
                <>
                  <span className="text-slate-300">•</span>
                  <span>Landmark: {hostel.landmark}</span>
                </>
              )}
            </p>

            {/* Selected Room Price — Always matches the currently selected room */}
            {(() => {
              const activeRoom = hostel.rooms.find(r => r.id === highlightedRoomId) || hostel.rooms[0];
              const shownRent = activeRoom ? activeRoom.rentUgx : lowestRent;
              return (
                <div className="flex flex-col gap-0.5 pt-1">
                  <div className="flex items-baseline gap-1.5 whitespace-nowrap min-w-0">
                    <span className="text-[19px] sm:text-2xl font-bold text-[#0f3a98] leading-none whitespace-nowrap">
                      {formatUGX(shownRent)}
                    </span>
                    <span className="text-xs sm:text-[13px] text-slate-500 font-normal whitespace-nowrap leading-none">
                      / Per Semester
                    </span>
                  </div>
                  {activeRoom && (
                    <span className="text-[11px] text-slate-500 font-medium">
                      Selected room: <strong className="text-[#0f3a98]">{activeRoom.name}</strong>
                    </span>
                  )}
                </div>
              );
            })()}

            {/* Description */}
            {hostel.description && (
              <p className="text-sm text-slate-700 leading-relaxed pt-2 border-t border-slate-100 font-normal">
                {hostel.description}
              </p>
            )}
          </div>

          {/* ── Room Types & Pricing ─────────────────────────────────────────── */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Room Types & Semester Rates</h2>
              <p className="text-xs text-slate-500 mt-0.5">Official rents set by hostel management</p>
            </div>

            <div className={`grid grid-cols-1 ${hostel.rooms.length > 1 ? 'sm:grid-cols-2' : ''} gap-3`}>
              {hostel.rooms.map(room => {
                const isHighlighted = highlightedRoomId === room.id;
                const isFull = room.roomsAvailable === 0;
                return (
                  <div
                    key={room.id}
                    onClick={() => !isFull && setHighlightedRoomId(room.id)}
                    className={`p-4 rounded-xl border flex flex-col justify-between transition cursor-pointer ${
                      isHighlighted
                        ? 'border-[#0f3a98] ring-2 ring-[#0f3a98]/15 bg-[#edf2fc]/60'
                        : isFull
                        ? 'border-slate-100 bg-slate-50/60 opacity-60 cursor-not-allowed'
                        : 'border-slate-200 bg-slate-50/60 hover:border-[#0f3a98]/40 hover:bg-[#f3f7fe]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <h3 className="font-medium text-slate-900 text-sm truncate">{room.name}</h3>
                        {isHighlighted && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#0f3a98] text-white shrink-0">
                            Selected
                          </span>
                        )}
                      </div>
                      {room.roomsAvailable > 0 ? (
                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                          Available
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 shrink-0">
                          Full
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 capitalize">
                      {room.type.replace(/_/g, ' ')}
                    </div>
                    <div className="mt-3 pt-3 border-t border-slate-200 flex items-center justify-between">
                      <span className="text-xs text-slate-400 font-medium">Per Semester</span>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#0f3a98] text-base">{formatUGX(room.rentUgx)}</span>
                        {isHighlighted && hostel.rooms.length > 1 && (
                          <button
                            onClick={e => { e.stopPropagation(); setHighlightedRoomId(null); }}
                            className="text-[10px] font-semibold text-slate-400 hover:text-rose-500 underline shrink-0"
                          >
                            Change
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Updated timestamp */}
            <p className="text-[11px] text-slate-400 text-right font-medium">
              Updated: {formatDateEAT(hostel.lastAvailabilityConfirmedAt)}
            </p>
          </div>

          {/* ── Amenities ────────────────────────────────────────────────────── */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
            <h2 className="text-base font-semibold text-slate-900">Amenities & Facilities</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              {[
                { id: 'water', label: 'Constant Water', icon: 'fa-solid fa-droplet' },
                { id: 'power_backup', label: 'Generator', icon: 'fa-solid fa-bolt' },
                { id: 'wifi', label: 'Campus WiFi', icon: 'fa-solid fa-wifi' },
                { id: 'security', label: '24/7 Security', icon: 'fa-solid fa-shield-halved' },
                { id: 'shuttle', label: 'Campus Shuttle', icon: 'fa-solid fa-van-shuttle' },
                { id: 'meals', label: 'Dining Hall', icon: 'fa-solid fa-utensils' },
                { id: 'gym', label: 'Gym / Fitness', icon: 'fa-solid fa-dumbbell' },
              ].map(item => {
                const present = hostel.amenities.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className={`p-3 rounded-xl flex items-center gap-2 ${
                      present
                        ? 'bg-[#0f3a98] text-white font-medium'
                        : 'border border-slate-100 bg-slate-50 text-slate-400 opacity-50'
                    }`}
                  >
                    <FaIcon
                      icon={present ? item.icon : 'fa-solid fa-xmark'}
                      className={`text-xs ${present ? 'text-white' : 'text-slate-300'}`}
                    />
                    <span>{item.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── Location privacy notice ───────────────────────────────────────── */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
            <h2 className="text-base font-semibold text-slate-900">Address & Directions</h2>
            <div className="p-4 rounded-xl bg-[#0f3a98] flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-white border-2 border-white flex items-center justify-center shrink-0">
                <FaIcon icon="fa-solid fa-lock" className="text-sm text-[#0f3a98]" />
              </div>
              <div>
                <h3 className="font-semibold text-xs text-white">Privacy Protection Active</h3>
                <p className="text-xs text-blue-100 mt-1 leading-relaxed">
                  Approximate location: <strong className="text-white">{hostel.distanceCampusApprox}</strong>.{' '}
                  {isUnlocked
                    ? `Landmark: ${hostel.landmark}`
                    : hasCustodian
                    ? 'Exact building gate pin and direct custodian phone numbers revealed after tap Contact.'
                    : 'Campus broker will guide your inspection directly to the rooms.'}
                </p>
                {!isUnlocked && (
                  <button
                    onClick={handleOpenContact}
                    className="mt-2.5 text-xs font-semibold text-white hover:text-blue-100 underline inline-flex items-center gap-1.5"
                  >
                    Reveal contact details
                    <FaIcon icon="fa-solid fa-arrow-right" className="text-[10px]" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* ── Student Reviews ───────────────────────────────────────────────── */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Student Reviews</h2>
                <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                  <span className="flex items-center gap-1 text-[#0f3a98] font-semibold">
                    <FaIcon icon="fa-solid fa-star" className="text-[#ffbe00] text-xs" />
                    {hostel.ratingAvg.toFixed(1)} / 5.0
                  </span>
                  <span>•</span>
                  <span>{reviews.length} review{reviews.length !== 1 ? 's' : ''}</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {reviews.length === 0 ? (
                <div className="text-center py-6 text-sm text-slate-400 font-medium">
                  <FaIcon icon="fa-regular fa-comment" className="text-2xl mb-2 text-slate-300" />
                  <p>No reviews yet. Be the first to review!</p>
                </div>
              ) : (
                reviews.map(rev => (
                  <div key={rev.id} className="p-4 rounded-xl border border-slate-100 bg-slate-50 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-xs text-slate-900">{rev.studentName}</span>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map(star => (
                          <FaIcon
                            key={star}
                            icon={star <= rev.rating ? 'fa-solid fa-star' : 'fa-regular fa-star'}
                            className={`text-xs ${star <= rev.rating ? 'text-[#ffbe00]' : 'text-slate-300'}`}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">{rev.text}</p>
                    {rev.sellerReply && (
                      <div className="mt-2 pl-3 border-l-2 border-[#0f3a98] text-xs text-slate-600 bg-white p-2.5 rounded-lg">
                        <span className="font-semibold text-[#0f3a98]">Hostel Response: </span>
                        {rev.sellerReply}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Submit Review Form */}
            <form onSubmit={handleSubmitReview} className="mt-4 pt-4 border-t border-slate-100 space-y-3">
              <h3 className="text-xs font-semibold text-slate-800">Leave a Review</h3>
              {reviewMsg && (
                <div className="p-2.5 rounded-lg bg-blue-50 text-[#0f3a98] text-xs font-medium">
                  {reviewMsg}
                </div>
              )}
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">Your Rating:</span>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map(s => (
                    <button
                      type="button"
                      key={s}
                      onClick={() => setNewRating(s)}
                      className="p-1 text-[#ffbe00] hover:scale-110 transition"
                    >
                      <FaIcon icon={s <= newRating ? 'fa-solid fa-star' : 'fa-regular fa-star'} className="text-sm" />
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                required
                rows={3}
                placeholder="Share your experience — water supply, power, distance, custodian responsiveness..."
                value={newReviewText}
                onChange={e => setNewReviewText(e.target.value)}
                className="w-full px-3 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0f3a98] resize-none"
              />
              <button
                type="submit"
                disabled={reviewSubmitting}
                className="px-5 py-2.5 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] text-white text-xs font-medium shadow-sm transition"
              >
                {reviewSubmitting ? 'Posting...' : 'Post Review'}
              </button>
            </form>
          </div>

        </div>{/* /max-w-2xl */}

        {/* ── Broker / Custodian Card ───────────────────────────────────────────── */}
        {offers.length > 0 && (
          <div className="max-w-2xl mx-auto px-4 pb-2">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
              <h2 className="text-base font-semibold text-slate-900">
                {hasCustodian ? 'Meet Your Custodian' : 'Meet Your Broker'}
              </h2>

              {offers.slice(0, 1).map(offer => (
                <div key={offer.id} className="flex items-start gap-4">
                  {/* Avatar */}
                  <div className="w-14 h-14 rounded-full bg-[#e8effc] border-2 border-white shadow-sm overflow-hidden flex items-center justify-center shrink-0">
                    {offer.avatarUrl ? (
                      <img src={offer.avatarUrl} alt={offer.userName} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-lg font-bold text-[#0f3a98]">
                        {offer.userName.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()}
                      </span>
                    )}
                  </div>

                  {/* Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-slate-900 text-sm">{offer.userName}</h3>
                      {offer.isVerified && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#e8effc] text-[#0f3a98] border border-blue-100">
                          <FaIcon icon="fa-solid fa-shield-halved" className="text-[9px]" />
                          Verified
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 capitalize font-medium">{offer.userRole}</p>

                    <div className="flex items-center gap-4 mt-3">
                      <div className="flex flex-col items-center">
                        <div className="flex items-center gap-1">
                          <FaIcon icon="fa-solid fa-star" className="text-[#ffbe00] text-xs" />
                          <span className="text-sm font-semibold text-slate-900">
                            {hostel.ratingAvg > 0 ? hostel.ratingAvg.toFixed(1) : '—'}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-normal">{reviews.length} reviews</span>
                      </div>
                      <div className="w-px h-8 bg-slate-200" />
                      <div className="flex flex-col items-center">
                        <div className="flex items-center gap-1">
                          <FaIcon icon="fa-regular fa-clock" className="text-slate-400 text-xs" />
                          <span className="text-sm font-semibold text-slate-900">~2 hrs</span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-normal">Response time</span>
                      </div>
                      <div className="w-px h-8 bg-slate-200" />
                      <div className="flex flex-col items-center">
                        <div className="flex items-center gap-1">
                          <FaIcon icon="fa-solid fa-building" className="text-[#0f3a98] text-xs" />
                          <span className="text-sm font-semibold text-slate-900">{moreProperties.length + 1}</span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-normal">Properties</span>
                      </div>
                    </div>

                    <button
                      onClick={handleOpenContact}
                      className="mt-3 text-xs font-semibold text-[#0f3a98] hover:underline inline-flex items-center gap-1.5"
                    >
                      View More Details
                      <FaIcon icon="fa-solid fa-arrow-right" className="text-[10px]" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── More Properties from Same Area / Scout ────────────────────────────── */}
        {moreProperties.length > 0 && (
          <div className="max-w-2xl mx-auto px-4 pb-6">
            <div className="space-y-3">
              <h2 className="text-[15px] sm:text-base font-semibold text-slate-900">
                More Properties in {hostel.area}
              </h2>

              <div className="flex gap-3 overflow-x-auto pb-2 scroll-smooth snap-x snap-mandatory">
                {moreProperties.map(prop => {
                  const lowestPropRent = prop.rooms.length > 0 ? Math.min(...prop.rooms.map(r => r.rentUgx)) : 0;
                  const cover = prop.photos.find(p => p.isCover)?.url || prop.photos[0]?.url;
                  return (
                    <a
                      key={prop.id}
                      href={`/hostels/${prop.id}`}
                      className="shrink-0 snap-start w-[160px] sm:w-[180px] bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md hover:border-[#0f3a98] transition-all"
                    >
                      <div className="w-full h-[100px] bg-slate-100 overflow-hidden">
                        {cover ? (
                          <img src={cover} alt={prop.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <FaIcon icon="fa-solid fa-building" className="text-slate-300 text-2xl" />
                          </div>
                        )}
                      </div>
                      <div className="p-2.5 space-y-0.5">
                        <p className="text-xs font-semibold text-slate-800 line-clamp-2 leading-snug">{prop.name}</p>
                        <p className="text-[10px] text-slate-400 font-normal">{prop.area}</p>
                        {lowestPropRent > 0 && (
                          <p className="text-xs font-bold text-[#0f3a98] whitespace-nowrap">
                            {formatUGX(lowestPropRent)}
                            <span className="text-[10px] font-normal text-slate-400"> /Sem</span>
                          </p>
                        )}
                      </div>
                    </a>
                  );
                })}
              </div>
            </div>
          </div>
        )}

      </main>

      {/* ── Obvious Full-Width Sticky Bottom Booking Bar ──────────────────────── */}
      {(() => {
        const activeRoom = hostel.rooms.find(r => r.id === highlightedRoomId) || hostel.rooms[0];
        const shownRent = activeRoom ? activeRoom.rentUgx : lowestRent;
        const isPendingApproval = (hostel.approvalStatus || 'approved') !== 'approved';
        return (
          <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-3 shadow-lg">
            <div className="max-w-2xl mx-auto flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-base sm:text-lg font-bold text-[#0f3a98] leading-tight whitespace-nowrap">
                  {formatUGX(shownRent)}
                  <span className="text-[11px] font-normal text-slate-500"> / Sem</span>
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  {activeRoom ? activeRoom.name : 'Student Room'}
                </div>
              </div>

              <button
                onClick={handleOpenContact}
                disabled={isPendingApproval}
                className="h-11 px-5 sm:px-6 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-semibold shadow-md flex items-center justify-center gap-2 transition active:scale-[0.98] whitespace-nowrap shrink-0"
              >
                <FaIcon
                  icon={
                    isPendingApproval
                      ? 'fa-solid fa-clock'
                      : hasCustodian
                        ? (isUnlocked ? 'fa-solid fa-phone' : 'fa-solid fa-lock-open')
                        : 'fa-solid fa-calendar-check'
                  }
                  className="text-xs text-[#ffbe00]"
                />
                <span>
                  {isPendingApproval
                    ? 'Pending Approval'
                    : hasCustodian
                      ? (isUnlocked ? 'View Custodian Contact' : 'Book & Unlock Contact')
                      : 'Book Inspection'}
                </span>
              </button>
            </div>
          </div>
        );
      })()}

      {/* ── Modals ────────────────────────────────────────────────────────────── */}
      <ContactModal
        hostel={hostel}
        offers={offers}
        selectedRoom={hostel.rooms.find(r => r.id === highlightedRoomId) || hostel.rooms[0]}
        isOpen={isContactOpen}
        onClose={() => setIsContactOpen(false)}
        onRequireAuth={() => {
          setAuthMode('login');
          setIsAuthOpen(true);
        }}
      />

      <AuthModal
        isOpen={isAuthOpen}
        initialMode={authMode}
        onClose={() => setIsAuthOpen(false)}
      />

      {isReportOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-md w-full p-6 space-y-4 border shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900 text-base">Report Listing</h3>
              <button onClick={() => setIsReportOpen(false)} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center">
                <FaIcon icon="fa-solid fa-xmark" className="text-sm text-slate-600" />
              </button>
            </div>
            {reportSuccess ? (
              <div className="p-4 bg-blue-50 text-[#0f3a98] rounded-xl text-sm font-medium text-center">
                <FaIcon icon="fa-solid fa-circle-check" className="text-2xl mb-2 text-green-500" />
                <p>Report submitted. Thank you!</p>
              </div>
            ) : (
              <form onSubmit={handleReport} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Reason</label>
                  <BoundedSelect
                    value={reportReason}
                    onChange={setReportReason}
                    className="text-sm"
                    options={[
                      { value: 'fake_listing', label: 'Fake or non-existent listing' },
                      { value: 'wrong_price', label: 'Wrong price or misleading rent' },
                      { value: 'wrong_photos', label: "Photos don't match building" },
                      { value: 'already_taken', label: 'Already full / taken' },
                      { value: 'duplicate', label: 'Duplicate building listing' },
                      { value: 'scam', label: 'Scam / fraudulent agent' },
                    ]}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Details (optional)</label>
                  <textarea
                    rows={3}
                    placeholder="Help our verification team investigate..."
                    value={reportDetails}
                    onChange={e => setReportDetails(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#0f3a98] resize-none"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsReportOpen(false)}
                    className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-rose-600 text-white text-sm font-medium hover:bg-rose-700 transition"
                  >
                    Submit Report
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
