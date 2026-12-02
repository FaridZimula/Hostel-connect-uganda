'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import FaIcon from './FaIcon';

const CONSENT_KEY = 'hc_cookie_consent_v1';

export default function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CONSENT_KEY);
      if (!saved) {
        setVisible(true);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleChoice = (choice: 'all' | 'essential') => {
    try {
      localStorage.setItem(
        CONSENT_KEY,
        JSON.stringify({ choice, savedAt: new Date().toISOString() })
      );
    } catch {
      // ignore storage errors
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-3 left-3 right-3 sm:left-auto sm:right-5 sm:bottom-5 sm:max-w-md z-50 bg-white border border-blue-200 rounded-2xl shadow-2xl p-4 font-sans animate-in fade-in slide-in-from-bottom-4 duration-200">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-full bg-[#0f3a98] text-white flex items-center justify-center shrink-0 shadow-xs">
          <FaIcon icon="fa-solid fa-cookie-bite" className="text-sm text-white" />
        </div>
        <div className="min-w-0 flex-1 space-y-2.5">
          <div>
            <h4 className="text-xs sm:text-sm font-semibold text-[#0f3a98]">We use cookies</h4>
            <p className="text-[11px] sm:text-xs text-slate-600 leading-relaxed mt-0.5">
              Hostel Connect Uganda uses essential cookies to keep you signed in, save your shortlist, and remember your campus bookings. Read our{' '}
              <Link href="/cookie-policy" className="text-[#0f3a98] font-semibold underline hover:text-[#0a2666]">
                Cookie Policy
              </Link>
              .
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleChoice('all')}
              className="flex-1 py-2 px-3 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] text-white text-xs font-semibold transition shadow-xs"
            >
              Accept All
            </button>
            <button
              type="button"
              onClick={() => handleChoice('essential')}
              className="py-2 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium transition"
            >
              Essential Only
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

