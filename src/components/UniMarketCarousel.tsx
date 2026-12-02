'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import FaIcon from './FaIcon';

export interface BusinessFlyer {
  id: string;
  businessName: string;
  category: string;
  headline: string;
  tagline: string;
  campusTarget: string;
  discountBadge?: string;
  imageUrl: string;
  contactAction: {
    type: 'whatsapp' | 'call' | 'link';
    value: string;
    label: string;
  };
}

const DEFAULT_FLYERS: BusinessFlyer[] = [
  {
    id: 'flyer-ad-1',
    businessName: 'Uni Market Featured Deal 1',
    category: 'Student Services',
    headline: 'Featured Campus Offer 1',
    tagline: 'Exclusive student offer near your university campus.',
    campusTarget: 'All Major Campuses',
    imageUrl: '/WEB%20ADVERT%201.png',
    contactAction: {
      type: 'whatsapp',
      value: 'https://wa.me/256793919128?text=Hello%20Hostel%20Connect%20Uni%20Market,%20I%20am%20interested%20in%20Advert%201',
      label: 'WhatsApp'
    }
  },
  {
    id: 'flyer-ad-2',
    businessName: 'Uni Market Featured Deal 2',
    category: 'Student Services',
    headline: 'Featured Campus Offer 2',
    tagline: 'Exclusive student offer near your university campus.',
    campusTarget: 'All Major Campuses',
    imageUrl: '/WEB%20ADVERT%202.png',
    contactAction: {
      type: 'whatsapp',
      value: 'https://wa.me/256793919128?text=Hello%20Hostel%20Connect%20Uni%20Market,%20I%20am%20interested%20in%20Advert%202',
      label: 'WhatsApp'
    }
  },
  {
    id: 'flyer-ad-3',
    businessName: 'Uni Market Featured Deal 3',
    category: 'Student Services',
    headline: 'Featured Campus Offer 3',
    tagline: 'Exclusive student offer near your university campus.',
    campusTarget: 'All Major Campuses',
    imageUrl: '/WEB%20ADVERT%203.png',
    contactAction: {
      type: 'whatsapp',
      value: 'https://wa.me/256793919128?text=Hello%20Hostel%20Connect%20Uni%20Market,%20I%20am%20interested%20in%20Advert%203',
      label: 'WhatsApp'
    }
  },
  {
    id: 'flyer-ad-4',
    businessName: 'Uni Market Featured Deal 4',
    category: 'Student Services',
    headline: 'Featured Campus Offer 4',
    tagline: 'Exclusive student offer near your university campus.',
    campusTarget: 'All Major Campuses',
    imageUrl: '/WEB%20ADVERT%204.png',
    contactAction: {
      type: 'whatsapp',
      value: 'https://wa.me/256793919128?text=Hello%20Hostel%20Connect%20Uni%20Market,%20I%20am%20interested%20in%20Advert%204',
      label: 'WhatsApp'
    }
  }
];

export default function UniMarketCarousel() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [flyers, setFlyers] = useState<BusinessFlyer[]>(DEFAULT_FLYERS);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Load live Uni Market flyers from public API (with localStorage/default fallback)
  useEffect(() => {
    let mounted = true;
    fetch('/api/v1/uni-market', { cache: 'no-store' })
      .then(res => res.json())
      .then(data => {
        if (!mounted) return;
        if (data?.success && Array.isArray(data.flyers) && data.flyers.length > 0) {
          const apiFlyers: BusinessFlyer[] = data.flyers.map((f: any) => ({
            id: f.id,
            businessName: f.businessName,
            category: f.category,
            headline: f.headline,
            tagline: f.tagline,
            campusTarget: f.campusTarget,
            discountBadge: f.discountBadge || undefined,
            imageUrl: f.imageUrl,
            contactAction: {
              type: (f.contactType || 'whatsapp') as 'whatsapp' | 'call' | 'link',
              value: f.contactValue,
              label: f.contactLabel || 'Contact Business',
            },
          }));
          setFlyers(apiFlyers);
          setCurrentIndex(0);
        }
      })
      .catch(() => {
        try {
          const saved = localStorage.getItem('uni_market_flyers');
          if (saved) {
            const parsed: BusinessFlyer[] = JSON.parse(saved);
            if (Array.isArray(parsed) && parsed.length > 0) {
              setFlyers([...parsed, ...DEFAULT_FLYERS]);
            }
          }
        } catch {}
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Slow automated animation (6 seconds per slide)
  useEffect(() => {
    if (isPaused) return;

    timeoutRef.current = setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1) % flyers.length);
    }, 6000);

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [currentIndex, isPaused, flyers.length]);

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % flyers.length);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + flyers.length) % flyers.length);
  };

  const currentFlyer = flyers[currentIndex];

  return (
    <section className="space-y-3 pt-2 font-sans">
      {/* Modern Section Header */}
      <div className="flex flex-col items-center text-center sm:flex-row sm:items-center sm:justify-between sm:text-left gap-3">
        <div className="min-w-0 flex flex-col items-center sm:items-start">
          <h2 className="text-xl sm:text-2xl font-semibold text-[#0f3a98] tracking-tight text-center sm:text-left">
            Uni Market
          </h2>

          <p className="text-[13px] sm:text-[14px] text-slate-500 font-normal mt-1 max-w-md text-center sm:text-left leading-snug">
            Student deals on meals, laundry &amp; campus essentials
          </p>
        </div>

        {/* Action Button & Slider Controls */}
        <div className="flex items-center justify-center sm:justify-end gap-2 shrink-0 w-full sm:w-auto">
          <Link
            href="/uni-market/advertise"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] text-white text-xs font-medium transition shadow-sm hover:shadow active:scale-95"
          >
            <FaIcon icon="fa-solid fa-bullhorn" className="text-xs text-[#ffbe00]" />
            <span>Place Business Flyer</span>
          </Link>

          <div className="hidden sm:flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200">
            <button
              onClick={handlePrev}
              title="Previous Flyer"
              className="w-7 h-7 rounded-md bg-white hover:bg-[#0f3a98] hover:text-white text-slate-700 flex items-center justify-center text-xs transition shadow-2xs"
            >
              <FaIcon icon="fa-solid fa-chevron-left" />
            </button>
            <button
              onClick={handleNext}
              title="Next Flyer"
              className="w-7 h-7 rounded-md bg-white hover:bg-[#0f3a98] hover:text-white text-slate-700 flex items-center justify-center text-xs transition shadow-2xs"
            >
              <FaIcon icon="fa-solid fa-chevron-right" />
            </button>
          </div>
        </div>
      </div>

      {/* Landscape Flyer Showcase with Slow Smooth Animation (Uniform 21:9 Aspect Ratio) */}
      <div
        className="relative w-full rounded-2xl overflow-hidden shadow-sm border border-slate-200 bg-[#0f3a98]"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        {/* Uniform Aspect Ratio Container: 21:9 Widescreen Landscape Ratio on Both Web & Mobile */}
        <div className="relative w-full aspect-[21/9] min-h-[160px] sm:min-h-[220px] overflow-hidden">
          {flyers.map((flyer, index) => {
            const isActive = index === currentIndex;
            const whatsappUrl = flyer.contactAction.type === 'whatsapp'
              ? flyer.contactAction.value
              : `https://wa.me/256793919128?text=Hello%20${encodeURIComponent(flyer.businessName)},%20I%20saw%20your%20flyer%20on%20Hostel%20Connect`;

            return (
              <div
                key={flyer.id}
                className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                  isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                }`}
              >
                {/* Full Landscape Flyer Graphic - Completely Visible Without Text Obstructions */}
                <img
                  src={flyer.imageUrl}
                  alt={flyer.businessName}
                  className="w-full h-full object-cover transform scale-100 transition-transform duration-7000 ease-out"
                />

                {/* Bottom Overlay Bar: Compact WhatsApp Circle & Slider Count (No dark gradient) */}
                <div className="absolute inset-x-0 bottom-0 p-2 sm:p-3 flex items-center justify-between z-20">
                  {/* Compact WhatsApp Icon-Only Circle Button */}
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Chat with ${flyer.businessName} on WhatsApp`}
                    aria-label={`Chat with ${flyer.businessName} on WhatsApp`}
                    className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#25D366] hover:bg-[#20bd5a] text-white inline-flex items-center justify-center border border-white/90 transition shadow-sm shrink-0 hover:scale-105 active:scale-95"
                  >
                    <FaIcon icon="fa-brands fa-whatsapp" className="text-sm sm:text-base text-white" />
                  </a>

                  {/* Slider Count */}
                  <div className="px-2 py-0.5 rounded-full bg-black/55 backdrop-blur-xs text-white text-[9px] sm:text-[11px] font-medium tracking-wide border border-white/10 shadow-xs">
                    Ad {index + 1}/{flyers.length}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Carousel Indicators / Dots at bottom */}
        <div className="absolute bottom-2 sm:bottom-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 sm:gap-1.5 bg-[#0a2666]/60 backdrop-blur-xs px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full">
          {flyers.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrentIndex(i)}
              title={`View Flyer ${i + 1}`}
              className={`h-1 sm:h-1.5 rounded-full transition-all ${
                i === currentIndex
                  ? 'w-4 sm:w-6 bg-[#ffbe00]'
                  : 'w-1 sm:w-1.5 bg-white/50 hover:bg-white'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

