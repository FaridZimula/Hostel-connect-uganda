import React from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import FaIcon from '@/components/FaIcon';

export const metadata = {
  title: 'Cookie Policy | Hostel Connect Uganda',
  description: 'How Hostel Connect Uganda uses cookies and local storage under the Uganda Data Protection and Privacy Act, 2019.',
};

export default function CookiePolicyPage() {
  return (
    <div className="min-h-screen bg-[#f7f8fc] flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 py-8 space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 hover:text-[#0f3a98] bg-white border border-slate-200 px-3.5 py-1.5 rounded-lg transition shadow-2xs"
        >
          <FaIcon icon="fa-solid fa-arrow-left" className="text-xs text-[#0f3a98]" />
          <span>Back to Home</span>
        </Link>

        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h1 className="text-2xl sm:text-3xl font-semibold text-[#0f3a98] tracking-tight">
              Cookie Policy
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Last updated: 2026 • Compliant with the Uganda Data Protection and Privacy Act, 2019
            </p>
          </div>

          <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-semibold text-[#0f3a98]">1. What Are Cookies?</h2>
            <p>
              Cookies and browser storage are small text files stored on your phone or computer when you visit{' '}
              <strong>Hostel Connect Uganda</strong>. They help the platform keep you signed in securely, remember your university and saved hostels, and track your inspection bookings smoothly.
            </p>
          </section>

          <section className="space-y-3 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-semibold text-[#0f3a98]">2. Types of Cookies We Use</h2>

            <div className="p-4 rounded-2xl bg-[#f8fafc] border border-slate-200 space-y-1">
              <h3 className="text-xs font-semibold text-[#0f3a98] uppercase tracking-wide">
                Strictly Necessary Cookies (Always Active)
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Used to authenticate your account securely (HTTP-only session cookie <code>hc_session</code>), protect Google Sign-In sessions (<code>hc_google_oauth_state</code>), and keep your Custodian, Broker, or Admin portal safe from unauthorized access.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#f8fafc] border border-slate-200 space-y-1">
              <h3 className="text-xs font-semibold text-[#0f3a98] uppercase tracking-wide">
                Functional &amp; Preference Storage
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Remembers your saved shortlist rooms, your unlocked custodian contacts, your active inspection bookings in <strong>My Bookings</strong>, and your cookie preference choice so you do not have to re-enter them on every visit.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#f8fafc] border border-slate-200 space-y-1">
              <h3 className="text-xs font-semibold text-[#0f3a98] uppercase tracking-wide">
                Optional Location Preference
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Before you create a student account, if you tap <strong>Near Me</strong> and allow browser location access, your coordinates are used only in your browser to identify the nearest Ugandan university campus. We do not sell or share your location with third parties.
              </p>
            </div>
          </section>

          <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-semibold text-[#0f3a98]">3. Managing or Clearing Cookies</h2>
            <p>
              You can clear or block cookies anytime from your browser settings (Chrome, Safari, Edge, or Firefox). Please note that disabling strictly necessary cookies may sign you out or prevent you from booking hostels and accessing your portal.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-semibold text-[#0f3a98]">4. Contact Us</h2>
            <p>
              If you have any questions about this Cookie Policy or your privacy rights in Uganda, contact our team:
            </p>
            <ul className="text-xs text-slate-600 space-y-1 pl-4 list-disc">
              <li>Email: <strong>hostelconnectuganda@gmail.com</strong></li>
              <li>Phone / WhatsApp: <strong>0793919128</strong></li>
            </ul>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}

