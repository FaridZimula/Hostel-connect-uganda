'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import FaIcon from '@/components/FaIcon';
import { useAuth } from '@/lib/auth-context';

export default function ContactPage() {
  const { currentUser } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (currentUser) {
      setName(prev => prev || currentUser.name || '');
      setEmail(prev => prev || currentUser.email || '');
      setPhone(prev => prev || currentUser.phone || '');
    }
  }, [currentUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          phone,
          subject,
          message,
          userId: currentUser?.id,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setFeedback({ type: 'success', text: data.message || 'Message sent successfully!' });
        setSubject('');
        setMessage('');
      } else {
        setFeedback({ type: 'error', text: data.error || 'Failed to send message.' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Network error while sending message.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f8faff]">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10">
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#e8effc] text-[#0f3a98] text-xs font-medium mb-3">
            <FaIcon icon="fa-solid fa-headset" className="text-xs text-[#ffbe00]" />
            <span>Hostel Connect Support</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0f3a98]">Contact Us</h1>
          <p className="text-sm text-slate-600 mt-1">
            Have a question about a hostel, broker verification, Uni Market ads, or your account? Send us a message directly.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            {feedback && (
              <div
                className={`mb-5 p-3.5 rounded-xl text-sm flex items-center gap-2.5 ${
                  feedback.type === 'success'
                    ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border border-rose-200 text-rose-800'
                }`}
              >
                <FaIcon
                  icon={feedback.type === 'success' ? 'fa-solid fa-circle-check' : 'fa-solid fa-triangle-exclamation'}
                  className="text-base shrink-0"
                />
                <span>{feedback.text}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="e.g. Sarah Namukasa"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f3a98]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Phone Number</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="+256 7XX XXX XXX"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f3a98]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f3a98]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Subject *</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                  placeholder="e.g. Hostel verification, Broker inquiry, Payment help"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f3a98]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Message *</label>
                <textarea
                  required
                  rows={5}
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  placeholder="Write your message here..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f3a98]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] disabled:opacity-60 text-white text-sm font-semibold shadow-sm transition flex items-center justify-center gap-2"
              >
                <FaIcon icon="fa-solid fa-paper-plane" className="text-xs text-[#ffbe00]" />
                <span>{submitting ? 'Sending...' : 'Send Message'}</span>
              </button>
            </form>
          </div>

          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#0f3a98]">Direct Channels</h2>
              <div className="flex items-start gap-3 text-xs text-slate-600">
                <FaIcon icon="fa-solid fa-location-dot" className="text-[#0f3a98] mt-0.5" />
                <div>
                  <div className="font-semibold text-slate-900">Kampala Office</div>
                  <div>Makerere Kikoni & Wandegeya Hub</div>
                </div>
              </div>
              <div className="flex items-start gap-3 text-xs text-slate-600">
                <FaIcon icon="fa-solid fa-phone" className="text-[#0f3a98] mt-0.5" />
                <div>
                  <div className="font-semibold text-slate-900">Phone / WhatsApp</div>
                  <div>0793919128 (+256 793 919 128)</div>
                </div>
              </div>
              <div className="flex items-start gap-3 text-xs text-slate-600">
                <FaIcon icon="fa-solid fa-envelope" className="text-[#0f3a98] mt-0.5" />
                <div>
                  <div className="font-semibold text-slate-900">Support Email</div>
                  <div>support@hostelconnect.ug</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

