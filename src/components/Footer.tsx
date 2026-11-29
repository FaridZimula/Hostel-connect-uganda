import React from 'react';
import Link from 'next/link';
import FaIcon from './FaIcon';

export default function Footer() {
  return (
    <div className="mt-10 sm:mt-14">
      {/* Compact Assistance Banner */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 mb-5 sm:mb-6">
        <div className="bg-[#0f3a98] rounded-2xl shadow-md border border-blue-900/40 p-4 sm:p-5 flex flex-col md:flex-row items-center justify-between gap-4 text-white">
          <div className="flex flex-col sm:flex-row items-center gap-3 text-center sm:text-left">
            <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-[#0f3a98] text-base shrink-0 shadow-xs">
              <FaIcon icon="fa-solid fa-headset" />
            </div>
            <div>
              <h4 className="text-sm sm:text-base font-medium text-white">Need help finding a hostel?</h4>
              <p className="text-xs text-blue-100 font-light mt-0.5">
                Chat with our Kampala student support team or verified custodians.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap justify-center shrink-0">
            <a
              href="https://wa.me/256700000000?text=Hello%20Hostel%20Connect,%20I%20am%20looking%20for%20a%20hostel"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#25D366] text-white text-xs font-medium hover:brightness-110 transition shadow-xs"
            >
              <FaIcon icon="fa-brands fa-whatsapp" className="text-sm" />
              <span>WhatsApp</span>
            </a>
            <a
              href="tel:+256700000000"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#ffbe00] text-[#0f3a98] text-xs font-medium hover:bg-yellow-400 transition shadow-xs"
            >
              <FaIcon icon="fa-solid fa-phone" className="text-xs" />
              <span>+256 700 000 000</span>
            </a>
          </div>
        </div>
      </div>

      {/* Main Compact Footer */}
      <footer className="bg-[#0f3a98] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 sm:py-9">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8">
            {/* Brand & Contact (Left) */}
            <div className="md:col-span-5 space-y-3 flex flex-col items-center md:items-start text-center md:text-left">
              <div className="inline-flex items-center bg-white px-3 py-1.5 rounded-xl shadow-xs">
                <img src="/logo.png" alt="Hostel Connect" className="h-6 w-auto object-contain" />
              </div>

              <p className="text-xs text-blue-100 font-light leading-relaxed max-w-sm">
                Uganda&apos;s verified student accommodation marketplace connecting students directly with custodians and campus scouts.
              </p>

              <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-4 gap-y-1.5 text-xs text-blue-100">
                <span className="inline-flex items-center gap-1.5">
                  <FaIcon icon="fa-solid fa-location-dot" className="text-[#ffbe00] text-[11px]" />
                  Kampala, Uganda
                </span>
                <a href="mailto:support@hostelconnect.ug" className="inline-flex items-center gap-1.5 hover:text-[#ffbe00] transition-colors">
                  <FaIcon icon="fa-solid fa-envelope" className="text-[#ffbe00] text-[11px]" />
                  support@hostelconnect.ug
                </a>
              </div>

              {/* Social Links */}
              <div className="flex items-center gap-2 pt-1">
                <a
                  href="https://wa.me/256700000000"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-7 h-7 rounded-full bg-white/10 hover:bg-[#ffbe00] hover:text-[#0f3a98] text-white flex items-center justify-center text-xs transition"
                  aria-label="WhatsApp"
                >
                  <FaIcon icon="fa-brands fa-whatsapp" />
                </a>
                <a
                  href="https://twitter.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-7 h-7 rounded-full bg-white/10 hover:bg-[#ffbe00] hover:text-[#0f3a98] text-white flex items-center justify-center text-xs transition"
                  aria-label="X (Twitter)"
                >
                  <FaIcon icon="fa-brands fa-x-twitter" />
                </a>
                <a
                  href="https://facebook.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-7 h-7 rounded-full bg-white/10 hover:bg-[#ffbe00] hover:text-[#0f3a98] text-white flex items-center justify-center text-xs transition"
                  aria-label="Facebook"
                >
                  <FaIcon icon="fa-brands fa-facebook-f" />
                </a>
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-7 h-7 rounded-full bg-white/10 hover:bg-[#ffbe00] hover:text-[#0f3a98] text-white flex items-center justify-center text-xs transition"
                  aria-label="Instagram"
                >
                  <FaIcon icon="fa-brands fa-instagram" />
                </a>
              </div>
            </div>

            {/* Links Grid — 2 columns side-by-side on mobile */}
            <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-5 text-left">
              {/* Campuses */}
              <div className="space-y-2">
                <h4 className="text-[11px] font-semibold text-[#ffbe00] uppercase tracking-wider">
                  Campuses
                </h4>
                <ul className="space-y-1.5 text-xs text-blue-100 font-light">
                  <li>
                    <Link href="/?university=Makerere+University" className="hover:text-[#ffbe00] transition-colors">
                      Makerere (Kikoni)
                    </Link>
                  </li>
                  <li>
                    <Link href="/?university=MUBS" className="hover:text-[#ffbe00] transition-colors">
                      MUBS (Nakawa)
                    </Link>
                  </li>
                  <li>
                    <Link href="/?university=Kyambogo+University" className="hover:text-[#ffbe00] transition-colors">
                      Kyambogo (Banda)
                    </Link>
                  </li>
                  <li>
                    <Link href="/?university=UCU+Mukono" className="hover:text-[#ffbe00] transition-colors">
                      UCU (Mukono)
                    </Link>
                  </li>
                  <li>
                    <Link href="/?university=KIU+Kansanga" className="hover:text-[#ffbe00] transition-colors">
                      KIU (Kansanga)
                    </Link>
                  </li>
                </ul>
              </div>

              {/* For Students */}
              <div className="space-y-2">
                <h4 className="text-[11px] font-semibold text-[#ffbe00] uppercase tracking-wider">
                  Students
                </h4>
                <ul className="space-y-1.5 text-xs text-blue-100 font-light">
                  <li>
                    <Link href="/#explore" className="hover:text-[#ffbe00] transition-colors">
                      Browse Hostels
                    </Link>
                  </li>
                  <li>
                    <Link href="/#featured-rooms" className="hover:text-[#ffbe00] transition-colors">
                      Featured Rooms
                    </Link>
                  </li>
                  <li>
                    <Link href="/download" className="hover:text-[#ffbe00] transition-colors">
                      Download App
                    </Link>
                  </li>
                  <li>
                    <a href="#safety" className="hover:text-[#ffbe00] transition-colors">
                      Safety Guide
                    </a>
                  </li>
                </ul>
              </div>

              {/* Custodians */}
              <div className="space-y-2 col-span-2 sm:col-span-1">
                <h4 className="text-[11px] font-semibold text-[#ffbe00] uppercase tracking-wider">
                  Custodians
                </h4>
                <ul className="space-y-1.5 text-xs text-blue-100 font-light flex flex-wrap sm:flex-col gap-x-4 gap-y-1.5 sm:gap-x-0">
                  <li>
                    <Link href="/seller" className="hover:text-[#ffbe00] transition-colors">
                      List Hostel Free
                    </Link>
                  </li>
                  <li>
                    <Link href="/seller" className="hover:text-[#ffbe00] transition-colors">
                      Custodian Portal
                    </Link>
                  </li>
                  <li>
                    <Link href="/seller" className="hover:text-[#ffbe00] transition-colors">
                      Verified Scouts
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="border-t border-white/10 py-3.5 px-4 sm:px-6 text-[11px] text-blue-200">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
            <div className="flex items-center gap-1.5 flex-wrap justify-center sm:justify-start">
              <span className="font-medium text-white">© 2026 Hostel Connect Uganda</span>
              <span>•</span>
              <span>Uganda Data Protection Act, 2019</span>
            </div>

            <div className="flex items-center gap-1.5">
              <span>Built by</span>
              <a
                href="https://www.tamu-tech.com"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#ffbe00] hover:underline inline-flex items-center gap-1"
              >
                <span>Tamu-tech</span>
                <FaIcon icon="fa-solid fa-arrow-up-right-from-square" className="text-[9px]" />
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
