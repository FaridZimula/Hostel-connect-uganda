'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import { useAuth } from '@/lib/auth-context';
import { Hostel } from '@/types';
import FaIcon from '@/components/FaIcon';
import BoundedSelect from '@/components/BoundedSelect';
import AdminInspectionsAndWallets from '@/components/AdminInspectionsAndWallets';
import { sortUniversitiesByOfficialOrder, getUniversityLabel } from '@/lib/universities';

type AdminTab = 'kpis' | 'hostels' | 'unverified' | 'users' | 'inspections' | 'payments' | 'flyers' | 'messages' | 'merge' | 'reports';

interface AdminUserRow {
  id: string;
  phone: string;
  name: string;
  email?: string;
  role: string;
  status: string;
  isVerified: boolean;
  avatarUrl?: string;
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

interface ReportRow {
  id: string;
  reporterId: string;
  reporterPhone?: string;
  targetType: string;
  targetId: string;
  targetName: string;
  reason: string;
  details?: string;
  status: string;
  resolvedBy?: string;
  actionTaken?: string;
  createdAt: string;
}

const ALLOWED_ADMIN_EMAILS = [
  'hostelconnectuganda@gmail.com',
  'faridzimula602@gmail.com',
  'bongolealvin24@gmail.com',
  'wakhunguben4@gmail.com',
];

export default function AdminPanelPage() {
  const { currentUser, loginWithCredentials, loginWithGoogle, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('kpis');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Server-verified Admin Session Gate
  const [authChecking, setAuthChecking] = useState(true);
  const [isServerAdmin, setIsServerAdmin] = useState(false);
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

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
  const [reports, setReports] = useState<ReportRow[]>([]);

  const [adminActionMsg, setAdminActionMsg] = useState('');
  const [moderatingId, setModeratingId] = useState<string | null>(null);

  // User role filter, hostel category, unverified filter & campus filter
  const [userRoleFilter, setUserRoleFilter] = useState<'broker' | 'custodian' | 'student' | 'all'>('broker');
  const [hostelCategoryFilter, setHostelCategoryFilter] = useState<'all' | 'featured' | 'just_for_you' | 'custodians' | 'pending'>('all');
  const [unverifiedFilter, setUnverifiedFilter] = useState<'all' | 'pending' | 'unclaimed' | 'rejected'>('all');
  const [campusFilter, setCampusFilter] = useState<string>('all');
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
  const [editRooms, setEditRooms] = useState<
    Array<{
      id?: string;
      name: string;
      type: string;
      rentUgx: number;
      roomsTotal: number;
      roomsAvailable: number;
    }>
  >([]);
  const [editPhotos, setEditPhotos] = useState<
    Array<{
      id?: string;
      url: string;
      caption?: string;
      isCover: boolean;
      mediaType?: 'image' | 'video';
    }>
  >([]);
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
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

  const adminFetch = (input: string, init?: RequestInit) => {
    let token: string | null = null;
    try {
      token = localStorage.getItem('hc_auth_token');
    } catch {}
    const headers = new Headers(init?.headers || {});
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return fetch(input, { ...init, headers });
  };

  const verifyAdminSession = async () => {
    setAuthChecking(true);
    try {
      const res = await adminFetch('/api/v1/auth/me', { cache: 'no-store' });
      const data = await res.json();
      const email = String(data?.user?.email || '').trim().toLowerCase();
      if (
        data?.success &&
        data.user?.status !== 'suspended' &&
        ALLOWED_ADMIN_EMAILS.includes(email)
      ) {
        setIsServerAdmin(true);
        await loadData();
      } else {
        setIsServerAdmin(false);
        if (data?.success && data.user && !ALLOWED_ADMIN_EMAILS.includes(email)) {
          setLoginError(
            'Access denied. This account is not authorized to access the Admin Dashboard.'
          );
        }
      }
    } catch {
      setIsServerAdmin(false);
    } finally {
      setAuthChecking(false);
    }
  };

  const loadData = async () => {
    try {
      const [hRes, uRes, oRes, pRes, fRes, cRes, rRes] = await Promise.all([
        adminFetch('/api/v1/hostels?includeUnapproved=true'),
        adminFetch('/api/v1/admin/users?role=all'),
        adminFetch('/api/v1/admin/offers'),
        adminFetch('/api/v1/admin/payments'),
        adminFetch('/api/v1/admin/flyers?all=true'),
        adminFetch('/api/v1/contact'),
        adminFetch('/api/v1/reports'),
      ]);

      if ([uRes.status, oRes.status, pRes.status, fRes.status, cRes.status].some(s => s === 401 || s === 403)) {
        setIsServerAdmin(false);
        return;
      }

      const [hData, uData, oData, pData, fData, cData, rData] = await Promise.all([
        hRes.json(),
        uRes.json(),
        oRes.json(),
        pRes.json(),
        fRes.json(),
        cRes.json(),
        rRes.json(),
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
      if (rData.success) setReports(rData.reports || []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    verifyAdminSession();
  }, [currentUser?.id, currentUser?.role]);

  const handleAdminSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    const res = await loginWithCredentials(loginIdentifier, loginPassword);
    if (!res.success) {
      setLoginLoading(false);
      setLoginError(res.error || 'Invalid admin credentials.');
      return;
    }
    const meRes = await adminFetch('/api/v1/auth/me', { cache: 'no-store' });
    const meData = await meRes.json();
    setLoginLoading(false);
    const email = String(meData?.user?.email || '').trim().toLowerCase();
    if (meData?.success && ALLOWED_ADMIN_EMAILS.includes(email)) {
      setIsServerAdmin(true);
      await loadData();
    } else {
      setLoginError('Access denied. This account is not authorized to access the Admin Dashboard.');
      logout();
    }
  };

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
      const res = await adminFetch(`/api/v1/hostels/${hostelId}`, {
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
    setEditRooms(
      (h.rooms || []).map(r => ({
        id: r.id,
        name: r.name,
        type: r.type,
        rentUgx: r.rentUgx,
        roomsTotal: r.roomsTotal,
        roomsAvailable: r.roomsAvailable,
      }))
    );
    setEditPhotos(
      (h.photos || []).map(p => ({
        id: p.id,
        url: p.url,
        caption: p.caption || '',
        isCover: p.isCover,
        mediaType: p.mediaType || 'image',
      }))
    );
    setNewPhotoUrl('');
  };

  const handleSaveHostelEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingHostel) return;
    setEditHostelSaving(true);
    try {
      const res = await adminFetch(`/api/v1/hostels/${editingHostel.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser?.id || 'usr_admin_1',
          userRole: 'admin',
          ...editHostelForm,
          rooms: editRooms,
          photos: editPhotos,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setHostels(prev => prev.map(h => (h.id === editingHostel.id ? data.hostel : h)));
        setEditingHostel(null);
        flashMsg(`Updated details, rooms, and photos for ${data.hostel.name}.`);
      } else {
        alert(data.error || 'Failed to update hostel');
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setEditHostelSaving(false);
    }
  };

  const handleEditOfferFee = async (offer: AdminOfferRow) => {
    const input = prompt(`Enter new inspection fee (UGX) for ${offer.userName}:`, String(offer.accessFeeUgx));
    if (input === null) return;
    const parsed = Math.max(0, parseInt(input, 10) || 0);
    const res = await adminFetch('/api/v1/admin/offers', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ offerId: offer.id, accessFeeUgx: parsed }),
    });
    const data = await res.json();
    if (data.success) {
      setOffers(prev => prev.map(o => (o.id === offer.id ? { ...o, accessFeeUgx: parsed } : o)));
      flashMsg(`Updated ${offer.userName}'s inspection fee to UGX ${parsed.toLocaleString()}.`);
    } else {
      alert(data.error || 'Failed to update fee');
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
      const res = await adminFetch('/api/v1/admin/offers', {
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
    const res = await adminFetch(`/api/v1/admin/offers?id=${encodeURIComponent(offerId)}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.success) {
      setOffers(prev => prev.filter(o => o.id !== offerId));
      flashMsg('Broker offer removed.');
    }
  };

  const handleToggleUserStatus = async (u: AdminUserRow) => {
    const nextStatus = u.status === 'suspended' ? 'active' : 'suspended';
    const res = await adminFetch('/api/v1/admin/users', {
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
    const res = await adminFetch('/api/v1/admin/users', {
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
      contactValue: 'https://wa.me/256793919128',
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
      const res = await adminFetch('/api/v1/admin/flyers', {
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

  const handleDeleteUser = async (user: AdminUserRow) => {
    const confirmed = confirm(
      `Permanently delete ${user.name} (${user.email || user.phone})?\n\nThis completely removes their account, listings/offers, saved rooms, and wallet history from the database and cannot be undone.`
    );
    if (!confirmed) return;

    try {
      const res = await adminFetch(`/api/v1/admin/users?userId=${encodeURIComponent(user.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        setUsers(prev => prev.filter(u => u.id !== user.id));
        flashMsg(data.message || `${user.name} has been permanently deleted.`);
      } else {
        alert(data.error || 'Failed to delete user');
      }
    } catch (err: any) {
      alert(err?.message || 'Network error while deleting user');
    }
  };

  const handleDeleteFlyer = async (id: string) => {
    if (!confirm('Delete this flyer from Uni Market?')) return;
    const res = await adminFetch(`/api/v1/admin/flyers?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.success) {
      setFlyers(prev => prev.filter(f => f.id !== id));
      flashMsg('Flyer removed from Uni Market.');
    }
  };

  const handleUpdateContactStatus = async (id: string, status: 'new' | 'read' | 'resolved') => {
    const res = await adminFetch('/api/v1/contact', {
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
      const res = await adminFetch('/api/v1/admin/duplicates/merge', {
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
  const pendingHostels = hostels.filter(h => (h.approvalStatus || 'approved') === 'pending');
  const rejectedHostels = hostels.filter(h => (h.approvalStatus || 'approved') === 'rejected');
  const unclaimedHostels = hostels.filter(h => h.status === 'unclaimed');
  const unverifiedHostels = hostels.filter(h => (h.approvalStatus || 'approved') !== 'approved' || h.status === 'unclaimed');
  const pendingCount = pendingHostels.length;
  const unverifiedCount = unverifiedHostels.length;
  const unreadMsgCount = contactMessages.filter(m => m.status === 'new').length;

  const campuses = sortUniversitiesByOfficialOrder(
    Array.from(new Set(hostels.map(h => h.campus).filter(Boolean)))
  );

  const sidebarSections: Array<{
    group: string;
    items: Array<{
      id: AdminTab;
      label: string;
      icon: string;
      count?: number;
      badge?: number;
      subItems?: Array<{
        key: string;
        label: string;
        count?: number;
        isActive: boolean;
        keepDrawerOpen?: boolean;
        onClick: () => void;
        children?: Array<{
          key: string;
          label: string;
          count?: number;
          isActive: boolean;
          onClick: () => void;
        }>;
      }>;
    }>;
  }> = [
    {
      group: 'Core',
      items: [{ id: 'kpis', label: 'Overview', icon: 'fa-solid fa-chart-line' }],
    },
    {
      group: 'Listings & Brokers',
      items: [
        {
          id: 'hostels',
          label: 'Hostels & Brokers',
          icon: 'fa-solid fa-hotel',
          count: hostels.length,
          subItems: [
            {
              key: 'cat_all',
              label: 'All Hostels',
              count: hostels.length,
              isActive: activeTab === 'hostels' && hostelCategoryFilter === 'all' && campusFilter === 'all',
              onClick: () => {
                setActiveTab('hostels');
                setHostelCategoryFilter('all');
                setCampusFilter('all');
              },
            },
            {
              key: 'cat_pending',
              label: 'Pending / Unverified',
              count: unverifiedCount,
              isActive: activeTab === 'hostels' && hostelCategoryFilter === 'pending',
              onClick: () => {
                setActiveTab('hostels');
                setHostelCategoryFilter('pending');
                setCampusFilter('all');
              },
            },
            ...campuses.map(c => {
              const campusList = hostels.filter(h => h.campus === c);
              const isCampusSelected = activeTab === 'hostels' && campusFilter === c;
              return {
                key: `campus_${c}`,
                label: getUniversityLabel(c),
                count: campusList.length,
                isActive: isCampusSelected && hostelCategoryFilter === 'all',
                keepDrawerOpen: true,
                onClick: () => {
                  setActiveTab('hostels');
                  setHostelCategoryFilter('all');
                  setCampusFilter(c);
                },
                children: [
                  {
                    key: `${c}_featured`,
                    label: 'Featured',
                    count: campusList.filter(h => h.ratingAvg >= 4.5 && (h.approvalStatus || 'approved') === 'approved').length,
                    isActive: isCampusSelected && hostelCategoryFilter === 'featured',
                    onClick: () => {
                      setActiveTab('hostels');
                      setCampusFilter(c);
                      setHostelCategoryFilter('featured');
                    },
                  },
                  {
                    key: `${c}_just_for_you`,
                    label: 'Just For You',
                    count: campusList.filter(h => h.status !== 'claimed').length,
                    isActive: isCampusSelected && hostelCategoryFilter === 'just_for_you',
                    onClick: () => {
                      setActiveTab('hostels');
                      setCampusFilter(c);
                      setHostelCategoryFilter('just_for_you');
                    },
                  },
                  {
                    key: `${c}_custodians`,
                    label: 'By Custodians',
                    count: campusList.filter(h => h.status === 'claimed').length,
                    isActive: isCampusSelected && hostelCategoryFilter === 'custodians',
                    onClick: () => {
                      setActiveTab('hostels');
                      setCampusFilter(c);
                      setHostelCategoryFilter('custodians');
                    },
                  },
                  {
                    key: `${c}_unverified`,
                    label: 'Pending/Unverified',
                    count: campusList.filter(h => (h.approvalStatus || 'approved') !== 'approved' || h.status === 'unclaimed').length,
                    isActive: isCampusSelected && hostelCategoryFilter === 'pending',
                    onClick: () => {
                      setActiveTab('hostels');
                      setCampusFilter(c);
                      setHostelCategoryFilter('pending');
                    },
                  },
                ],
              };
            }),
          ],
        },
        {
          id: 'unverified',
          label: 'Unverified Hostels',
          icon: 'fa-solid fa-clock-rotate-left',
          count: unverifiedCount,
          badge: pendingCount > 0 ? pendingCount : undefined,
        },
        { id: 'merge', label: 'Merge Duplicates', icon: 'fa-solid fa-code-merge' },
      ],
    },
    {
      group: 'People & Finance',
      items: [
        {
          id: 'users',
          label: 'Users Directory',
          icon: 'fa-solid fa-users',
          count: users.length,
          subItems: [
            {
              key: 'broker',
              label: 'Brokers',
              count: users.filter(u => u.role === 'broker').length,
              isActive: activeTab === 'users' && userRoleFilter === 'broker',
              onClick: () => {
                setActiveTab('users');
                setUserRoleFilter('broker');
              },
            },
            {
              key: 'custodian',
              label: 'Custodians',
              count: users.filter(u => u.role === 'custodian').length,
              isActive: activeTab === 'users' && userRoleFilter === 'custodian',
              onClick: () => {
                setActiveTab('users');
                setUserRoleFilter('custodian');
              },
            },
            {
              key: 'student',
              label: 'Students',
              count: users.filter(u => u.role === 'student').length,
              isActive: activeTab === 'users' && userRoleFilter === 'student',
              onClick: () => {
                setActiveTab('users');
                setUserRoleFilter('student');
              },
            },
            {
              key: 'all',
              label: 'All Users',
              count: users.length,
              isActive: activeTab === 'users' && userRoleFilter === 'all',
              onClick: () => {
                setActiveTab('users');
                setUserRoleFilter('all');
              },
            },
          ],
        },
        {
          id: 'inspections',
          label: 'Inspections & Wallets',
          icon: 'fa-solid fa-wallet',
        },
        {
          id: 'payments',
          label: 'Payments & Revenue',
          icon: 'fa-solid fa-money-bill-wave',
          count: payments.length,
          subItems: [
            {
              key: 'all',
              label: 'All Transactions',
              count: payments.length,
              isActive: activeTab === 'payments' && paymentFilter === 'all',
              onClick: () => {
                setActiveTab('payments');
                setPaymentFilter('all');
              },
            },
            {
              key: 'success',
              label: 'Successful',
              count: paymentSummary.successCount,
              isActive: activeTab === 'payments' && paymentFilter === 'success',
              onClick: () => {
                setActiveTab('payments');
                setPaymentFilter('success');
              },
            },
            {
              key: 'failed',
              label: 'Failed',
              count: paymentSummary.failedCount,
              isActive: activeTab === 'payments' && paymentFilter === 'failed',
              onClick: () => {
                setActiveTab('payments');
                setPaymentFilter('failed');
              },
            },
            {
              key: 'pending',
              label: 'Pending',
              count: paymentSummary.pendingCount,
              isActive: activeTab === 'payments' && paymentFilter === 'pending',
              onClick: () => {
                setActiveTab('payments');
                setPaymentFilter('pending');
              },
            },
          ],
        },
      ],
    },
    {
      group: 'Marketing & Support',
      items: [
        { id: 'flyers', label: 'Uni Market Flyers', icon: 'fa-solid fa-bullhorn', count: flyers.length },
        { id: 'messages', label: 'Contact Inbox', icon: 'fa-solid fa-envelope', count: contactMessages.length, badge: unreadMsgCount },
        {
          id: 'reports',
          label: 'Moderation Reports',
          icon: 'fa-solid fa-flag',
          count: reports.length,
          badge: reports.filter(r => r.status === 'pending').length || undefined,
        },
      ],
    },
  ];

  const activeNavLabel =
    sidebarSections.flatMap(s => s.items).find(i => i.id === activeTab)?.label || 'Overview';

  const renderSidebarNav = (onSelect?: () => void) => (
    <div className="space-y-5">
      {sidebarSections.map(section => (
        <div key={section.group}>
          <div className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {section.group}
          </div>
          <div className="space-y-1">
            {section.items.map(item => {
              const isActive = activeTab === item.id;
return (
                <div key={item.id} className="space-y-1">
                  <button
                    onClick={() => {
                      setActiveTab(item.id);
                      if (!item.subItems) onSelect?.();
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                      isActive
                        ? 'bg-[#0f3a98] text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <FaIcon icon={item.icon} className={`text-xs ${isActive ? 'text-[#ffbe00]' : 'text-slate-400'}`} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {item.badge ? (
                        <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-bold">
                          {item.badge}
                        </span>
                      ) : null}
                      {item.count !== undefined && (
                        <span
                          className={`text-[11px] font-semibold ${
                            isActive ? 'text-blue-200' : 'text-slate-400'
                          }`}
                        >
                          {item.count}
                        </span>
                      )}
                    </span>
                  </button>

                  {isActive && item.subItems && item.subItems.length > 0 && (
                    <div className="ml-4 pl-3 border-l-2 border-slate-200 space-y-0.5 py-0.5">
                      {item.subItems.map(sub => {
                        const showChildren =
                          sub.children &&
                          sub.children.length > 0 &&
                          (sub.isActive || sub.children.some(ch => ch.isActive));
return (
                          <div key={sub.key} className="space-y-0.5">
                            <button
                              onClick={() => {
                                sub.onClick();
                                if (!sub.keepDrawerOpen) onSelect?.();
                              }}
                              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition ${
                                sub.isActive || showChildren
                                  ? 'bg-[#e8effc] text-[#0f3a98] font-semibold'
                                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                              }`}
                            >
                              <span className="truncate">{sub.label}</span>
                              {sub.count !== undefined && (
                                <span className="text-[10px] opacity-75 shrink-0 ml-2">{sub.count}</span>
                              )}
                            </button>

                            {showChildren && sub.children && (
                              <div className="ml-3 pl-2.5 border-l border-blue-200 space-y-0.5 py-0.5">
                                {sub.children.map(child => (
                                  <button
                                    key={child.key}
                                    onClick={() => {
                                      child.onClick();
                                      onSelect?.();
                                    }}
                                    className={`w-full flex items-center justify-between px-2 py-1 rounded-md text-[10.5px] transition ${
                                      child.isActive
                                        ? 'bg-[#0f3a98] text-white font-semibold'
                                        : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                                    }`}
                                  >
                                    <span className="truncate">{child.label}</span>
                                    {child.count !== undefined && (
                                      <span className="text-[10px] opacity-75 shrink-0 ml-2">{child.count}</span>
                                    )}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  if (authChecking) {
    return (
      <div className="min-h-screen flex flex-col bg-[#f8faff]">
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="text-center space-y-3">
            <img src="/logo.png" alt="Hostel Connect" className="h-12 w-auto object-contain mx-auto" />
            <div className="w-8 h-8 border-4 border-[#0f3a98] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs font-medium text-slate-500">Verifying admin session...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!isServerAdmin) {
    return (
      <div className="min-h-screen flex flex-col bg-[#f8faff]">
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl max-w-md w-full p-6 sm:p-8 space-y-5">
            <div className="text-center space-y-2.5">
              <img
                src="/logo.png"
                alt="Hostel Connect Uganda"
                className="h-14 w-auto object-contain mx-auto"
              />
              <h1 className="text-xl font-bold text-[#0f3a98]">Admin Sign In</h1>
              <p className="text-xs text-slate-500">
                Sign in with an authorized administrator account to manage hostels, brokers, users, payments, and Uni Market flyers.
              </p>
            </div>

            {loginError && (
              <div className="p-3.5 rounded-xl bg-rose-600 border border-rose-600 text-white text-xs font-medium flex items-center gap-2 shadow-sm">
                <FaIcon icon="fa-solid fa-triangle-exclamation" className="shrink-0 text-white" />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={handleAdminSignIn} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Email or Phone</label>
                <input
                  type="text"
                  required
                  value={loginIdentifier}
                  onChange={e => setLoginIdentifier(e.target.value)}
                  placeholder="Enter your email or phone"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#0f3a98]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                <div className="relative">
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={e => setLoginPassword(e.target.value)}
                    placeholder="Enter your admin password"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#0f3a98]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(prev => !prev)}
                    aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0f3a98] transition"
                  >
                    <FaIcon icon={showLoginPassword ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye'} className="text-xs" />
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={loginLoading}
                className="w-full py-2.5 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] disabled:opacity-60 text-white text-xs font-semibold shadow-sm transition"
              >
                {loginLoading ? 'Signing in...' : 'Sign In to Admin Panel'}
              </button>
            </form>

            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-[11px]">
                <span className="bg-white px-2 text-slate-400">or</span>
              </div>
            </div>

            <button
              type="button"
              onClick={async () => {
                setLoginError('');
                const res = await loginWithGoogle();
                if (!res.success && res.error) setLoginError(res.error);
              }}
              className="w-full py-3 rounded-xl border border-slate-300 hover:border-[#0f3a98] bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2.5 shadow-sm transition"
            >
              <svg className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f8faff]">
      <Navbar />

      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col lg:flex-row gap-6">
        {/* Desktop Side Panel */}
        <aside className="hidden lg:block w-64 shrink-0">
          <div className="sticky top-20 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-5">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="w-9 h-9 rounded-xl bg-[#0f3a98] text-[#ffbe00] flex items-center justify-center text-sm">
                <FaIcon icon="fa-solid fa-shield-halved" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#0f3a98] truncate">Admin Operations</div>
                <div className="text-[11px] text-slate-500 truncate">Hostel Connect UG</div>
              </div>
            </div>
            {renderSidebarNav()}
          </div>
        </aside>

        {/* Mobile Slide-Over Side Panel */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-slate-900/50" onClick={() => setSidebarOpen(false)} />
            <div className="relative w-72 max-w-[85vw] bg-white h-full shadow-2xl p-4 overflow-y-auto z-10 flex flex-col">
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#0f3a98] text-[#ffbe00] flex items-center justify-center text-xs">
                    <FaIcon icon="fa-solid fa-shield-halved" />
                  </div>
                  <span className="text-sm font-bold text-[#0f3a98]">Admin Menu</span>
                </div>
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="w-8 h-8 rounded-lg text-slate-500 hover:bg-slate-100 flex items-center justify-center"
                >
                  <FaIcon icon="fa-solid fa-xmark" />
                </button>
              </div>
              {renderSidebarNav(() => setSidebarOpen(false))}
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 min-w-0">
          {/* Compact Top Bar */}
          <div className="bg-[#0f3a98] rounded-2xl p-4 sm:p-5 text-white shadow-md mb-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-semibold flex items-center gap-2 shrink-0"
              >
                <FaIcon icon="fa-solid fa-bars" className="text-[#ffbe00]" />
                <span>Menu</span>
              </button>
              <div className="min-w-0">
                <h1 className="text-base sm:text-xl font-bold truncate">{activeNavLabel}</h1>
                <p className="text-[11px] sm:text-xs text-blue-100 truncate">
                  Hostel Connect Admin Operations
                </p>
              </div>
            </div>

            <button
              onClick={loadData}
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold text-white border border-white/20 flex items-center gap-2 shrink-0 transition"
            >
              <FaIcon icon="fa-solid fa-rotate" />
              <span className="hidden sm:inline">Refresh Data</span>
            </button>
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

        {/* TAB 2: HOSTELS, APPROVALS, FULL EDIT & BROKER ATTACHMENT (GROUPED BY CAMPUS) */}
        {activeTab === 'hostels' && (() => {
          const visibleHostels = hostels.filter(h => {
            if (campusFilter !== 'all' && h.campus !== campusFilter) return false;
            if (hostelCategoryFilter === 'featured') {
              return h.ratingAvg >= 4.5 && (h.approvalStatus || 'approved') === 'approved';
            }
            if (hostelCategoryFilter === 'just_for_you') return h.status !== 'claimed';
            if (hostelCategoryFilter === 'custodians') return h.status === 'claimed';
            if (hostelCategoryFilter === 'pending') {
return (h.approvalStatus || 'approved') !== 'approved' || h.status === 'unclaimed';
            }
            return true;
          });
          const groupedByCampus = visibleHostels.reduce<Record<string, Hostel[]>>((acc, h) => {
            const key = h.campus || 'Other Campuses';
            if (!acc[key]) acc[key] = [];
            acc[key].push(h);
            return acc;
          }, {});

return (
            <div className="space-y-6">
              {Object.entries(groupedByCampus).map(([campusName, campusHostels]) => (
                <section key={campusName} className="space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <h2 className="text-sm sm:text-base font-bold text-[#0f3a98] flex items-center gap-2">
                      <FaIcon icon="fa-solid fa-graduation-cap" className="text-[#ffbe00]" />
                      <span>{campusName}</span>
                    </h2>
                    <span className="text-xs font-semibold text-slate-500">
                      {campusHostels.length} {campusHostels.length === 1 ? 'hostel' : 'hostels'}
                    </span>
                  </div>

                  <div className="space-y-4">
                    {campusHostels.map(h => {
                      const approval = h.approvalStatus || 'approved';
                      const hostelOffers = offers.filter(o => o.hostelId === h.id);
                      const coverImg =
                        h.photos?.find(p => p.isCover && p.mediaType !== 'video')?.url ||
                        h.photos?.find(p => p.mediaType !== 'video')?.url;
                      const minRent =
                        h.rooms && h.rooms.length > 0
                          ? Math.min(...h.rooms.map(r => r.rentUgx))
                          : null;

return (
                        <div key={h.id} className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm">
                          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                            <div className="flex flex-col sm:flex-row gap-4 flex-1 min-w-0">
                              {coverImg && (
                                <img
                                  src={coverImg}
                                  alt={h.name}
                                  className="w-full sm:w-28 h-36 sm:h-24 rounded-xl object-cover border border-slate-200 shrink-0"
                                />
                              )}
                              <div className="space-y-1.5 flex-1 min-w-0">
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
                                  {minRent !== null && (
                                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#e8effc] text-[#0f3a98]">
                                      From UGX {minRent.toLocaleString()}
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-slate-600">
                                  {h.area} • {h.address}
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
                                          <button
                                            type="button"
                                            onClick={() => handleEditOfferFee(o)}
                                            title="Edit inspection fee"
                                            className="px-1.5 py-0.5 rounded bg-white border border-blue-200 hover:border-[#0f3a98] text-[10px] font-semibold text-[#0f3a98]"
                                          >
                                            Edit Fee
                                          </button>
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
                </section>
              ))}
            </div>
          );
        })()}

        {/* TAB: UNVERIFIED HOSTELS & PENDING APPROVALS */}
        {activeTab === 'unverified' && (() => {
          const displayedUnverified = hostels.filter(h => {
            const isPending = (h.approvalStatus || 'approved') === 'pending';
            const isRejected = (h.approvalStatus || 'approved') === 'rejected';
            const isUnclaimed = h.status === 'unclaimed';
            if (unverifiedFilter === 'pending') return isPending;
            if (unverifiedFilter === 'unclaimed') return isUnclaimed;
            if (unverifiedFilter === 'rejected') return isRejected;
            return isPending || isRejected || isUnclaimed;
          });

return (
            <div className="space-y-5">
              {/* Filter Pills Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'all', label: `All Unverified (${unverifiedCount})` },
                    { id: 'pending', label: `Pending Approval (${pendingCount})`, alert: pendingCount > 0 },
                    { id: 'unclaimed', label: `Unclaimed Listings (${unclaimedHostels.length})` },
                    { id: 'rejected', label: `Rejected (${rejectedHostels.length})` },
                  ].map(f => (
                    <button
                      key={f.id}
                      onClick={() => setUnverifiedFilter(f.id as any)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 ${
                        unverifiedFilter === f.id
                          ? 'bg-[#0f3a98] text-white shadow-xs'
                          : 'bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <span>{f.label}</span>
                      {f.alert && (
                        <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                      )}
                    </button>
                  ))}
                </div>
                <div className="text-xs text-slate-500 font-medium">
                  {displayedUnverified.length} {displayedUnverified.length === 1 ? 'hostel' : 'hostels'} in view
                </div>
              </div>

              {displayedUnverified.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
                  <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto text-xl">
                    <FaIcon icon="fa-solid fa-circle-check" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-800">All Hostels Verified & Approved</h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    There are no unverified or pending hostels matching this filter. New broker-submitted hostels will appear here automatically for admin approval.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {displayedUnverified.map(h => {
                    const approval = h.approvalStatus || 'approved';
                    const isPending = approval === 'pending';
                    const isRejected = approval === 'rejected';
                    const hostelOffers = offers.filter(o => o.hostelId === h.id);
                    const coverImg =
                      h.photos?.find(p => p.isCover && p.mediaType !== 'video')?.url ||
                      h.photos?.find(p => p.mediaType !== 'video')?.url;
                    const minRent =
                      h.rooms && h.rooms.length > 0
                        ? Math.min(...h.rooms.map(r => r.rentUgx))
                        : null;

return (
                      <div
                        key={h.id}
                        className={`bg-white rounded-2xl border p-4 sm:p-5 shadow-sm transition ${
                          isPending
                            ? 'border-amber-300 ring-1 ring-amber-200'
                            : isRejected
                              ? 'border-rose-200'
                              : 'border-slate-200'
                        }`}
                      >
                        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                          <div className="flex flex-col sm:flex-row gap-4 flex-1 min-w-0">
                            {coverImg ? (
                              <img
                                src={coverImg}
                                alt={h.name}
                                className="w-full sm:w-32 h-40 sm:h-28 rounded-xl object-cover border border-slate-200 shrink-0"
                              />
                            ) : (
                              <div className="w-full sm:w-32 h-28 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                                <FaIcon icon="fa-solid fa-hotel" className="text-2xl" />
                              </div>
                            )}

                            <div className="space-y-1.5 flex-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-base font-bold text-slate-900">{h.name}</h3>
                                {isPending ? (
                                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1">
                                    <FaIcon icon="fa-solid fa-clock" className="text-[10px]" />
                                    <span>Pending Verification</span>
                                  </span>
                                ) : isRejected ? (
                                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
                                    Rejected
                                  </span>
                                ) : (
                                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                                    Approved
                                  </span>
                                )}

                                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 capitalize">
                                  {h.status === 'claimed' ? 'Verified Custodian Attached' : 'Unclaimed Listing'}
                                </span>

                                {minRent !== null && (
                                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#e8effc] text-[#0f3a98]">
                                    From UGX {minRent.toLocaleString()}
                                  </span>
                                )}
                              </div>

                              <div className="text-xs text-slate-600 font-medium">
                                <span className="text-[#0f3a98]">{h.campus}</span> • {h.area} • {h.address}
                              </div>

                              <p className="text-xs text-slate-500 line-clamp-2">{h.description}</p>

                              {h.scoutUserId && (
                                <div className="text-[11px] text-amber-800 bg-amber-50/80 px-2.5 py-1 rounded-lg border border-amber-200/60 inline-flex items-center gap-1.5 mt-1">
                                  <FaIcon icon="fa-solid fa-person-walking" className="text-xs text-amber-600" />
                                  <span>Submitted by Broker / Scout (ID: {h.scoutUserId})</span>
                                </div>
                              )}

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
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Action Buttons for Unverified Hostels */}
                          <div className="flex flex-wrap lg:flex-col gap-2 shrink-0">
                            {approval !== 'approved' && (
                              <button
                                disabled={moderatingId === h.id}
                                onClick={() => handleModerateHostel(h.id, { approvalStatus: 'approved' }, `${h.name} verified and approved!`)}
                                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-xs"
                              >
                                <FaIcon icon="fa-solid fa-circle-check" />
                                <span>Approve Listing</span>
                              </button>
                            )}
                            {approval !== 'rejected' && (
                              <button
                                disabled={moderatingId === h.id}
                                onClick={() => handleModerateHostel(h.id, { approvalStatus: 'rejected' }, `${h.name} rejected.`)}
                                className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold flex items-center justify-center gap-1.5"
                              >
                                <FaIcon icon="fa-solid fa-xmark" />
                                <span>Reject Listing</span>
                              </button>
                            )}
                            <button
                              onClick={() => openEditHostel(h)}
                              className="px-3 py-1.5 rounded-xl border border-slate-300 hover:border-[#0f3a98] text-slate-700 hover:text-[#0f3a98] text-xs font-semibold flex items-center justify-center gap-1.5"
                            >
                              <FaIcon icon="fa-solid fa-pen" className="text-[11px]" />
                              <span>Edit Info</span>
                            </button>
                            <button
                              onClick={() => openAttachBroker(h)}
                              className="px-3 py-1.5 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                            >
                              <FaIcon icon="fa-solid fa-user-plus" className="text-[11px] text-[#ffbe00]" />
                              <span>Attach Broker</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        {/* TAB 3: USERS (BROKERS, CUSTODIANS, STUDENTS SEPARATELY) */}
        {activeTab === 'users' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#0f3a98] capitalize">
                {userRoleFilter === 'all' ? 'All Users' : `${userRoleFilter}s`} ({filteredUsers.length})
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredUsers.map(u => {
                const initials = (u.name || 'HC')
                  .split(' ')
                  .map(n => n[0])
                  .slice(0, 2)
                  .join('')
                  .toUpperCase();
return (
                  <div key={u.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      {/* Profile Picture / Initials Avatar */}
                      <div className="w-12 h-12 rounded-full bg-[#0f3a98] text-white font-bold text-sm flex items-center justify-center overflow-hidden border-2 border-[#e8effc] shrink-0">
                        {u.avatarUrl ? (
                          <img src={u.avatarUrl} alt={u.name} className="w-full h-full object-cover" />
                        ) : (
                          <span>{initials}</span>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-slate-900 truncate flex items-center gap-1.5">
                            <span>{u.name}</span>
                            {u.isVerified && <FaIcon icon="fa-solid fa-circle-check" className="text-[#0f3a98] text-xs" />}
                          </h3>
                          <span className="px-2 py-0.5 rounded bg-[#e8effc] text-[#0f3a98] text-[10px] font-bold uppercase">
                            {u.role}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              u.status === 'suspended'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {u.status}
                          </span>
                        </div>

                        <div className="mt-1.5 space-y-1 text-xs text-slate-600">
                          <div className="flex items-center gap-2">
                            <FaIcon icon="fa-solid fa-phone" className="text-[11px] text-slate-400 w-3.5" />
                            <span className="font-medium text-slate-800">{u.phone}</span>
                          </div>
                          <div className="flex items-center gap-2 truncate">
                            <FaIcon icon="fa-solid fa-envelope" className="text-[11px] text-slate-400 w-3.5" />
                            <span className="truncate">{u.email || 'No email set'}</span>
                          </div>
                          {(u.university || u.course || u.businessName || u.idNumber) && (
                            <div className="flex items-start gap-2 text-[11px] text-slate-500 pt-0.5">
                              <FaIcon icon="fa-solid fa-id-card" className="text-[11px] text-slate-400 w-3.5 mt-0.5" />
                              <span>
                                {[
                                  u.businessName ? `Business: ${u.businessName}` : null,
                                  u.university,
                                  u.course,
                                  u.idNumber ? `ID: ${u.idNumber}` : null,
                                ]
                                  .filter(Boolean)
                                  .join(' • ')}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-[11px]">
                      <div className="text-slate-500">
                        <span>{u.offerCount} listings</span> •{' '}
                        <span className="font-semibold text-slate-700">UGX {u.totalPaidUgx.toLocaleString()} paid</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleToggleUserVerify(u)}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 hover:border-[#0f3a98] text-slate-700 font-semibold"
                        >
                          {u.isVerified ? 'Unverify' : 'Verify'}
                        </button>
                        {u.role !== 'admin' && (
                          <>
                            <button
                              onClick={() => handleToggleUserStatus(u)}
                              className={`px-2.5 py-1 rounded-lg font-semibold ${
                                u.status === 'suspended'
                                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                  : 'bg-amber-500 text-white hover:bg-amber-600'
                              }`}
                            >
                              {u.status === 'suspended' ? 'Unsuspend' : 'Suspend'}
                            </button>
                            <button
                              onClick={() => handleDeleteUser(u)}
                              title={`Permanently delete ${u.name}`}
                              className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold inline-flex items-center gap-1 transition"
                            >
                              <FaIcon icon="fa-solid fa-trash-can" className="text-[10px]" />
                              <span>Delete</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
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
                    paymentFilter === st ? 'bg-[#0f3a98] text-white' : 'bg-white border border-slate-200 text-slate-600'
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
          <div className="space-y-3">
            {reports.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
                No moderation reports submitted yet.
              </div>
            ) : (
              reports.map(r => (
                <div
                  key={r.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">{r.targetName}</span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold uppercase">
                        {r.targetType}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          r.status === 'pending'
                            ? 'bg-amber-100 text-amber-800'
                            : r.status === 'resolved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {r.status}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-rose-700">Reason: {r.reason}</div>
                    {r.details && <p className="text-xs text-slate-600">{r.details}</p>}
                    <div className="text-[11px] text-slate-400">
                      Reported {new Date(r.createdAt).toLocaleString()}
                      {r.reporterPhone ? ` • Reporter: ${r.reporterPhone}` : ''}
                      {r.resolvedBy ? ` • Handled by ${r.resolvedBy}` : ''}
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0 self-start">
                    {r.status !== 'resolved' && (
                      <button
                        onClick={async () => {
                          const res = await adminFetch('/api/v1/reports', {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ id: r.id, status: 'resolved', actionTaken: 'Resolved by Admin' }),
                          });
                          const data = await res.json();
                          if (data.success) {
                            setReports(prev => prev.map(item => (item.id === r.id ? { ...item, status: 'resolved' } : item)));
                            flashMsg(`Report on ${r.targetName} marked as resolved.`);
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                      >
                        Resolve
                      </button>
                    )}
                    {r.status !== 'dismissed' && (
                      <button
                        onClick={async () => {
                          const res = await adminFetch('/api/v1/reports', {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ id: r.id, status: 'dismissed', actionTaken: 'Dismissed by Admin' }),
                          });
                          const data = await res.json();
                          if (data.success) {
                            setReports(prev => prev.map(item => (item.id === r.id ? { ...item, status: 'dismissed' } : item)));
                            flashMsg(`Report on ${r.targetName} dismissed.`);
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                      >
                        Dismiss
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB: INSPECTIONS, MOBILE MONEY & BROKER WALLETS */}
        {activeTab === 'inspections' && (
          <AdminInspectionsAndWallets adminFetch={adminFetch} />
        )}
        </main>
      </div>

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

      {/* MODAL: EDIT HOSTEL DETAILS, ROOM PRICES, PHOTOS & INSPECTION FEES */}
      {editingHostel && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex justify-between items-center sticky top-0 bg-white pb-2 border-b border-slate-100 z-10">
              <h3 className="text-base font-bold text-[#0f3a98]">Edit Hostel: {editingHostel.name}</h3>
              <button onClick={() => setEditingHostel(null)} className="text-slate-400 hover:text-slate-600">
                <FaIcon icon="fa-solid fa-xmark" />
              </button>
            </div>
            <form onSubmit={handleSaveHostelEdit} className="space-y-4">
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

              {/* ROOM TYPES & PRICES */}
              <div className="border-t border-slate-200 pt-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-[#0f3a98]">Room Types & Prices (UGX / Semester)</h4>
                  <button
                    type="button"
                    onClick={() =>
                      setEditRooms(prev => [
                        ...prev,
                        {
                          name: 'Single Room',
                          type: 'single',
                          rentUgx: 800000,
                          roomsTotal: 10,
                          roomsAvailable: 5,
                        },
                      ])
                    }
                    className="px-2.5 py-1 rounded-lg bg-[#e8effc] text-[#0f3a98] text-[11px] font-semibold hover:bg-blue-100"
                  >
                    + Add Room
                  </button>
                </div>
                {editRooms.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No room types added.</p>
                ) : (
                  <div className="space-y-2">
                    {editRooms.map((rm, idx) => (
                      <div key={rm.id || idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          <input
                            type="text"
                            placeholder="Room name"
                            value={rm.name}
                            onChange={e => {
                              const next = [...editRooms];
                              next[idx] = { ...next[idx], name: e.target.value };
                              setEditRooms(next);
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                          />
                          <select
                            value={rm.type}
                            onChange={e => {
                              const next = [...editRooms];
                              next[idx] = { ...next[idx], type: e.target.value };
                              setEditRooms(next);
                            }}
                            className="px-2 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                          >
                            <option value="single">Single</option>
                            <option value="double">Double</option>
                            <option value="self_contained_single">Self-Contained Single</option>
                            <option value="self_contained_double">Self-Contained Double</option>
                            <option value="triple">Triple</option>
                            <option value="quad">Quad</option>
                          </select>
                          <input
                            type="number"
                            min={0}
                            step={10000}
                            placeholder="Rent UGX"
                            value={rm.rentUgx}
                            onChange={e => {
                              const next = [...editRooms];
                              next[idx] = { ...next[idx], rentUgx: Number(e.target.value) || 0 };
                              setEditRooms(next);
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white font-semibold"
                          />
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min={0}
                              title="Available rooms"
                              placeholder="Avail"
                              value={rm.roomsAvailable}
                              onChange={e => {
                                const next = [...editRooms];
                                next[idx] = { ...next[idx], roomsAvailable: Number(e.target.value) || 0 };
                                setEditRooms(next);
                              }}
                              className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                            />
                            <button
                              type="button"
                              onClick={() => setEditRooms(prev => prev.filter((_, i) => i !== idx))}
                              className="px-2 py-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 text-xs"
                              title="Remove room"
                            >
                              <FaIcon icon="fa-solid fa-trash" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* HOSTEL IMAGES / PHOTOS */}
              <div className="border-t border-slate-200 pt-3 space-y-2.5">
                <h4 className="text-xs font-bold text-[#0f3a98]">Hostel Photos & Cover Image</h4>
                <div className="flex flex-wrap gap-2">
                  {editPhotos.map((p, idx) => (
                    <div key={p.id || idx} className="relative w-24 h-20 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 group">
                      <img src={p.url} alt="" className="w-full h-full object-cover" />
                      {p.isCover && (
                        <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-[#0f3a98] text-white text-[9px] font-bold">
                          COVER
                        </span>
                      )}
                      <div className="absolute inset-x-0 bottom-0 bg-slate-900/75 flex justify-between px-1.5 py-1 text-[10px]">
                        {!p.isCover ? (
                          <button
                            type="button"
                            onClick={() =>
                              setEditPhotos(prev => prev.map((item, i) => ({ ...item, isCover: i === idx })))
                            }
                            className="text-amber-300 font-semibold"
                          >
                            Set Cover
                          </button>
                        ) : (
                          <span className="text-emerald-300 font-semibold">Primary</span>
                        )}
                        <button
                          type="button"
                          onClick={() => setEditPhotos(prev => prev.filter((_, i) => i !== idx))}
                          className="text-rose-300 font-bold"
                        >
                          Del
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    placeholder="Paste image URL (https://...)"
                    value={newPhotoUrl}
                    onChange={e => setNewPhotoUrl(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-xl border border-slate-300 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newPhotoUrl.trim()) return;
                      setEditPhotos(prev => [
                        ...prev,
                        { url: newPhotoUrl.trim(), isCover: prev.length === 0, mediaType: 'image' },
                      ]);
                      setNewPhotoUrl('');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#e8effc] text-[#0f3a98] text-xs font-semibold"
                  >
                    + Add URL
                  </button>
                  <label className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer text-center hover:bg-slate-50">
                    Upload File
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async e => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const fd = new FormData();
                          fd.append('file', file);
                          const upRes = await adminFetch('/api/v1/upload', { method: 'POST', body: fd });
                          const upData = await upRes.json();
                          if (upData.success && upData.url) {
                            setEditPhotos(prev => [
                              ...prev,
                              {
                                url: upData.url,
                                isCover: prev.length === 0,
                                mediaType: upData.mediaType === 'video' ? 'video' : 'image',
                              },
                            ]);
                          } else {
                            alert(upData.error || 'Upload failed');
                          }
                        } catch (err: any) {
                          alert(err?.message || 'Upload failed');
                        }
                      }}
                    />
                  </label>
                </div>
              </div>

              {/* INSPECTION FEES FOR ATTACHED BROKERS */}
              <div className="border-t border-slate-200 pt-3 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-[#0f3a98]">Inspection Prices (Attached Brokers)</h4>
                  <button
                    type="button"
                    onClick={() => {
                      const target = editingHostel;
                      setEditingHostel(null);
                      openAttachBroker(target);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#0f3a98] text-white text-[11px] font-semibold"
                  >
                    + Attach Broker
                  </button>
                </div>
                {offers.filter(o => o.hostelId === editingHostel.id).length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No brokers attached to this hostel yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {offers
                      .filter(o => o.hostelId === editingHostel.id)
                      .map(o => (
                        <div key={o.id} className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                          <div>
                            <span className="font-semibold text-slate-900">{o.userName}</span>{' '}
                            <span className="text-slate-500 capitalize">({o.userRole})</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-emerald-700">UGX {o.accessFeeUgx.toLocaleString()}</span>
                            <button
                              type="button"
                              onClick={() => handleEditOfferFee(o)}
                              className="px-2 py-1 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold text-[#0f3a98]"
                            >
                              Change Fee
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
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
                  {editHostelSaving ? 'Saving...' : 'Save All Changes'}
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
    </div>
  );
}
