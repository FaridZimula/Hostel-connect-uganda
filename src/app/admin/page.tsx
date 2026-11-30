'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useAuth } from '@/lib/auth-context';
import { Hostel } from '@/types';
import FaIcon from '@/components/FaIcon';
import BoundedSelect from '@/components/BoundedSelect';

type AdminTab = 'kpis' | 'hostels' | 'users' | 'payments' | 'flyers' | 'messages' | 'merge' | 'reports';

interface AdminUserRow {
  id: string;
  phone: string;
  name: string;
  email?: string;
  role: string;
  status: string;
  isVerified: boolean;
  university?: string;
  course?: string;
  idNumber?: string;
  businessName?: string;
  scoutCount: number;
  createdAt: string;
  offerCount: number;
  totalPaidUgx: number;
}

interface AdminOfferRow {
  id: string;
  hostelId: string;
  userId: string;
  userName: string;
  userRole: string;
  accessFeeUgx: number;
  status: string;
  isAuthorised: boolean;
  hostel?: { id: string; name: string; campus: string; area: string };
  user?: { id: string; name: string; phone: string; email?: string; role: string; status: string };
}

interface PaymentRow {
  id: string;
  userId: string;
  userName: string;
  userEmail?: string;
  userPhone: string;
  userRole: string;
  amountUgx: number;
  provider: string;
  phone: string;
  reference: string;
  status: string;
  createdAt: string;
}

interface FlyerRow {
  id: string;
  businessName: string;
  category: string;
  headline: string;
  tagline: string;
  campusTarget: string;
  discountBadge?: string | null;
  imageUrl: string;
  contactType: string;
  contactValue: string;
  contactLabel: string;
  isActive: boolean;
  order: number;
}

interface ContactMsgRow {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

export default function AdminPanelPage() {
  const { currentUser, switchRole } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('kpis');

  // Core data states
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [offers, setOffers] = useState<AdminOfferRow[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [paymentSummary, setPaymentSummary] = useState({
    totalCount: 0,
    totalSuccessfulUgx: 0,
    totalFailedUgx: 0,
    totalPendingUgx: 0,
    successCount: 0,
    failedCount: 0,
    pendingCount: 0,
  });
  const [flyers, setFlyers] = useState<FlyerRow[]>([]);
  const [contactMessages, setContactMessages] = useState<ContactMsgRow[]>([]);

  const [adminActionMsg, setAdminActionMsg] = useState('');
  const [moderatingId, setModeratingId] = useState<string | null>(null);

  // User role filter
  const [userRoleFilter, setUserRoleFilter] = useState<'broker' | 'custodian' | 'student' | 'all'>('broker');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'success' | 'failed' | 'pending'>('all');

  // Attach broker modal state
  const [attachHostel, setAttachHostel] = useState<Hostel | null>(null);
  const [attachBrokerId, setAttachBrokerId] = useState('');
  const [attachFeeUgx, setAttachFeeUgx] = useState('10000');
  const [attachSaving, setAttachSaving] = useState(false);

  // Edit hostel modal state
  const [editingHostel, setEditingHostel] = useState<Hostel | null>(null);
  const [editHostelForm, setEditHostelForm] = useState({
    name: '',
    description: '',
    campus: '',
    area: '',
    address: '',
    landmark: '',
    genderPolicy: 'mixed',
    approvalStatus: 'approved',
  });
  const [editHostelSaving, setEditHostelSaving] = useState(false);

  // Flyer form modal state
  const [editingFlyer, setEditingFlyer] = useState<FlyerRow | null>(null);
  const [showFlyerModal, setShowFlyerModal] = useState(false);
  const [flyerForm, setFlyerForm] = useState({
    businessName: '',
    category: 'Student Service',
    headline: '',
    tagline: '',
    campusTarget: 'All Major Campuses',
    discountBadge: '',
    imageUrl: '',
    contactType: 'whatsapp',
    contactValue: '',
    contactLabel: 'Contact Business',
    isActive: true,
    order: 1,
  });
  const [flyerSaving, setFlyerSaving] = useState(false);

  // Duplicate Merge Tool Form
  const [primaryHostelId, setPrimaryHostelId] = useState('');
  const [duplicateHostelId, setDuplicateHostelId] = useState('');
  const [mergeReason, setMergeReason] = useState('Duplicate physical building verified by admin');
  const [mergeLoading, setMergeLoading] = useState(false);
  const [mergeSuccessMsg, setMergeSuccessMsg] = useState('');

  useEffect(() => {
    if (currentUser?.role !== 'admin') {
      switchRole('admin');
    }
  }, [currentUser]);

  const loadData = async () => {
    try {
      const [hRes, uRes, oRes, pRes, fRes, cRes] = await Promise.all([
        fetch('/api/v1/hostels?includeUnapproved=true'),
        fetch('/api/v1/admin/users?role=all'),
        fetch('/api/v1/admin/offers'),
        fetch('/api/v1/admin/payments'),
        fetch('/api/v1/admin/flyers?all=true'),
        fetch('/api/v1/contact'),
      ]);

      const [hData, uData, oData, pData, fData, cData] = await Promise.all([
        hRes.json(),
        uRes.json(),
        oRes.json(),
        pRes.json(),
        fRes.json(),
        cRes.json(),
      ]);

      if (hData.success) {
        setHostels(hData.hostels);
        if (hData.hostels.length >= 2) {
          setPrimaryHostelId(hData.hostels[0].id);
          setDuplicateHostelId(hData.hostels[1].id);
        }
      }
      if (uData.success) setUsers(uData.users || []);
      if (oData.success) setOffers(oData.offers || []);
      if (pData.success) {
        setPayments(pData.payments || []);
        if (pData.summary) setPaymentSummary(pData.summary);
      }
      if (fData.success) setFlyers(fData.flyers || []);
      if (cData.success) setContactMessages(cData.messages || []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const flashMsg = (msg: string) => {
    setAdminActionMsg(msg);
    setTimeout(() => setAdminActionMsg(''), 5000);
  };

  const handleModerateHostel = async (
    hostelId: string,
    updates: { approvalStatus?: 'pending' | 'approved' | 'rejected'; status?: 'claimed' | 'unclaimed' | 'suspended' },
    successText: string
  ) => {
    setModeratingId(hostelId);
    try {
      const res = await fetch(`/api/v1/hostels/${hostelId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser?.id || 'usr_admin_1',
          userRole: 'admin',
          ...updates,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setHostels(prev => prev.map(h => (h.id === hostelId ? data.hostel : h)));
        flashMsg(successText);
      } else {
        alert(data.error || 'Failed to update hostel status');
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setModeratingId(null);
    }
  };

  const openEditHostel = (h: Hostel) => {
    setEditingHostel(h);
    setEditHostelForm({
      name: h.name,
      description: h.description,
      campus: h.campus,
      area: h.area,
      address: h.address,
      landmark: h.landmark || '',
      genderPolicy: h.genderPolicy,
      approvalStatus: h.approvalStatus || 'approved',
    });
  };

  const handleSaveHostelEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingHostel) return;
    setEditHostelSaving(true);
    try {
      const res = await fetch(`/api/v1/hostels/${editingHostel.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser?.id || 'usr_admin_1',
          userRole: 'admin',
          ...editHostelForm,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setHostels(prev => prev.map(h => (h.id === editingHostel.id ? data.hostel : h)));
        setEditingHostel(null);
        flashMsg(`Updated details for ${data.hostel.name}.`);
      } else {
        alert(data.error || 'Failed to update hostel');
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setEditHostelSaving(false);
    }
  };

  const openAttachBroker = (h: Hostel) => {
    setAttachHostel(h);
    const brokers = users.filter(u => u.role === 'broker' || u.role === 'custodian');
    setAttachBrokerId(brokers[0]?.id || '');
    setAttachFeeUgx('10000');
  };

  const handleAttachBroker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!attachHostel || !attachBrokerId) return;
    setAttachSaving(true);
    try {
      const res = await fetch('/api/v1/admin/offers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hostelId: attachHostel.id,
          userId: attachBrokerId,
          accessFeeUgx: Number(attachFeeUgx) || 0,
          isAuthorised: true,
          adminId: currentUser?.id,
        }),
      });
      const data = await res.json();
      if (data.success) {
        flashMsg(data.message);
        setAttachHostel(null);
        loadData();
      } else {
        alert(data.error || 'Failed to attach broker');
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setAttachSaving(false);
    }
  };

  const handleRemoveOffer = async (offerId: string) => {
    if (!confirm('Remove this broker offer from the hostel?')) return;
    const res = await fetch(`/api/v1/admin/offers?id=${encodeURIComponent(offerId)}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.success) {
      setOffers(prev => prev.filter(o => o.id !== offerId));
      flashMsg('Broker offer removed.');
    }
  };

  const handleToggleUserStatus = async (u: AdminUserRow) => {
    const nextStatus = u.status === 'suspended' ? 'active' : 'suspended';
    const res = await fetch('/api/v1/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: u.id,
        status: nextStatus,
        adminId: currentUser?.id,
      }),
    });
    const data = await res.json();
    if (data.success) {
      setUsers(prev => prev.map(row => (row.id === u.id ? { ...row, status: nextStatus } : row)));
      flashMsg(`${u.name} is now ${nextStatus === 'suspended' ? 'SUSPENDED (temporarily disabled)' : 'ACTIVE'}.`);
    } else {
      alert(data.error || 'Failed to update user status');
    }
  };

  const handleToggleUserVerify = async (u: AdminUserRow) => {
    const res = await fetch('/api/v1/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: u.id,
        isVerified: !u.isVerified,
        adminId: currentUser?.id,
      }),
    });
    const data = await res.json();
    if (data.success) {
      setUsers(prev => prev.map(row => (row.id === u.id ? { ...row, isVerified: !u.isVerified } : row)));
      flashMsg(`${u.name} verification updated.`);
    }
  };

  const openNewFlyer = () => {
    setEditingFlyer(null);
    setFlyerForm({
      businessName: '',
      category: 'Student Service',
      headline: '',
      tagline: '',
      campusTarget: 'All Major Campuses',
      discountBadge: '',
      imageUrl: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1400&q=80',
      contactType: 'whatsapp',
      contactValue: 'https://wa.me/256700000000',
      contactLabel: 'Contact Business',
      isActive: true,
      order: flyers.length + 1,
    });
    setShowFlyerModal(true);
  };

  const openEditFlyer = (f: FlyerRow) => {
    setEditingFlyer(f);
    setFlyerForm({
      businessName: f.businessName,
      category: f.category,
      headline: f.headline,
      tagline: f.tagline,
      campusTarget: f.campusTarget,
      discountBadge: f.discountBadge || '',
      imageUrl: f.imageUrl,
      contactType: f.contactType,
      contactValue: f.contactValue,
      contactLabel: f.contactLabel,
      isActive: f.isActive,
      order: f.order,
    });
    setShowFlyerModal(true);
  };

  const handleSaveFlyer = async (e: React.FormEvent) => {
    e.preventDefault();
    setFlyerSaving(true);
    try {
      const method = editingFlyer ? 'PATCH' : 'POST';
      const payload = editingFlyer ? { id: editingFlyer.id, ...flyerForm } : flyerForm;
      const res = await fetch('/api/v1/admin/flyers', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        setShowFlyerModal(false);
        flashMsg(editingFlyer ? 'Uni Market flyer updated.' : 'New Uni Market flyer added.');
        loadData();
      } else {
        alert(data.error || 'Failed to save flyer');
      }
    } finally {
      setFlyerSaving(false);
    }
  };

  const handleDeleteFlyer = async (id: string) => {
    if (!confirm('Delete this flyer from Uni Market?')) return;
    const res = await fetch(`/api/v1/admin/flyers?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.success) {
      setFlyers(prev => prev.filter(f => f.id !== id));
      flashMsg('Flyer removed from Uni Market.');
    }
  };

  const handleUpdateContactStatus = async (id: string, status: 'new' | 'read' | 'resolved') => {
    const res = await fetch('/api/v1/contact', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    const data = await res.json();
    if (data.success) {
      setContactMessages(prev => prev.map(m => (m.id === id ? { ...m, status } : m)));
    }
  };

  const handleMergeHostels = async (e: React.FormEvent) => {
    e.preventDefault();
    if (primaryHostelId === duplicateHostelId) {
      alert('Primary hostel and duplicate hostel cannot be the same!');
      return;
    }
    if (!confirm('Are you sure you want to merge these two hostels?')) return;
    setMergeLoading(true);
    setMergeSuccessMsg('');
    try {
      const res = await fetch('/api/v1/admin/duplicates/merge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          primaryHostelId,
          duplicateHostelId,
          reason: mergeReason,
          adminId: currentUser?.id,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setMergeSuccessMsg(data.message);
        loadData();
      } else {
        alert(data.error || 'Merge failed');
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setMergeLoading(false);
    }
  };

  const filteredUsers = users.filter(u => userRoleFilter === 'all' || u.role === userRoleFilter);
  const filteredPayments = payments.filter(p => paymentFilter === 'all' || p.status === paymentFilter);
  const pendingCount = hostels.filter(h => (h.approvalStatus || 'approved') === 'pending').length;

  return (
    <div className="min-h-screen flex flex-col bg-[#f8faff]">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        {/* Admin Header */}
        <div className="bg-slate-900 rounded-2xl p-6 text-white shadow-lg mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center text-xl shadow-md">
              <FaIcon icon="fa-solid fa-shield-halved" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold">Hostel Connect Admin Operations</h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                Hostels, Broker Assignments, User Control, Payments, Uni Market Flyers & Support Inbox
              </p>
            </div>
          </div>

          <button
            onClick={loadData}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white border border-slate-700 flex items-center gap-2 self-start md:self-auto"
          >
            <FaIcon icon="fa-solid fa-rotate" />
            <span>Refresh Data</span>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          {[
            { id: 'kpis', label: 'Overview', icon: 'fa-solid fa-chart-line' },
            { id: 'hostels', label: `Hostels & Brokers (${hostels.length})`, badge: pendingCount, icon: 'fa-solid fa-hotel' },
            { id: 'users', label: `Users (${users.length})`, icon: 'fa-solid fa-users' },
            { id: 'payments', label: `Payments (${payments.length})`, icon: 'fa-solid fa-money-bill-wave' },
            { id: 'flyers', label: `Uni Market (${flyers.length})`, icon: 'fa-solid fa-bullhorn' },
            { id: 'messages', label: `Inbox (${contactMessages.filter(m => m.status === 'new').length})`, icon: 'fa-solid fa-envelope' },
            { id: 'merge', label: 'Merge Duplicates', icon: 'fa-solid fa-code-merge' },
            { id: 'reports', label: 'Reports', icon: 'fa-solid fa-flag' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as AdminTab)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-2 ${
                activeTab === tab.id
                  ? 'bg-[#0f3a98] text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <FaIcon icon={tab.icon} className="text-xs" />
              <span>{tab.label}</span>
              {tab.badge ? (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-bold">
                  {tab.badge}
                </span>
              ) : null}
            </button>
          ))}
        </div>

        {adminActionMsg && (
          <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-medium flex items-center gap-2">
            <FaIcon icon="fa-solid fa-circle-check" className="text-emerald-600" />
            <span>{adminActionMsg}</span>
          </div>
        )}

        {/* TAB 1: OVERVIEW KPIs */}
        {activeTab === 'kpis' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="text-xs text-slate-500 font-medium">Total Hostels</div>
              <div className="text-2xl font-bold text-[#0f3a98] mt-1">{hostels.length}</div>
              <div className="text-xs text-amber-600 mt-1">{pendingCount} pending approval</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="text-xs text-slate-500 font-medium">Registered Users</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">{users.length}</div>
              <div className="text-xs text-slate-500 mt-1">
                {users.filter(u => u.role === 'broker').length} brokers • {users.filter(u => u.role === 'custodian').length} custodians • {users.filter(u => u.role === 'student').length} students
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="text-xs text-slate-500 font-medium">Successful Payments</div>
              <div className="text-2xl font-bold text-emerald-600 mt-1">
                UGX {paymentSummary.totalSuccessfulUgx.toLocaleString()}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {paymentSummary.successCount} succeeded • {paymentSummary.failedCount} failed
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="text-xs text-slate-500 font-medium">Active Uni Market Flyers</div>
              <div className="text-2xl font-bold text-indigo-600 mt-1">
                {flyers.filter(f => f.isActive).length}
              </div>
              <div className="text-xs text-slate-500 mt-1">{contactMessages.filter(m => m.status === 'new').length} unread contact messages</div>
            </div>
          </div>
        )}

        {/* TAB 2: HOSTELS, APPROVALS, FULL EDIT & BROKER ATTACHMENT */}
        {activeTab === 'hostels' && (
          <div className="space-y-4">
            {hostels.map(h => {
              const approval = h.approvalStatus || 'approved';
              const hostelOffers = offers.filter(o => o.hostelId === h.id);
              return (
                <div key={h.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900">{h.name}</h3>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                            approval === 'approved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : approval === 'pending'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {approval}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 capitalize">
                          {h.status}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600">
                        {h.campus} • {h.area} • {h.address}
                      </div>
                      <p className="text-xs text-slate-500 line-clamp-2">{h.description}</p>

                      {/* Attached Brokers / Offers */}
                      <div className="pt-2">
                        <div className="text-[11px] font-semibold text-slate-700 mb-1.5">
                          Attached Brokers / Custodians ({hostelOffers.length}):
                        </div>
                        {hostelOffers.length === 0 ? (
                          <span className="text-xs text-slate-400 italic">No brokers attached yet.</span>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {hostelOffers.map(o => (
                              <div
                                key={o.id}
                                className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#e8effc] border border-blue-200 text-xs text-[#0f3a98]"
                              >
                                <span className="font-semibold">{o.userName}</span>
                                <span className="text-[11px] uppercase opacity-75">({o.userRole})</span>
                                <span className="font-bold text-emerald-700">
                                  UGX {o.accessFeeUgx.toLocaleString()}
                                </span>
                                {o.status === 'hidden' && (
                                  <span className="text-[10px] bg-rose-100 text-rose-700 px-1.5 rounded">hidden</span>
                                )}
                                <button
                                  onClick={() => handleRemoveOffer(o.id)}
                                  title="Remove broker"
                                  className="text-rose-500 hover:text-rose-700 ml-1"
                                >
                                  <FaIcon icon="fa-solid fa-xmark" className="text-xs" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <button
                        onClick={() => openAttachBroker(h)}
                        className="px-3 py-1.5 rounded-lg bg-[#0f3a98] hover:bg-[#0a2666] text-white text-xs font-semibold flex items-center gap-1.5"
                      >
                        <FaIcon icon="fa-solid fa-user-plus" className="text-[11px] text-[#ffbe00]" />
                        <span>Attach Broker</span>
                      </button>
                      <button
                        onClick={() => openEditHostel(h)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 hover:border-[#0f3a98] text-slate-700 hover:text-[#0f3a98] text-xs font-semibold flex items-center gap-1.5"
                      >
                        <FaIcon icon="fa-solid fa-pen" className="text-[11px]" />
                        <span>Edit Info</span>
                      </button>
                      {approval !== 'approved' && (
                        <button
                          disabled={moderatingId === h.id}
                          onClick={() => handleModerateHostel(h.id, { approvalStatus: 'approved' }, `${h.name} approved!`)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                        >
                          Approve
                        </button>
                      )}
                      {approval !== 'rejected' && (
                        <button
                          disabled={moderatingId === h.id}
                          onClick={() => handleModerateHostel(h.id, { approvalStatus: 'rejected' }, `${h.name} rejected.`)}
                          className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold"
                        >
                          Reject
                        </button>
                      )}
                      <button
                        disabled={moderatingId === h.id}
                        onClick={() =>
                          handleModerateHostel(
                            h.id,
                            { status: h.status === 'suspended' ? 'unclaimed' : 'suspended' },
                            `${h.name} ${h.status === 'suspended' ? 'unsuspended' : 'suspended'}.`
                          )
                        }
                        className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold"
                      >
                        {h.status === 'suspended' ? 'Restore' : 'Suspend'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 3: USERS (BROKERS, CUSTODIANS, STUDENTS SEPARATELY) */}
        {activeTab === 'users' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'broker', label: `Brokers (${users.filter(u => u.role === 'broker').length})` },
                { id: 'custodian', label: `Custodians (${users.filter(u => u.role === 'custodian').length})` },
                { id: 'student', label: `Students (${users.filter(u => u.role === 'student').length})` },
                { id: 'all', label: `All Users (${users.length})` },
              ].map(f => (
                <button
                  key={f.id}
                  onClick={() => setUserRoleFilter(f.id as any)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                    userRoleFilter === f.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Contact</th>
                    <th className="px-4 py-3">Role & Details</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.map(u => (
                    <tr key={u.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          <span>{u.name}</span>
                          {u.isVerified && <FaIcon icon="fa-solid fa-circle-check" className="text-[#0f3a98]" />}
                        </div>
                        <div className="text-[11px] text-slate-400">ID: {u.id}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-800">{u.phone}</div>
                        <div className="text-slate-500">{u.email || '—'}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded bg-[#e8effc] text-[#0f3a98] font-semibold capitalize">
                          {u.role}
                        </span>
                        <div className="text-slate-500 mt-1">
                          {u.businessName && <span>Biz: {u.businessName} • </span>}
                          {u.university && <span>{u.university} • </span>}
                          {u.course && <span>{u.course} • </span>}
                          {u.idNumber && <span>NIN/ID: {u.idNumber}</span>}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                            u.status === 'suspended'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {u.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button
                          onClick={() => handleToggleUserVerify(u)}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 hover:border-[#0f3a98] text-slate-700 font-semibold"
                        >
                          {u.isVerified ? 'Unverify' : 'Verify'}
                        </button>
                        {u.role !== 'admin' && (
                          <button
                            onClick={() => handleToggleUserStatus(u)}
                            className={`px-2.5 py-1 rounded-lg font-semibold ${
                              u.status === 'suspended'
                                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                : 'bg-rose-600 text-white hover:bg-rose-700'
                            }`}
                          >
                            {u.status === 'suspended' ? 'Unsuspend' : 'Suspend'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: PAYMENTS & TRANSACTIONS */}
        {activeTab === 'payments' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <div className="text-xs text-slate-500">Total Paid (Successful)</div>
                <div className="text-xl font-bold text-emerald-600 mt-1">
                  UGX {paymentSummary.totalSuccessfulUgx.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-500">{paymentSummary.successCount} transactions</div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <div className="text-xs text-slate-500">Failed Amount</div>
                <div className="text-xl font-bold text-rose-600 mt-1">
                  UGX {paymentSummary.totalFailedUgx.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-500">{paymentSummary.failedCount} failed</div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <div className="text-xs text-slate-500">Pending Amount</div>
                <div className="text-xl font-bold text-amber-600 mt-1">
                  UGX {paymentSummary.totalPendingUgx.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-500">{paymentSummary.pendingCount} pending</div>
              </div>
            </div>

            <div className="flex gap-2">
              {(['all', 'success', 'failed', 'pending'] as const).map(st => (
                <button
                  key={st}
                  onClick={() => setPaymentFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                    paymentFilter === st ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
                  <tr>
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Provider & Phone</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPayments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                        No payment transactions found.
                      </td>
                    </tr>
                  ) : (
                    filteredPayments.map(p => (
                      <tr key={p.id}>
                        <td className="px-4 py-3 font-mono text-[11px] text-slate-700">{p.reference}</td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">{p.userName}</div>
                          <div className="text-slate-500 capitalize">{p.userRole} • {p.userEmail || p.userPhone}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="uppercase font-semibold">{p.provider.replace('_', ' ')}</div>
                          <div className="text-slate-500">{p.phone}</div>
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-900">
                          UGX {p.amountUgx.toLocaleString()}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                              p.status === 'success'
                                ? 'bg-emerald-100 text-emerald-800'
                                : p.status === 'failed'
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-500">
                          {new Date(p.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: UNI MARKET FLYERS */}
        {activeTab === 'flyers' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-sm font-bold text-slate-800">Manage Uni Market Carousel Flyers</h2>
              <button
                onClick={openNewFlyer}
                className="px-4 py-2 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] text-white text-xs font-semibold flex items-center gap-2"
              >
                <FaIcon icon="fa-solid fa-plus" />
                <span>Add Flyer</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {flyers.map(f => (
                <div key={f.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col">
                  <div className="h-40 bg-slate-100 relative">
                    <img src={f.imageUrl} alt={f.businessName} className="w-full h-full object-cover" />
                    <span
                      className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        f.isActive ? 'bg-emerald-500 text-white' : 'bg-slate-700 text-white'
                      }`}
                    >
                      {f.isActive ? 'ACTIVE' : 'HIDDEN'}
                    </span>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="text-[11px] font-semibold text-[#0f3a98] uppercase">{f.category} • Order #{f.order}</div>
                      <h3 className="text-sm font-bold text-slate-900">{f.businessName}</h3>
                      <p className="text-xs font-medium text-slate-700 mt-0.5">{f.headline}</p>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">{f.tagline}</p>
                    </div>
                    <div className="flex gap-2 pt-2 border-t border-slate-100">
                      <button
                        onClick={() => openEditFlyer(f)}
                        className="flex-1 py-1.5 rounded-lg border border-slate-300 hover:border-[#0f3a98] text-xs font-semibold text-slate-700"
                      >
                        Edit Flyer
                      </button>
                      <button
                        onClick={() => handleDeleteFlyer(f.id)}
                        className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: CONTACT FORM INBOX */}
        {activeTab === 'messages' && (
          <div className="space-y-3">
            {contactMessages.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                No contact form messages yet.
              </div>
            ) : (
              contactMessages.map(m => (
                <div key={m.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">{m.subject}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          m.status === 'new'
                            ? 'bg-amber-100 text-amber-800'
                            : m.status === 'resolved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {m.status}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600">
                      From <span className="font-semibold">{m.name}</span> ({m.phone || 'No phone'} • {m.email || 'No email'})
                    </div>
                    <p className="text-xs text-slate-700 pt-1 whitespace-pre-wrap">{m.message}</p>
                  </div>
                  <div className="flex gap-2 shrink-0 self-start">
                    {m.status !== 'read' && (
                      <button
                        onClick={() => handleUpdateContactStatus(m.id, 'read')}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
                      >
                        Mark Read
                      </button>
                    )}
                    {m.status !== 'resolved' && (
                      <button
                        onClick={() => handleUpdateContactStatus(m.id, 'resolved')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                      >
                        Resolve
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 7: DUPLICATE MERGE TOOL */}
        {activeTab === 'merge' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm max-w-2xl">
            <h2 className="text-base font-bold text-slate-900 mb-4">Merge Duplicate Hostels</h2>
            {mergeSuccessMsg && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
                {mergeSuccessMsg}
              </div>
            )}
            <form onSubmit={handleMergeHostels} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Hostel (Keep)</label>
                <BoundedSelect
                  value={primaryHostelId}
                  onChange={setPrimaryHostelId}
                  options={hostels.map(h => ({ value: h.id, label: `${h.name} (${h.campus})` }))}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Duplicate Hostel (Merge & Remove)</label>
                <BoundedSelect
                  value={duplicateHostelId}
                  onChange={setDuplicateHostelId}
                  options={hostels.map(h => ({ value: h.id, label: `${h.name} (${h.campus})` }))}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Reason</label>
                <input
                  type="text"
                  value={mergeReason}
                  onChange={e => setMergeReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={mergeLoading}
                className="px-5 py-2.5 rounded-xl bg-[#0f3a98] text-white text-xs font-semibold"
              >
                {mergeLoading ? 'Merging...' : 'Merge Hostels'}
              </button>
            </form>
          </div>
        )}

        {/* TAB 8: REPORTS */}
        {activeTab === 'reports' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm text-xs text-slate-600">
            Moderation reports are reviewed alongside hostel approvals and user suspensions.
          </div>
        )}
      </main>

      {/* MODAL: ATTACH BROKER AT ANY FEE */}
      {attachHostel && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold text-[#0f3a98]">Attach Broker to {attachHostel.name}</h3>
              <button onClick={() => setAttachHostel(null)} className="text-slate-400 hover:text-slate-600">
                <FaIcon icon="fa-solid fa-xmark" />
              </button>
            </div>
            <form onSubmit={handleAttachBroker} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Select Broker / Custodian</label>
                <select
                  value={attachBrokerId}
                  onChange={e => setAttachBrokerId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  required
                >
                  {users
                    .filter(u => u.role === 'broker' || u.role === 'custodian')
                    .map(u => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.role}) — {u.phone} {u.status === 'suspended' ? '[SUSPENDED]' : ''}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Inspection / Access Fee (UGX)</label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={attachFeeUgx}
                  onChange={e => setAttachFeeUgx(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAttachHostel(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={attachSaving}
                  className="px-4 py-2 rounded-xl bg-[#0f3a98] text-white text-xs font-semibold"
                >
                  {attachSaving ? 'Attaching...' : 'Attach Broker'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT HOSTEL DETAILS */}
      {editingHostel && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold text-[#0f3a98]">Edit Hostel: {editingHostel.name}</h3>
              <button onClick={() => setEditingHostel(null)} className="text-slate-400 hover:text-slate-600">
                <FaIcon icon="fa-solid fa-xmark" />
              </button>
            </div>
            <form onSubmit={handleSaveHostelEdit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Hostel Name</label>
                <input
                  type="text"
                  required
                  value={editHostelForm.name}
                  onChange={e => setEditHostelForm({ ...editHostelForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Campus</label>
                  <input
                    type="text"
                    required
                    value={editHostelForm.campus}
                    onChange={e => setEditHostelForm({ ...editHostelForm, campus: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Area</label>
                  <input
                    type="text"
                    required
                    value={editHostelForm.area}
                    onChange={e => setEditHostelForm({ ...editHostelForm, area: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
                  <input
                    type="text"
                    required
                    value={editHostelForm.address}
                    onChange={e => setEditHostelForm({ ...editHostelForm, address: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Gender Policy</label>
                  <select
                    value={editHostelForm.genderPolicy}
                    onChange={e => setEditHostelForm({ ...editHostelForm, genderPolicy: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  >
                    <option value="mixed">Mixed</option>
                    <option value="girls_only">Girls Only</option>
                    <option value="boys_only">Boys Only</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={editHostelForm.description}
                  onChange={e => setEditHostelForm({ ...editHostelForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingHostel(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editHostelSaving}
                  className="px-4 py-2 rounded-xl bg-[#0f3a98] text-white text-xs font-semibold"
                >
                  {editHostelSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT UNI MARKET FLYER */}
      {showFlyerModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold text-[#0f3a98]">
                {editingFlyer ? 'Edit Uni Market Flyer' : 'Add Uni Market Flyer'}
              </h3>
              <button onClick={() => setShowFlyerModal(false)} className="text-slate-400 hover:text-slate-600">
                <FaIcon icon="fa-solid fa-xmark" />
              </button>
            </div>
            <form onSubmit={handleSaveFlyer} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Business Name *</label>
                  <input
                    type="text"
                    required
                    value={flyerForm.businessName}
                    onChange={e => setFlyerForm({ ...flyerForm, businessName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
                  <input
                    type="text"
                    required
                    value={flyerForm.category}
                    onChange={e => setFlyerForm({ ...flyerForm, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Headline *</label>
                <input
                  type="text"
                  required
                  value={flyerForm.headline}
                  onChange={e => setFlyerForm({ ...flyerForm, headline: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tagline</label>
                <textarea
                  rows={2}
                  value={flyerForm.tagline}
                  onChange={e => setFlyerForm({ ...flyerForm, tagline: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Campus Target</label>
                  <input
                    type="text"
                    value={flyerForm.campusTarget}
                    onChange={e => setFlyerForm({ ...flyerForm, campusTarget: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Discount Badge</label>
                  <input
                    type="text"
                    value={flyerForm.discountBadge}
                    onChange={e => setFlyerForm({ ...flyerForm, discountBadge: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Image URL *</label>
                <input
                  type="url"
                  required
                  value={flyerForm.imageUrl}
                  onChange={e => setFlyerForm({ ...flyerForm, imageUrl: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Type</label>
                  <select
                    value={flyerForm.contactType}
                    onChange={e => setFlyerForm({ ...flyerForm, contactType: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  >
                    <option value="whatsapp">WhatsApp</option>
                    <option value="call">Call</option>
                    <option value="link">Link</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Button Label</label>
                  <input
                    type="text"
                    value={flyerForm.contactLabel}
                    onChange={e => setFlyerForm({ ...flyerForm, contactLabel: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Order</label>
                  <input
                    type="number"
                    min={1}
                    value={flyerForm.order}
                    onChange={e => setFlyerForm({ ...flyerForm, order: Number(e.target.value) || 1 })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Contact URL / Value *</label>
                <input
                  type="text"
                  required
                  value={flyerForm.contactValue}
                  onChange={e => setFlyerForm({ ...flyerForm, contactValue: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={flyerForm.isActive}
                  onChange={e => setFlyerForm({ ...flyerForm, isActive: e.target.checked })}
                />
                <span>Active (visible on Uni Market)</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowFlyerModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={flyerSaving}
                  className="px-4 py-2 rounded-xl bg-[#0f3a98] text-white text-xs font-semibold"
                >
                  {flyerSaving ? 'Saving...' : 'Save Flyer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
