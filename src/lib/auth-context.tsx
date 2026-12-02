'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '@/types';
import { INITIAL_USERS } from './data-store';

interface AuthContextType {
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
  switchRole: (role: UserRole) => void;
  updateUserProfile: (updates: {
    avatarUrl?: string;
    name?: string;
    phone?: string;
    businessName?: string;
  }) => Promise<{ success: boolean; user?: User; error?: string }>;
  loginWithCredentials: (identifier: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  loginWithGoogle: () => Promise<{ success: boolean; error?: string }>;
  registerUser: (data: {
    name: string;
    email?: string;
    phone?: string;
    phoneOrEmail: string;
    password?: string;
    role: UserRole;
    university?: string;
    course?: string;
    businessName?: string;
    idNumber?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Always start signed out (guest visitor) — never auto-login to a dummy account
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  const PROFILE_OVERRIDES_KEY = 'hostel_connect_user_profiles';

  const getSavedProfileOverride = (userId: string): Partial<User> | null => {
    try {
      const raw = localStorage.getItem(PROFILE_OVERRIDES_KEY);
      if (!raw) return null;
      const map = JSON.parse(raw);
      return map && typeof map === 'object' ? map[userId] || null : null;
    } catch {
      return null;
    }
  };

  const persistProfileOverride = (user: User) => {
    try {
      const raw = localStorage.getItem(PROFILE_OVERRIDES_KEY);
      const map = raw ? JSON.parse(raw) : {};
      map[user.id] = {
        avatarUrl: user.avatarUrl,
        name: user.name,
        phone: user.phone,
        businessName: user.businessName,
      };
      localStorage.setItem(PROFILE_OVERRIDES_KEY, JSON.stringify(map));
    } catch {
      // Ignore storage quota errors gracefully
    }
  };

  useEffect(() => {
    const DUMMY_USER_IDS = new Set([
      'usr_student_mary',
      'usr_custodian_olympia',
      'usr_broker_brian',
      'usr_admin_sarah',
    ]);

    const isDummyAccount = (u?: User | null) => {
      if (!u) return false;
      const id = String(u.id || '').toLowerCase();
      const email = String(u.email || '').toLowerCase();
      const name = String(u.name || '').toLowerCase();
      return (
        DUMMY_USER_IDS.has(id) ||
        email.includes('mary.atuhaire') ||
        name.includes('mary atuhaire')
      );
    };

    const saved = localStorage.getItem('hostel_connect_user');
    if (saved) {
      try {
        const parsed: User = JSON.parse(saved);
        if (isDummyAccount(parsed)) {
          localStorage.removeItem('hostel_connect_user');
          localStorage.removeItem('hc_session_bearer');
          setCurrentUser(null);
        } else if (parsed?.id) {
          const override = getSavedProfileOverride(parsed.id);
          setCurrentUser(override ? { ...parsed, ...override } : parsed);
        }
      } catch (e) {}
    }

    // Hydrate real session (e.g. after Google OAuth callback or login) from /api/v1/auth/me
    const bearer = localStorage.getItem('hc_session_bearer');
    fetch('/api/v1/auth/me', {
      cache: 'no-store',
      headers: bearer ? { Authorization: `Bearer ${bearer}` } : undefined,
    })
      .then(r => r.json())
      .then(data => {
        if (data?.success && data.user && !isDummyAccount(data.user)) {
          saveUser(data.user);
        } else if (data?.user && isDummyAccount(data.user)) {
          localStorage.removeItem('hostel_connect_user');
          localStorage.removeItem('hc_session_bearer');
          setCurrentUser(null);
        }
      })
      .catch(() => {});
  }, []);

  const saveUser = (user: User | null) => {
    setCurrentUser(user);
    if (user) {
      localStorage.setItem('hostel_connect_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('hostel_connect_user');
    }
  };

  const switchRole = (role: UserRole) => {
    if (role === 'admin') {
      // Admin access requires real authentication via /api/v1/auth/login or Google OAuth
      return;
    }
    const target = INITIAL_USERS.find(u => u.role === role);
    if (target) {
      const override = getSavedProfileOverride(target.id);
      const merged = override ? { ...target, ...override } : target;
      saveUser(merged);

      // Sync latest avatar & profile from server in background if available
      fetch(`/api/v1/users/profile?userId=${encodeURIComponent(target.id)}`)
        .then(res => (res.ok ? res.json() : null))
        .then(data => {
          if (data?.success && data.user) {
            saveUser({ ...merged, ...data.user });
          }
        })
        .catch(() => {});
    }
  };

  const updateUserProfile = async (updates: {
    avatarUrl?: string;
    name?: string;
    phone?: string;
    businessName?: string;
  }): Promise<{ success: boolean; user?: User; error?: string }> => {
    if (!currentUser) {
      return { success: false, error: 'You must be signed in to update your profile.' };
    }

    const optimisticUser: User = {
      ...currentUser,
      ...(updates.avatarUrl !== undefined ? { avatarUrl: updates.avatarUrl } : {}),
      ...(updates.name !== undefined ? { name: updates.name } : {}),
      ...(updates.phone !== undefined ? { phone: updates.phone } : {}),
      ...(updates.businessName !== undefined ? { businessName: updates.businessName } : {}),
    };

    saveUser(optimisticUser);
    persistProfileOverride(optimisticUser);

    try {
      const res = await fetch('/api/v1/users/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          role: currentUser.role,
          name: optimisticUser.name,
          phone: optimisticUser.phone,
          businessName: optimisticUser.businessName,
          avatarUrl: updates.avatarUrl,
        }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        const merged = { ...optimisticUser, ...data.user };
        saveUser(merged);
        persistProfileOverride(merged);
        return { success: true, user: merged };
      }
      return { success: false, error: data.error || 'Failed to save profile update.' };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Network error while updating profile.' };
    }
  };

  const loginWithCredentials = async (
    identifier: string,
    password?: string
  ): Promise<{ success: boolean; error?: string }> => {
    if (!identifier || identifier.trim().length === 0) {
      return { success: false, error: 'Please enter your phone number or email address' };
    }

    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        if (data.token) {
          try {
            localStorage.setItem('hc_auth_token', data.token);
          } catch {}
        }
        saveUser(data.user);
        persistProfileOverride(data.user);
        return { success: true };
      }
      if (!res.ok && data.error) {
        return { success: false, error: data.error };
      }
    } catch {
      // Fall back to local seed lookup if offline
    }

    const cleanInput = identifier.trim().toLowerCase();
    const user = INITIAL_USERS.find(u => {
      const matchEmail = u.email && u.email.toLowerCase() === cleanInput;
      const matchPhone = u.phone && cleanInput.includes(u.phone.replace(/\D/g, '').slice(-9));
      return matchEmail || matchPhone;
    });
    if (user) {
      saveUser(user);
      return { success: true };
    }
    return { success: false, error: 'Unable to sign in right now. Please try again.' };
  };

  const loginWithGoogle = async (): Promise<{ success: boolean; error?: string }> => {
    try {
      const checkRes = await fetch('/api/v1/auth/google?check=1');
      const checkData = await checkRes.json();
      if (!checkRes.ok || !checkData.configured) {
        return {
          success: false,
          error:
            checkData.error ||
            'Google OAuth is not configured yet. Add GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET in .env.',
        };
      }
      window.location.href = '/api/v1/auth/google';
      return { success: true };
    } catch (err: any) {
      return {
        success: false,
        error: err?.message || 'Unable to start Google Sign-In right now.',
      };
    }
  };

  const registerUser = async (data: {
    name: string;
    email?: string;
    phone?: string;
    phoneOrEmail?: string;
    password?: string;
    role: UserRole;
    university?: string;
    course?: string;
    businessName?: string;
    idNumber?: string;
  }): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (result.success && result.user) {
        saveUser(result.user);
        persistProfileOverride(result.user);
        return { success: true };
      }
      if (!res.ok && result.error) {
        return { success: false, error: result.error };
      }
    } catch {
      // Fallback below
    }

    const emailVal = data.email || (data.phoneOrEmail && data.phoneOrEmail.includes('@') ? data.phoneOrEmail : undefined);
    const phoneVal = data.phone || (data.phoneOrEmail && !data.phoneOrEmail.includes('@') ? data.phoneOrEmail : '+256700000000');
    const newUser: User = {
      id: `usr_${Date.now()}`,
      phone: phoneVal,
      email: emailVal,
      name: data.name,
      role: data.role,
      status: 'active',
      isVerified: true,
      university: data.university,
      course: data.course,
      businessName: data.businessName,
      idNumber: data.idNumber,
      createdAt: new Date().toISOString()
    };

    saveUser(newUser);
    return { success: true };
  };

  const logout = () => {
    saveUser(null);
    try {
      localStorage.removeItem('hc_auth_token');
    } catch {}
    fetch('/api/v1/auth/me', { method: 'DELETE' }).catch(() => {});
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        setCurrentUser: saveUser,
        switchRole,
        updateUserProfile,
        loginWithCredentials,
        loginWithGoogle,
        registerUser,
        logout,
        isAuthenticated: !!currentUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
