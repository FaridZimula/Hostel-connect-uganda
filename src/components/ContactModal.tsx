'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Hostel, Offer, RoomType } from '@/types';
import { useAuth } from '@/lib/auth-context';
import { formatUGX, getPhoneDialerLink, getWhatsAppDeepLink } from '@/lib/utils';
import FaIcon from './FaIcon';
import { saveLocalStudentBooking } from './StudentBookingsCart';

interface ContactModalProps {
  hostel: Hostel;
  offers: Offer[];
  selectedRoom?: RoomType;
  isOpen: boolean;
  onClose: () => void;
  onRequireAuth: () => void;
}

const DEFAULT_BROKER_AVATARS = [
  '/5802984696961503515.jpg',
  '/5802984696961503515.jpg',
  '/5802984696961503515.jpg',
];

/** Circular avatar for hostel brokers and custodians with graceful initials fallback. */
function BrokerAvatar({
  name,
  avatarUrl,
  isCustodian = false,
}: {
  name: string;
  avatarUrl?: string;
  isCustodian?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);
  const initials = name
    .replace(/\(.*?\)/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="relative w-20 h-20 shrink-0">
      {avatarUrl && !imgFailed ? (
        <img
          src={avatarUrl}
          alt={name}
          onError={() => setImgFailed(true)}
          className="w-20 h-20 rounded-full object-cover border-4 border-white ring-2 ring-[#0f3a98]/20 shadow-md bg-white"
        />
      ) : (
        <div className="w-20 h-20 rounded-full bg-[#e8effc] text-[#0f3a98] font-bold text-lg flex items-center justify-center border-4 border-white ring-2 ring-[#0f3a98]/20 shadow-md">
          {isCustodian ? <FaIcon icon="fa-solid fa-shield-halved" className="text-2xl text-[#0f3a98]" /> : initials}
        </div>
      )}
      <div
        className="absolute bottom-0.5 right-0.5 w-6 h-6 rounded-full bg-[#0f3a98] border-2 border-white flex items-center justify-center text-[10px] text-[#ffbe00] shadow-xs"
        title="Verified Member"
      >
        <FaIcon icon={isCustodian ? 'fa-solid fa-shield-halved' : 'fa-solid fa-check'} />
      </div>
    </div>
  );
}

/** Pill badge clearly showing whether the broker is a student or communal resident. */
function ResidentTypeBadge({ residentType }: { residentType?: 'student' | 'communal' }) {
  const isStudent = residentType === 'student';
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold whitespace-nowrap shadow-xs ${
        isStudent ? 'bg-[#ffbe00] text-[#0f3a98]' : 'bg-white text-[#0f3a98]'
      }`}
    >
      <FaIcon
        icon={isStudent ? 'fa-solid fa-graduation-cap' : 'fa-solid fa-house-user'}
        className="text-[9px] text-[#0f3a98]"
      />
      <span>{isStudent ? 'Student Broker' : 'Communal Resident'}</span>
    </span>
  );
}

/** Clean white profile hero card with inset cover banner, overlapping avatar, and 3-column stats bar. */
function BrokerProfileHeader({
  name,
  subtitle,
  avatarUrl,
  isCustodian = false,
  residentType,
  stats,
}: {
  name: string;
  subtitle?: string;
  avatarUrl?: string;
  isCustodian?: boolean;
  residentType?: 'student' | 'communal';
  stats: { value: string; label: string }[];
}) {
  return (
    <div className="bg-white pb-3 border-b border-blue-100">
          {/* Inset Rounded Cover Banner */}
      <div className="px-3 pt-3">
        <div className="relative h-20 rounded-2xl bg-[#0f3a98] overflow-hidden">
          {/* Subtle decorative flat rings */}
          <span className="pointer-events-none -bottom-10 -left-8 absolute w-32 h-32 rounded-full bg-white/[0.07]" />
          <span className="pointer-events-none -top-10 -right-8 absolute w-28 h-28 rounded-full bg-white/[0.08]" />
        </div>
      </div>

      {/* Overlapping Centered Profile Picture */}
      <div className="relative z-10 -mt-10 flex justify-center">
        <BrokerAvatar name={name} avatarUrl={avatarUrl} isCustodian={isCustodian} />
      </div>

      {/* Centered Name & Clean Bio */}
      <div className="px-5 pt-2.5 text-center">
        <h4 className="font-bold text-[#0f3a98] text-lg leading-snug">
          {name}
        </h4>
        {subtitle && (
          <p className="mt-0.5 text-xs text-slate-500 font-normal max-w-xs mx-auto leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>

      {/* Rounded 3-Column Metrics Strip */}
      <div className="mx-3 mt-3.5 rounded-2xl bg-[#edf2fc]/80 border border-blue-100 py-2.5 px-2 grid grid-cols-3 divide-x divide-blue-200/70 text-center">
        {stats.map((item) => (
          <div key={item.label} className="px-1.5">
            <div className="text-sm font-bold text-[#0f3a98] leading-tight truncate">
              {item.value}
            </div>
            <div className="text-[10px] text-slate-500 font-medium mt-0.5 truncate">
              {item.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Spacious theme-blue pricing card row with icon, title, subtitle, and prominent amount. */
function PriceBarButton({
  label,
  subtitle,
  icon = 'fa-solid fa-tag',
  children,
}: {
  label: string;
  subtitle?: string;
  icon?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="w-full min-h-[74px] px-4 py-3.5 rounded-2xl bg-[#0f3a98] text-white border border-[#0a2666] shadow-sm flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shrink-0 shadow-xs">
          <FaIcon icon={icon} className="text-sm text-[#0f3a98]" />
        </div>
        <div className="min-w-0 text-left">
          <div className="text-xs sm:text-[13px] text-white font-semibold uppercase tracking-wide truncate">
            {label}
          </div>
          {subtitle && (
            <div className="text-[11px] text-blue-100 font-normal truncate mt-0.5">
              {subtitle}
            </div>
          )}
        </div>
      </div>

      <div className="text-sm sm:text-base font-bold text-white flex items-center gap-1.5 whitespace-nowrap shrink-0">
        {children}
      </div>
    </div>
  );
}

/** Shared MTN MoMo / Airtel Money network selector using official brand icons. */
function MomoProviderToggle({
  provider,
  onChange,
}: {
  provider: 'mtn' | 'airtel';
  onChange: (next: 'mtn' | 'airtel') => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 text-xs">
      <button
        type="button"
        onClick={() => onChange('mtn')}
        className={`py-2 px-2 sm:px-3 rounded-lg border flex items-center justify-center gap-1.5 text-[11px] sm:text-xs font-medium whitespace-nowrap transition ${
          provider === 'mtn'
            ? 'border-[#ffbe00] bg-[#ffbe00]/15 text-[#0f3a98]'
            : 'border-slate-200 bg-white text-slate-600'
        }`}
      >
        <img
          src="/MTN%20mobile%20money.png"
          alt="MTN MoMo"
          className="h-4 sm:h-5 w-auto object-contain rounded-sm shrink-0"
        />
        <span className="whitespace-nowrap">MTN MoMo</span>
      </button>

      <button
        type="button"
        onClick={() => onChange('airtel')}
        className={`py-2 px-2 sm:px-3 rounded-lg border flex items-center justify-center gap-1.5 text-[11px] sm:text-xs font-medium whitespace-nowrap transition ${
          provider === 'airtel'
            ? 'border-[#0f3a98] bg-[#e8effc] text-[#0f3a98]'
            : 'border-slate-200 bg-white text-slate-600'
        }`}
      >
        <img
          src="/Airtel%20mobile%20money.jpg"
          alt="Airtel Money"
          className="w-4 h-4 sm:w-5 sm:h-5 object-cover rounded-sm shrink-0"
        />
        <span className="whitespace-nowrap">Airtel Money</span>
      </button>
    </div>
  );
}

interface BrokerBookingConfirmation {
  ref: string;
  timing: 'now_momo' | 'after_inspection';
  afterMethod?: 'mobile_money' | 'cash';
  provider?: 'mtn' | 'airtel';
  phone?: string;
  meetingDate: string;
  meetingTime: string;
  meetingLocation: string;
}

/** Payment and meetup scheduling workflow for broker inspection. */
function BrokerInspectionCheckout({
  hostelId,
  hostelName,
  brokerId,
  brokerName,
  area,
  campus,
  feeUgx,
  studentId,
  studentName,
  studentPhone,
  studentEmail,
  startDirectlyInSchedule = false,
  onBackToBroker,
}: {
  hostelId: string;
  hostelName: string;
  brokerId: string;
  brokerName: string;
  area: string;
  campus: string;
  feeUgx: number;
  studentId?: string;
  studentName?: string;
  studentPhone?: string;
  studentEmail?: string;
  startDirectlyInSchedule?: boolean;
  onBackToBroker?: () => void;
}) {
  const storageKey = `hc_broker_booking_${hostelId}_${brokerId}`;
  const todayIso = new Date().toISOString().split('T')[0];
  const [timing, setTiming] = useState<'now_momo' | 'after_inspection'>('now_momo');
  const [afterMethod, setAfterMethod] = useState<'mobile_money' | 'cash'>('mobile_money');
  const [provider, setProvider] = useState<'mtn' | 'airtel'>('mtn');
  const [phone, setPhone] = useState('');
  const [meetingDate, setMeetingDate] = useState(todayIso);
  const [meetingTime, setMeetingTime] = useState('10:00');
  const [meetingLocation, setMeetingLocation] = useState(`${campus} Main Gate`);
  const [step, setStep] = useState<'confirm_broker' | 'schedule' | 'payment' | 'prompting' | 'confirmed'>(
    startDirectlyInSchedule ? 'schedule' : 'confirm_broker'
  );
  const [acceptedRefundPolicy, setAcceptedRefundPolicy] = useState(false);
  const [error, setError] = useState('');
  const [booking, setBooking] = useState<BrokerBookingConfirmation | null>(null);
  const formContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        setBooking(JSON.parse(saved));
        setStep('confirmed');
      } else {
        setStep(startDirectlyInSchedule ? 'schedule' : 'confirm_broker');
      }
    } catch {
      // ignore storage errors
    }
  }, [storageKey, startDirectlyInSchedule]);

  const feeLabel = feeUgx > 0 ? formatUGX(feeUgx) : 'Free';
  const usesMomo = timing === 'now_momo' || afterMethod === 'mobile_money';
  const suggestedLocations = [
    `${campus} Main Gate`,
    `${area} Stage`,
  ];

  const handleGoToSchedule = () => {
    setError('');
    setStep('schedule');
    setTimeout(() => {
      formContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  };

  const handleGoToPayment = () => {
    setError('');
    if (!meetingDate || !meetingTime || !meetingLocation.trim()) {
      setError('Please select the inspection date, time, and meetup location.');
      return;
    }
    setStep('payment');
    setTimeout(() => {
      formContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  };

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 'schedule') {
      handleGoToPayment();
      return;
    }
    setError('');

    if (!meetingDate || !meetingTime || !meetingLocation.trim()) {
      setError('Please specify the inspection date, time, and meetup location.');
      setStep('schedule');
      return;
    }

    if (usesMomo && (!phone.trim() || phone.replace(/\D/g, '').length < 9)) {
      setError('Please enter a valid Ugandan Mobile Money number.');
      return;
    }

    if (!acceptedRefundPolicy) {
      setError('Please read and accept the Refund Policy before confirming payment.');
      return;
    }

    const finalize = async () => {
      const refCode =
        timing === 'now_momo'
          ? `MOMO-INSP-${Math.floor(100000 + Math.random() * 900000)}`
          : `INSP-PASS-${Math.floor(100000 + Math.random() * 900000)}`;

      const confirmation: BrokerBookingConfirmation = {
        ref: refCode,
        timing,
        afterMethod: timing === 'after_inspection' ? afterMethod : undefined,
        provider: usesMomo ? provider : undefined,
        phone: usesMomo ? phone.trim() : undefined,
        meetingDate,
        meetingTime,
        meetingLocation: meetingLocation.trim(),
      };

      // Persist inspection request in PostgreSQL & trigger email notification to the broker
      let savedServerId = `local_${Date.now()}`;
      try {
        const res = await fetch('/api/v1/inspections', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ref: refCode,
            hostelId,
            hostelName,
            campus,
            area,
            brokerId,
            brokerName,
            feeUgx,
            paymentTiming: timing,
            paymentMethod: timing === 'after_inspection' && afterMethod === 'cash' ? 'cash' : provider,
            payerPhone: usesMomo ? `+256${phone.trim().replace(/^\+?256|^0/, '')}` : studentPhone || undefined,
            meetingDate,
            meetingTime,
            meetingLocation: meetingLocation.trim(),
            studentId,
            studentName: studentName || 'Student Guest',
            studentPhone: studentPhone || (usesMomo ? `+256${phone.trim().replace(/^\+?256|^0/, '')}` : undefined),
            studentEmail,
          }),
        });
        const data = await res.json();
        if (data?.booking?.id) {
          savedServerId = data.booking.id;
        }
      } catch (e) {
        console.error('Failed to persist inspection booking:', e);
      }

      saveLocalStudentBooking({
        id: savedServerId,
        ref: refCode,
        studentId: studentId || null,
        hostelId,
        hostelName,
        campus,
        area,
        brokerName,
        feeUgx,
        paymentTiming: timing,
        paymentStatus: timing === 'now_momo' ? 'paid' : 'pending_on_tour',
        status: 'pending',
        meetingDate,
        meetingTime,
        meetingLocation: meetingLocation.trim(),
        createdAt: new Date().toISOString(),
      });

      setBooking(confirmation);
      try {
        localStorage.setItem(storageKey, JSON.stringify(confirmation));
      } catch {
        // ignore storage errors
      }
      setStep('confirmed');
    };

    if (timing === 'now_momo') {
      setStep('prompting');
      setTimeout(finalize, 2200);
    } else {
      finalize();
    }
  };

  const resetChoice = () => {
    setBooking(null);
    setStep('schedule');
    setError('');
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // ignore storage errors
    }
  };

  if (step === 'confirmed' && booking) {
    const methodLabel = booking.timing === 'now_momo'
      ? `Paid Now via ${booking.provider === 'airtel' ? 'Airtel Money' : 'MTN MoMo'}`
      : booking.afterMethod === 'mobile_money'
        ? `Pay After Inspection via ${booking.provider === 'airtel' ? 'Airtel Money' : 'MTN MoMo'}`
        : 'Pay Cash After Inspection';

    return (
      <div className="p-4 rounded-xl bg-white border-2 border-[#0f3a98] space-y-2.5 shadow-xs">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0f3a98] text-white text-[11px] font-semibold">
            <FaIcon icon="fa-solid fa-circle-check" className="text-[#ffbe00] text-xs" />
            <span>{booking.timing === 'now_momo' ? 'Inspection Fee Paid' : 'Inspection Scheduled'}</span>
          </span>
          <span className="text-[11px] font-mono text-[#0f3a98] font-semibold">{booking.ref}</span>
        </div>

        <div className="text-xs text-slate-700 leading-relaxed">
          <strong className="text-[#0f3a98]">{brokerName}</strong> has been booked to meet you for your{' '}
          <strong className="text-[#0f3a98]">{area}</strong> room inspection.
        </div>

        {/* Scheduled Meetup Date, Time & Location */}
        {(booking.meetingDate || booking.meetingTime || booking.meetingLocation) && (
          <div className="bg-[#f8fafc] border border-blue-200 rounded-xl p-3 space-y-1.5 text-[11px]">
            {(booking.meetingDate || booking.meetingTime) && (
              <div className="flex items-center justify-between gap-2 text-[#0f3a98]">
                <span className="flex items-center gap-1.5 font-medium">
                  <FaIcon icon="fa-solid fa-calendar-days" className="text-[#ffbe00]" />
                  <span>Date & Time</span>
                </span>
                <span className="font-semibold">
                  {[booking.meetingDate, booking.meetingTime].filter(Boolean).join(' at ')}
                </span>
              </div>
            )}
            {booking.meetingLocation && (
              <div className="flex items-start justify-between gap-2 text-[#0f3a98]">
                <span className="flex items-center gap-1.5 font-medium shrink-0">
                  <FaIcon icon="fa-solid fa-location-dot" className="text-[#ffbe00]" />
                  <span>Meetup Spot</span>
                </span>
                <span className="font-semibold text-right">{booking.meetingLocation}</span>
              </div>
            )}
          </div>
        )}

        <div className="px-3 py-2 rounded-xl bg-[#0f3a98] border border-[#0f3a98] text-[11px] text-white font-semibold flex items-center gap-2">
          <FaIcon icon="fa-solid fa-clock" className="text-white shrink-0" />
          <span>Waiting for Broker&apos;s Approval • Track this in My Bookings above</span>
        </div>

        <div className="bg-[#e8effc] px-3 py-2 rounded-lg text-[11px] text-[#0f3a98] font-medium flex items-center justify-between gap-2 flex-wrap">
          <span>Payment Option: <strong>{methodLabel}</strong></span>
          {booking.phone && <span className="font-mono">+256 {booking.phone}</span>}
        </div>

        <button
          type="button"
          onClick={resetChoice}
          className="text-[11px] text-[#0f3a98] hover:underline font-medium"
        >
          Change schedule or payment option
        </button>
      </div>
    );
  }

  // PART 1: Clean Broker Confirmation Button before showing any booking form
  if (step === 'confirm_broker') {
    const shortBrokerName = brokerName.replace(/\s*\(.*?\)\s*/g, '').trim();
    return (
      <div className="pt-1 space-y-2">
        <button
          type="button"
          onClick={handleGoToSchedule}
          className="w-full px-4 py-3 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 shadow-md transition active:scale-[0.99]"
        >
          <FaIcon icon="fa-solid fa-circle-check" className="text-sm text-[#ffbe00]" />
          <span>Confirm Broker ({shortBrokerName})</span>
          <FaIcon icon="fa-solid fa-arrow-right" className="text-xs text-white" />
        </button>
        <p className="text-[11px] text-slate-500 text-center">
          Next: pick meetup time &amp; inspection payment option (2 quick steps)
        </p>
      </div>
    );
  }

  return (
    <div ref={formContainerRef} className="p-4 rounded-xl bg-white border-2 border-[#0f3a98]/25 space-y-3 shadow-xs animate-in fade-in duration-200">
      {/* Step Progress Header */}
      {step !== 'prompting' && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#0f3a98]">
            <span>
              {step === 'schedule'
                ? 'Step 1 of 2 • Date, Time & Meetup'
                : `Step 2 of 2 • Inspection Fee (${feeLabel})`}
            </span>
            <span className="text-slate-400 font-medium">
              {step === 'schedule' ? '50%' : '100%'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <div className="h-1.5 rounded-full bg-[#0f3a98]" />
            <div className={`h-1.5 rounded-full transition-all duration-300 ${step === 'payment' ? 'bg-[#0f3a98]' : 'bg-slate-200'}`} />
          </div>
        </div>
      )}

      {error && (
        <div className="text-xs text-[#0f3a98] bg-[#ffbe00]/20 px-2.5 py-1.5 rounded-lg font-medium flex items-center gap-1.5">
          <FaIcon icon="fa-solid fa-circle-exclamation" className="text-[#0f3a98]" />
          <span>{error}</span>
        </div>
      )}

      {step === 'prompting' ? (
        <div className="p-4 rounded-xl bg-[#0f3a98] text-white text-center space-y-2 animate-pulse">
          <FaIcon icon="fa-solid fa-spinner" className="animate-spin text-xl text-[#ffbe00]" />
          <div className="text-xs font-medium">Sending Mobile Money prompt to your phone...</div>
          <div className="text-[11px] text-blue-200">
            Please enter your PIN on +256 {phone} to approve {feeLabel} for {meetingDate} at {meetingTime}.
          </div>
        </div>
      ) : step === 'schedule' ? (
        /* PART 2: Date, Time & Meetup Location Only */
        <form onSubmit={handleConfirm} className="space-y-3">
          <div className="p-3 rounded-xl bg-[#e8effc]/55 border border-blue-100 space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-medium text-[#0f3a98] mb-1">
                  Inspection Date
                </label>
                <input
                  type="date"
                  required
                  min={todayIso}
                  value={meetingDate}
                  onChange={(e) => setMeetingDate(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg border border-blue-200 bg-white text-xs text-slate-800 focus:outline-hidden focus:border-[#0f3a98]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-medium text-[#0f3a98] mb-1">
                  Specific Time
                </label>
                <input
                  type="time"
                  required
                  value={meetingTime}
                  onChange={(e) => setMeetingTime(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg border border-blue-200 bg-white text-xs text-slate-800 focus:outline-hidden focus:border-[#0f3a98]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-medium text-[#0f3a98] mb-1">
                Meetup Location with Broker (type any spot or tap below)
              </label>
              <div className="flex items-center rounded-lg border border-blue-200 focus-within:border-[#0f3a98] bg-white overflow-hidden">
                <span className="pl-2.5 pr-1.5 text-xs text-[#ffbe00] shrink-0">
                  <FaIcon icon="fa-solid fa-location-dot" />
                </span>
                <input
                  type="text"
                  required
                  placeholder={`e.g. ${campus} Main Gate or ${area} Stage`}
                  value={meetingLocation}
                  onChange={(e) => setMeetingLocation(e.target.value)}
                  className="w-full pr-3 py-2 focus:outline-hidden text-xs text-slate-800 bg-transparent"
                />
              </div>

              {/* Quick meetup spot suggestions */}
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {suggestedLocations.map((spot) => (
                  <button
                    key={spot}
                    type="button"
                    onClick={() => setMeetingLocation(spot)}
                    className={`text-[10px] px-2.5 py-1 rounded-full border transition ${
                      meetingLocation === spot
                        ? 'bg-[#0f3a98] text-white border-[#0f3a98]'
                        : 'bg-white text-[#0f3a98] border-blue-200 hover:border-[#0f3a98]'
                    }`}
                  >
                    {spot}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setError('');
                if (onBackToBroker) {
                  onBackToBroker();
                } else {
                  setStep('confirm_broker');
                }
              }}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-1.5 shrink-0 transition"
            >
              <FaIcon icon="fa-solid fa-arrow-left" className="text-[10px]" />
              <span>Back</span>
            </button>
            <button
              type="button"
              onClick={handleGoToPayment}
              className="flex-1 px-4 py-2.5 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm transition"
            >
              <span>Continue</span>
              <FaIcon icon="fa-solid fa-arrow-right" className="text-[10px] text-[#ffbe00]" />
            </button>
          </div>
        </form>
      ) : (
        /* PART 3: Inspection Fee Payment Option Only */
        <form onSubmit={handleConfirm} className="space-y-3">
          {/* Compact Meetup Summary Chip */}
          <div className="px-3 py-2 rounded-xl bg-[#e8effc]/60 border border-blue-100 flex items-center justify-between gap-2 text-[11px] text-[#0f3a98]">
            <span className="truncate font-medium">
              <FaIcon icon="fa-solid fa-calendar-check" className="text-[#ffbe00] mr-1.5" />
              {meetingDate} at {meetingTime} • {meetingLocation}
            </span>
            <button
              type="button"
              onClick={() => { setError(''); setStep('schedule'); }}
              className="text-[10px] font-semibold underline shrink-0"
            >
              Edit
            </button>
          </div>

          {/* Timing Option: Pay First via Mobile Money OR Pay After Inspection */}
          <div className="space-y-2">
            <div className="text-[11px] font-semibold text-[#0f3a98] text-center">
              Choose Inspection Fee Payment Option
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => { setTiming('now_momo'); setError(''); }}
                className={`p-2.5 rounded-xl border text-left transition flex flex-col gap-0.5 ${
                  timing === 'now_momo'
                    ? 'border-[#0f3a98] bg-[#0f3a98] text-white shadow-xs'
                    : 'border-slate-200 bg-[#f8fafc] text-slate-700 hover:border-blue-300'
                }`}
              >
                <span className="font-semibold text-[11px] flex items-center gap-1.5">
                  <FaIcon icon="fa-solid fa-mobile-screen-button" className={timing === 'now_momo' ? 'text-[#ffbe00]' : 'text-[#0f3a98]'} />
                  <span>Pay First Now</span>
                </span>
                <span className={`text-[10px] ${timing === 'now_momo' ? 'text-white/80' : 'text-slate-500'}`}>
                  Mobile Money
                </span>
              </button>

              <button
                type="button"
                onClick={() => { setTiming('after_inspection'); setError(''); }}
                className={`p-2.5 rounded-xl border text-left transition flex flex-col gap-0.5 ${
                  timing === 'after_inspection'
                    ? 'border-[#0f3a98] bg-[#0f3a98] text-white shadow-xs'
                    : 'border-slate-200 bg-[#f8fafc] text-slate-700 hover:border-blue-300'
                }`}
              >
                <span className="font-semibold text-[11px] flex items-center gap-1.5">
                  <FaIcon icon="fa-solid fa-clock" className={timing === 'after_inspection' ? 'text-[#ffbe00]' : 'text-[#0f3a98]'} />
                  <span>After Inspection</span>
                </span>
                <span className={`text-[10px] ${timing === 'after_inspection' ? 'text-white/80' : 'text-slate-500'}`}>
                  Pay broker on tour
                </span>
              </button>
            </div>
          </div>

          {timing === 'after_inspection' && (
            <div className="space-y-1.5 bg-[#e8effc]/60 p-2.5 rounded-xl border border-blue-100">
              <div className="text-[11px] font-medium text-[#0f3a98] text-center">
                How will you pay the broker after inspection?
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => { setAfterMethod('mobile_money'); setError(''); }}
                  className={`py-1.5 px-2 rounded-lg border text-[11px] font-medium flex items-center justify-center gap-1.5 transition ${
                    afterMethod === 'mobile_money'
                      ? 'border-[#0f3a98] bg-white text-[#0f3a98] shadow-xs'
                      : 'border-transparent bg-white/60 text-slate-600'
                  }`}
                >
                  <FaIcon icon="fa-solid fa-mobile-screen" className="text-[#ffbe00]" />
                  <span>Mobile Money</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setAfterMethod('cash'); setError(''); }}
                  className={`py-1.5 px-2 rounded-lg border text-[11px] font-medium flex items-center justify-center gap-1.5 transition ${
                    afterMethod === 'cash'
                      ? 'border-[#0f3a98] bg-white text-[#0f3a98] shadow-xs'
                      : 'border-transparent bg-white/60 text-slate-600'
                  }`}
                >
                  <FaIcon icon="fa-solid fa-money-bill-wave" className="text-[#ffbe00]" />
                  <span>Cash in Hand</span>
                </button>
              </div>
            </div>
          )}

          {usesMomo && (
            <>
              <MomoProviderToggle provider={provider} onChange={setProvider} />
              <div className="flex items-center rounded-lg border border-blue-200 focus-within:border-[#0f3a98] bg-white overflow-hidden">
                <span className="pl-3 pr-2 py-2 text-xs text-slate-400 font-medium select-none shrink-0 border-r border-blue-100">
                  +256
                </span>
                <input
                  type="tel"
                  required
                  placeholder={timing === 'now_momo' ? '770 000 000 (MoMo number to pay now)' : '770 000 000 (MoMo number for tour)'}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 focus:outline-hidden text-xs text-slate-800 bg-transparent"
                />
              </div>
            </>
          )}

          {/* Refund Policy & Required Acceptance Checkbox */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-[11px] text-slate-600 leading-relaxed">
            <div className="font-semibold text-[#0f3a98] flex items-center gap-1.5">
              <FaIcon icon="fa-solid fa-shield-halved" className="text-[#ffbe00]" />
              <span>Refund Policy</span>
            </div>
            <p>
              <strong>100% refund</strong> if the broker does not show up or the room is already full. Semester rent is always paid directly at the hostel desk. Support: 0793919128.
            </p>
            <label className="flex items-start gap-2 pt-1 cursor-pointer text-slate-800 font-medium">
              <input
                type="checkbox"
                checked={acceptedRefundPolicy}
                onChange={(e) => {
                  setAcceptedRefundPolicy(e.target.checked);
                  if (e.target.checked) setError('');
                }}
                className="mt-0.5 rounded border-slate-300 text-[#0f3a98] focus:ring-[#0f3a98]"
              />
              <span>I accept the Refund Policy</span>
            </label>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => { setError(''); setStep('schedule'); }}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-1.5 shrink-0 transition"
            >
              <FaIcon icon="fa-solid fa-arrow-left" className="text-[10px]" />
              <span>Back</span>
            </button>
            <button
              type="submit"
              disabled={!acceptedRefundPolicy}
              className="flex-1 px-4 py-2.5 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm transition"
            >
              <FaIcon
                icon={timing === 'now_momo' ? 'fa-solid fa-shield-halved' : 'fa-solid fa-calendar-check'}
                className="text-xs text-[#ffbe00]"
              />
              <span>
                {timing === 'now_momo'
                  ? `Pay (${feeLabel}) & Book`
                  : afterMethod === 'mobile_money'
                    ? `Book (${provider === 'airtel' ? 'Airtel' : 'MTN'} After)`
                    : 'Book (Pay Cash After)'}
              </span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function ContactModal({
  hostel,
  offers,
  selectedRoom,
  isOpen,
  onClose,
  onRequireAuth
}: ContactModalProps) {
  const { currentUser, isAuthenticated } = useAuth();
  const [acknowledgedOffers, setAcknowledgedOffers] = useState<Record<string, boolean>>({});
  const [brokerNoticePending, setBrokerNoticePending] = useState<Offer | null>(null);
  const [acceptedBroker, setAcceptedBroker] = useState<{
    brokerId: string;
    brokerName: string;
    feeUgx: number;
  } | null>(null);
  const [custodianStep, setCustodianStep] = useState<'overview' | 'method' | 'phone' | 'terms'>('overview');
  const [acceptedRefundTerms, setAcceptedRefundTerms] = useState(false);

  // Connection Fee State (UGX 5,000)
  const CONNECTION_FEE_UGX = 5000;
  const [unlockedHostels, setUnlockedHostels] = useState<string[]>([]);
  const [momoProvider, setMomoProvider] = useState<'mtn' | 'airtel'>('mtn');
  const [momoPhone, setMomoPhone] = useState('');
  const [isPayingFee, setIsPayingFee] = useState(false);
  const [paymentStep, setPaymentStep] = useState<'form' | 'prompting' | 'paid'>('form');
  const [paymentRef, setPaymentRef] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Broker / Connection searching animation state (runs for EVERY hostel before revealing price & contact)
  const [brokerSearchState, setBrokerSearchState] = useState<'searching' | 'matched'>('searching');
  const [searchStep, setSearchStep] = useState(0);
  const [searchProgress, setSearchProgress] = useState(0);
  const [matchedBrokerIndex, setMatchedBrokerIndex] = useState(0);

  const verifiedBrokers = [
    {
      name: 'Wakhungu Ben',
      title: 'Senior Campus Broker',
      residentType: 'student' as const,
      avatarUrl: '/5802984696961503515.jpg',
      phone: '+256793919128',
      whatsapp: '256793919128',
      rating: 4.9,
      reviews: 142,
      distance: '320m away',
      eta: 'Arrives in ~8 mins',
      accessFeeUgx: 10000,
      verifiedId: 'SCOUT-UG-8821',
      campus: hostel?.campus || 'Makerere University',
      area: hostel?.area || 'Kikoni'
    },
    {
      name: 'Kigozi Brian',
      title: 'Lead Campus Broker',
      residentType: 'student' as const,
      avatarUrl: '/5802984696961503515.jpg',
      phone: '+256772345678',
      whatsapp: '256772345678',
      rating: 4.8,
      reviews: 98,
      distance: '450m away',
      eta: 'Arrives in ~12 mins',
      accessFeeUgx: 10000,
      verifiedId: 'SCOUT-UG-5419',
      campus: hostel?.campus || 'Makerere University',
      area: hostel?.area || 'Kikoni'
    },
    {
      name: 'Ssempa Ronald',
      title: 'Verified Area Broker',
      residentType: 'communal' as const,
      avatarUrl: '/5802984696961503515.jpg',
      phone: '+256705678901',
      whatsapp: '256705678901',
      rating: 4.9,
      reviews: 175,
      distance: '500m away',
      eta: 'Arrives in ~15 mins',
      accessFeeUgx: 5000,
      verifiedId: 'SCOUT-UG-9102',
      campus: hostel?.campus || 'Makerere University',
      area: hostel?.area || 'Kikoni'
    }
  ];

  // Load unlocked hostels from localStorage + PostgreSQL (/api/v1/unlocks) for cross-device persistence
  useEffect(() => {
    try {
      const saved = localStorage.getItem('hostel_connect_unlocked');
      if (saved) {
        setUnlockedHostels(JSON.parse(saved));
      }
    } catch (e) {
      // fallback
    }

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
  }, [currentUser?.id, isOpen]);

  const isUnlocked = hostel ? unlockedHostels.includes(hostel.id) : false;
  const hostelOffers = hostel ? offers.filter(o => o.hostelId === hostel.id) : [];
  // Strictly ONLY hostels added/claimed by custodians get the Official Custodian Listing screen
  const hasCustodian = hostel ? hostel.status === 'claimed' : false;

  // Use the exact selected room's rent when a room is chosen (falls back to lowest room rent)
  const minRentUgx = hostel?.rooms?.length ? Math.min(...hostel.rooms.map(r => r.rentUgx)) : 0;
  const activeRentUgx = selectedRoom?.rentUgx || minRentUgx;
  const roomPriceLabel = activeRentUgx > 0 ? formatUGX(activeRentUgx) : 'Contact for rate';
  const roomRentSubtitle = selectedRoom ? `${selectedRoom.name} • paid at hostel desk` : 'Paid directly at hostel desk';

  // If uploaded by custodian, strictly NO brokers are shown since the student approaches the hostel themselves directly!
  const effectiveOffers: Offer[] = (hostel && hasCustodian)
    ? (hostelOffers.filter(o => o.userRole === 'custodian').length > 0
        ? hostelOffers.filter(o => o.userRole === 'custodian')
        : [
            {
              id: `off_${hostel.id}_custodian`,
              hostelId: hostel.id,
              userId: hostel.verifiedOwnerId || 'usr_custodian',
              userName: 'Official Hostel Warden / Custodian',
              userRole: 'custodian' as const,
              isVerified: true,
              isAuthorised: true,
              accessFeeUgx: 0,
              contactPhone: '+256701333444',
              whatsapp: '+256701333444',
              status: 'active',
              notes: 'Official Management Desk. Approach desk directly for physical room allocation.',
              createdAt: new Date().toISOString(),
              responseRatePct: 98
            }
          ])
    : hostelOffers.filter(o => o.userRole === 'broker');

  // Minimum duration for the live broker search screen before displaying matched results & price
  const BROKER_SEARCH_MIN_DURATION_MS = 10000;
  const searchTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const searchIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearSearchTimers = () => {
    searchTimersRef.current.forEach(clearTimeout);
    searchTimersRef.current = [];
    if (searchIntervalRef.current) {
      clearInterval(searchIntervalRef.current);
      searchIntervalRef.current = null;
    }
  };

  const runBrokerSearchSequence = () => {
    clearSearchTimers();
    setBrokerSearchState('searching');
    setSearchStep(0);
    setSearchProgress(4);

    const startedAt = Date.now();
    searchIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const pct = Math.min(100, Math.max(4, Math.round((elapsed / BROKER_SEARCH_MIN_DURATION_MS) * 100)));
      setSearchProgress(pct);
      if (pct >= 100 && searchIntervalRef.current) {
        clearInterval(searchIntervalRef.current);
        searchIntervalRef.current = null;
      }
    }, 80);

    searchTimersRef.current = [
      setTimeout(() => setSearchStep(1), 2500),
      setTimeout(() => setSearchStep(2), 5200),
      setTimeout(() => setSearchStep(3), 8000),
      setTimeout(() => {
        setSearchProgress(100);
        setBrokerSearchState('matched');
      }, BROKER_SEARCH_MIN_DURATION_MS),
    ];
  };

  // Run the live searching-for-broker animation for EVERY hostel whenever the modal opens (unless already unlocked)
  useEffect(() => {
    if (!isOpen || !hostel) {
      clearSearchTimers();
      setAcceptedBroker(null);
      setCustodianStep('overview');
      setAcceptedRefundTerms(false);
      return;
    }
    setAcceptedBroker(null);
    setCustodianStep('overview');
    setAcceptedRefundTerms(false);

    setPaymentStep('form');
    setErrorMsg('');
    setBrokerNoticePending(null);

    // Show the actual broker/custodian who listed this hostel immediately (no fake 10s delay)
    clearSearchTimers();
    setSearchProgress(100);
    setSearchStep(3);
    setBrokerSearchState('matched');

    return () => {
      clearSearchTimers();
    };
  }, [isOpen, hostel?.id]);

  if (!isOpen || !hostel) return null;

  // Hard guard: guests must create an account / sign in before booking or unlocking
  if (!isAuthenticated || !currentUser) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
        <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl border border-slate-200 p-6 text-center space-y-4 font-sans">
          <div className="w-12 h-12 rounded-full bg-[#0f3a98] text-white mx-auto flex items-center justify-center shadow-xs">
            <FaIcon icon="fa-solid fa-user-lock" className="text-base text-white" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-[#0f3a98]">Create an Account to Book</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              You can browse and like hostels freely, but you need an account to book a room or schedule an inspection.
            </p>
          </div>
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-medium hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onRequireAuth();
              }}
              className="flex-1 py-2.5 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] text-white text-xs font-semibold shadow-sm transition"
            >
              Create Account / Sign In →
            </button>
          </div>
        </div>
      </div>
    );
  }

  const triggerManualBrokerSearch = () => {
    setMatchedBrokerIndex((prev) => (prev + 1) % verifiedBrokers.length);
    runBrokerSearchSequence();
  };

  const handlePayConnectionFee = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!momoPhone.trim() || momoPhone.replace(/\D/g, '').length < 9) {
      setErrorMsg('Please enter a valid Ugandan phone number.');
      return;
    }

    setIsPayingFee(true);
    setPaymentStep('prompting');

    // Simulate USSD MoMo deduction after 2.8s
    setTimeout(() => {
      const generatedRef = `MOMO-CONN-${Math.floor(100000 + Math.random() * 900000)}`;
      setPaymentRef(generatedRef);

      const nextUnlocked = unlockedHostels.includes(hostel.id)
        ? unlockedHostels
        : [...unlockedHostels, hostel.id];
      setUnlockedHostels(nextUnlocked);
      try {
        localStorage.setItem('hostel_connect_unlocked', JSON.stringify(nextUnlocked));
      } catch (err) {}

      // Persist unlock in PostgreSQL so it stays unlocked across all devices for this account
      if (currentUser?.id) {
        fetch('/api/v1/unlocks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: currentUser.id,
            hostelId: hostel.id,
            paymentRef: generatedRef,
            amountUgx: CONNECTION_FEE_UGX,
            momoProvider,
            momoPhone: `+256${momoPhone.trim().replace(/^\+?256|^0/, '')}`,
          }),
        }).catch(() => {});
      }

      setIsPayingFee(false);
      setPaymentStep('paid');
      setCustodianStep('overview');
    }, 2800);
  };

  const handleLogLead = async (offer: Offer, type: 'call' | 'whatsapp') => {
    if (!currentUser) return;

    try {
      await fetch('/api/v1/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: currentUser.id,
          studentName: currentUser.name,
          studentPhone: currentUser.phone,
          hostelId: hostel.id,
          offerId: offer.id,
          type
        })
      });
    } catch (e) {
      console.error('Lead log failed', e);
    }
  };

  const handleInitiateAction = (offer: Offer, actionType: 'call' | 'whatsapp') => {
    if (!isAuthenticated || !currentUser) {
      onRequireAuth();
      return;
    }

    if (offer.userRole === 'broker' && !acknowledgedOffers[offer.id]) {
      setBrokerNoticePending(offer);
      return;
    }

    handleLogLead(offer, actionType);

    if (actionType === 'call') {
      window.location.href = getPhoneDialerLink(offer.contactPhone);
    } else {
      const msg = offer.userRole === 'custodian'
        ? `Hello ${offer.userName}, I saw your official listing for student rooms in ${hostel.area} near ${hostel.campus} on Hostel Connect Uganda. Is there an available room?`
        : `Hello ${offer.userName}, I saw the student rooms in ${hostel.area} near ${hostel.campus} on Hostel Connect Uganda. Can you guide me for an in-person room inspection?`;
      window.open(getWhatsAppDeepLink(offer.whatsapp, msg), '_blank');
    }
  };

  const confirmBrokerNotice = () => {
    if (brokerNoticePending) {
      setAcknowledgedOffers(prev => ({ ...prev, [brokerNoticePending.id]: true }));
      setBrokerNoticePending(null);
    }
  };

  const activeScout = verifiedBrokers[matchedBrokerIndex];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs font-sans animate-in fade-in duration-200">
      <div className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200 max-h-[92vh] flex flex-col overflow-hidden">

        {/* Header (Shields actual hostel name until unlocked) */}
        <div className="relative p-4 sm:p-5 border-b border-blue-100 bg-[#e8effc]/50 text-center">
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-[#0f3a98] hover:bg-[#0a2666] text-white flex items-center justify-center transition shadow-sm"
          >
            <FaIcon icon="fa-solid fa-xmark" className="text-xs text-white" />
          </button>

          <div className="min-w-0 flex flex-col items-center px-8">
            <h3 className="font-semibold text-[#0f3a98] text-base sm:text-lg leading-snug text-center">
              {acceptedBroker
                ? 'Set Meetup Time with Broker'
                : custodianStep !== 'overview' && !isUnlocked
                  ? 'Unlock Custodian Contact'
                  : hasCustodian
                    ? 'Official Hostel Custodian'
                    : 'Matched Campus Broker'}
            </h3>
          </div>
        </div>

        {/* Modal Content */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
          {acceptedBroker ? (
            /* DEDICATED ZERO-SCROLL BOOKING WIZARD (Hides hostel & broker profile clutter) */
            <div className="animate-in fade-in duration-200 font-sans">
              <BrokerInspectionCheckout
                hostelId={hostel.id}
                hostelName={hostel.name}
                brokerId={acceptedBroker.brokerId}
                brokerName={acceptedBroker.brokerName}
                area={hostel.area}
                campus={hostel.campus}
                feeUgx={acceptedBroker.feeUgx}
                studentId={currentUser?.id}
                studentName={currentUser?.name}
                studentPhone={currentUser?.phone}
                studentEmail={currentUser?.email}
                startDirectlyInSchedule
                onBackToBroker={() => setAcceptedBroker(null)}
              />
            </div>
          ) : custodianStep !== 'overview' && !isUnlocked ? (
            /* DEDICATED 3-STEP CUSTODIAN UNLOCK WIZARD (Method -> Phone -> Refund Terms & Pay) */
            <div className="space-y-4 animate-in fade-in duration-200 font-sans">
              {/* Step Progress Bar */}
              {paymentStep !== 'prompting' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#0f3a98]">
                    <span>
                      {custodianStep === 'method'
                        ? 'Step 1 of 3 • Payment Method'
                        : custodianStep === 'phone'
                          ? 'Step 2 of 3 • Mobile Money Number'
                          : 'Step 3 of 3 • Refund Terms & Pay'}
                    </span>
                    <span className="text-slate-400 font-medium">
                      {custodianStep === 'method' ? '33%' : custodianStep === 'phone' ? '67%' : '100%'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <div className="h-1.5 rounded-full bg-[#0f3a98]" />
                    <div className={`h-1.5 rounded-full transition-all ${custodianStep === 'phone' || custodianStep === 'terms' ? 'bg-[#0f3a98]' : 'bg-slate-200'}`} />
                    <div className={`h-1.5 rounded-full transition-all ${custodianStep === 'terms' ? 'bg-[#0f3a98]' : 'bg-slate-200'}`} />
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="text-xs text-[#0f3a98] bg-[#ffbe00]/20 px-3 py-2 rounded-xl font-medium flex items-center gap-2">
                  <FaIcon icon="fa-solid fa-circle-exclamation" className="text-[#0f3a98] shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {paymentStep === 'prompting' ? (
                <div className="p-6 rounded-2xl bg-[#0f3a98] text-white text-center space-y-2.5 animate-pulse">
                  <FaIcon icon="fa-solid fa-spinner" className="animate-spin text-2xl text-[#ffbe00]" />
                  <div className="text-sm font-semibold">Sending Mobile Money prompt...</div>
                  <div className="text-xs text-blue-200">
                    Enter your PIN on +256 {momoPhone} to approve UGX {CONNECTION_FEE_UGX.toLocaleString()}.
                  </div>
                </div>
              ) : custodianStep === 'method' ? (
                <div className="space-y-4">
                  <div className="text-xs text-slate-600 text-center">
                    Choose the Mobile Money network you want to pay with:
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => { setMomoProvider('mtn'); setErrorMsg(''); }}
                      className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-2.5 transition ${
                        momoProvider === 'mtn'
                          ? 'border-[#ffbe00] bg-[#ffbe00]/15 text-[#0f3a98] shadow-xs'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <img src="/MTN%20mobile%20money.png" alt="MTN MoMo" className="h-9 w-auto object-contain rounded-md" />
                      <span className="text-xs font-semibold">MTN MoMo</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => { setMomoProvider('airtel'); setErrorMsg(''); }}
                      className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-2.5 transition ${
                        momoProvider === 'airtel'
                          ? 'border-[#0f3a98] bg-[#e8effc] text-[#0f3a98] shadow-xs'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <img src="/Airtel%20mobile%20money.jpg" alt="Airtel Money" className="w-9 h-9 object-cover rounded-md" />
                      <span className="text-xs font-semibold">Airtel Money</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => { setErrorMsg(''); setCustodianStep('overview'); }}
                      className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-1.5 shrink-0 transition"
                    >
                      <FaIcon icon="fa-solid fa-arrow-left" className="text-[10px]" />
                      <span>Back</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => { setErrorMsg(''); setCustodianStep('phone'); }}
                      className="flex-1 py-2.5 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-sm transition"
                    >
                      <span>Continue</span>
                      <FaIcon icon="fa-solid fa-arrow-right" className="text-[10px] text-[#ffbe00]" />
                    </button>
                  </div>
                </div>
              ) : custodianStep === 'phone' ? (
                <div className="space-y-4">
                  <div className="p-3 rounded-xl bg-[#e8effc]/60 border border-blue-100 flex items-center justify-between text-xs">
                    <span className="text-slate-600 font-medium">Selected Network</span>
                    <span className="font-semibold text-[#0f3a98]">
                      {momoProvider === 'airtel' ? 'Airtel Money' : 'MTN MoMo'}
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Enter {momoProvider === 'airtel' ? 'Airtel Money' : 'MTN MoMo'} Number
                    </label>
                    <div className="flex items-center rounded-xl border border-slate-300 focus-within:border-[#0f3a98] focus-within:ring-2 focus-within:ring-[#0f3a98]/20 bg-white overflow-hidden">
                      <span className="pl-3.5 pr-2.5 py-2.5 text-sm text-slate-500 font-medium select-none shrink-0 border-r border-slate-200 bg-slate-50">
                        +256
                      </span>
                      <input
                        type="tel"
                        required
                        placeholder="770 000 000"
                        value={momoPhone}
                        onChange={(e) => setMomoPhone(e.target.value)}
                        className="w-full px-3.5 py-2.5 focus:outline-hidden text-sm text-slate-800 bg-transparent"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => { setErrorMsg(''); setCustodianStep('method'); }}
                      className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-1.5 shrink-0 transition"
                    >
                      <FaIcon icon="fa-solid fa-arrow-left" className="text-[10px]" />
                      <span>Back</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!momoPhone.trim() || momoPhone.replace(/\D/g, '').length < 9) {
                          setErrorMsg('Please enter a valid 9-digit Ugandan Mobile Money number.');
                          return;
                        }
                        setErrorMsg('');
                        setCustodianStep('terms');
                      }}
                      className="flex-1 py-2.5 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-sm transition"
                    >
                      <span>Continue</span>
                      <FaIcon icon="fa-solid fa-arrow-right" className="text-[10px] text-[#ffbe00]" />
                    </button>
                  </div>
                </div>
              ) : (
                /* Step 3 of 3: Refund Terms & Conditions + Final Pay */
                <form onSubmit={handlePayConnectionFee} className="space-y-4">
                  <div className="p-3.5 rounded-xl bg-[#e8effc]/60 border border-blue-100 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">Unlock Fee</span>
                      <span className="font-bold text-[#0f3a98]">UGX {CONNECTION_FEE_UGX.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">Mobile Money</span>
                      <span className="font-semibold text-slate-800">
                        {momoProvider === 'airtel' ? 'Airtel Money' : 'MTN MoMo'} • +256 {momoPhone}
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-[11px] text-slate-600 leading-relaxed">
                    <div className="text-xs font-semibold text-[#0f3a98] flex items-center gap-1.5">
                      <FaIcon icon="fa-solid fa-shield-halved" className="text-[#ffbe00]" />
                      <span>Refund Terms &amp; Conditions</span>
                    </div>
                    <ul className="list-disc pl-4 space-y-1">
                      <li><strong>100% Refund Guarantee</strong> if the room is already fully booked when you reach the hostel.</li>
                      <li>Unlocks direct custodian phone, WhatsApp &amp; exact walk-in address with no broker.</li>
                      <li>Semester rent is always paid directly at the hostel desk.</li>
                    </ul>
                    <label className="flex items-start gap-2 pt-1.5 cursor-pointer text-xs text-slate-800 font-medium">
                      <input
                        type="checkbox"
                        checked={acceptedRefundTerms}
                        onChange={(e) => setAcceptedRefundTerms(e.target.checked)}
                        className="mt-0.5 rounded border-slate-300 text-[#0f3a98] focus:ring-[#0f3a98]"
                      />
                      <span>I accept the Refund Terms &amp; Conditions</span>
                    </label>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => { setErrorMsg(''); setCustodianStep('phone'); }}
                      className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-1.5 shrink-0 transition"
                    >
                      <FaIcon icon="fa-solid fa-arrow-left" className="text-[10px]" />
                      <span>Back</span>
                    </button>
                    <button
                      type="submit"
                      disabled={isPayingFee || !acceptedRefundTerms}
                      className="flex-1 py-2.5 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-sm transition"
                    >
                      <FaIcon icon="fa-solid fa-lock-open" className="text-xs text-[#ffbe00]" />
                      <span>Pay UGX {CONNECTION_FEE_UGX.toLocaleString()} &amp; Unlock</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : (
          <>
          {brokerNoticePending && (
            <div className="p-4 rounded-xl bg-[#ffbe00]/10 border-2 border-[#ffbe00] text-slate-800 space-y-3">
              <div className="flex items-start gap-2.5">
                <FaIcon icon="fa-solid fa-triangle-exclamation" className="text-[#0f3a98] text-lg shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-sm text-[#0f3a98]">Important Broker Notice</h4>
                  <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                    This broker charges a viewing / inspection fee of{' '}
                    <strong className="font-semibold text-[#0f3a98]">
                      {brokerNoticePending.accessFeeUgx > 0
                        ? formatUGX(brokerNoticePending.accessFeeUgx)
                        : 'No fee'}
                    </strong>
                    . Hostel semester rent is set by the hostel owner.
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1 font-medium">
                    Hostel Connect never handles deposit or semester rent payments.
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  onClick={() => setBrokerNoticePending(null)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmBrokerNotice}
                  className="px-4 py-1.5 rounded-lg bg-[#0f3a98] hover:bg-[#0a2666] text-white text-xs font-medium transition shadow-sm"
                >
                  I Understand & Continue
                </button>
              </div>
            </div>
          )}

          {/* STEP 1: Live Broker / Connection Search Animation (Shown for EVERY hostel before displaying price) */}
          {brokerSearchState === 'searching' ? (
            <div className="py-2 px-1 text-center space-y-3.5 flex flex-col items-center justify-center font-sans">
              {/* Ride-Hailing Style Campus Map Backdrop + Monochrome Blue Concentric Waves */}
              <div className="relative w-full max-w-sm h-40 rounded-2xl border border-blue-200/80 bg-[#edf2fc] overflow-hidden flex items-center justify-center shadow-inner">
                {/* Clean Vector Campus Street Map (Theme Blue & White only, no gradients) */}
                <svg
                  viewBox="0 0 360 160"
                  preserveAspectRatio="xMidYMid slice"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  aria-hidden="true"
                >
                  {/* Soft campus map blocks */}
                  <rect width="360" height="160" fill="#edf2fc" />
                  <polygon points="18,16 96,12 106,58 24,64" fill="#e2ebfb" rx="4" />
                  <polygon points="122,10 218,14 210,56 126,52" fill="#e2ebfb" rx="4" />
                  <polygon points="240,12 342,18 334,68 232,58" fill="#e2ebfb" rx="4" />
                  <polygon points="16,80 104,74 114,142 22,148" fill="#e2ebfb" rx="4" />
                  <polygon points="246,84 344,88 338,146 236,140" fill="#e2ebfb" rx="4" />
                  <polygon points="128,74 224,78 218,144 132,140" fill="#e6eefc" rx="4" />

                  {/* Main & secondary white roads */}
                  <path d="M-10 38 Q 95 28, 185 44 T 370 34" fill="none" stroke="#ffffff" strokeWidth="8" strokeLinecap="round" />
                  <path d="M-10 108 Q 100 120, 190 98 T 370 112" fill="none" stroke="#ffffff" strokeWidth="7" strokeLinecap="round" />
                  <path d="M68 -10 Q 82 72, 62 170" fill="none" stroke="#ffffff" strokeWidth="7" strokeLinecap="round" />
                  <path d="M182 -10 Q 170 76, 194 170" fill="none" stroke="#ffffff" strokeWidth="8" strokeLinecap="round" />
                  <path d="M292 -10 Q 278 82, 304 170" fill="none" stroke="#ffffff" strokeWidth="6" strokeLinecap="round" />

                  {/* Fine neighborhood streets */}
                  <path d="M12 68 L348 74" fill="none" stroke="#ffffff" strokeWidth="3.5" />
                  <path d="M126 12 L134 148" fill="none" stroke="#ffffff" strokeWidth="3.5" />
                  <path d="M236 8 L226 152" fill="none" stroke="#ffffff" strokeWidth="3.5" />
                </svg>

                {/* Area tag pill on map corner */}
                <div className="absolute top-2 left-2.5 z-20 px-2 py-0.5 rounded-full bg-white/95 border border-blue-200/80 text-[10px] font-semibold text-[#0f3a98] flex items-center gap-1 shadow-2xs">
                  <FaIcon icon="fa-solid fa-location-dot" className="text-[9px] text-[#0f3a98]" />
                  <span>{hostel.area}</span>
                </div>

                {/* Nearby Moving Campus Broker Markers along Map Roads (Solid Theme Blue) */}
                <div
                  className={`absolute top-5 right-9 w-7 h-7 rounded-full bg-[#0f3a98] text-white border-2 border-white shadow-sm flex items-center justify-center z-20 transition-all duration-500 ${
                    searchStep >= 0 ? 'opacity-100 scale-100' : 'opacity-60 scale-90'
                  }`}
                  style={{ animation: 'map-scout-drift 3.4s ease-in-out infinite' }}
                >
                  <FaIcon icon="fa-solid fa-person-walking" className="text-[11px] text-white" />
                </div>

                <div
                  className={`absolute top-12 left-7 w-7 h-7 rounded-full bg-[#0f3a98] text-white border-2 border-white shadow-sm flex items-center justify-center z-20 transition-all duration-500 ${
                    searchStep >= 1 ? 'opacity-100 scale-105' : 'opacity-70 scale-95'
                  }`}
                  style={{ animation: 'map-scout-drift 3.8s ease-in-out 0.6s infinite reverse' }}
                >
                  <FaIcon icon="fa-solid fa-person-walking" className="text-[11px] text-white" />
                </div>

                <div
                  className={`absolute bottom-4 left-12 w-6 h-6 rounded-full bg-[#0f3a98] text-white border-2 border-white shadow-sm flex items-center justify-center z-20 transition-all duration-500 ${
                    searchStep >= 2 ? 'opacity-100 scale-105' : 'opacity-65 scale-90'
                  }`}
                  style={{ animation: 'map-scout-drift 4.1s ease-in-out 0.3s infinite' }}
                >
                  <FaIcon icon="fa-solid fa-person-walking" className="text-[10px] text-white" />
                </div>

                <div
                  className={`absolute bottom-5 right-10 w-7 h-7 rounded-full bg-[#0f3a98] text-white border-2 border-white shadow-sm flex items-center justify-center z-20 transition-all duration-500 ${
                    searchStep >= 3 ? 'opacity-100 scale-110' : 'opacity-70 scale-95'
                  }`}
                  style={{ animation: 'map-scout-drift 3.2s ease-in-out 1s infinite reverse' }}
                >
                  <FaIcon icon="fa-solid fa-person-walking" className="text-[11px] text-white" />
                </div>

                {/* Concentric Solid-Blue Light Wave Circles centered on Map */}
                <div className="relative w-32 h-32 flex items-center justify-center z-10">
                  <span
                    className="absolute inset-0 rounded-full bg-[#0f3a98]/15"
                    style={{ animation: 'radar-ripple 2.4s ease-out infinite' }}
                  />
                  <span
                    className="absolute inset-0 rounded-full bg-[#0f3a98]/12"
                    style={{ animation: 'radar-ripple 2.4s ease-out 1.2s infinite' }}
                  />

                  <span
                    className="absolute w-32 h-32 rounded-full bg-[#0f3a98]/[0.08]"
                    style={{ animation: 'concentric-wave 2.4s ease-in-out 0s infinite' }}
                  />
                  <span
                    className="absolute w-[104px] h-[104px] rounded-full bg-[#0f3a98]/[0.15]"
                    style={{ animation: 'concentric-wave 2.4s ease-in-out 0.25s infinite' }}
                  />
                  <span
                    className="absolute w-[80px] h-[80px] rounded-full bg-[#0f3a98]/[0.25]"
                    style={{ animation: 'concentric-wave 2.4s ease-in-out 0.5s infinite' }}
                  />
                  <span
                    className="absolute w-[56px] h-[56px] rounded-full bg-[#0f3a98]/[0.42]"
                    style={{ animation: 'concentric-wave 2.4s ease-in-out 0.75s infinite' }}
                  />

                  {/* Crisp solid theme-blue center target */}
                  <div className="relative w-10 h-10 rounded-full bg-[#0f3a98] text-white border-2 border-white flex items-center justify-center shadow-sm z-10">
                    <FaIcon icon="fa-solid fa-magnifying-glass" className="text-xs text-white" />
                  </div>
                </div>
              </div>

              {/* Status Headline & Smooth 10s Progress Bar */}
              <div className="w-full max-w-sm space-y-2">
                <div className="space-y-1">
                  <h4 className="text-base font-semibold text-[#0f3a98]">
                    Searching Most Suitable & Nearest Broker...
                  </h4>
                  <p className="text-xs text-slate-500 font-normal">
                    Checking vetted scouts & live availability around {hostel.area}
                  </p>
                </div>

                {/* Moving Progress Track (state-driven 0-100% over 10s) */}
                <div className="space-y-1">
                  <div className="w-full h-2.5 rounded-full bg-[#e8effc] overflow-hidden border border-blue-200/80 p-0.5">
                    <div
                      className="h-full rounded-full bg-[#0f3a98] transition-[width] duration-100 ease-linear"
                      style={{
                        width: `${searchProgress}%`,
                        backgroundColor: '#0f3a98',
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#0f3a98]/80 px-0.5">
                    <span>Scanning {hostel.campus}</span>
                    <span>
                      {searchProgress}% &bull; Step {Math.min(searchStep + 1, 4)} of 4
                    </span>
                  </div>
                </div>
              </div>

              {/* Progressive Live Search Milestones */}
              <div className="w-full max-w-sm bg-[#f8fafc] p-3 rounded-2xl border border-blue-200/80 text-left space-y-1.5 text-xs font-medium">
                {[
                  `Calibrating campus location: ${hostel.campus}`,
                  `Searching nearest hostel brokers in ${hostel.area}...`,
                  'Fetching verified room rates & fee pricing...',
                  hasCustodian
                    ? 'Direct official custodian found — no broker needed!'
                    : 'Matching top-rated verified broker for you...',
                ].map((label, idx) => {
                  const isDone = searchStep > idx;
                  const isActive = searchStep === idx;
                  return (
                    <div
                      key={label}
                      className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl transition-all duration-300 ${
                        isActive
                          ? 'bg-[#e8effc] text-[#0f3a98] shadow-2xs'
                          : isDone
                            ? 'text-[#0f3a98]'
                            : 'text-slate-400'
                      }`}
                    >
                      <FaIcon
                        icon={
                          isDone
                            ? 'fa-solid fa-circle-check'
                            : isActive
                              ? 'fa-solid fa-spinner'
                              : 'fa-regular fa-circle'
                        }
                        className={`text-xs shrink-0 ${
                          isActive
                            ? 'animate-spin text-[#ffbe00]'
                            : isDone
                              ? 'text-[#0f3a98]'
                              : 'text-slate-300'
                        }`}
                      />
                      <span>{label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : effectiveOffers.length === 0 ? (
            /* STEP 2A: Matched Campus Scout Fallback (Non-Custodian Hostels without seeded broker offers) */
            <div className="space-y-3.5 animate-in fade-in duration-300 font-sans">
              {/* Broker Card */}
              <div className="rounded-2xl border-2 border-[#0f3a98] bg-white overflow-hidden shadow-md">
                {/* Centered Profile Header */}
                <BrokerProfileHeader
                  name={activeScout.name}
                  subtitle={`${activeScout.title} • ${activeScout.campus}`}
                  avatarUrl={activeScout.avatarUrl}
                  residentType={activeScout.residentType}
                  stats={[
                    { value: `${activeScout.rating} ★`, label: 'Rating' },
                    { value: `${activeScout.reviews}`, label: 'Inspections' },
                    { value: activeScout.distance.replace(' away', ''), label: 'Distance' },
                  ]}
                />

                {/* Card Body */}
                <div className="p-4 space-y-3 bg-[#f8fafc]">
                  {/* 2 Independent Horizontal Price Buttons */}
                  <div className="flex flex-col gap-2.5">
                    <PriceBarButton
                      label="Semester Rent"
                      subtitle="Paid directly at hostel desk"
                      icon="fa-solid fa-bed"
                    >
                      {roomPriceLabel}
                    </PriceBarButton>
                    <PriceBarButton
                      label="Broker Viewing Fee"
                      subtitle="Physical room tour & escort"
                      icon="fa-solid fa-person-walking"
                    >
                      <span>{formatUGX(activeScout.accessFeeUgx)}</span>
                    </PriceBarButton>
                  </div>

                  {/* Proximity & ETA Grid */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-white p-2.5 rounded-xl border border-blue-100">
                      <div className="text-[10px] text-slate-400 font-medium uppercase">Campus Distance</div>
                      <div className="font-medium text-[#0f3a98] text-xs mt-0.5 flex items-center gap-1">
                        <FaIcon icon="fa-solid fa-location-dot" className="text-[#ffbe00] text-xs" />
                        <span>{activeScout.distance}</span>
                      </div>
                    </div>

                    <div className="bg-white p-2.5 rounded-xl border border-blue-100">
                      <div className="text-[10px] text-slate-400 font-medium uppercase">Estimated Arrival</div>
                      <div className="font-medium text-[#0f3a98] text-xs mt-0.5 flex items-center gap-1">
                        <FaIcon icon="fa-solid fa-person-walking" className="text-[#0f3a98] text-xs" />
                        <span>{activeScout.eta}</span>
                      </div>
                    </div>
                  </div>

                  {/* Guarantee Notice */}
                  <div className="text-xs text-slate-600 bg-white p-3 rounded-xl border border-blue-100 space-y-1">
                    <div className="font-medium text-[#0f3a98] flex items-center gap-1.5 text-xs">
                      <FaIcon icon="fa-solid fa-shield-halved" className="text-[#ffbe00]" />
                      <span>Direct Key Access & Viewing Guarantee</span>
                    </div>
                    <p className="text-[11px] text-slate-500 font-normal leading-relaxed">
                      This verified scout will guide your inspection of available rooms and introduce you directly to the hostel desk with transparent pricing.
                    </p>
                  </div>

                  {/* Confirm Broker Button -> Opens Clean Dedicated Step-by-Step Form */}
                  <button
                    type="button"
                    onClick={() =>
                      setAcceptedBroker({
                        brokerId: activeScout.verifiedId,
                        brokerName: activeScout.name,
                        feeUgx: activeScout.accessFeeUgx,
                      })
                    }
                    className="w-full px-4 py-3 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 shadow-md transition active:scale-[0.99]"
                  >
                    <FaIcon icon="fa-solid fa-circle-check" className="text-sm text-[#ffbe00]" />
                    <span>Confirm Broker ({activeScout.name.replace(/\s*\(.*?\)\s*/g, '').trim()})</span>
                    <FaIcon icon="fa-solid fa-arrow-right" className="text-xs text-white" />
                  </button>

                  <button
                    onClick={triggerManualBrokerSearch}
                    className="w-full text-center text-xs text-[#0f3a98] hover:text-[#0a2666] font-medium pt-1 flex items-center justify-center gap-1.5 transition"
                  >
                    <FaIcon icon="fa-solid fa-arrows-rotate" className="text-[10px] text-[#ffbe00]" />
                    <span>Find another nearby broker</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* STEP 2B: Matched Custodian Listing OR Seeded Broker Offer */
            <div className="space-y-3.5 animate-in fade-in duration-300 font-sans">
              {effectiveOffers.map((offer) => {
                const isCustodian = offer.userRole === 'custodian';

                // Custodian Listing (NOT yet unlocked -> show price + Mobile Money unlock)
                if (isCustodian && !isUnlocked) {
                  return (
                    <div
                      key={offer.id}
                      className="rounded-2xl border-2 border-[#0f3a98] bg-white overflow-hidden shadow-sm"
                    >
                      {/* Top Custodian Shield Banner */}
                      <div className="bg-[#0f3a98] px-4 py-3 text-white flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#0f3a98] text-xs shrink-0 shadow-xs">
                          <FaIcon icon="fa-solid fa-lock" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-white">
                            Official Custodian / Owner
                          </div>
                          <div className="text-[10px] text-blue-200 truncate">
                            Direct desk • {hostel.area}
                          </div>
                        </div>
                      </div>

                      {/* Price Breakdown + Locked Details */}
                      <div className="p-4 space-y-3.5 bg-[#f8fafc]">
                        {/* 2 Independent Horizontal Price Buttons on 2 Stacked Rows */}
                        <div className="flex flex-col gap-2.5">
                          <PriceBarButton
                            label="Semester Rent"
                            subtitle="Paid directly at hostel desk"
                            icon="fa-solid fa-bed"
                          >
                            {roomPriceLabel}
                          </PriceBarButton>
                          <PriceBarButton
                            label="Direct Unlock Fee"
                            subtitle="One-time warden contact access"
                            icon="fa-solid fa-lock-open"
                          >
                            <span>UGX {CONNECTION_FEE_UGX.toLocaleString()}</span>
                          </PriceBarButton>
                        </div>

                        <div className="flex flex-col items-center text-center sm:flex-row sm:items-center sm:justify-between sm:text-left gap-2.5 text-xs">
                          <div>
                            <div className="font-semibold text-[#0f3a98] text-sm">
                              Official Hostel Custodian & Warden
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              Direct Phone & WhatsApp: <span className="font-mono text-slate-500 font-medium">+256 701 ••• ••• (Locked)</span>
                            </div>
                          </div>

                          <div className="flex items-center justify-center sm:justify-end gap-1.5 opacity-55 pointer-events-none shrink-0">
                            <span className="px-2.5 py-1 rounded-lg bg-[#e8effc] text-[#0f3a98] text-xs font-medium flex items-center gap-1 border border-blue-200">
                              <FaIcon icon="fa-solid fa-lock" className="text-[10px]" /> Call
                            </span>
                            <span className="px-2.5 py-1 rounded-lg bg-[#e8effc] text-[#0f3a98] text-xs font-medium flex items-center gap-1 border border-blue-200">
                              <FaIcon icon="fa-solid fa-lock" className="text-[10px]" /> WhatsApp
                            </span>
                          </div>
                        </div>

                        {/* Clean Unlock CTA -> Launches 3-Step Payment Wizard */}
                        <button
                          type="button"
                          onClick={() => {
                            setErrorMsg('');
                            setCustodianStep('method');
                          }}
                          className="w-full py-3 px-4 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 shadow-md transition active:scale-[0.99]"
                        >
                          <FaIcon icon="fa-solid fa-lock-open" className="text-xs text-[#ffbe00]" />
                          <span>Unlock Custodian Contact (UGX {CONNECTION_FEE_UGX.toLocaleString()})</span>
                          <FaIcon icon="fa-solid fa-arrow-right" className="text-xs text-white" />
                        </button>
                      </div>
                    </div>
                  );
                }

                // UNLOCKED Custodian Listing OR Seeded Broker Listing
                return (
                  <div
                    key={offer.id}
                    className="rounded-2xl border-2 border-[#0f3a98] bg-white overflow-hidden shadow-md transition"
                  >
                    {/* Centered Profile Hero Header */}
                    <BrokerProfileHeader
                      name={offer.userName}
                      subtitle={isCustodian ? `Verified Management • ${hostel.area}` : `Verified Area Broker • ${hostel.area}`}
                      avatarUrl={
                        offer.avatarUrl && !offer.avatarUrl.includes('unsplash.com')
                          ? offer.avatarUrl
                          : !isCustodian
                            ? '/5802984696961503515.jpg'
                            : undefined
                      }
                      isCustodian={isCustodian}
                      residentType={offer.residentType}
                      stats={[
                        { value: `${offer.responseRatePct ?? 95}%`, label: 'Response' },
                        { value: isCustodian ? 'Direct' : (offer.accessFeeUgx > 0 ? formatUGX(offer.accessFeeUgx) : 'Free'), label: isCustodian ? 'Approach' : 'Inspection Fee' },
                        { value: hostel.area, label: 'Location' },
                      ]}
                    />

                    {/* Card Body */}
                    <div className="p-4 space-y-3 bg-[#f8fafc]">
                      {/* 2 Independent Horizontal Price Buttons on 2 Stacked Rows */}
                      <div className="flex flex-col gap-2.5">
                        <PriceBarButton
                          label="Semester Rent"
                          subtitle={roomRentSubtitle}
                          icon="fa-solid fa-bed"
                        >
                          {roomPriceLabel}
                        </PriceBarButton>
                        <PriceBarButton
                          label={isCustodian ? 'Connection Status' : 'Broker Access Fee'}
                          subtitle={isCustodian ? 'Direct custodian access unlocked' : 'Physical room tour & escort'}
                          icon={isCustodian ? 'fa-solid fa-shield-halved' : 'fa-solid fa-person-walking'}
                        >
                          {isCustodian
                            ? `Paid (UGX ${CONNECTION_FEE_UGX.toLocaleString()})`
                            : (offer.accessFeeUgx > 0 ? formatUGX(offer.accessFeeUgx) : 'Free (No fee)')}
                        </PriceBarButton>
                      </div>

                      {/* Revealed Hostel Name and Direct Self-Approach Directions once unlocked */}
                      {isCustodian && isUnlocked && (
                        <div className="space-y-1.5 p-3 rounded-xl bg-white border border-blue-100">
                          <div className="text-xs text-[#0f3a98] font-medium flex items-center gap-1.5">
                            <FaIcon icon="fa-solid fa-building" className="text-xs text-[#0f3a98]" />
                            <span>Official Hostel Name: <strong>{hostel.name}</strong></span>
                          </div>
                          <div className="text-xs text-slate-700 flex items-center gap-1.5">
                            <FaIcon icon="fa-solid fa-location-dot" className="text-xs text-[#ffbe00]" />
                            <span>Direct Address: <strong>{hostel.landmark} ({hostel.area})</strong></span>
                          </div>
                          <div className="text-[11px] text-[#0f3a98] bg-[#ffbe00]/25 px-2.5 py-1 rounded-lg font-medium flex items-center gap-1.5 mt-1">
                            <FaIcon icon="fa-solid fa-circle-check" className="text-[10px] text-[#0f3a98]" />
                            <span>Direct approach: You can now walk directly to the hostel desk yourself or call/WhatsApp below.</span>
                          </div>
                        </div>
                      )}

                      {paymentRef && isCustodian && (
                        <div className="text-[11px] text-[#0f3a98] font-medium px-1">
                          Receipt Ref: <span className="font-mono">{paymentRef}</span>
                        </div>
                      )}

                      {offer.notes && (
                        <div className="bg-white p-3 rounded-xl border border-blue-100 flex items-start gap-2.5 text-xs text-slate-600">
                          <FaIcon icon="fa-solid fa-quote-left" className="text-[#ffbe00] text-xs mt-0.5 shrink-0" />
                          <p className="italic leading-relaxed">{offer.notes}</p>
                        </div>
                      )}

                      {/* Custodian Direct Contacts OR Broker Inspection Checkout */}
                      {isCustodian ? (
                        <div className="pt-1 space-y-2.5">
                          <div className="bg-white px-3 py-2 rounded-xl border border-blue-100 flex items-center justify-between gap-2 text-xs">
                            <span className="text-slate-500 font-medium flex items-center gap-1.5">
                              <FaIcon icon="fa-solid fa-phone-volume" className="text-[#ffbe00] text-xs" />
                              <span>Direct Line</span>
                            </span>
                            <span className="text-[#0f3a98] font-mono font-semibold">
                              {offer.contactPhone}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              onClick={() => handleInitiateAction(offer, 'call')}
                              className="py-2.5 px-3 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] text-white text-xs font-medium flex items-center justify-center gap-1.5 transition shadow-sm"
                            >
                              <FaIcon icon="fa-solid fa-phone" className="text-xs text-[#ffbe00]" />
                              <span>Call</span>
                            </button>

                            <button
                              onClick={() => handleInitiateAction(offer, 'whatsapp')}
                              className="py-2.5 px-3 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white text-xs font-medium flex items-center justify-center gap-1.5 transition shadow-sm whitespace-nowrap"
                            >
                              <FaIcon icon="fa-brands fa-whatsapp" className="text-sm text-white" />
                              <span>WhatsApp</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setAcceptedBroker({
                              brokerId: offer.id,
                              brokerName: offer.userName,
                              feeUgx: offer.accessFeeUgx,
                            })
                          }
                          className="w-full px-4 py-3 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 shadow-md transition active:scale-[0.99]"
                        >
                          <FaIcon icon="fa-solid fa-circle-check" className="text-sm text-[#ffbe00]" />
                          <span>Confirm Broker ({offer.userName.replace(/\s*\(.*?\)\s*/g, '').trim()})</span>
                          <FaIcon icon="fa-solid fa-arrow-right" className="text-xs text-white" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          </>
          )}
        </div>

        {/* Footer info note (hidden during focused booking/unlock steps to keep modal clean) */}
        {!acceptedBroker && custodianStep === 'overview' && (
          <div className="p-3 bg-[#0f3a98] border-t border-[#0a2666] text-center text-[11px] text-white font-medium">
            <FaIcon icon="fa-solid fa-circle-info" className="text-xs mr-1 text-[#ffbe00]" />
            Semester rent is paid directly at the hostel desk.
          </div>
        )}
      </div>
    </div>
  );
}
