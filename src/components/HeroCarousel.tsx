'use client';

import React, { useState, useEffect, useRef } from 'react';
import FaIcon from './FaIcon';

interface HeroSlide {
  id: string;
  imageUrl: string;
  title: string;
}

const DEFAULT_HERO_SLIDES: HeroSlide[] = [
  {
    id: 'hero-1',
    imageUrl: '/WEB BANNER 1.png',
    title: 'Create Account, Choose The Hostel And Pay For Inspection Online',
  },
  {
    id: 'hero-2',
    imageUrl: '/WEB BANNER 2.png',
    title: 'Join Our Team As A Hostel Broker',
  },
  {
    id: 'hero-3',
    imageUrl: '/WEB BANNER 3.png',
    title: 'Book Comfortable And Convenient Hostels That Fit In Your Budget',
  }
];

export default function HeroCarousel() {
  const [slides] = useState<HeroSlide[]>(DEFAULT_HERO_SLIDES);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  // Auto-advance slides every 6.5s in a slow, smooth animation
  useEffect(() => {
    if (isPaused || slides.length <= 1) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, 6500);

    return () => clearInterval(timer);
  }, [isPaused, slides.length]);

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % slides.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (diff > 50) handleNext();
    else if (diff < -50) handlePrev();
    touchStartX.current = null;
  };

  return (
    <div
      className="relative w-full rounded-2xl overflow-hidden shadow-sm border border-slate-200 bg-[#0f3a98]"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Uniform Aspect Ratio Container: 21:9 Widescreen Ratio */}
      <div className="relative w-full aspect-[21/9] min-h-[160px] sm:min-h-[220px] overflow-hidden bg-slate-50">
        {slides.map((slide, index) => {
          const isActive = index === currentIndex;
          return (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              {/* Banner Image */}
              <img
                src={slide.imageUrl}
                alt={slide.title}
                className="w-full h-full object-cover"
              />

              {/* Bottom overlay for slide counter */}
              <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4 flex items-center justify-between z-20 pointer-events-none">
                <div className="px-2.5 py-0.5 sm:py-1 rounded-full bg-black/60 backdrop-blur-xs text-white text-[9px] sm:text-xs font-medium tracking-wide border border-white/10 shadow-xs">
                  Slide {index + 1} of {slides.length}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Manual Navigation Chevrons (desktop hover) */}
      <div className="absolute inset-y-0 left-3 z-30 hidden sm:flex items-center">
        <button
          onClick={handlePrev}
          title="Previous Slide"
          className="w-9 h-9 rounded-full bg-black/40 hover:bg-[#0f3a98] text-white flex items-center justify-center text-xs backdrop-blur-xs transition shadow-md border border-white/20 cursor-pointer"
        >
          <FaIcon icon="fa-solid fa-chevron-left" />
        </button>
      </div>
      <div className="absolute inset-y-0 right-3 z-30 hidden sm:flex items-center">
        <button
          onClick={handleNext}
          title="Next Slide"
          className="w-9 h-9 rounded-full bg-black/40 hover:bg-[#0f3a98] text-white flex items-center justify-center text-xs backdrop-blur-xs transition shadow-md border border-white/20 cursor-pointer"
        >
          <FaIcon icon="fa-solid fa-chevron-right" />
        </button>
      </div>

      {/* 3 Slider Indicators / Dots at bottom center */}
      <div className="absolute bottom-2.5 sm:bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 bg-[#0a2666]/70 backdrop-blur-xs px-3 py-1 rounded-full border border-white/10">
        {slides.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrentIndex(i)}
            title={`Go to Slide ${i + 1}`}
            className={`h-1.5 rounded-full transition-all cursor-pointer ${
              i === currentIndex
                ? 'w-6 bg-[#ffbe00]'
                : 'w-1.5 bg-white/50 hover:bg-white'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
