import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api';

interface AdminUser { id: string; name: string; }

interface AuthCtx {
  user: AdminUser | null;
  token: string | null;
  permissions: string[];
  can: (code: string) => boolean;
  canAny: (...codes: string[]) => boolean;
  login: (u: AdminUser, token: string) => void;
  logout: () => void;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('admin_token'));
  const [user, setUser] = useState<AdminUser | null>(() => {
    const raw = localStorage.getItem('admin_user');
    try { return raw ? JSON.parse(raw) : null; } catch { return null; }
  });
  const [permissions, setPermissions] = useState<string[]>(() => {
    const raw = localStorage.getItem('admin_perms');
    try { return raw ? JSON.parse(raw) : []; } catch { return []; }
  });

  function login(u: AdminUser, t: string) {
    localStorage.setItem('admin_token', t);
    localStorage.setItem('admin_user', JSON.stringify(u));
    setUser(u); setToken(t);
  }
  function logout() {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    localStorage.removeItem('admin_perms');
    setUser(null); setToken(null); setPermissions([]);
  }

  async function refreshMe() {
    if (!token) return;
    try {
      const me = await api.me();
      setPermissions(me.permissions);
      localStorage.setItem('admin_perms', JSON.stringify(me.permissions));
    } catch (e) {
      console.error('Could not load /me', e);
    }
  }

  // Fetch permissions whenever token changes (login, reload).
  useEffect(() => { void refreshMe(); }, [token]);

  // Listen for 401s from the api layer and sign out so RequireAuth redirects.
  useEffect(() => {
    function onUnauthorized() {
      setUser(null); setToken(null); setPermissions([]);
    }
    window.addEventListener('auth:unauthorized', onUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', onUnauthorized);
  }, []);

  function can(code: string): boolean {
    return permissions.includes(code);
  }
  function canAny(...codes: string[]): boolean {
    return codes.some((c) => permissions.includes(c));
  }

  return (
    <AuthContext.Provider value={{ user, token, permissions, can, canAny, login, logout, refreshMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
